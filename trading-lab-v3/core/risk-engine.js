export function expectancy(winRate,win,loss){return winRate*win-(1-winRate)*loss}
export function positionSize(capital,riskRate,lossPerUnit){return capital*riskRate/lossPerUnit}
export function simulate({seed=7,trades=30,winRate=.5,win=1.5,loss=1,risk=.02,capital=1000}={}){let s=seed>>>0,equity=capital;const path=[equity];for(let i=0;i<trades;i++){s=(Math.imul(1664525,s)+1013904223)>>>0;const outcome=s/4294967296<winRate?win:-loss;equity*=1+risk*outcome;path.push(equity)}return path}
