export const total=xs=>xs.reduce((a,b)=>a+b,0);
export function weights(values){const t=total(values);return values.map(v=>v/t)}
export function mark(values,returns){return values.map((v,i)=>v*(1+returns[i]))}
export function rebalance(values,target,fee=.001){const gross=total(values),desired=target.map(w=>w*gross),turnover=values.reduce((s,v,i)=>s+Math.abs(v-desired[i]),0)/2,cost=turnover*fee,net=gross-cost;return{values:target.map(w=>w*net),turnover,cost}}
export function drawdowns(values){let peak=-Infinity;return values.map(v=>{peak=Math.max(peak,v);return v/peak-1})}
export function compounded(rs){return rs.reduce((v,r)=>v*(1+r),1)-1}
