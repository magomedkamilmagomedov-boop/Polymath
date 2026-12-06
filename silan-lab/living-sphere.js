"use strict";
(function(){
const $=id=>document.getElementById(id),canvas=$("universe"),core=$("core"),actions=$("actions"),sound=$("sound"),whisper=$("whisper"),notice=$("notice"),stage=$("stage");
const ctx=canvas.getContext("2d",{alpha:false}),reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const period=60/64;
let awake=false,wantsAudio=true,epoch=0,angle=.25,energy=0,w=0,h=0,last=0,raf=0,ac=null,master=null,ambient=[],timer=0,nextBeat=0,generation=0;
let seed=1977;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const stars=Array.from({length:165},()=>({x:rand(),y:rand(),r:.35+rand()*1.25,phase:rand()*6.28,light:.15+rand()*.65}));
const count=reduced?140:360,points=Array.from({length:count},(_,i)=>{const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=i*2.39996323;return {x:r*Math.cos(a),y,z:r*Math.sin(a),phase:rand()*6.28}});
const edges=[];for(let i=0;i<points.length;i++){let p=points[i],near=[];for(let j=i+1;j<points.length;j++){let q=points[j],d=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;if(d<.085)near.push({j,d})}near.sort((a,b)=>a.d-b.d);for(let n of near.slice(0,4))edges.push([i,n.j])}
function resize(){const d=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1500000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));if(ctx)ctx.setTransform(d,0,0,d,0,0)}
function glow(x,y,r,stops){const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));for(const s of stops)g.addColorStop(s[0],s[1]);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function beatAt(seconds){const p=((seconds%period)+period)%period;return Math.exp(-Math.pow((p-.055)/.044,2))+.55*Math.exp(-Math.pow((p-.23)/.055,2))}
function paint(ms){if(!ctx||document.hidden||!w||!h)return;const dt=last?Math.min(.066,(ms-last)/1000):.033;last=ms;const sec=ms/1000;energy+=(Number(awake)-energy)*Math.min(1,dt*4);const elapsed=Math.max(0,(ms-epoch)/1000),pulse=awake?beatAt(elapsed):0;
if(!reduced)angle+=dt*(.08+energy*.14);const x=w*.5,y=h*.45,R=Math.min(w*.34,h*.245,195)*(1+(reduced?0:.013*Math.sin(sec*1.9)+energy*pulse*.028));
ctx.globalCompositeOperation="source-over";ctx.fillStyle="#02040c";ctx.fillRect(0,0,w,h);
glow(x,y,R*2.15,[[0,"rgba(17,52,80,.8)"],[.4,"rgba(16,25,53,.54)"],[.72,"rgba(27,12,53,.19)"],[1,"rgba(2,4,12,0)"]]);
for(const s of stars){ctx.fillStyle="rgba(174,217,255,"+(s.light*(.65+.35*Math.sin(sec*.5+s.phase)))+")";ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill()}
ctx.globalCompositeOperation="lighter";
glow(x,y,R*1.45,[[0,"rgba(23,112,150,"+(.12+energy*.17)+")"],[.64,"rgba(40,100,180,.08)"],[.88,"rgba(78,39,180,.04)"],[1,"rgba(0,0,0,0)"]]);
const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(.29),st=Math.sin(.29),project=points.map(p=>{const X=p.x*ca-p.z*sa,Z=p.x*sa+p.z*ca,Y=p.y*ct-Z*st,z=p.y*st+Z*ct,scale=3.8/(3.8-z);return{x:x+X*R*scale,y:y+Y*R*scale,z}});
ctx.lineWidth=.55;for(const [i,j] of edges){const a=project[i],b=project[j];ctx.strokeStyle="rgba(75,193,241,"+(.065+(.1+energy*.12)*(a.z+b.z+2)/4)+")";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
for(let i=0;i<project.length;i++){const p=project[i],front=(p.z+1)/2;ctx.fillStyle="rgba(153,232,255,"+(.18+front*.48+energy*.12)+")";ctx.beginPath();ctx.arc(p.x,p.y,.55+front*.85+energy*.3,0,Math.PI*2);ctx.fill()}
for(let i=0;i<3;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/3+angle*.17);ctx.strokeStyle="rgba(98,201,255,"+(.07+energy*.14)+")";ctx.lineWidth=.85;ctx.beginPath();ctx.ellipse(0,0,R*1.10,R*.48,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
if(awake&&!reduced){for(let i=0;i<2;i++){let phase=(elapsed/period+i*.49)%1,rr=R*(.75+phase*.85);ctx.strokeStyle="rgba(99,225,255,"+(.19*energy*(1-phase)**2)+")";ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.stroke()}}
glow(x,y,R*(.61+energy*pulse*.07),[[0,"rgba(235,255,255,"+(.88+energy*.12)+")"],[.07,"rgba(195,255,255,.92)"],[.18,"rgba(62,222,247,.7)"],[.42,"rgba(30,119,216,.25)"],[1,"rgba(0,0,0,0)"]]);
ctx.globalCompositeOperation="source-over";
}
function frame(ms){raf=0;if(document.hidden)return;if(!last||ms-last>=30)paint(ms);raf=requestAnimationFrame(frame)}
function runVisual(){if(ctx&&!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function note(freq,when,peak,duration,end){if(!ac||!master)return;const o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.setValueAtTime(freq,when);o.frequency.exponentialRampToValueAtTime(end,when+duration);g.gain.setValueAtTime(.0001,when);g.gain.linearRampToValueAtTime(peak,when+.018);g.gain.exponentialRampToValueAtTime(.0001,when+duration);o.connect(g);g.connect(master);o.start(when);o.stop(when+duration+.01)}
function schedule(){if(!ac||ac.state!=="running"||!awake||!wantsAudio||document.hidden)return;let now=ac.currentTime;if(nextBeat<now-.1)nextBeat=now+.04;while(nextBeat<now+.18){note(88,nextBeat,.26,.17,46);note(106,nextBeat+.175,.15,.13,55);nextBeat+=period}}
function stopAudio(){generation++;if(timer){clearInterval(timer);timer=0}for(const o of ambient){try{o.stop()}catch{}}ambient=[];if(master){try{master.gain.cancelScheduledValues(ac.currentTime);master.gain.setValueAtTime(0,ac.currentTime);master.disconnect()}catch{}master=null}if(ac&&ac.state==="running")ac.suspend().catch(()=>{});}
async function startAudio(){if(!awake||!wantsAudio||document.hidden)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC){sound.textContent="Без звука";sound.setAttribute("aria-pressed","false");return}const token=++generation;try{if(!ac||ac.state==="closed")ac=new AC();await ac.resume();if(token!==generation||!awake||!wantsAudio||document.hidden)return;if(ac.state!=="running")throw Error("audio");master=ac.createGain();master.gain.value=.18;master.connect(ac.destination);for(const [f,v] of [[73.416,.027],[110,.012],[146.832,.008],[220,.003]]){const o=ac.createOscillator(),g=ac.createGain();o.type="sine";o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(master);o.start();ambient.push(o)}const elapsed=Math.max(0,(performance.now()-epoch)/1000);nextBeat=ac.currentTime+(period-elapsed%period)%period;schedule();timer=setInterval(schedule,80);sound.textContent="Звук · вкл";sound.setAttribute("aria-pressed","true")}catch{if(token===generation){stopAudio();wantsAudio=false;sound.textContent="Включить звук";sound.setAttribute("aria-pressed","false")}}}
function sleep(){awake=false;stopAudio();core.setAttribute("aria-pressed","false");core.setAttribute("aria-label","Пробудить сферу");actions.hidden=true;whisper.textContent="Прикоснись"}
function wake(){awake=true;epoch=performance.now();core.setAttribute("aria-pressed","true");core.setAttribute("aria-label","Усыпить сферу");actions.hidden=false;whisper.textContent="";sound.textContent=wantsAudio?"Звук · вкл":"Включить звук";sound.setAttribute("aria-pressed",String(wantsAudio));if(wantsAudio)void startAudio()}
core.addEventListener("click",()=>awake?sleep():wake());
sound.addEventListener("click",()=>{if(wantsAudio){wantsAudio=false;stopAudio();sound.textContent="Включить звук";sound.setAttribute("aria-pressed","false")}else{wantsAudio=true;void startAudio()}});
document.addEventListener("visibilitychange",()=>{if(document.hidden){sleep();if(raf)cancelAnimationFrame(raf);raf=0;last=0}else{resize();runVisual()}});
window.addEventListener("pagehide",sleep);window.addEventListener("resize",()=>{resize();runVisual()});
if(ctx){resize();paint(performance.now());stage.classList.add("rendered");runVisual()}else{notice.hidden=false;notice.textContent="Графический режим недоступен. Коснись ядра, чтобы открыть SILAN."}
})();