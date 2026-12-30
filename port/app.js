const [fa,en,langs,mic,pick,audio,state,info,out,copy,clear]=['fa','en','langs','mic','pick','audio','state','info','out','copy','clear'].map(id=>document.getElementById(id))
const root='https://dkaraush.github.io/tinyasr/', pending=new Map(), worker=new Worker('worker.js')
let lang='fa',file,busy=false,rec,cacheOK=true,started=false
const say=s=>state.textContent=s
const help=document.querySelector('#help')
const build=document.createElement('small')
build.textContent='v6'
document.querySelector('footer').append(build)
let ui='fa'
const tr=(fa,en)=>ui==='en'?en:fa
const names={
 'uz-Latn':'Uzbek (Latin)','uz-Latin-Russian':'Uzbek (Latin with Russian)','uz-Cyrl':'Uzbek (Cyrillic)',
 ar:'Standard Arabic','ar-EG':'Egyptian Arabic','ar-Levantine':'Levantine Arabic','ar-Gulf':'Gulf Arabic','ar-IQ':'Iraqi Arabic','ar-MA':'Moroccan Arabic','ar-DZ':'Algerian Arabic','ar-TN':'Tunisian Arabic','ar-LY':'Libyan Arabic','ar-SD':'Sudanese Arabic','ar-YE':'Yemeni Arabic','ar-MR':'Mauritanian Arabic',
 'zh-Hans':'Chinese (Simplified)','zh-Hant':'Chinese (Traditional)',
 hi:'Hindi (with English)','hi-Deva':'Hindi (Devanagari only)',mr:'Marathi (with English)','mr-Deva':'Marathi (Devanagari only)',
 sr:'Serbian (Cyrillic)',sr_latn:'Serbian (Latin)','no-Bokmål':'Norwegian Bokmål','no-Nynorsk':'Norwegian Nynorsk',
 ja:'Japanese (Standard)','ja-Hira':'Japanese (Hiragana)','ja-Kana':'Japanese (Katakana)',
 'ku-Kurmanji':'Kurdish (Kurmanji)','ku-Sorani':'Kurdish (Sorani)',yue:'Cantonese'
}
const english=new Intl.DisplayNames(['en'],{type:'language'})
for(const code of new Set(MODELS.flatMap(m=>m.langs))){
 if(code==='fa'||code==='en')continue
 const option=new Option(code.toUpperCase()+' · '+(names[code]||english.of(code)),code)
 option.dir='ltr';langs.add(option)
}
let offline='loading'
function showOffline(){
 info.textContent={
 loading:tr('دریافت فارسی و انگلیسی · ۶۹ مگابایت','Downloading Persian and English · 69 MB'),
 ready:tr('فارسی و انگلیسی برای استفادهٔ آفلاین ذخیره شدند','Persian and English saved for offline use'),
 incomplete:tr('ذخیرهٔ آفلاین کامل نشد','Offline storage incomplete'),
 failed:tr('دریافت اولیه کامل نشد · صفحه را دوباره باز کنید','Download incomplete. Reload the page.')
 }[offline]
}
function localize(l){
 if(l==='en'||l==='fa')ui=l
 document.documentElement.lang=ui
 document.documentElement.dir=ui==='en'?'ltr':'rtl'
 document.title=tr('Port · گفتار به متن','Port · Speech to text')
 document.querySelector('header>span').textContent=tr('گفتار به متن روی دستگاه شما','On-device speech to text')
 langs.options[0].text=tr('زبان‌های دیگر','Other languages')
 langs.setAttribute('aria-label',langs.options[0].text)
 langs.dir=l==='fa'?'rtl':'ltr'
 mic.textContent=tr('● شروع ضبط','● Record')
 pick.textContent=tr('انتخاب فایل','Choose file')
 clear.textContent=tr('پاک کردن','Clear')
 copy.textContent=tr('کپی','Copy')
 editor.dataset.hint=tr('متن را اینجا ویرایش کنید…','Edit your transcript here…')
 editor.setAttribute('aria-label',tr('متن','Transcript'))
 help.textContent=''
 showOffline()
 document.querySelectorAll('#meters>div').forEach(box=>box.refresh())
}

function meter(path){
 const name=path.split('/').pop().split('.')[0]
 const box=document.createElement('div'),bar=document.createElement('progress'),label=document.createElement('span')
 const title=({'fa':'فارسی','en-ru-uk':'English'})[name]||name
 box.append(label,bar);document.querySelector('#meters').append(box)
 bar.setAttribute('aria-label',title)
 const show=(msg,n,total)=>{
  box.refresh=()=>{
   const heading=title==='فارسی'?tr(title,'Persian'):title
   bar.setAttribute('aria-label',heading)
   label.textContent=heading+' · '+(typeof msg==='function'?msg():msg)
  }
  box.refresh()
  if(total&&n<=total){bar.max=total;bar.value=n}else bar.removeAttribute('value')
 }
 show(()=> tr('در انتظار دریافت…',"Waiting for download\u2026"))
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
    ui.show(()=>(n/1e6).toFixed(2)+tr(' مگابایت'," MB")+(total&&n<=total?tr(' از '," of ")+(total/1e6).toFixed(2)+' · '+Math.floor(n*100/total)+tr('٪',"%"):''),n,total)
   }
   r=new Response(new Blob(chunks))
  }
  ui?.show(()=> tr('ذخیره‌سازی…',"Saving\u2026"))
  try{await c.put(url,r.clone())}catch{cacheOK=false}
 }
 ui?.show(()=> tr('آماده‌سازی…',"Preparing\u2026"))
 const b=await r.arrayBuffer()
 return new Uint8Array(b)[0]===31?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b
}
let resolveBoot,rejectBoot
const boot=new Promise((ok,no)=>{resolveBoot=ok;rejectBoot=no})
async function engine(){
 const fast=await bytes('web/tinyasr-relaxed.wasm').catch(()=>null)
 return fast&&WebAssembly.validate(fast)?fast:bytes('web/tinyasr.wasm')
}
Promise.all([engine(),bytes('models/silero_vad.onnx.gz')]).then(([wasm,vad])=>worker.postMessage({type:'init',threads:1,wasm,vad},[wasm,vad])).catch(rejectBoot)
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
function fail(e){lock(false);say(tr('عملیات انجام نشد. دوباره تلاش کنید.',"Could not complete the operation. Try again."))}
worker.onerror=e=>{rejectBoot(Error(e.message));fail(e.message)}
// Keep provisional recognition separate from the editable document.
const editor=document.createElement('div')
editor.id='out';editor.setAttribute('contenteditable','plaintext-only')
if(!editor.isContentEditable)editor.contentEditable='true'
editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true')
editor.style.cssText='box-sizing:border-box;width:100%;height:34vh;min-height:180px;margin:13px 0;padding:20px;border:1px solid #dadce0;border-radius:22px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:18px/1.9 Outfit,Vazirmatn,sans-serif;color:#111;background:white;overflow-anchor:none'
const style=document.createElement('style')
style.textContent='#out:empty:before{content:attr(data-hint);color:#757575;pointer-events:none}'
document.head.append(style)
out.replaceWith(editor)
const partial=document.createElement('span')
partial.contentEditable='false';partial.style.color='#1155cc'
let segment=null,edited=false
editor.oninput=()=>{edited=true}
function follow(){
 if(document.activeElement!==editor)editor.scrollTop=editor.scrollHeight
}
function appendText(text){
 if(!text)return
 editor.append(document.createTextNode(text));follow()
}
function liveEvents(events){
 for(const e of events){
  if(e.type==='partial'){
   const words=e.open.concat(e.tail)
   if(!partial.isConnected)editor.append(partial)
   const candidate=(segment?' ':partial.previousSibling?'\n':'')+words.map((w,i)=>(i&&!w.join?' ':'')+w.text).join('')
   if(partial.textContent!==candidate)partial.textContent=candidate
  }else if(e.type==='commit'||e.type==='replace'){
   partial.remove();partial.textContent=''
   const str=e.words.map((w,i)=>(i&&!w.join?' ':'')+w.text).join('')
   if(e.type==='replace'&&segment){
    if(!edited&&segment.isConnected)segment.textContent=str
   }else if(str){
    if(!segment){
     if(editor.textContent)editor.append(document.createTextNode('\n'))
     segment=document.createElement('span');editor.append(segment)
    }
    if(!segment.isConnected){segment=document.createElement('span');editor.append(segment)}
    segment.append(document.createTextNode((segment.lastChild&&!e.words[0].join?' ':'')+str))
   }
  }
 }
 if(events.length)follow()
}
function finishLive(){
 const text=!!segment
 partial.remove();partial.textContent='';segment=null
 rec.close();rec=null;mic.className='';mic.textContent=tr('● شروع ضبط',"\u25cf Record")
 lock(false);say(text?tr('آماده',"Ready"):tr('گفتاری تشخیص داده نشد',"No speech detected"))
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
  if(s){appendText((editor.textContent?(started?' ':'\n'):'')+s);started=true}
 }
 if(m.type==='progress')say(tr('تبدیل · ',"Transcribing \u00b7 ")+Math.round(m.done*100)+tr('٪',"%"))
 if(m.type==='filedone'){lock(false);say(started?tr('آماده',"Ready"):tr('گفتاری تشخیص داده نشد',"No speech detected"))}
}

async function choose(l){
 if(!l||busy)return
 localize(l);lang=l;file=MODELS.find(m=>m.langs.includes(l)).file
 fa.setAttribute('aria-pressed',l==='fa');en.setAttribute('aria-pressed',l==='en')
 langs.value=['fa','en'].includes(l)?'':l
 editor.dir=/^(fa|ar|he|ur|ku-Sorani)/.test(l)?'rtl':'ltr'
 mic.disabled=pick.disabled=true;say(tr('در حال آماده‌سازی · ',"Preparing \u00b7 ")+l)
 try{await load(file);if(lang===l){mic.disabled=pick.disabled=false;say(tr('آماده',"Ready"))}}catch(e){pending.delete(MODELS.find(m=>m.langs.includes(l)).file);if(lang===l)fail(e)}
}
fa.onclick=()=>choose('fa');en.onclick=()=>choose('en');langs.onchange=()=>choose(langs.value)
choose('fa')
Promise.all([load('fa.tzf'),load('en-ru-uk.tzf'),navigator.serviceWorker?.register('./sw.js',{scope:'/port/',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready)]).then(([, ,sw])=>{offline=cacheOK&&sw?'ready':'incomplete';showOffline()}).catch(()=>{offline='failed';showOffline()})
async function convert(blob){
 lock(true);say(tr('تبدیل…',"Transcribing\u2026"));started=false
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
 help.textContent='';mic.textContent=tr('● شروع ضبط',"\u25cf Record")
 lock(true);let stream,ctx
 try{
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  const resume=ctx.resume()
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  await resume
  if(ctx.state!=='running')await ctx.resume()
  await ctx.audioWorklet.addModule('./pcm.js')
  const src=ctx.createMediaStreamSource(stream)
  const node=new AudioWorkletNode(ctx,'p',{channelCount:1,channelCountMode:'explicit'})
  let stopping=false,ended=false,heard=0,peak=0,raw=true
  function end(){
   if(ended)return
   ended=true
   stream.getTracks().forEach(t=>t.stop())
   worker.postMessage({type:'stop'})
  }
  function stop(){
   if(stopping||ended)return
   stopping=true;mic.disabled=true;say(tr('تکمیل متن…',"Finishing transcript\u2026"))
   if(ctx.state==='running')node.port.postMessage('flush')
   else end()
  }
  node.port.onmessage=({data:x})=>{
   if(ended)return
   if(!x){end();return}
   if(raw){
    for(const v of x)peak=Math.max(peak,Math.abs(v))
    heard+=x.length
    if(peak>=0.001)raw=false
    else if(heard>=32000){
     raw=false
     stream.getAudioTracks()[0].applyConstraints({echoCancellation:true,autoGainControl:true,noiseSuppression:true}).catch(()=>{})
    }
   }
   worker.postMessage({type:'audio',x},[x.buffer])
  }
  node.onprocessorerror=()=>{
   help.textContent=tr('پردازش صدا متوقف شد. دوباره تلاش کنید.','Audio processing stopped. Please retry.')
   end()
  }
  ctx.onstatechange=()=>{
   if(ended||ctx.state==='running')return
   if(stopping)end()
   else if(ctx.state==='interrupted'||ctx.state==='suspended')ctx.resume().catch(()=>stop())
  }
  stream.getAudioTracks()[0].onended=stop
  src.connect(node);node.connect(ctx.destination)
  edited=false;segment=null
  rec={stop,close(){
   ended=true;node.port.close();src.disconnect();node.disconnect()
   stream.getTracks().forEach(t=>t.stop());ctx.close()
  }}
  worker.postMessage({type:'start',file,lang})
  mic.className='live';mic.disabled=false;mic.textContent=tr('■ توقف ضبط',"\u25a0 Stop");say(tr('در حال ضبط…',"Recording\u2026"))
 }catch(e){ctx?.close();stream?.getTracks().forEach(t=>t.stop());rec=null;lock(false)
  help.textContent=['NotAllowedError','SecurityError'].includes(e.name)?
   tr('میکروفون در دسترس نیست. در تنظیمات آیفون ← حریم خصوصی و امنیت ← میکروفون، دسترسی Chrome و سپس مجوز این سایت را در Chrome بررسی کنید.',"Microphone unavailable. On iPhone, check Settings \u2192 Privacy & Security \u2192 Microphone \u2192 Chrome, then check microphone permission for this site in Chrome."):
   tr('ضبط شروع نشد. دسترسی و اتصال میکروفون را بررسی کنید.',"Recording could not start. Check microphone access and connection.")
  mic.textContent=tr('تلاش دوباره',"Try again")
 }
}
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(editor.innerText);copy.textContent=tr('کپی شد',"Copied")}catch{getSelection().selectAllChildren(editor);copy.textContent=tr('انتخاب شد',"Selected")}
 setTimeout(()=>copy.textContent=tr('کپی',"Copy"),1600)
}
clear.onclick=()=>{editor.replaceChildren();partial.textContent='';edited=true;editor.focus({preventScroll:true})}
