import http from 'node:http';
import {readFile} from 'node:fs/promises';
const manifest=JSON.parse(await readFile(new URL('../audio-manifest.json',import.meta.url),'utf8'));
const origin='https://magomedkamilmagomedov-boop.github.io';
const server=http.createServer((req,res)=>{
res.setHeader('X-Content-Type-Options','nosniff');
res.setHeader('Cache-Control','no-store');
res.setHeader('Access-Control-Allow-Origin',origin);
res.setHeader('Content-Type','application/json; charset=utf-8');
const send=(code,data)=>{res.writeHead(code);res.end(JSON.stringify(data))};
if(req.method!=='GET')return send(405,{error:'method'});
if(req.url==='/health')return send(200,{ok:true});
if(req.url!=='/manifest')return send(404,{error:'not found'});
const approved=Object.fromEntries(Object.entries(manifest.approved||{}).filter(([,e])=>e.status==='approved'&&e.human===true&&e.rightsVerified===true&&e.source&&e.reader&&typeof e.url==='string'&&e.url.startsWith('https://')));
send(200,{version:manifest.version,approved});
});
server.listen(Number(process.env.PORT||8080),'0.0.0.0');
