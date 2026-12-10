'use strict';
const el=id=>document.getElementById(id);
let connected=false,busy=false;
const status=x=>{el('status').textContent=x;};
function controls(){
 el('run').disabled=!connected||busy;
 el('connect').hidden=connected;
 el('connect').disabled=busy;
 el('disconnect').hidden=!connected;
 el('disconnect').disabled=busy;
 el('connected').hidden=!connected;
}
async function request(path,data){
 const r=await fetch('/discuss/'+path,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 let d;
 try{d=await r.json();}catch{throw Error('Сервер пока не ответил. Попробуй позже.');}
 if(!r.ok){const e=Error(d.error||'Не удалось выполнить запрос.');e.status=r.status;throw e;}return d;
}
function render(result){
 const box=el('cards');box.replaceChildren();
 for(const model of result.models){
  const card=document.createElement('article');
  const title=document.createElement('h3');title.textContent=model.name;card.append(title);
  for(const [label,value] of [['Свой ответ',model.answer||model.answerError],['Разбор ответа собеседника',model.review||model.reviewError||'Не выполнен.']]){
   const h=document.createElement('strong');h.textContent=label;
   const body=document.createElement('p');body.textContent=value||'Ответа нет.';
   card.append(h,body);
  }
  box.append(card);
 }
 el('outcome').textContent=result.complete?'Обе модели ответили и оценили аргументы друг друга. Согласие не предполагается.':'Обсуждение неполное: не все ответы получены.';
 el('results').hidden=false;
}
el('topic').addEventListener('input',()=>{el('count').textContent=String(el('topic').value.length);});
el('connect').addEventListener('click',async()=>{
 busy=true;controls();status('Открываю подключение…');
 try{const d=await request('connect',{});const u=new URL(d.url);if(u.origin!=='https://openrouter.ai'||u.pathname!=='/auth')throw Error('Подключение не открыто.');location.assign(u.href);return;}
 catch(e){status(e.message);busy=false;controls();}
});
el('disconnect').addEventListener('click',async()=>{
 busy=true;controls();
 try{await request('disconnect',{});connected=false;el('results').hidden=true;el('cards').replaceChildren();status('Отключено.');}
 catch(e){status(e.message);}finally{busy=false;controls();}
});
el('question').addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!connected)return;
 busy=true;controls();el('results').hidden=true;el('cards').replaceChildren();
 status('Модели готовят ответы и проверяют друг друга. Обычно это занимает до минуты.');
 try{render(await request('run',{question:el('topic').value,consent:el('consent').checked}));status('');}
 catch(err){status(err.message);if(err.status===401)connected=false;}
 finally{busy=false;controls();}
});
(async()=>{
 const retry=new URLSearchParams(location.search).has('auth');
 if(retry)history.replaceState(null,'','/discuss');
 try{connected=(await request('status')).connected;status(retry?'Не удалось подключиться. Попробуй ещё раз из этого окна.':'');}
 catch(e){status(e.message);}
 controls();
})();
