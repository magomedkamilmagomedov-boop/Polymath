'use strict';
/* Lesson meanings adapted from Alpha LEX-001–005. They are teaching glosses, not a published translation. */
const silanHome='https://silan-cinema-core.gratefulsole10.chatgpt.site/';
const canonical='https://magomedkamilmagomedov-boop.github.io/Polymath/silan-learning/';
const assetRoot=typeof document==='undefined'?canonical:new URL('./',document.currentScript?.src||canonical).href;
const asset=file=>new URL(file,assetRoot).href;
const chapters={1:{title:'Аль-Фатиха',file:'al-fatihah.uthmani.txt',verses:7}};
const lessons=[
 {id:'LEX-001',ref:[1,1,0],gloss:'Во имя',easy:'Первая фраза суры начинается со слов «во имя». Дальше сказано, чьё имя.',hint:'Это начало выражения «во имя Аллаха». Здесь спрашиваем только значение первого слова.',options:['Во имя','Хвала','Путь'],morph:'Предлог بِ («с / во») соединяется с существительным اسْم («имя»). После предлога имя стоит в родительном падеже.', related:[96,1]},
 {id:'LEX-002',ref:[1,1,1],gloss:'Аллах',easy:'Имя Аллаха идёт сразу после слов «во имя».',hint:'В выражении «во имя Аллаха» это второе слово, а не определение.',options:['Всемилостивый','Аллах','Милосердный'],morph:'В этом аяте слово стоит в родительном падеже как вторая часть сочетания «имя Аллаха».', related:[112,1]},
 {id:'LEX-003',ref:[1,3,0],gloss:'Всемилостивый',easy:'Так передано первое из двух соседних обращений, связанных с милостью.',hint:'В карточках Альфы первое из двух слов 1:3 передано как «Всемилостивый», второе — как «Милосердный».',options:['Хвала','Милосердный','Всемилостивый'],morph:'Связано с корнем ر ح م. Форма на модели فَعْلَان; в данном месте окончание -i. Морфологическая модель сама по себе не исчерпывает толкование.',related:[1,1],compare:'ٱلرَّحِيمِ'},
 {id:'LEX-004',ref:[1,3,1],gloss:'Милосердный',easy:'Так передано второе из двух соседних обращений, связанных с милостью.',hint:'В карточках Альфы «Милосердный» — второе слово в 1:3, после «Всемилостивый».',options:['Милосердный','Всемилостивый','Аллах'],morph:'Связано с тем же корнем ر ح م, но имеет модель فَعِيل. Здесь также слышно окончание -i при чтении без остановки.',related:[1,1],compare:'ٱلرَّحْمَٰنِ'},
 {id:'LEX-005',ref:[1,2,0],gloss:'Хвала',easy:'Так начинается второй аят: «Хвала Аллаху».',hint:'Это не имя и не описание милости. Так начинают выражение хвалы.',options:['Во имя','Хвала','Милосердный'],morph:'Определённый артикль ٱلْ + существительное حَمْد. Здесь окончание -u указывает на именительный падеж.',related:[18,1]}
];
const colors={'ب':'#5689CF','س':'#269C91','م':'#9566C5','ا':'#648ACB','ٱ':'#648ACB','أ':'#648ACB','ل':'#a58736','ر':'#ce687c','ح':'#31899a','ن':'#568442','ي':'#a35c89','د':'#b77142','ه':'#61838b'};
const names={'ب':'بَاء','س':'سِين','م':'مِيم','ا':'أَلِف','ٱ':'أَلِف','ل':'لَام','ر':'رَاء','ح':'حَاء','ن':'نُون','ي':'يَاء','د':'دَال','ه':'هَاء'};
const normalize=s=>s.normalize('NFKC').replace(/[\p{M}\u0640]/gu,'').replace(/[ٱأإآ]/g,'ا').trim();
const graphemes=s=>s.match(/\P{M}\p{M}*/gu)||[];
function transition(state,event,correct){
 if(event==='start')return 'quiz';
 if(event==='answer'&&state==='quiz')return correct?'recall':'repair';
 if(event==='retry'&&state==='repair')return 'quiz';
 if(event==='reveal'&&state==='recall')return 'done';
 return state;
}
if(typeof module!=='undefined')module.exports={lessons,colors,normalize,graphemes,transition};
if(typeof document!=='undefined')init();
function init(){
 const $=id=>document.getElementById(id);
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('silan.quran.'+k))??f}catch{return f}};
 const save=(k,v)=>{try{localStorage.setItem('silan.quran.'+k,JSON.stringify(v))}catch{}};
 const qp=new URLSearchParams(location.search),standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const tv=qp.get('tv')==='1'||qp.get('tv')!=='0'&&/(?:GoogleTV|Android TV|Smart[ -]?TV|TV[ -]?Bro)/i.test(navigator.userAgent);
 if(tv){document.documentElement.dataset.tv='true';$('back').href=silanHome+'?tv=1';}
 let state='intro',mode='understand',record=null,book={},themed=read('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 const raw=read('progress',{}),known=raw&&Array.isArray(raw.known)?raw.known.filter(x=>lessons.some(l=>l.id===x)):[];
 let i=Number.isInteger(raw?.i)?Math.max(0,Math.min(lessons.length-1,raw.i)):0,attempt=0,review=false;
 const theme=()=>{document.documentElement.dataset.theme=themed;$('theme').textContent=themed==='dark'?'День':'Ночь';document.querySelector('meta[name=theme-color]').content=themed==='dark'?'#101e18':'#edf2e8';};
 theme();$('theme').onclick=()=>{themed=themed==='dark'?'light':'dark';save('theme',themed);theme()};
 const setMedia=s=>$('media').textContent=s;
 const persist=()=>save('progress',{i,known});
 const set=(id,txt)=>$(id).textContent=txt;
 const node=(type,txt)=>{const a=document.createElement(type);a.textContent=txt;return a;};
 const link=(title,url)=>{const a=node('a',title);a.href=url;return a;};
 const action=(parent,title,fn,primary=false)=>{const b=node('button',title);b.type='button';b.onclick=fn;if(primary)b.classList.add('primary');parent.append(b);return b;};
 const tip=(parent,label,content)=>{const p=node('p','');p.append(node('strong',label+' · '),content);parent.append(p);return p;};
 const getWord=l=>book[l.ref[0]]?.[l.ref[1]-1]?.split(' ')[l.ref[2]]||'';
 const clipBase=new URL('silan-learning/',silanHome).href;
 const nameOrder=Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهوي');
 const media=new Audio();media.preload='none';
 let audioKey=0;
 const stopPlayback=()=>{audioKey++;media.onplaying=media.onended=media.onerror=null;media.pause();try{window.speechSynthesis?.cancel();}catch{}};
 function recording(url,label){
  stop();
  if(navigator.audioSession)try{navigator.audioSession.type='playback';}catch{}
  const token=audioKey;
  function failed(){if(token===audioKey)setMedia('Запись не запустилась. Нажми ещё раз.');}
  media.onplaying=()=>{if(token===audioKey)setMedia(label);};
  media.onended=()=>{if(token===audioKey)setMedia(label+' · конец');};
  media.onerror=failed;
  try{if(media.getAttribute('src')===url&&!media.error){media.currentTime=0;}else media.src=url;setMedia('Загружаю запись…');media.play()?.catch(failed);}catch{failed();}
 }
 function recordedWord([s,a,w]){
  const key=[s,a,w+1].map(n=>String(n).padStart(3,'0')).join('_');
  recording(clipBase+'word-audio/'+key+'.mp3','Слово · запись QuranHive');
 }
 function recordedLetter(ch){
  const n=nameOrder.indexOf(ch==='ٱ'?'ا':ch);if(n<0)return false;
  const path=n<2?'letter-audio/'+['alif','ba'][n]+'.mp3':'compare/beta-letter-names/'+String(n+1).padStart(2,'0')+'.mp3';
  recording(clipBase+path,n<2?'Название буквы · запись':'Название буквы · учебный синтез, не таджвид');return true;
 }
 window.SILANLessonClips={word:recordedWord,letter:recordedLetter,ayah:n=>{if(Number.isInteger(n)&&n>=1&&n<=7)recording('https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+n+'.mp3','Аят '+n+' · Мишари Рашид аль-Афаси');}};
 const stop=()=>{if(record){const r=record;record=null;try{r.abort()}catch{}$('mic').setAttribute('aria-pressed','false')}stopPlayback()};
 function say(text){
  stop();
  try{
   const engine=window.speechSynthesis;
   if(!engine){setMedia('Этот браузер не озвучивает текст.');return;}
   const voices=engine.getVoices(),voice=voices.find(v=>/^ar([-_]|$)/i.test(v.lang)&&v.localService)||voices.find(v=>/^ar([-_]|$)/i.test(v.lang));
   if(!voice&&voices.length){setMedia('Арабский голос недоступен. Проверь голоса устройства.');return;}
   const u=new SpeechSynthesisUtterance(text);u.lang=voice?.lang||'ar-SA';u.rate=.8;if(voice)u.voice=voice;
   u.onstart=()=>setMedia('Системное произношение · не чтение с таджвидом.');
   u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))setMedia('Арабский звук недоступен в этом браузере.');};
   engine.speak(u);
  }catch{setMedia('Арабский звук недоступен в этом браузере.');}
 }
 $('mic').onclick=()=>{
  if(record){stop();setMedia('Микрофон выключен.');return;}
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R){setMedia('Распознавание здесь недоступно. Урок можно пройти без микрофона.');return;}
  if(!getWord(lessons[i]))return;
  try{
   stopPlayback();if(navigator.audioSession)try{navigator.audioSession.type='play-and-record'}catch{}
   const r=record=new R(),word=getWord(lessons[i]);r.lang='ar-SA';r.continuous=false;r.interimResults=false;
   setMedia('Подключаю микрофон…');
   r.onstart=()=>{if(record!==r)return;$('mic').setAttribute('aria-pressed','true');setMedia('Слушаю. Произнеси слово.');};
   r.onresult=e=>{if(record!==r)return;const t=e.results[0][0].transcript;setMedia(normalize(t)===normalize(word)?'Слово распознано. Это не оценка произношения.':'Распознано: '+t+'. Можно повторить.');};
   r.onerror=e=>{if(record!==r)return;setMedia(({ 'not-allowed':'Разреши доступ к микрофону в браузере.', 'audio-capture':'Микрофон недоступен.', 'no-speech':'Речь не услышана. Можно повторить.',network:'Служба распознавания недоступна.'})[e.error]||'Распознавание не удалось.');};
   r.onend=()=>{if(record!==r)return;record=null;$('mic').setAttribute('aria-pressed','false');if(/^(Слушаю|Подключаю)/.test($('media').textContent))setMedia('Сеанс завершён. Можно повторить.');};r.start();
  }catch{record=null;$('mic').setAttribute('aria-pressed','false');setMedia('Микрофон недоступен.');}
 };
 const full=$('full');full.hidden=standalone();
 full.onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return}if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();return}}catch{}setMedia('На iPhone открой SILAN с экрана «Домой» и нажми зелёную сферу для режима без панели Safari.');};
 document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Выйти из полного экрана':'На весь экран');
 const change=(n,recall=false)=>{stop();setMedia('');i=n;state=recall?'recall':'intro';mode='understand';attempt=0;review=recall;$('drawer').hidden=true;persist();render(true)};
 const move=delta=>{const n=i+delta;if(n>=0&&n<lessons.length)change(n)};
 $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
 function drawer(){
  const m=$('drawer');if(!m.hidden){m.hidden=true;return}
  m.replaceChildren();
  lessons.forEach((l,n)=>action(m,l.id+(known.includes(l.id)?' ✓':''),()=>change(n)));
  action(m,'Повторить без подсказки',()=>change(0,true));
  m.hidden=false;m.querySelector('button').focus();
 }
 $('list').onclick=drawer;
 for(const id of ['understand','links','science'])$(id).onclick=()=>{mode=id;render(true)};
 function details(l){
  const d=$('detail');d.replaceChildren();
  if(mode==='links'){
   const [s,a]=l.ref;
   tip(d,'Оригинал · '+s+':'+a,'');const ar=node('bdi',book[s]?.[a-1]||'');ar.className='ayah';ar.lang='ar';ar.dir='rtl';d.append(ar);action(d,'Послушать аят',()=>window.SILANLessonClips.ayah(a));
   if(l.compare){const x=tip(d,'Сопоставление · 1:3','');const w=node('bdi',l.compare);w.lang='ar';w.dir='rtl';x.append(w);}
   const p=tip(d,'Связанный аят','');p.append(link(l.related.join(':'),'https://quran.com/'+l.related.join('/')));
   const ch=chapters[s];const o=tip(d,'Полный арабский текст','');o.append(link(ch.title+' · '+ch.verses+' аятов',asset(ch.file)));
   tip(d,'Учебное значение',l.gloss+'; это пояснение слова, не перевод аята.');
  }else if(mode==='science'){
   const [s,a,w]=l.ref;
   tip(d,'Морфология',l.morph);
   const p=tip(d,'Корпус','');p.append(link('Разбор слова', 'https://corpus.quran.com/wordmorphology.jsp?location=('+s+':'+a+':'+(w+1)+')'));
   const g=tip(d,'Тафсир · отдельный источник','');g.append(link('Толкования аята (Quran.com)','https://quran.com/'+s+'/'+a+'/tafsirs'));
   tip(d,'Граница проверки','Выбор ответа проверяет узнавание значения. Микрофон не оценивает таджвид. Исследовательские гипотезы в этот урок не включены.');
   const v=tip(d,'Оригинал текста','');v.append(link('© Tanzil Project, CC BY 3.0','https://tanzil.net/docs/text_license'));
   tip(d,'Разработка','POLYMAT · DAKI-α. Единая учебная редакция.');
   tip(d,'Приватность','Прогресс хранится на этом устройстве. SILAN не сохраняет записи микрофона; браузер может использовать свою службу распознавания.');
  }
 }
 function render(focus){
  const l=lessons[i],w=getWord(l);if(!w)return;
  const title=chapters[l.ref[0]].title;set('counter',(i+1)+' / '+lessons.length+' · '+title);
  set('ref',l.id+' · Коран '+l.ref.slice(0,2).join(':'));
  set('heading',mode==='understand'?title:mode==='links'?'Связи':'Наука');
  for(const id of ['understand','links','science'])$(id).setAttribute('aria-pressed',String(mode===id));
  const word=$('word'),letters=$('letters');word.replaceChildren();letters.replaceChildren();
  graphemes(w).forEach(g=>{const ch=[...g][0],color=colors[ch]||'currentColor',span=node('span',g);span.className='glyph';span.style.setProperty('--glyph',color);word.append(span);if(names[ch]){const b=action(letters,ch,()=>{if(!recordedLetter(ch))say(names[ch]);});b.classList.add('glyph');b.style.setProperty('--glyph',color);b.setAttribute('aria-label','Озвучить название буквы '+ch);}});
  word.onclick=()=>recordedWord(l.ref);
  const a=$('actions'),q=$('quiz'),e=$('explain'),opts=$('answers');a.replaceChildren();opts.replaceChildren();details(l);set('response','');
  $('prev').disabled=i===0;$('next').disabled=i===lessons.length-1;
  $('wordArea').hidden=mode!=='understand';q.hidden=mode!=='understand'||state!=='quiz';e.hidden=mode==='understand'&&state==='quiz';
  set('meaning','');set('bodyText','');
  if(mode==='understand'){
   if(state==='intro'){set('meaning',l.gloss);set('bodyText',l.easy);action(a,'Проверить себя',()=>{state=transition(state,'start');render(true)},true);}
   if(state==='quiz'){
    set('ask',attempt?'Какое значение подходит теперь?':'Что означает это слово?');
    const order=attempt?l.options.filter(x=>x!==l.gloss).slice(0,1).concat(l.gloss): (known.includes(l.id)?[...l.options].reverse():l.options);
    order.forEach(x=>action(opts,x,()=>{const good=x===l.gloss;if(!good)attempt++;state=transition(state,'answer',good);render(true);}));
   }
   if(state==='repair'){set('meaning',l.gloss);set('bodyText',l.hint);set('response','Посмотри на подсказку и попробуй снова.');action(a,'Повторить вопрос',()=>{state=transition(state,'retry');render(true)},true);}
   if(state==='recall'){set('bodyText','Вспомни значение без подсказки, затем сравни.');set('response',review?'Повторение без вариантов.':'Верно. Теперь закрепи без вариантов.');action(a,'Сверить с ответом',()=>{state=transition(state,'reveal');if(!review&&!known.includes(l.id)){known.push(l.id);persist()}render(true)},true);if(i<lessons.length-1&&!review)action(a,'Следующее слово',()=>move(1));}
   if(state==='done'){set('meaning',l.gloss);set('bodyText',l.easy);set('response',review?'Сравни со своим ответом.':'Карточка закреплена на этом устройстве.');action(a,i<lessons.length-1?'Следующее слово':'Повторить без подсказки',()=>i<lessons.length-1?change(i+1,review):change(0,true),true);if(i===lessons.length-1)action(a,'К карточкам',drawer);}
  }
  if(focus)(q.hidden?(a.querySelector('button')||$(mode)):opts.querySelector('button'))?.focus({preventScroll:true});
 }
 window.addEventListener('pagehide',stop);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('drawer').hidden){$('drawer').hidden=true;$('list').focus();}else if(mode!=='understand'){$('understand').click();}else if(record){$('mic').click();}return;}
  if(!tv||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  const items=[...document.querySelectorAll('button:not(:disabled),a[href]')].filter(el=>el.getClientRects().length);
  const cur=document.activeElement,idx=items.indexOf(cur);if(idx<0){items[0]?.focus();e.preventDefault();return}
  const r=cur.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  const horizontal=/Left|Right/.test(e.key),sign=/Right|Down/.test(e.key)?1:-1;
  const best=items.filter(el=>el!==cur).map(el=>{const b=el.getBoundingClientRect(),dx=b.x+b.width/2-x,dy=b.y+b.height/2-y;const primary=(horizontal?dx:dy)*sign;return {el,primary,score:primary+Math.abs(horizontal?dy:dx)*3};}).filter(o=>o.primary>4).sort((a,b)=>a.score-b.score)[0];
  e.preventDefault();(best?.el||items[(idx+sign+items.length)%items.length])?.focus();
 });
 Promise.all(Object.entries(chapters).map(async([number,ch])=>{
   const r=await fetch(asset(ch.file),{cache:'no-cache'});if(!r.ok)throw Error();
   const verses=(await r.text()).trim().split(/\r?\n/);if(verses.length!==ch.verses)throw Error();book[number]=verses;
 })).then(()=>{
   if(lessons.some(l=>!getWord(l)))throw Error();
   render(false);if(tv)$('word').focus({preventScroll:true});
 }).catch(()=>{set('bodyText','Текст не загрузился. Обнови страницу.');});
}
