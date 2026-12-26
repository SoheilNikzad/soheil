const KEY="cp-trading-lab-v4";
export const defaults={cash:1000,holdings:{},orders:[],trades:[],decisions:[],progress:[],seed:42};
export function load(){try{return{...structuredClone(defaults),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return structuredClone(defaults)}}
export function save(state){localStorage.setItem(KEY,JSON.stringify(state));return state}
export function reset(){localStorage.removeItem(KEY);return structuredClone(defaults)}
export function download(state,name="cryptoplus-state.json"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
