"use strict";
(function(){
if(!window.__silanLabReady)return;
const by=id=>document.getElementById(id);
function move(id,host){by(host).append(by(id))}
function moveSection(id,host){by(host).append(by(id).closest("section"))}
const panels={sphere:"slSphere",dialogue:"slDialogue",research:"slResearch",settings:"slSettings"},shell=by("labShell");
let prepared="",original="",copied=false,operation=0,accepted="";
const feedback=msg=>{by("slStatus").textContent=msg};
let index=null,cardMap=new Map();
try{index=validateIndex(SILAN_PUBLIC_DATA.index);for(const r of index.records){const c=SILAN_PUBLIC_DATA.cards.find(c=>c.id===r.id);if(!c||c.schema!=="polymat-memory-card/1"||c.title!==r.title||c.status!==r.status||typeof c.text!=="string"||typeof c.limit!=="string")throw Error("card");cardMap.set(c.id,c)}}catch{index=null;cardMap.clear()}
function references(q){return index?searchPublic(index,q).flatMap(x=>cardMap.has(x.r.id)?[{...x,card:cardMap.get(x.r.id)}]:[]):[]}
function setPanel(key){if(!Object.hasOwn(panels,key))return;shell.dataset.panel=key;for(const [k,id] of Object.entries(panels))by(id).hidden=k!==key;for(const b of by("slTabs").querySelectorAll("button[data-tab]")){if(b.dataset.tab===key)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")}if(key!=="settings"&&adaptMeasurement)adaptStopMeasure("Измерение прервано: открыта другая вкладка.");dirty=true;window.scrollTo(0,0)}
window.silanOpenPanel=setPanel;
function updateTransfer(){by("slTransfer").hidden=!prepared;by("slShortcut").disabled=!copied}
function prepare(q){q=String(q).trim();if(!q||q.length>2000){feedback("Введи вопрос до 2000 символов.");return false}operation++;copied=false;original=q;accepted="";by("slAnswerInput").value="";by("slAnswer").hidden=true;clearKnowledge("Новый вопрос.");setDakiRoute("hybrid");knowledge.active=references(q);if(index){const ids=new Set(knowledge.active.map(x=>x.r.id));knowledge.links=index.links.filter(e=>ids.has(e.a)&&ids.has(e.b))}applySpeech(q);prepareHandoff(q);prepared=by("handoffPrompt").value;by("slFallback").value=prepared;by("slFallback").hidden=true;updateTransfer();feedback("Запрос готов"+(knowledge.active.length?" · справочных карточек: "+knowledge.active.length:"")+". Ничего не отправлено.");return true}
async function copy(){if(!prepared)return;const q=prepared,token=++operation;copied=false;updateTransfer();try{await navigator.clipboard.writeText(q);if(token!==operation||q!==prepared)return;copied=true;updateTransfer();by("slFallback").hidden=true;feedback("Скопировано. Открой ChatGPT и вставь запрос.")}catch{if(token!==operation)return;by("slFallback").hidden=false;by("slFallback").focus();by("slFallback").select();feedback("Автокопирование недоступно. Скопируй выделенный текст вручную.")}}
function validReply(a){const s=String(a).trim();return !!prepared&&!!s&&s.length<=12000&&s!==prepared.trim()&&s!==original.trim()}
async function paste(){const token=operation;try{const a=await navigator.clipboard.readText();if(token!==operation)return;if(!validReply(a)){feedback("Буфер пуст, слишком длинный или содержит исходный вопрос. Скопируй ответ ChatGPT.");return}by("slAnswerInput").value=a.trim();feedback("Ответ вставлен. Проверь текст и нажми «Принять».")}catch{if(token!==operation)return;by("slAnswerInput").focus();feedback("Вставь ответ вручную в поле.")}}
function accept(){const a=by("slAnswerInput").value.trim();if(!validReply(a)){feedback("Вставь ответ, а не исходный запрос.");return}stopVoice("Предыдущий звук остановлен.",true);accepted=a;setAnswer(a,false);by("slAnswer").hidden=false;feedback("Ответ принят как внешний текст. Канон не изменён.")}
function renderResearch(q){const dest=by("slResults");dest.replaceChildren();if(!q.trim())return;const found=references(q);if(!found.length){const p=document.createElement("p");p.textContent=index?"В пяти публичных карточках совпадений нет.":"Публичный индекс недоступен.";dest.append(p);return}for(const {card} of found){const a=document.createElement("article"),title=document.createElement("h3"),p=document.createElement("p"),limit=document.createElement("p");title.textContent=card.title;p.textContent=(card.status==="untested_hypothesis"?"Гипотеза, не доказано. ":"")+card.text;limit.textContent="Ограничение: "+card.limit;limit.className="slHint";a.append(title,p,limit);if(typeof card.source==="string"&&/^https:\/\/(medlineplus\.gov|www\.nist\.gov)\//.test(card.source)){const link=document.createElement("a");link.href=card.source;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Источник";a.append(link)}dest.append(a)}}
move("cv","slCanvas");move("quickAnswer","slAnswerHost");move("quickVoiceState","slVoice");move("roles","slAnatomy");move("detail","slAnatomy");moveSection("quality","slQuality");move("adaptivePanel","slAdaptive");move("adaptMeasurePanel","slMeasure");move("adaptAuthorPanel","slAuthor");moveSection("cellid","slCycle");moveSection("runCycle","slCycle");
by("slHelpButton").onclick=()=>{by("slHelp").hidden=!by("slHelp").hidden};by("slStart").onclick=()=>setPanel("dialogue");by("slExplore").onclick=()=>setPanel("research");for(const b of by("slTabs").querySelectorAll("button[data-tab]"))b.onclick=()=>setPanel(b.dataset.tab);
by("slForm").onsubmit=e=>{e.preventDefault();prepare(by("slQuestion").value)};
by("slQuestion").addEventListener("input",()=>{if(prepared&&by("slQuestion").value.trim()!==original){operation++;prepared="";copied=false;updateTransfer();feedback("Вопрос изменён. Подготовь новый запрос.");}});
by("slCopy").onclick=copy;by("slPaste").onclick=paste;by("slAccept").onclick=accept;
by("slShortcut").onclick=()=>{if(!prepared||!copied)return;copied=false;updateTransfer();feedback("Запуск команды запрошен. Вернись и вставь ответ.");window.location.href=shortcutClipboardURL()};
by("slSaveChat").onclick=()=>{const v=by("slChatURL").value.trim(),url=v?validDakiChat(v):"https://chatgpt.com/";if(!url){feedback("Допустима только приватная ссылка на беседу chatgpt.com.");return}by("slChat").href=url;feedback("Ссылка сохранена на время сеанса.")};
by("slSpeak").onclick=()=>{if(!accepted)return;if(!speakAnswer())by("slVoice").textContent="Локальный голос недоступен или уже воспроизводится."};
by("slStop").onclick=()=>stopVoice("Озвучивание остановлено.");
by("slResearchForm").onsubmit=e=>{e.preventDefault();renderResearch(by("slResearchQuery").value)};
by("slMeasureFold").addEventListener("toggle",()=>{if(!by("slMeasureFold").open&&adaptMeasurement)adaptStopMeasure("Измерение отменено.");});
by("cv").setAttribute("aria-label","Вращай сферу пальцем. Коснись ядра для DAKI.");
if(session.mode==="off")enterSession("silent");setDakiRoute("hybrid");by("entry").hidden=true;by("main").hidden=false;shell.hidden=false;setPanel("sphere");updateTransfer();dirty=true;
})();