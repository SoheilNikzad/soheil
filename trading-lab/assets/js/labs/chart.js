// Shared, dependency-free SVG charts.
export function fa(n, maxFrac = 2) {
  return Number.isFinite(n) ? new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: Number.isFinite(maxFrac) ? Math.max(0, Math.min(20, Math.trunc(maxFrac))) : 2
  }).format(n) : "—";
}
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
const list = x => Array.isArray(x) ? x : [];
const finite = Number.isFinite;
const color = (c, fallback = "var(--brand)") => esc(c || fallback);
const label = x => esc(typeof x === "number" ? fa(x) : String(x ?? "").replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]));
const W = 640, L = 76, R = 24, T = 26;
const text = (x,y,s,anchor="middle",fill="var(--muted)") =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+fill+'" font-size="12">'+label(s)+'</text>';
const line = (x1,y1,x2,y2,c="var(--line)",extra="") =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" '+extra+'/>';
function bounds(values, includeZero=false) {
  const a=list(values).filter(finite);
  if(includeZero) a.push(0);
  if(!a.length) return [-1,1];
  let lo=a[0],hi=a[0];
  for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v);}
  const pad=hi===lo?Math.max(Math.abs(lo)*.08,1):(hi-lo)*.08;
  return [lo-pad,hi+pad];
}
const scale=(a,b,c,d)=>v=>c+(v-a)/(b-a)*(d-c);
const hgt=(h,min=160)=>finite(h)?Math.max(min,h):220;
function frame(body,h,description){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+h+'" width="100%" style="width:100%;height:auto;display:block" role="img" aria-label="'+esc(description)+'" direction="ltr">'+body+'</svg>';
}
function axes(lo,hi,Y,bottom,yLabel){
  let s=line(L,T,L,bottom)+line(L,bottom,W-R,bottom);
  for(const v of [lo,lo+(hi-lo)/2,hi]){
    s+=line(L,Y(v),W-R,Y(v))+text(L-7,Y(v)+4,fa(v),"end");
  }
  return s+text(L,T-10,yLabel,"start");
}
function ticks(labels,X,bottom){
  const n=labels.length, step=Math.max(1,Math.ceil(n/7));
  let last=-999;
  return labels.map((v,i)=>{
    if(i%step===0||(i===n-1&&i-last>=step*0.6)){last=i;return text(X(i),bottom+17,v);}
    return "";
  }).join("");
}
function legend(entries,y){
  return entries.map((e,i)=>{
    const x=L+(i%3)*((W-L-R)/3), yy=y+Math.floor(i/3)*20;
    return line(x,yy-4,x+16,yy-4,color(e.color),'stroke-width="3"')+text(x+21,yy,e.name,"start","var(--ink)");
  }).join("");
}
function pathFor(values,X,Y){
  let d="",open=false;
  list(values).forEach((v,i)=>{if(!finite(v)){open=false;return;}d+=(open?" L":" M")+X(i)+" "+Y(v);open=true;});
  return d;
}
function strokePath(d,c,dashed=false){
  return '<path d="'+d+'" fill="none" stroke="'+color(c)+'" stroke-width="2" stroke-linejoin="round"'+(dashed?' stroke-dasharray="6 4"':'')+'/>';
}
export function svgLineChart({series=[],xLabels=[],yLabel="",xLabel="",zones=[],markers=[],height=220}={}){
  series=list(series);zones=list(zones);markers=list(markers);xLabels=list(xLabels);
  const entries=series.map(s=>({name:s.name,color:s.color}));
  const H=hgt(height), bottom=H-45, n=Math.max(1,xLabels.length,...series.map(s=>list(s.values).length),...markers.filter(m=>finite(m.xIndex)).map(m=>Math.floor(m.xIndex)+1));
  const X=i=>n===1?(L+W-R)/2:L+i*(W-R-L)/(n-1);
  const [lo,hi]=bounds([...series.flatMap(s=>list(s.values)),...zones.flatMap(z=>[z.from,z.to]),...markers.map(m=>m.y)]);
  const Y=scale(lo,hi,bottom,T);
  let s=axes(lo,hi,Y,bottom,yLabel);
  for(const z of zones){
    if(!finite(z.from)||!finite(z.to))continue;
    const top=Y(Math.max(z.from,z.to)),h=Math.abs(Y(z.from)-Y(z.to));
    s+='<rect x="'+L+'" y="'+top+'" width="'+(W-R-L)+'" height="'+h+'" fill="'+color(z.color,"var(--warn)")+'" opacity=".15"/>'+text(W-R-4,Math.max(T+12,top+12),z.label,"end");
  }
  for(const v of series){
    s+=strokePath(pathFor(v.values,X,Y),v.color,v.dashed);
    list(v.values).forEach((p,i)=>{if(finite(p))s+='<circle cx="'+X(i)+'" cy="'+Y(p)+'" r="2.5" fill="'+color(v.color)+'"/>';});
  }
  for(const m of markers){
    if(!finite(m.y)||!finite(m.xIndex)||m.xIndex<0||m.xIndex>=n)continue;
    const x=X(m.xIndex),y=Y(m.y);
    s+='<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="'+color(m.color,"var(--warn)")+'" stroke="var(--panel)" stroke-width="1.5"/>'+'<text x="'+Math.min(W-R,Math.max(L,x))+'" y="'+Math.max(T+12,y-11)+'" text-anchor="'+(x>W/2?"end":"start")+'" fill="var(--ink)" font-size="11.5" font-weight="700" paint-order="stroke" stroke="var(--panel)" stroke-width="4">'+label(m.label)+'</text>';
  }
  s+=ticks(xLabels.length?xLabels:Array.from({length:n},(_,i)=>i+1),X,bottom)+text((L+W-R)/2,H-8,xLabel);
  s+=legend(entries,H+12);
  return frame(s,H+Math.ceil(entries.length/3)*20,yLabel||"نمودار خطی");
}
export function svgBarChart({items=[],yLabel="",height=200}={}){
  items=list(items);
  const H=hgt(height), bottom=H-40, [lo,hi]=bounds(items.map(i=>i.value),true),Y=scale(lo,hi,bottom,T);
  const step=(W-R-L)/Math.max(1,items.length),bw=Math.min(48,step*.65);
  let s=axes(lo,hi,Y,bottom,yLabel)+line(L,Y(0),W-R,Y(0),"var(--ink)",'stroke-width="1.5"');
  items.forEach((item,i)=>{
    const x=L+(i+.5)*step,v=item.value;
    if(finite(v)){
      const y=Y(v),zero=Y(0);
      s+='<rect x="'+(x-bw/2)+'" y="'+Math.min(y,zero)+'" width="'+bw+'" height="'+Math.max(1,Math.abs(y-zero))+'" fill="'+color(item.color,v<0?"var(--bad)":"var(--brand)")+'"/>'+text(x,v<0?Math.min(bottom+10,y+13):Math.max(T-3,y-5),fa(v));
    }
    s+=text(x,bottom+17,item.label);
  });
  return frame(s,H,yLabel||"نمودار میله‌ای");
}
export function svgCandles({candles=[],ma=null,volumes=false,height=240}={}){
  candles=list(candles);ma=list(ma);
  const H=hgt(height,200),bottom=H-30,priceBottom=volumes?T+(bottom-T)*.68:bottom;
  const [lo,hi]=bounds([...candles.flatMap(c=>[c.open,c.high,c.low,c.close]),...ma]),Y=scale(lo,hi,priceBottom,T);
  const step=(W-R-L)/Math.max(1,candles.length),X=i=>L+(i+.5)*step,bw=Math.min(24,step*.6);
  let s=axes(lo,hi,Y,priceBottom,"قیمت");
  const maxVol=candles.reduce((m,c)=>finite(c.volume)?Math.max(m,c.volume):m,0)||1;
  const vt=priceBottom+22;
  if(volumes)s+=line(L,vt,L,bottom)+line(L,bottom,W-R,bottom)+text(L-7,vt+4,fa(maxVol),"end")+text(L-7,bottom,fa(0),"end")+text(L,vt-5,"حجم","start");
  candles.forEach((c,i)=>{
    if(![c.open,c.high,c.low,c.close].every(finite))return;
    const x=X(i),col=c.close>=c.open?"var(--good)":"var(--bad)";
    s+=line(x,Y(c.high),x,Y(c.low),col,'stroke-width="1.5"');
    s+='<rect x="'+(x-bw/2)+'" y="'+Math.min(Y(c.open),Y(c.close))+'" width="'+bw+'" height="'+Math.max(1,Math.abs(Y(c.open)-Y(c.close)))+'" fill="'+col+'"/>';
    if(volumes&&finite(c.volume)&&c.volume>=0){const h=c.volume/maxVol*Math.max(0,bottom-vt);s+='<rect x="'+(x-bw/2)+'" y="'+(bottom-h)+'" width="'+bw+'" height="'+h+'" fill="'+col+'" opacity=".65"/>';}
  });
  if(ma.length)s+=strokePath(pathFor(ma.slice(0,candles.length),X,Y),"var(--brand2)");
  s+=ticks(candles.map((c,i)=>c.label??i+1),X,bottom);
  return frame(s,H,"نمودار کندل"+(volumes?" و حجم":""));
}
export function svgDepthChart({bids=[],asks=[],height=210}={}){
  const valid=a=>list(a).filter(p=>finite(p.price)&&finite(p.cumQty)&&p.cumQty>=0).slice().sort((a,b)=>a.price-b.price);
  bids=valid(bids);asks=valid(asks);
  const all=[...bids,...asks],H=hgt(height),bottom=H-44;
  const [lo,hi]=bounds(all.map(p=>p.price)),X=scale(lo,hi,L,W-R);
  const max=all.reduce((m,p)=>Math.max(m,p.cumQty),0)||1,Y=scale(0,max*1.08,bottom,T);
  let s=axes(0,max*1.08,Y,bottom,"حجم تجمعی");
  for(const [points,c,isBid] of [[bids,"var(--good)",true],[asks,"var(--bad)",false]]){
    if(!points.length)continue;
    const first=points[0],last=points[points.length-1];
    let d="M"+X(first.price)+" "+Y(first.cumQty);
    for(let i=1;i<points.length;i++){const p=points[i];d+=isBid?" V"+Y(p.cumQty)+" H"+X(p.price):" H"+X(p.price)+" V"+Y(p.cumQty);}
    s+='<path d="'+d+' L'+X(last.price)+' '+bottom+' H'+X(first.price)+' Z" fill="'+c+'" opacity=".18"/>'+strokePath(d,c);
    if(points.length===1)s+='<circle cx="'+X(first.price)+'" cy="'+Y(first.cumQty)+'" r="3" fill="'+c+'"/>';
  }
  for(const p of [lo,(lo+hi)/2,hi])s+=text(X(p),bottom+17,fa(p));
  s+=text((L+W-R)/2,H-9,"قیمت")+legend([{name:"خرید",color:"var(--good)"},{name:"فروش",color:"var(--bad)"}],H+12);
  return frame(s,H+20,"نمودار عمق بازار");
}
export function tableHTML(headers,rows){
  return '<div class="table-wrap"><table><thead><tr>'+list(headers).map(h=>'<th scope="col">'+label(h)+'</th>').join("")+'</tr></thead><tbody>'+list(rows).map(r=>'<tr>'+list(r).map(v=>'<td>'+label(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
