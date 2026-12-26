export function seeded(seed=42){let s=seed>>>0;return()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
export function series({seed=42,start=100,steps=30,drift=0,vol=.02}={}){const r=seeded(seed);let p=start;return Array.from({length:steps},(_,i)=>({t:i,p:p*=1+drift+(r()-.5)*2*vol,v:20+Math.round(r()*80)}))}
export function movingAverage(values,n){return values.map((_,i)=>i<n-1?null:values.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n)}
export function ohlcv(trades,bucket=5){const out=[];for(let i=0;i<trades.length;i+=bucket){const x=trades.slice(i,i+bucket),p=x.map(v=>v.p);out.push({open:p[0],high:Math.max(...p),low:Math.min(...p),close:p.at(-1),volume:x.reduce((a,b)=>a+b.v,0)})}return out}
