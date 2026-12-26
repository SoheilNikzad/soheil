export function executeMarket(levels,quantity){
  let left=quantity,cost=0,fills=[];
  for(const level of levels){
    if(left<=0)break;
    const q=Math.min(left,level.q);
    if(q>0){fills.push({price:level.p,quantity:q});cost+=q*level.p;left-=q;}
  }
  const filled=quantity-left;
  const avgPrice=filled?cost/filled:null;
  return{fills,filled,unfilled:left,avgPrice,vwap:avgPrice,cost};
}
export function breakEven({entry,feeRate=.001,exitFeeRate=feeRate,slippage=0,exitSlippage=0,spread=0,side="buy"}){
  const effEntry=entry+(side==="buy"?spread/2+slippage:-(spread/2+slippage));
  if(side==="buy"){
    const neededExec=effEntry*(1+feeRate)/(1-exitFeeRate);
    return neededExec+exitSlippage+spread/2;
  }
  const neededExec=effEntry*(1-feeRate)/(1+exitFeeRate);
  return neededExec-exitSlippage-spread/2;
}
export function recovery(loss){return loss>=1?Infinity:loss/(1-loss);}
