// Run from repository root: node tests/daki-handoff.mjs
// Executes actual SILAN handoff functions with isolated UI/network/audio doubles.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../silan.html',import.meta.url),'utf8');
const js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][0][1];
new Function(js);
const defs=js.split('\n').filter(l=>/^(const DAKI_PROFILE=|function (hybridMode|setDakiRoute|validDakiChat|routeToChatGPT|shortcutURL|prepareHandoff|acceptableShortcutAnswer)\(|async function deliverAnswer\(|\$\("quickImport"\).onclick=|\$\("importAnswer"\).onclick=)/.test(l)).join('\n');
const setup=`const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{value:"",disabled:true,textContent:"",open:false});return els.get(id)};
const knowledge={epoch:1,active:[{card:{id:"test",title:"Test",text:"Public fact",limit:"Unknown",status:"draft",source:"test"}}],links:[]};
let shortcutPending="",calls=[],bridge={url:"https://example.test"},localAI={state:"ready"};
const endAuto=()=>calls.push("endAuto"),stopMic=()=>{calls.push("stopMic");knowledge.epoch++},voiceUI=()=>{},composeAnswer=()=>"local",generateAnswer=async()=>{calls.push("gateway");return "gateway answer"},localGenerate=async()=>{calls.push("local");return "local answer"},setAnswer=a=>calls.push(a),clearKnowledge=()=>{knowledge.epoch++;calls.push("clear")},speakAnswer=()=>calls.push("speak");`;
const cases=`const result={};setDakiRoute("hybrid");await deliverAnswer(" Тест? ","Текст",1,"direct");
result.hybridNoNetwork=!calls.includes("gateway")&&!calls.includes("local")&&calls.includes("stopMic");
result.promptPrepared=shortcutPending.includes("Тест?")&&shortcutPending.includes("Public fact")&&!$("quickCopy").disabled&&$("quickBridge").open;
result.shortcutRoundTrip=decodeURIComponent(shortcutURL(shortcutPending).split("&text=")[1])===shortcutPending;
result.badLinksRejected=["https://chatgpt.com.evil.test/c/123","http://chatgpt.com/c/123","https://chatgpt.com/share/123","javascript:alert(1)"].every(x=>validDakiChat(x)===null);
result.validLinkAccepted=validDakiChat("https://chatgpt.com/c/123-abc")==="https://chatgpt.com/c/123-abc";
calls=[];setDakiRoute("local");await deliverAnswer("test","Текст",knowledge.epoch,"direct");result.oldGateway=calls.includes("gateway");
calls=[];bridge.url=null;await deliverAnswer("test","Текст",knowledge.epoch,"direct");result.oldLocal=calls.includes("local");
calls=[];setDakiRoute("hybrid");await deliverAnswer("test","Учебный запрос",knowledge.epoch,"direct");result.educationLocal=!calls.includes("gateway")&&!calls.includes("local")&&calls.some(x=>x.includes("Локальная справка"));
calls=[];await deliverAnswer("test","Текст",-1,"direct");result.staleIgnored=calls.length===0;
$("quickExternal").value="Ответ";$("quickImport").onclick();result.importLabeled=calls.some(x=>x.includes("источник не проверен")&&x.includes("Ответ"))&&calls.includes("speak");return result;`;
const result=await new Function('return (async()=>{'+setup+'\n'+defs+'\n'+cases+'})()')();
for(const [name,passed] of Object.entries(result)){assert.equal(passed,true,name);console.log('PASS',name);}
console.log('PASS script syntax; '+Object.keys(result).length+' behavioral checks. No real network, browser, microphone or account authorization tested.');
