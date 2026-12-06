// node tests/daki-adaptive.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../silan.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(js);
const defs=js.slice(js.indexOf('const ADAPT_BASE='),js.indexOf('let adaptRotationRate='));
const result=new Function(defs+`
const d=adaptRead(null);const p={speed:150,quality:"3"},n=adaptCommit(d,p),r=adaptRollback(n);
let many=n;for(let i=0;i<30;i++)many=adaptCommit(many,{speed:i%2?100:105,quality:"4"});
let invalid=false;try{adaptCommit(d,{speed:999,quality:"4"})}catch{invalid=true}
return {baseline:d.history[0].profile.speed===100,validated:invalid&&!validAdaptProfile({speed:1,quality:"3"}),previewPure:d.history.length===1,commit:n.history.length===2&&n.history[1].profile.speed===150,duplicate:adaptCommit(n,p)===n,rollback:r.history.at(-1).profile.speed===100&&r.history.at(-1).rev===3,roundtrip:JSON.stringify(adaptRead(JSON.stringify(n)))===JSON.stringify(n),corrupt:adaptRead("{broken").history.length===1,bounded:many.history.length===20,ignoreExtra:!Object.hasOwn(adaptRead(JSON.stringify({schema:1,history:[{rev:1,profile:{speed:100,quality:"4",secret:"x"}}]})).history[0].profile,"secret")};
`)();
for(const [k,v] of Object.entries(result)){assert.equal(v,true,k);console.log('PASS',k)}
