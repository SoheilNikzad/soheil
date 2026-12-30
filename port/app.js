const [fa,en,langs,mic,pick,audio,state,info,out,copy,clear]=['fa','en','langs','mic','pick','audio','state','info','out','copy','clear'].map(id=>document.getElementById(id))
const root='https://dkaraush.github.io/tinyasr/', pending=new Map(), worker=new Worker('worker.js')
let lang='fa',file,busy=false,rec,cacheOK=true,started=false
const say=s=>state.textContent=s
async function bytes(path){
 const url=root+path
 let c,r
 try{c=await caches.open('soheil-port-assets-v1');r=await c.match(url)}catch{cacheOK=false}
 if(!r){
  r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error(path+' '+r.status)
  try{await c.put(url,r.clone())}catch{cacheOK=false}
 }
 const b=await r.arrayBuffer()
 return new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b
}
let resolveBoot,rejectBoot
const boot=new Promise((ok,no)=>{resolveBoot=ok;rejectBoot=no})
Promise.all([bytes('web/tinyasr.wasm'),bytes('models/silero_vad.onnx.gz')]).then(([wasm,vad])=>worker.postMessage({type:'init',threads:1,wasm,vad},[wasm,vad])).catch(rejectBoot)
function load(name){
 if(!pending.has(name))pending.set(name,new Promise((ok,no)=>{
  Promise.all([bytes('models/'+name+'.gz'),boot]).then(([buf])=>{
   waiting.set(name,{ok,no});worker.postMessage({type:'model',file:name,buf},[buf])
  }).catch(no)
 }))
 return pending.get(name)
}
const waiting=new Map()
function lock(value){
 busy=value
 for(const el of [fa,en,langs,pick,mic])el.disabled=value
}
function fail(e){lock(false);say('خطا · '+e)}
worker.onerror=e=>{rejectBoot(Error(e.message));fail(e.message)}
worker.onmessage=({data:m})=>{
 if(m.type==='ready')resolveBoot()
 if(m.type==='loaded'){waiting.get(m.file).ok();waiting.delete(m.file)}
 if(m.type==='error'){
  rejectBoot(Error(m.text))
  for(const item of waiting.values())item.no(Error(m.text))
  waiting.clear();fail(m.text)
 }
 if(m.type==='events')for(const item of m.ev)if(item.type==='commit'){
  const s=item.words.map((w,i)=>(i&&!w.join?' ':'')+w.text).join('')
  if(s){out.value+=(out.value?(started?' ':'\n'):'')+s;started=true;out.scrollTop=out.scrollHeight}
 }
 if(m.type==='progress')say('تبدیل · '+Math.round(m.done*100)+'٪')
 if(m.type==='filedone'){lock(false);say(started?'آماده':'گفتاری تشخیص داده نشد')}
}
for(const m of MODELS)for(const l of m.langs)if(!['fa','en'].includes(l))langs.add(new Option(l+' · '+m.name,l))
async function choose(l){
 if(!l||busy)return
 lang=l;file=MODELS.find(m=>m.langs.includes(l)).file
 fa.setAttribute('aria-pressed',l==='fa');en.setAttribute('aria-pressed',l==='en')
 langs.value=['fa','en'].includes(l)?'':l
 out.dir=/^(fa|ar|he|ur|ku-Arab)/.test(l)?'rtl':'ltr'
 mic.disabled=pick.disabled=true;say('در حال آماده‌سازی · '+l)
 try{await load(file);if(lang===l){mic.disabled=pick.disabled=false;say('آماده')}}catch(e){pending.delete(MODELS.find(m=>m.langs.includes(l)).file);if(lang===l)fail(e)}
}
fa.onclick=()=>choose('fa');en.onclick=()=>choose('en');langs.onchange=()=>choose(langs.value)
choose('fa')
Promise.all([load('fa.tzf'),load('en-ru-uk.tzf'),navigator.serviceWorker?.register('./sw.js',{scope:'/port/'}).then(()=>navigator.serviceWorker.ready)]).then(([, ,sw])=>info.textContent=cacheOK&&sw?'فارسی و انگلیسی برای استفادهٔ آفلاین ذخیره شدند':'ذخیرهٔ آفلاین کامل نشد').catch(()=>info.textContent='دریافت اولیه کامل نشد · صفحه را دوباره باز کنید')
async function convert(blob){
 lock(true);say('تبدیل…');started=false
 try{
  await load(file)
  const ctx=new OfflineAudioContext(1,1,16000)
  const decoded=await ctx.decodeAudioData(await blob.arrayBuffer())
  const x=new Float32Array(decoded.length)
  for(let i=0;i<decoded.numberOfChannels;i++){
   const channel=decoded.getChannelData(i)
   for(let j=0;j<x.length;j++)x[j]+=channel[j]/decoded.numberOfChannels
  }
  worker.postMessage({type:'file',file,lang,x},[x.buffer])
 }catch(e){fail(e)}
}
pick.onclick=()=>audio.click()
audio.onchange=()=>{if(audio.files.length)convert(audio.files[0]);audio.value=''}
mic.onclick=async()=>{
 if(rec){mic.disabled=true;rec.stop();return}
 lock(true);let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  rec=new MediaRecorder(stream);const parts=[]
  rec.ondataavailable=e=>parts.push(e.data)
  rec.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop())
   const blob=new Blob(parts,{type:rec.mimeType});rec=null
   mic.className='';mic.textContent='● شروع ضبط';convert(blob)
  }
  rec.start();mic.className='live';mic.disabled=false;mic.textContent='■ توقف ضبط';say('در حال ضبط…')
 }catch(e){stream?.getTracks().forEach(t=>t.stop());rec=null;fail(e)}
}
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(out.value);copy.textContent='کپی شد'}catch{out.select();copy.textContent='انتخاب شد'}
 setTimeout(()=>copy.textContent='کپی',1600)
}
clear.onclick=()=>{out.value='';out.focus()}
