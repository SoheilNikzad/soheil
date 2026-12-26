export const total=xs=>xs.reduce((a,b)=>a+b,0);
export function weights(values){const t=total(values);return t?values.map(v=>v/t):values.map(()=>0);}
export function mark(values,returns){return values.map((v,i)=>v*(1+returns[i]));}
export function rebalance(values,target,fee=.001){
  const gross=total(values),desired=target.map(w=>w*gross);
  const trades=values.map((v,i)=>desired[i]-v);
  const twoWayVolume=trades.reduce((s,d)=>s+Math.abs(d),0);
  const turnover=twoWayVolume/2;
  const cost=turnover*fee;
  const twoWayCost=twoWayVolume*fee;
  const net=gross-twoWayCost;
  return{values:target.map(w=>w*net),trades,turnover,twoWayVolume,cost,twoWayCost};
}
export function drawdowns(values){let peak=-Infinity;return values.map(v=>{peak=Math.max(peak,v);return peak>0?v/peak-1:0;});}
export function compounded(rs){return rs.reduce((v,r)=>v*(1+r),1)-1;}
