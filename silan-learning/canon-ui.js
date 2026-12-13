'use strict';
const $=id=>document.getElementById(id),sections=['Фонетика','Морфология','Этимология','Семантика','Контексты','Тафсир','Наука','Закрепление'];let verses=[],i=0,page=-1,utterance,rec,answers={};const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('silan.canon.'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('silan.canon.'+k,JSON.stringify(v))}catch{}};
const readingModes=['Изучение · Аль-Хусари','Закрепление · Аль-Миншави','Выразительность · Абдуль-Басит','Беглость · чтец подбирается'];let readingMode=read('readingMode',0);let approvedAudio={},activeAudio=null;
/* SILAN-AUDIO-INTEGRATION-001: existing gateway, no new audio service. */
const audioGateway='https://silan-audio-gateway.onrender.com/manifest';
async function loadApprovedAudio(){
  const canAbort=typeof AbortController==='function';
  const urls=canAbort?[audioGateway,'audio-manifest.json']:['audio-manifest.json'];
  for(const url of urls){
    const controller=canAbort?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),6000):null;
    try{
      const response=await fetch(url,controller?{signal:controller.signal,cache:'no-store'}:{cache:'no-store'});
      if(!response.ok)throw Error('manifest');
      const manifest=await response.json();
      if(!manifest.approved||typeof manifest.approved!=='object'||Array.isArray(manifest.approved))throw Error('manifest schema');
      approvedAudio=Object.fromEntries(Object.entries(manifest.approved).filter(([,e])=>e&&e.status==='approved'&&e.human===true&&e.rightsVerified===true&&e.source&&e.reader&&typeof e.url==='string'&&e.url.startsWith('https://')));
      return;
    }catch{}finally{if(timer!==null)clearTimeout(timer)}
  }
}
loadApprovedAudio();
function stopAudio(){utterance=undefined;if(window.speechSynthesis)window.speechSynthesis.cancel();if(activeAudio){activeAudio.pause();activeAudio=null}}
function synthetic(t){
  try{
    if(!window.speechSynthesis)throw Error();
    const voices=speechSynthesis.getVoices();
    const v=voices.find(v=>v.lang.toLowerCase()==='ar-sa')||voices.find(v=>/^ar(?:-|$)/i.test(v.lang));
    if(!v)return status(voices.length?'Арабский голос не установлен':'Список голосов ещё загружается. Нажмите повторно.');
    const current=new SpeechSynthesisUtterance(t);current.lang=v.lang;current.voice=v;current.rate=.8;utterance=current;
    current.onstart=()=>{if(utterance===current)status('Синтетическое учебное произношение — не таджвид')};
    current.onerror=()=>{if(utterance===current){utterance=undefined;status('Синтетический звук недоступен')}};
    current.onend=()=>{if(utterance===current)utterance=undefined};
    speechSynthesis.resume();speechSynthesis.speak(current);
  }catch{utterance=undefined;status('Синтетический звук недоступен')}
}
function say(t){stopAudio();const entry=approvedAudio[readingMode+':'+t];if(!entry||entry.status!=='approved'||entry.human!==true||!entry.rightsVerified||!entry.source||!entry.reader||!/^https:\/\//.test(entry.url))return synthetic(t);const a=new Audio(entry.url);activeAudio=a;a.onplaying=()=>{if(activeAudio===a)status(entry.reader+' · '+entry.source)};a.onerror=()=>{if(activeAudio===a)status('Ошибка воспроизведения записи')};const bounded=entry.startMs!==undefined||entry.endMs!==undefined;
if(bounded&&(!Number.isFinite(entry.startMs)||!Number.isFinite(entry.endMs)||entry.startMs<0||entry.endMs<=entry.startMs)){stopAudio();return status('Некорректные границы записи')}
const fail=()=>{if(activeAudio===a){stopAudio();status('Запись недоступна')}};
if(bounded){a.preload='auto';a.addEventListener('loadedmetadata',()=>{if(activeAudio!==a)return;if(!Number.isFinite(a.duration)||entry.endMs/1000>a.duration){fail();return}a.currentTime=entry.startMs/1000;a.play().catch(fail)},{once:true});a.addEventListener('timeupdate',()=>{if(activeAudio===a&&a.currentTime>=entry.endMs/1000)stopAudio()});a.load()}else a.play().catch(fail);}
function status(t){$('status').textContent=t}
function node(tag,t,cls){const e=document.createElement(tag);e.textContent=t||'';if(cls)e.className=cls;return e}
function btn(p,t,f,ar=false){const b=node('button',t);b.type='button';b.onclick=f;if(ar){b.lang='ar';b.dir='rtl'}p.append(b);return b}
function arab(p,t){return btn(p,t,()=>say(t),true)}
function word(l){return verses[l.ref[1]-1].split(' ')[l.ref[2]]}
function render(){closeMetaPractice();const l=lessons[i],w=word(l),v=verses[l.ref[1]-1];$('counter').textContent=l.id+' · Аль-Фатиха';$('word').replaceChildren();for(const g of w.match(/\P{M}\p{M}*/gu)||[]){const s=node('span',g);s.style.color=colors[g[0]]||'currentColor';$('word').append(s)}$('word').onclick=()=>say(w);$('translit').textContent=l.translit;$('meaning').textContent=l.gloss;const f=$('field');f.replaceChildren();if(page<0){const roots=node('div','','roots');f.append(node('p',l.nodeType==='графемы'?'Графемы':'Корень'));f.append(roots);for(const g of [...l.root].reverse()){const b=btn(roots,g,()=>say(names[g]||g),true);b.style.color=colors[g]||'currentColor'}arab(f,l.base);f.append(node('div','↙      ↘'));const br=node('div','','branches');f.append(br);for(const [n,t] of l.examples.entries()){const cell=node('div');br.append(cell);arab(cell,t);cell.append(node('p',l.exampleGloss[n]))}arab(f,v).className='ayah';f.append(node('p',translations[l.ref[1]]))}else{f.append(node('strong',sections[page]));const notes=[l.translit+' · фонетическая запись требует проверки.',l.morph,'Этимология требует отдельной проверки.',l.easy||l.gloss,'Коран 1:'+l.ref[1],'Проверенный текст тафсира пока не добавлен.','Научная интерпретация не подменяет толкование.','Прослушай и повтори.'];f.append(node('p',l.notes?.[page]||notes[page]));if(page===4)for(const id of l.links||[])btn(f,id,()=>{stopAudio();i=lessons.findIndex(x=>x.id===id);page=4;render()});for(const t of page===4?[v]:page===1||page===3?l.examples:[w])arab(f,t);if(page===0)renderPhonoAudio(f,w)}$('question').textContent=l.id==='LEX-012'?'Множественное число означает:':l.id==='LEX-006'?'Что выражает предлог?':l.id==='LEX-008'?'Какое значение у слова?':'Что означает слово?';$('answers').replaceChildren();for(const t of l.options)btn($('answers'),t,()=>{answers[l.id]=t;save('answers',answers);feedback()});feedback();$('prev').disabled=i===0;$('next').disabled=i===lessons.length-1;$('dock').hidden=true;$('viewport').scrollTop=0}
function feedback(){const l=lessons[i],a=answers[l.id];$('feedback').textContent=a?(a===l.answer?'✓ Верно':'Попробуй ещё раз'):''}
function move(d){if(!verses.length)return;stopAudio();i=Math.max(0,Math.min(lessons.length-1,i+d));page=-1;save('index',i);render()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('menu').onclick=()=>{$('settings').hidden=true;$('dock').hidden=!$('dock').hidden};sections.forEach((s,n)=>btn($('dock'),s,()=>{page=page===n?-1:n;render()}));$('theme').onclick=()=>{document.documentElement.classList.toggle('day');save('day',document.documentElement.classList.contains('day'))};document.documentElement.classList.toggle('day',read('day',false));const audioMode=node('select');audioMode.setAttribute('aria-label','Режим чтения');readingModes.forEach((m,n)=>{const o=node('option',m);o.value=n;audioMode.append(o)});audioMode.value=readingMode;audioMode.onchange=()=>{stopAudio();readingMode=Number(audioMode.value);save('readingMode',readingMode);status(readingModes[readingMode])};$('settings').append(audioMode);$('settingsToggle').onclick=()=>{$('dock').hidden=true;$('settings').hidden=!$('settings').hidden};$('zoom').value=read('zoom',100);function zoom(){document.documentElement.style.setProperty('--zoom',Number($('zoom').value)/100);$('percent').textContent=$('zoom').value+'%';save('zoom',Number($('zoom').value))}$('zoom').oninput=zoom;zoom();$('save').onclick=()=>{save('answers',answers);save('index',i);status('Сохранено на устройстве')};$('mic').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return status('Микрофон недоступен');if(rec){rec.abort();rec=null;return status('Микрофон выключен')}try{rec=new R();rec.onend=()=>{rec=null};rec.lang='ar-SA';rec.onresult=e=>status('Распознано: '+e.results[0][0].transcript);rec.onerror=()=>status('Распознавание недоступно');rec.start()}catch{status('Микрофон недоступен')}};document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('dock').hidden=true;$('settings').hidden=true}});fetch('al-fatihah.uthmani.txt').then(r=>{if(!r.ok)throw Error();return r.text()}).then(t=>{verses=t.trim().split(/\r?\n/);answers=read('answers',{});const q=new URLSearchParams(location.search).get('lex');i=q?Math.max(0,lessons.findIndex(l=>l.id==='LEX-'+q)):Math.max(0,Math.min(lessons.length-1,read('index',0)));render()}).catch(()=>status('Не удалось загрузить текст Корана'));

const full=btn($('settings'),'Полный экран',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status('Полноэкранный режим браузером не поддерживается')}catch{status('Полноэкранный режим недоступен')}});
const diag=btn($('settings'),'Диагностика',()=>{const voices=window.speechSynthesis?.getVoices()||[];status(innerWidth+'×'+innerHeight+' · '+(voices.some(v=>v.lang.startsWith('ar'))?'AR голос есть':'AR голос не обнаружен')+' · '+((window.SpeechRecognition||window.webkitSpeechRecognition)?'ASR API есть':'ASR API нет')+' · '+(document.fullscreenEnabled?'Fullscreen API есть':'Fullscreen API нет'))});
document.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const buttons=[...document.querySelectorAll('#card button:not(:disabled),#card select')].filter(b=>b.getClientRects().length);const a=document.activeElement;if(!buttons.includes(a)){buttons[0]?.focus();e.preventDefault();return}const r=a.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;const candidates=buttons.filter(b=>b!==a).map(b=>{const q=b.getBoundingClientRect(),dx=q.x+q.width/2-x,dy=q.y+q.height/2-y;const primary=e.key==='ArrowRight'?dx:e.key==='ArrowLeft'?-dx:e.key==='ArrowDown'?dy:-dy;return {b,primary,score:primary+2*Math.abs(e.key==='ArrowRight'||e.key==='ArrowLeft'?dy:dx)}}).filter(q=>q.primary>1).sort((a,b)=>a.score-b.score);if(candidates.length){e.preventDefault();candidates[0].b.focus()}});

/* CHROMATIC-001: stable identities, theme-dependent contrast */
const chromaticLetters=[...'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإآٱىةؤئ'];
function chromaticColor(key){let n=chromaticLetters.indexOf(key);if(n<0){n=0;for(const c of key)n=(n*31+c.codePointAt(0))%360;return 'hsl('+n+' 55% '+(document.documentElement.classList.contains('day')? '25%':'80%')+')'}return 'hsl('+Math.round(n*137.508%360)+' 55% '+(document.documentElement.classList.contains('day')?'25%':'80%')+')'}
let chromaticMode=read('chromaticMode','letters');const chromaticSelect=node('select');chromaticSelect.setAttribute('aria-label','Цветовой слой');for(const [v,t] of [['letters','Буквы'],['roots','Корни'],['morph','Морфология'],['semantic','Семантика'],['frequency','Частотность'],['links','Связи']]){const o=node('option',t);o.value=v;chromaticSelect.append(o)}chromaticSelect.value=chromaticMode;$('settings').append(chromaticSelect);
function paintChromatic(){if(!verses.length)return;const l=lessons[i],w=word(l);const spans=[...$('word').children];for(const s of spans){const g=s.textContent[0];let k=g;if(chromaticMode==='roots')k=l.nodeType==='корень'?l.root:'графемы';if(chromaticMode==='morph')k=l.morph||'не классифицировано';if(chromaticMode==='semantic')k=l.lexeme||l.id;if(chromaticMode==='links')k=l.links?.length?'linked':'single';if(chromaticMode==='frequency'){const n=[...verses.join('')].filter(c=>c===g).length;s.style.color='hsl(205 55% '+(document.documentElement.classList.contains('day')?Math.max(18,34-n/2):Math.min(90,72+n/2))+'%)';s.title=g+' · '+n;continue}s.style.color=chromaticColor(k);s.title=k}for(const b of document.querySelectorAll('.roots button'))b.style.color=chromaticColor(b.textContent);}
chromaticSelect.onchange=()=>{chromaticMode=chromaticSelect.value;save('chromaticMode',chromaticMode);paintChromatic()};new MutationObserver(paintChromatic).observe($('word'),{childList:true});$('theme').addEventListener('click',paintChromatic);

/* Preserve joined Arabic in phonetic mode; use independent mark legend until shaping is verified. */
const phonoOption=node('option','Огласовки');phonoOption.value='phonetic';chromaticSelect.append(phonoOption);chromaticSelect.value=chromaticMode;
function paintPhonetic(){if(!verses.length)return;const w=word(lessons[i]);const el=$('word');if(chromaticMode!=='phonetic')return; if(el.textContent!==w||el.children.length)el.textContent=w;el.style.color='var(--fg)';const old=document.getElementById('phonoLegend');if(old)old.remove();const legend=node('div','','roots');legend.id='phonoLegend';for(const t of phonoTokens(w)){if(t.kind==='base')continue;const b=node('span','◌'+t.text);b.style.color=t.colors?.[document.documentElement.classList.contains('day')?0:1]||'var(--fg)';b.style.fontSize='1.5em';legend.append(b)}$('translit').after(legend)}
chromaticSelect.addEventListener('change',()=>{document.getElementById('phonoLegend')?.remove();$('word').style.color='';render();paintPhonetic()});new MutationObserver(paintPhonetic).observe($('word'),{childList:true});$('theme').addEventListener('click',paintPhonetic);

/* Optional metacognitive practice inside existing quiz area. */
function closeMetaPractice(){const p=$('metaPractice');if(p)p.remove();for(const id of ['question','answers','feedback'])$(id).hidden=false;}
let metaState=read('metaState',{});const metaToggle=btn($('settings'),'Метакогнитивная практика',()=>{if(!verses.length)return;const l=lessons[i];closeMetaPractice();for(const id of ['question','answers','feedback'])$(id).hidden=true;const q=node('div');q.id='metaPractice';$('quiz').append(q);let confidence=null,hinted=false;const c=node('select');c.setAttribute('aria-label','Уверенность');for(const [v,t] of [['','Выбери уверенность'],['0.33','Не знаю'],['0.66','Предполагаю'],['0.95','Уверен']]){const o=node('option',t);o.value=v;c.append(o)}q.append(c);const a=node('input');a.placeholder='Вспомни перевод';q.append(a);const f=node('p');btn(q,'Подсказка',()=>{hinted=true;f.textContent=l.gloss});btn(q,'Проверить',()=>{if(!c.value||!a.value.trim())return;confidence=Number(c.value);const correct=a.value.trim().toLocaleLowerCase('ru')===l.gloss.trim().toLocaleLowerCase('ru');metaState[l.id]=metaUpdate(metaState[l.id],{confidence,correct,hinted});save('metaState',metaState);f.textContent=(correct?'Совпадение':'Эталон: '+l.gloss)+' · повтор '+new Date(metaState[l.id].due).toLocaleString();a.disabled=true;c.disabled=true;for(const b of q.querySelectorAll('button'))if(b.textContent!=='Вернуться к карте')b.disabled=true;});q.append(f);btn(q,'Вернуться к карте',()=>{closeMetaPractice();feedback()});$('settings').hidden=true;});

// Reuse the same say() path, only from explicit taps; do not rewrite Quran text.
function renderPhonoAudio(parent,wordText){
  const area=node('div','','roots');
  parent.append(node('p','Буквы и огласовки · учебное произношение'),area);
  const alphabet=[...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];
  const letterNames=['أَلِف','بَاء','تَاء','ثَاء','جِيم','حَاء','خَاء','دَال','ذَال','رَاء','زَاي','سِين','شِين','صَاد','ضَاد','طَاء','ظَاء','عَيْن','غَيْن','فَاء','قَاف','كَاف','لَام','مِيم','نُون','هَاء','وَاو','يَاء'];
  const select=node('select');select.setAttribute('aria-label','Буква для упражнения');
  alphabet.forEach((g,j)=>{const o=node('option',g+' · '+letterNames[j]);o.value=g;select.append(o)});
  const first=[...wordText].find(g=>alphabet.includes(g));select.value=first||'ب';area.append(select);
  const buttons=node('div','','roots');parent.append(buttons);
  function paint(){
    buttons.replaceChildren();const g=select.value;
    btn(buttons,g,()=>say(letterNames[alphabet.indexOf(g)]),true).setAttribute('aria-label','Название буквы '+g);
    for(const [mark,label] of [['َ','Фатха'],['ِ','Касра'],['ُ','Дамма'],['ْ','Сукун'],['ّ','Шадда'],['ً','Фатхатан'],['ٍ','Касратан'],['ٌ','Дамматан']]){
      // Sukūn and shadda alone have no independent vowel; provide a contextual
      // syllable for them rather than presenting an invented standalone sound.
      const display=g+mark;
      const b=btn(buttons,display,()=>say(mark==='ْ'?'أَ'+display:mark==='ّ'?'أَ'+display+'َ':display),true);
      b.setAttribute('aria-label',label+' '+g+(mark==='ْ'||mark==='ّ'?' · в слоге':''));
      b.style.color=phonoPalette[mark]?.[document.documentElement.classList.contains('day')?0:1]||'currentColor';
    }
  }
  select.onchange=paint;paint();
  parent.append(node('p','Сукун и шадда звучат в учебном слоге. Синтетический голос не является эталоном таджвида.'));
}
