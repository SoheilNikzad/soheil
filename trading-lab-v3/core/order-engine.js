export function executeMarket(levels,quantity){let left=quantity,cost=0,fills=[];for(const level of levels){if(left<=0)break;const q=Math.min(left,level.q);fills.push({price:level.p,quantity:q});cost+=q*level.p;left-=q}const filled=quantity-left;return{fills,filled,unfilled:left,vwap:filled?cost/filled:null,cost}}
export function breakEven({entry,feeRate=.001,slippage=0,side="buy"}){const base=entry+(side==="buy"?slippage:-slippage);return side==="buy"?base*(1+feeRate)/(1-feeRate):base*(1-feeRate)/(1+feeRate)}
export function recovery(loss){return loss>=1?Infinity:loss/(1-loss)}
