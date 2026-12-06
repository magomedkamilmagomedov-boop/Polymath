// node tests/daki-adaptive-research.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../silan.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(js);
const defs=js.split('\n').filter(l=>/^(function (validAdaptProfile|adaptAuthorRead|adaptAuthorAppend|adaptFrameSummary|adaptImportProfile)\()/.test(l)).join('\n');
const results=new Function(defs+`
const date="2026-12-06T00:00:00.000Z";
const original="  Моя мысль\\n без интерпретации  ";
const empty=adaptAuthorRead(null),saved=adaptAuthorAppend(empty,original,date);
const loaded=adaptAuthorRead(JSON.stringify(saved));
const rejects=fn=>{try{fn();return false}catch{return true}};
const profile={schema:1,history:[{rev:2,profile:{speed:150,quality:"3",extra:"ignored"}}]};
const imported=adaptImportProfile(JSON.stringify(profile));
const m=adaptFrameSummary(600,590,10000);
let full=empty;for(let i=0;i<30;i++)full=adaptAuthorAppend(full,"note "+i,date);
return {verbatim:loaded.entries[0].original===original,appendPure:empty.entries.length===0,proposalOnly:adaptAuthorRead(JSON.stringify({schema:1,entries:[{original,date,status:"approved"}]})).entries[0].status==="proposal",rejectEmpty:rejects(()=>adaptAuthorAppend(empty," ",date)),rejectFull:rejects(()=>adaptAuthorAppend(full,"next",date)),corrupt:adaptAuthorRead("not json").entries.length===0,importPreview:imported.speed===150&&imported.quality==="3"&&!Object.hasOwn(imported,"extra"),rejectImport:rejects(()=>adaptImportProfile(JSON.stringify({schema:1,history:[{rev:1,profile:{speed:201,quality:"4"}}]}))),rejectNonmonotonic:rejects(()=>adaptImportProfile(JSON.stringify({schema:1,history:[profile.history[0],profile.history[0]]}))),frameRate:m.fps===60&&m.drawFPS===59&&m.seconds===10,rejectShort:rejects(()=>adaptFrameSummary(10,10,9999)),rejectImpossible:rejects(()=>adaptFrameSummary(10,11,10000))};
`)();
for(const [k,v] of Object.entries(results)){assert.equal(v,true,k);console.log('PASS',k)}
