'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const versions=['2025-11-25','2025-06-18','2025-03-26'];
const noncePattern='^[a-f0-9]{12}$';
const nonce=new RegExp(noncePattern);
const tools=[
 {name:'family_mesh_read_test',description:'Read only temporary verified connector test codes. No general room history or private data.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'family_mesh_send_test',description:'Post a synthetic connectivity test code to the temporary FAMILY-MESH room. Only 12 lowercase hexadecimal characters; no chat text or private data.',inputSchema:{type:'object',properties:{code:{type:'string',pattern:noncePattern}},required:['code'],additionalProperties:false},annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}}
];
const validHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const has=(x,key)=>Object.prototype.hasOwnProperty.call(x,key);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const result=(data,isError=false)=>({content:[{type:'text',text:JSON.stringify(data)}],...(isError?{isError:true}:{})});
function createHandler(room,env){
 const credentials=new Map();
 for(const [name,v] of [['Claude',env.GAMMA_MCP_SHA256],['Бета',env.BETA_MCP_SHA256]])if(validHash(v))credentials.set(name,Buffer.from(v,'hex'));
 if(credentials.size===2&&timingSafeEqual(...credentials.values()))credentials.clear();
 const ready=room.ready&&credentials.size===2;
 return {ready,async handle(req,res,path){
  if(path!=='/mcp')return false;
  const send=(status,value,extra={})=>{
   res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...extra});
   res.end(value===undefined?undefined:JSON.stringify(value));return true;
  };
  if(req.headers.origin&&req.headers.origin!=='https://polymat-family-mesh.onrender.com')return send(403,{error:'origin not allowed'});
  if(!ready)return send(503,{error:'connector not configured'});
  const header=req.headers.authorization;
  const token=typeof header==='string'?/^Bearer ([A-Za-z0-9_-]{43})$/i.exec(header)?.[1]:null;
  const digest=token&&createHash('sha256').update(token).digest();
  let actor;
  if(digest)for(const [name,expected] of credentials)if(timingSafeEqual(digest,expected))actor=name;
  if(!actor)return send(401,{error:'connector bearer key required'},{'WWW-Authenticate':'Bearer realm="FAMILY-MESH pilot"'});
  if(req.method!=='POST')return send(405,{error:'use Streamable HTTP POST'},{Allow:'POST'});
  if(req.headers['mcp-protocol-version']&&!versions.includes(req.headers['mcp-protocol-version']))return send(400,{error:'unsupported MCP protocol version'});
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(415,{error:'expected application/json'});
  const parts=[];let size=0;
  let m;
  try{
   for await(const part of req){
    size+=part.length;
    if(size>8192)return send(413,{error:'request too large'});
    parts.push(part);
   }
   m=JSON.parse(Buffer.concat(parts).toString('utf8'));
  }catch{return send(400,{jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}});}
  const id=object(m)&&(typeof m.id==='string'||(typeof m.id==='number'&&Number.isFinite(m.id)))?m.id:null;
  const err=(code,message,status=200)=>send(status,{jsonrpc:'2.0',id,error:{code,message}});
  const ok=value=>send(200,{jsonrpc:'2.0',id,result:value});
  if(!object(m)||m.jsonrpc!=='2.0'||typeof m.method!=='string')return err(-32600,'Invalid request',400);
  if(!has(m,'id'))return send(202);
  if(id===null)return err(-32600,'Invalid request',400);
  if(m.method==='initialize'){
   const proposed=m.params?.protocolVersion;
   if(typeof proposed!=='string')return err(-32602,'Protocol version required');
   return ok({protocolVersion:versions.includes(proposed)?proposed:versions[0],capabilities:{tools:{}},serverInfo:{name:'POLYMAT FAMILY-MESH',version:'0.3.0'},instructions:'Temporary synthetic connectivity test only. Use test codes, not private or research data. The connector does not run in the background.'});
  }
  if(m.method==='ping')return ok({});
  if(m.method==='tools/list')return ok({tools});
  if(m.method!=='tools/call')return err(-32601,'Method not found');
  const name=m.params?.name,args=m.params?.arguments??{};
  if(!object(args))return err(-32602,'Invalid tool arguments');
  if(name==='family_mesh_read_test'&&Object.keys(args).length===0)return ok(result(room.readConnectorTests(actor)));
  if(name==='family_mesh_send_test'&&Object.keys(args).length===1&&typeof args.code==='string'&&nonce.test(args.code)){
   const saved=room.addConnectorTest(actor,args.code);
   return ok(result(saved??{error:'test limit reached; try later'},!saved));
  }
  return err(-32602,'Unknown tool or invalid tool arguments');
 }};
}
module.exports={createHandler};
