'use strict';
const http=require('node:http'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const equal=(a,b)=>crypto.timingSafeEqual(Buffer.from(sha(a)),Buffer.from(sha(b)));
function createMesh(a,b){
 const ready=!!(a&&b&&a.length>=32&&b.length>=32&&a!==b), messages=new Map();
 return {ready,route(method,path,authorization,body){
  if(!ready)return [503,{error:'not configured'}];
  const actor=equal(authorization,'Bearer '+a)?'alpha':equal(authorization,'Bearer '+b)?'beta':null;
  if(!actor)return [401,{error:'unauthorized'}];
  if(method==='GET'&&path==='/messages')return [200,[...messages.values()].filter(x=>x.recipient===actor)];
  if(method!=='POST'||!['/messages','/ack'].includes(path))return [404,{error:'not found'}];
  if(!body||typeof body.id!=='string'||!/^[A-Za-z0-9-]{8,64}$/.test(body.id))return [400,{error:'invalid id'}];
  if(path==='/ack'){
   const x=messages.get(body.id);if(!x||x.recipient!==actor)return [404,{error:'not found'}];
   x.acknowledged??=new Date().toISOString();return [200,{id:x.id,ack:true}];
  }
  if(body.to!==(actor==='alpha'?'beta':'alpha')||typeof body.body!=='string'||!/^SYNTHETIC-TEST:[A-Za-z0-9-]{8,128}$/.test(body.body))return [400,{error:'synthetic only'}];
  if(messages.has(body.id))return [409,{error:'duplicate id'}];
  if(messages.size>=100)return [507,{error:'test capacity reached'}];
  const x={id:body.id,sender:actor,recipient:body.to,body:body.body,sha256:sha(body.body),created:new Date().toISOString(),acknowledged:null};
  messages.set(x.id,x);return [201,{id:x.id,sha256:x.sha256}];
 }};
}
function demo(){
 const a=crypto.randomBytes(32).toString('hex'),b=crypto.randomBytes(32).toString('hex'),mesh=createMesh(a,b),A='Bearer '+a,B='Bearer '+b;
 const p={id:'demo-0001',to:'beta',body:'SYNTHETIC-TEST:demo-0001'},q={id:'demo-0002',to:'alpha',body:'SYNTHETIC-TEST:demo-0002'};
 const r=(m,u,t,v)=>mesh.route(m,u,t,v),checks=[];
 const check=(name,fn)=>{fn();checks.push(name)};
 check('Без ключа доступ закрыт',()=>assert.equal(r('GET','/messages','')[0],401));
 check('Альфа отправляет тест',()=>assert.equal(r('POST','/messages',A,p)[0],201));
 check('Бета получает сообщение',()=>assert.equal(r('GET','/messages',B)[1][0].body,p.body));
 check('Изоляция входящих',()=>assert.equal(r('GET','/messages',A)[1].length,0));
 check('Проверка SHA-256',()=>assert.equal(r('GET','/messages',B)[1][0].sha256,sha(p.body)));
 check('Чужое подтверждение отклонено',()=>assert.equal(r('POST','/ack',A,{id:p.id})[0],404));
 check('Бета подтверждает получение',()=>assert.equal(r('POST','/ack',B,{id:p.id})[0],200));
 check('Повтор ID отклонён',()=>assert.equal(r('POST','/messages',A,p)[0],409));
 check('Реальный текст отклонён',()=>assert.equal(r('POST','/messages',A,{...p,id:'demo-0003',body:'private text'})[0],400));
 check('Бета отвечает Альфе',()=>assert.equal(r('POST','/messages',B,q)[0],201));
 check('Альфа получает ответ',()=>assert.equal(r('GET','/messages',A)[1][0].body,q.body));
 check('Без настройки шлюз закрыт',()=>assert.equal(createMesh('','').route('GET','/messages','')[0],503));
 return checks;
}
const page=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FAMILY-MESH</title><style>body{background:#101622;color:#edf2fa;font:17px system-ui;margin:0;padding:24px;line-height:1.55}main{max-width:480px;margin:auto}h1{font-size:30px;line-height:1.1}small{color:#aab8ca}section{border:1px solid #35415a;border-radius:20px;padding:20px;margin-top:18px}li{margin:8px 0;color:#9be2ca}a{color:#a7d7ff}strong{color:#fff}</style><main><small>POLYMAT · FAMILY-MESH</small><h1>Семейная связь</h1><section><strong>Экспериментальный шлюз</strong><p>Синтетическое испытание Альфа ↔ Бета. Это не подключение реальных моделей. Личные сообщения не принимаются. Постоянное хранение не подключено.</p><p><a href="/demo">Запустить проверку связи</a></p><p><a href="/health">Состояние сервера</a></p></section></main></html>`;
const mesh=createMesh(process.env.ALPHA_TOKEN,process.env.BETA_TOKEN);
const roomModule=require('./room.cjs'), room=roomModule.createHandler(process.env.ROOM_INVITE_SHA256);
const mcp=require('./mcp.cjs').createHandler(room,process.env);
const discuss=require('./discuss.cjs').createHandler();
function server(){return http.createServer({requestTimeout:10000,headersTimeout:8000,maxHeaderSize:8192},async(req,res)=>{
 const send=(status,value,html=false)=>{res.writeHead(status,{'Content-Type':html?'text/html; charset=utf-8':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer'});res.end(html?value:JSON.stringify(value));};
 try{
 const url=new URL(req.url,'http://localhost'),path=url.pathname;
 if(await discuss(req,res,url))return;
 if(await mcp.handle(req,res,path)||await room.handle(req,res,path))return;
 if(req.method==='GET'&&path==='/')return send(200,page.replace('<p><a href="/demo">','<p><a href="/room">Войти в общую тестовую комнату</a></p><p><a href="/discuss">Обсудить с двумя моделями</a></p><p><a href="/demo">'),true);
 if(req.method==='GET'&&path==='/health')return send(200,{service:'FAMILY-MESH',version:'render-pilot-0.1',mode:'synthetic-only',authenticatedRelayReady:mesh.ready,inviteRoomReady:room.ready,mcpPilotReady:mcp.ready,persistence:false});
 if(req.method==='GET'&&path==='/demo')return send(200,{mode:'isolated simulated actors',passed:demo(),actualAIConnected:false});
 if(!['/messages','/ack'].includes(path))return send(404,{error:'not found'});
 let body=null;
 if(req.method==='POST'){
  const parts=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>2048){return send(413,{error:'too large'});}parts.push(chunk);}
  try{body=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{return send(400,{error:'invalid JSON'});}
 }
 const [status,value]=mesh.route(req.method,path,req.headers.authorization||'',body);return send(status,value);
 }catch{return send(503,{error:'unavailable'});}
});}
if(process.argv.includes('--selftest'))console.log(JSON.stringify({passed:demo().length+roomModule.selftest(),relayChecks:12,roomChecks:14}));
else if(require.main===module)server().listen(Number(process.env.PORT)||10000,'0.0.0.0');
module.exports={server};


