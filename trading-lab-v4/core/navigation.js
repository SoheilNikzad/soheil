export function base(){const m=location.pathname.match(/^(.*\/trading-lab-v3)\//);return m?m[1]+"/":"./"}
export function href(path=""){return base()+path.replace(/^\//,"")}
