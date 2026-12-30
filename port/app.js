const [fa,en,langs,mic,pick,audio,state,info,out,copy,clear]=['fa','en','langs','mic','pick','audio','state','info','out','copy','clear'].map(id=>document.getElementById(id))
const root='https://dkaraush.github.io/tinyasr/', pending=new Map(), worker=new Worker('worker.js')
let lang='fa',file,busy=false,rec,cacheOK=true,started=false
const say=s=>state.textContent=s
const help=document.querySelector('#help')
function meter(path){
 const name=path.split('/').pop().split('.')[0]
 const box=document.createElement('div'),bar=document.createElement('progress'),label=document.createElement('span')
 const title=({'fa':'فارسی','en-ru-uk':'English'})[name]||name
 box.append(label,bar);document.querySelector('#meters').append(box)
 bar.setAttribute('aria-label',title)
 const show=(msg,n,total)=>{
  label.textContent=title+' · '+msg
  if(total&&n<=total){bar.max=total;bar.value=n}else bar.removeAttribute('value')
 }
 show('در انتظار دریافت…')
 return {show,close:()=>box.remove()}
}
async function bytes(path,ui){
 const url=root+path
 let c,r
 try{c=await caches.open('soheil-port-assets-v1');r=await c.match(url)}catch{cacheOK=false}
 if(!r){
  r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error(path+' '+r.status)
  if(ui && r.body){
   const total=Number(r.headers.get('content-length')),reader=r.body.getReader(),chunks=[]
   let n=0
   for(;;){
    const {done,value}=await reader.read()
    if(done)break
    chunks.push(value);n+=value.length
    ui.show((n/1e6).toFixed(2)+' مگابایت'+(total&&n<=total?' از '+(total/1e6).toFixed(2)+' · '+Math.floor(n*100/total)+'٪':''),n,total)
   }
   r=new Response(new Blob(chunks))
  }
  ui?.show('ذخیره‌سازی…')
  try{await c.put(url,r.clone())}catch{cacheOK=false}
 }
 ui?.show('آماده‌سازی…')
 const b=await r.arrayBuffer()
 return new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b
}
let resolveBoot,rejectBoot
const boot=new Promise((ok,no)=>{resolveBoot=ok;rejectBoot=no})
Promise.all([bytes('web/tinyasr.wasm'),bytes('models/silero_vad.onnx.gz')]).then(([wasm,vad])=>worker.postMessage({type:'init',threads:1,wasm,vad},[wasm,vad])).catch(rejectBoot)
function load(name){
 if(!pending.has(name)){const ui=meter(name);pending.set(name,new Promise((ok,no)=>{
  Promise.all([bytes('models/'+name+'.gz',ui),boot]).then(([buf])=>{
   waiting.set(name,{ok,no});worker.postMessage({type:'model',file:name,buf},[buf])
  }).catch(no)
 }).finally(ui.close))}
 return pending.get(name)
}
const waiting=new Map()
function lock(value){
 busy=value
 for(const el of [fa,en,langs,pick,mic])el.disabled=value
}
function fail(e){lock(false);say('خطا · '+e)}
worker.onerror=e=>{rejectBoot(Error(e.message));fail(e.message)}
// Keep provisional recognition separate from the editable document.
const preview=document.createElement('div')
preview.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:25vh;overflow:auto;font-size:18px'
out.before(preview)
let frozen=[],draft=[]
function liveEvents(events){
 for(const e of events){
  if(e.type==='partial')draft=[...e.open,...e.tail]
  if(e.type==='commit'||e.type==='replace'){
   if(e.type==='replace')frozen=[]
   frozen.push(...e.words);draft=[]
  }
 }
 preview.textContent=[...frozen,...draft].map((w,i)=>(i&&!w.join?' ':'')+w.text).join('')
 preview.scrollTop=preview.scrollHeight
}
function finishLive(){
 const text=preview.textContent.trim()
 if(text){
  const n=out.value.length
  out.setRangeText((n?'\n':'')+text,n,n,'preserve')
  out.scrollTop=out.scrollHeight
 }
 frozen=[];draft=[];preview.textContent=''
 rec.close();rec=null;mic.className='';mic.textContent='● شروع ضبط'
 lock(false);say(text?'آماده':'گفتاری تشخیص داده نشد')
}
worker.onmessage=({data:m})=>{
 if(rec){
  if(m.type==='events'){liveEvents(m.ev);return}
  if(m.type==='stopped'){finishLive();return}
  if(m.type==='error')finishLive()
 }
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
 if(rec){rec.stop();return}
 help.textContent='';mic.textContent='● شروع ضبط'
 lock(true);let stream,ctx
 try{
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  const resume=ctx.resume()
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}})
  await resume
  await ctx.audioWorklet.addModule('./pcm.js')
  const src=ctx.createMediaStreamSource(stream)
  const node=new AudioWorkletNode(ctx,'p',{channelCount:1,channelCountMode:'explicit'})
  let stopping=false,ended=false
  function end(){
   if(ended)return
   ended=true
   stream.getTracks().forEach(t=>t.stop())
   worker.postMessage({type:'stop'})
  }
  function stop(){
   if(stopping||ended)return
   stopping=true;mic.disabled=true;say('تکمیل متن…')
   if(ctx.state==='running')node.port.postMessage('flush')
   else end()
  }
  node.port.onmessage=({data:x})=>{
   if(ended)return
   if(!x){end();return}
   worker.postMessage({type:'audio',x},[x.buffer])
  }
  node.onprocessorerror=end
  stream.getAudioTracks()[0].onended=stop
  src.connect(node);node.connect(ctx.destination)
  preview.dir=out.dir
  rec={stop,close(){
   ended=true;node.port.close();src.disconnect();node.disconnect()
   stream.getTracks().forEach(t=>t.stop());ctx.close()
  }}
  worker.postMessage({type:'start',file,lang})
  mic.className='live';mic.disabled=false;mic.textContent='■ توقف ضبط';say('در حال ضبط…')
 }catch(e){ctx?.close();stream?.getTracks().forEach(t=>t.stop());rec=null;lock(false)
  help.textContent=['NotAllowedError','SecurityError'].includes(e.name)?
   'میکروفون در دسترس نیست. در تنظیمات آیفون ← حریم خصوصی و امنیت ← میکروفون، دسترسی Chrome و سپس مجوز این سایت را در Chrome بررسی کنید.':
   'ضبط شروع نشد. دسترسی و اتصال میکروفون را بررسی کنید.'
  mic.textContent='تلاش دوباره'
 }
}
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(out.value);copy.textContent='کپی شد'}catch{out.select();copy.textContent='انتخاب شد'}
 setTimeout(()=>copy.textContent='کپی',1600)
}
clear.onclick=()=>{out.value='';out.focus()}
