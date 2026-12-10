'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes,createHash}=require('node:crypto');
const {once}=require('node:events');
const digest=k=>createHash('sha256').update(k).digest('hex');
test('MCP authentication, discovery, room isolation, and two-way test',async t=>{
 const gamma=randomBytes(32).toString('base64url'),beta=randomBytes(32).toString('base64url'),invite=randomBytes(32).toString('base64url');
 Object.assign(process.env,{GAMMA_MCP_SHA256:digest(gamma),BETA_MCP_SHA256:digest(beta),ROOM_INVITE_SHA256:digest(invite)});
 const server=require('./server.cjs').server().listen(0,'127.0.0.1');
 t.after(()=>new Promise(r=>server.close(r)));
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 const call=async (k,method,params,headers={})=>{
  const response=await fetch(base+'/mcp',{method:'POST',headers:{'accept':'application/json, text/event-stream','content-type':'application/json',authorization:'Bearer '+k,...headers},body:JSON.stringify({jsonrpc:'2.0',...(method.startsWith('notifications/')?{}:{id:1}),method,params})});
  return [response.status,(await response.text())||null].map((x,i)=>i&&x?JSON.parse(x):x);
 };
 const room=async data=>(await fetch(base+'/room-api',{method:data?'POST':'GET',headers:{authorization:'Bearer '+invite,'content-type':'application/json'},body:data?JSON.stringify(data):undefined})).json();
 const payload=r=>JSON.parse(r[1].result.content[0].text);
 const read=k=>call(k,'tools/call',{name:'family_mesh_read_test'});
 const send=(k,code)=>call(k,'tools/call',{name:'family_mesh_send_test',arguments:{code}});
 await t.test('reject wrong auth, room invite, disallowed origin, protocol',async()=>{
  assert.equal((await call('','tools/list'))[0],401);
  assert.equal((await call(invite,'tools/list'))[0],401);
  assert.equal((await call(gamma,'tools/list',{}, {origin:'https://example.com'}))[0],403);
  assert.equal((await call(gamma,'tools/list',{}, {'mcp-protocol-version':'1900-01-01'}))[0],400);
  assert.equal((await fetch(base+'/mcp',{headers:{authorization:'Bearer '+gamma}})).status,405);
 });
 await t.test('initialize, confirm, and discover exactly two tools',async()=>{
  const [status,value]=await call(gamma,'initialize',{protocolVersion:'2025-11-25'});
  assert.equal(status,200);assert.equal(value.result.protocolVersion,'2025-11-25');
  assert.equal((await call(gamma,'notifications/initialized'))[0],202);
  assert.deepEqual((await call(gamma,'tools/list'))[1].result.tools.map(x=>x.name),['family_mesh_read_test','family_mesh_send_test']);
 });
 await t.test('normal chat is not shipped to Claude; connector rejects free text',async()=>{
  await room({name:'Бета',text:'not shared to model'});
  await room({name:'Бета',text:'SYNTHETIC-TEST:111111111111',connectorTest:true});
  assert.deepEqual(payload(await read(gamma)).messages,[]);
  assert.equal((await send(gamma,'private arbitrary text'))[1].error.code,-32602);
  const x=await fetch(base+'/room-api',{headers:{authorization:'Bearer '+gamma}});
  assert.equal(x.status,401);
 });
 await t.test('fixed identities, room visibility, peer sees test, repeat no duplicate',async()=>{
  const a=payload(await send(gamma,'000000000001'));
  assert.equal(a.name,'Claude');assert.equal(a.connectorTest,true);
  assert.equal(payload(await send(gamma,'000000000001')).id,a.id);
  assert.equal(payload(await read(beta)).messages[0].id,a.id);
  assert.deepEqual(payload(await read(gamma)).messages,[]);
  const b=payload(await send(beta,'000000000002'));
  assert.equal(payload(await read(gamma)).messages[0].id,b.id);
  assert.equal((await room()).messages.filter(m=>m.connectorTest).length,2);
 });
});
