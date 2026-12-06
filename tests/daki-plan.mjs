// node tests/daki-plan.mjs — isolated behavior, no real OAuth or inference.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../silan.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const block=js.slice(js.indexOf('function planMode(){'),js.indexOf('if(planAPI){'));
const deliver=js.split('\n').find(l=>l.startsWith('async function deliverAnswer('));
const setup=`const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{value:"",textContent:""});return nodes.get(id)};
let calls=[],answer="",response={ok:true,value:"test answer"},knowledge={epoch:1,active:[],links:[]},bridge={url:"gateway"},localAI={state:"ready"};
const planAPI={ask:async(...a)=>{calls.push(a);return typeof response==="function"?response():response}};
const endAuto=()=>{},stopMic=()=>knowledge.epoch++,prepareHandoff=q=>$("handoffPrompt").value="POLYMAT "+q,setAnswer=a=>answer=a;
const routeToChatGPT=()=>false,composeAnswer=()=>"local",generateAnswer=async()=>{calls.push("gateway");return "gateway"},localGenerate=async()=>{calls.push("local");return "local"};
`;
const cases=`const results={};$("dakiRoute").value="plan";$("planModel").value="";await deliverAnswer("q","Текст",1,"direct");
results.noModelNoRequest=calls.length===0&&answer.includes("Ничего не отправлено");
$("planModel").value="selected";await deliverAnswer("q","Текст",knowledge.epoch,"direct");
results.explicitModel=calls.length===1&&calls[0][0]==="selected"&&calls[0][1]==="POLYMAT q"&&answer.includes("test answer");
response={ok:false,error:"limit"};calls=[];await deliverAnswer("q","Текст",knowledge.epoch,"direct");
results.errorNoFallback=calls.length===1&&answer.includes("limit");
response=()=>{knowledge.epoch++;return {ok:true,value:"stale"}};answer="unchanged";await deliverAnswer("q","Текст",knowledge.epoch,"direct");
results.staleResponseIgnored=answer==="unchanged";calls=[];await deliverAnswer("q","Учебный запрос",knowledge.epoch,"direct");
results.educationNoInference=calls.length===0&&answer.includes("Локальная справка");
$("dakiRoute").value="local";await deliverAnswer("q","Текст",knowledge.epoch,"direct");results.oldRoute=calls.includes("gateway");return results;`;
const result=await new Function('return (async()=>{'+setup+'\n'+block+'\n'+deliver+'\n'+cases+'})()')();
for(const [name,value] of Object.entries(result)){assert.equal(value,true,name);console.log('PASS',name)}
