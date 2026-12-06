// node tests/daki-iphone.mjs — tests with simulated clipboard and browser.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../silan.html',import.meta.url),'utf8');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const defs=js.split('\n').filter(l=>/^(function (shortcutClipboardURL|acceptableShortcutAnswer|clearHandoff)\(|let shortcutCopied=|\$\("shortcut(Send|Launch|Paste)"\).onclick=|\$\("quickImport"\).onclick=)/.test(l)).join('\n');
const setup=`const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,{value:"",disabled:false,textContent:"",focus(){},select(){}});return nodes.get(id)};
let shortcutPending="POLYMAT private test",clipboard="",deny=false,mics=0,imports=0;
const window={location:{href:""}},navigator={clipboard:{writeText:async q=>{if(deny)throw Error("denied");clipboard=q},readText:async()=>{if(deny)throw Error("denied");return clipboard}}};
const endAuto=()=>{},stopMic=()=>mics++;$("importAnswer").onclick=()=>imports++;`;
const cases=`const r={};await $("shortcutSend").onclick();r.copyExplicit=clipboard===shortcutPending&&!$("shortcutLaunch").disabled&&window.location.href==="";
$("shortcutLaunch").onclick();r.noPromptInURL=window.location.href==="shortcuts://run-shortcut?name=POLYMAT%20Daki&input=clipboard"&&!window.location.href.includes(shortcutPending)&&mics===1;
await $("shortcutPaste").onclick();r.rejectEcho=$("quickExternal").value==="";
clipboard="Answer";await $("shortcutPaste").onclick();r.pasteExplicit=$("quickExternal").value==="Answer"&&imports===0;
$("quickImport").onclick();r.importExplicit=imports===1;
$("quickExternal").value=shortcutPending;$("quickImport").onclick();r.rejectManualEcho=imports===1;
deny=true;await $("shortcutSend").onclick();r.permissionFailClosed=$("shortcutLaunch").disabled;
deny=false;await $("shortcutSend").onclick();shortcutPending="new";window.location.href="";$("shortcutLaunch").onclick();r.staleCopyNotSent=window.location.href==="";
clearHandoff();r.clearDisables=$("shortcutLaunch").disabled&&shortcutPending==="";
return r;`;
const result=await new Function('return (async()=>{'+setup+'\n'+defs+'\n'+cases+'})()')();
for(const [name,value] of Object.entries(result)){assert.equal(value,true,name);console.log('PASS',name)}
