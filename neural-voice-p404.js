"use strict";
// POLYMAT P40.4: local VITS/Piper inference. External dependencies are pinned;
// ONNX Runtime Web 1.17.3 (MIT), piper phonemizer WASM/eSpeak NG (upstream licensing).
// Voice model: rhasspy/piper-voices dmitri medium, pinned published revision.
// Text is processed in this worker; no text is sent in asset requests.
const PH="https://cdn.jsdelivr.net/gh/piper-tts/piper-tts.github.io@533f940c86e353b5504d34d62ab5107894271d3b/vendor/phonemize/";
const ORT="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/";
const MODEL="https://huggingface.co/rhasspy/piper-voices/resolve/664c651454f055ed34bd83f09e024ffbc0da09ac/ru/ru_RU/dmitri/medium/ru_RU-dmitri-medium.onnx";
let engine=null, busy=false, stage="init";
async function get(url,kind){const r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error("HTTP "+r.status+" · "+kind);if(kind==="config")return r.json();if(!r.body)return r.arrayBuffer();const reader=r.body.getReader(),chunks=[];let n=0,last=0;while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>100000000){await reader.cancel();throw Error("model size limit")}chunks.push(value);if(n-last>=2097152){last=n;postMessage({type:"stage",text:"Dmitri · загружено "+Math.round(n/1048576)+" МиБ весов"});}}let b=new Uint8Array(n),off=0;for(const c of chunks){b.set(c,off);off+=c.length}return b.buffer}
async function init(){
 if(engine)return engine;
 stage="runtime";postMessage({type:"stage",text:"Загружаю нейросетевой движок WASM…"});
 importScripts(ORT+"ort.wasm.min.js");stage="phonemizer-script";importScripts(PH+"piper_phonemize.js");
 ort.env.wasm.wasmPaths=ORT;ort.env.wasm.numThreads=1;
 stage="phonemizer";postMessage({type:"stage",text:"Загружаю русскую фонетику…"});
 let lines=[];const ph=await createPiperPhonemize({locateFile:f=>PH+f,print:x=>lines.push(x),printErr:()=>{}});
 stage="model";postMessage({type:"stage",text:"Загружаю мужской голос Dmitri (~63 МБ)…"});
 const [buf,cfg]=await Promise.all([get(MODEL,"model"),get(MODEL+".json","config")]);
 stage="model-check";if(buf.byteLength<1000000||cfg.espeak?.voice!=="ru"||cfg.num_speakers!==1)throw Error("invalid Russian single-speaker model");stage="onnx-session";postMessage({type:"stage",text:"Веса получены · создаю нейросетевую сессию…"});const session=await ort.InferenceSession.create(buf,{executionProviders:["wasm"]});
 engine={cfg,session,phonemize(text){lines=[];const rc=ph.callMain(["--espeak_data","/espeak-ng-data","--language",cfg.espeak?.voice||"ru","--input",JSON.stringify([{text}])]);if(rc!==0)throw Error("phonemizer "+rc);const ids=lines.flatMap(x=>JSON.parse(x).phoneme_ids||[]);if(!ids.length)throw Error("empty phonemes");return ids}};
 return engine;
}
self.onmessage=async({data:d})=>{
 if(!d||d.type!=="speak"||busy)return;busy=true;
 try{const text=String(d.text||"").trim();if(!text||text.length>250)throw Error("text length");
 const e=await init();stage="inference";postMessage({type:"stage",text:"Dmitri · нейросеть формирует русскую речь…"});const ids=e.phonemize(text),eos=e.cfg.phoneme_id_map?.["$"]?.[0]??2;
 const segments=[];let current=[];for(const id of ids){current.push(id);if(id===eos){segments.push(current);current=[]}}if(current.length)segments.push(current);
 const rate=e.cfg.audio?.sample_rate||22050,inf=e.cfg.inference||{},chunks=[];
 for(const a of segments){if(a.length>3000)throw Error("phoneme limit");const feeds={input:new ort.Tensor("int64",BigInt64Array.from(a.map(BigInt)),[1,a.length]),input_lengths:new ort.Tensor("int64",BigInt64Array.from([BigInt(a.length)]),[1]),scales:new ort.Tensor("float32",Float32Array.from([inf.noise_scale??.667,1.08,inf.noise_w??.8]),[3])};const out=await e.session.run(feeds);if(!out.output?.data?.length)throw Error("empty audio");chunks.push(Float32Array.from(out.output.data),new Float32Array(Math.round(rate*.13)))}
 const count=chunks.reduce((n,x)=>n+x.length,0);if(!count||count>rate*120)throw Error("audio length");const pcm=new Float32Array(count);let off=0;for(const c of chunks){pcm.set(c,off);off+=c.length}
 let peak=0;for(const x of pcm){if(!Number.isFinite(x))throw Error("invalid PCM");peak=Math.max(peak,Math.abs(x))}if(peak<.0001)throw Error("silent PCM");postMessage({type:"audio",id:d.id,rate,pcm},[pcm.buffer]);
 }catch(e){postMessage({type:"error",id:d.id,stage,message:String(e.message||e).slice(0,250)})}finally{busy=false}
};
