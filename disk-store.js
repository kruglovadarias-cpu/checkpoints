// Each immutable revision contains only the new workspace, never browser-local projects.
const root='https://cloud-api.yandex.net/v1/disk/resources'
const file=n=>'app:/projects-'+String(n).padStart(10,'0')+'.json'
export function decode(raw){
 const s=JSON.parse(raw)
 if(s.version!==2||!Array.isArray(s.all)||!s.all.length||!Number.isInteger(s.current)||!s.all[s.current])throw Error('format')
 for(const q of s.all){
  if(typeof q.name!=='string'||!q.done||!q.extra||![0,1].includes(q.role)||!Number.isInteger(q.step)||q.step<0||q.step>7)throw Error('project')
  if(!Object.values(q.extra).every(a=>Array.isArray(a)&&a.every(t=>typeof t==='string')))throw Error('extra')
  const c=q.calendar
  if(c&&(!Number.isFinite(Date.parse(c.start+'T00:00:00Z'))||![c.days,c.late].every((a,i)=>Array.isArray(a)&&a.length===8&&a.every(v=>Number.isInteger(v)&&v>=1-i&&v<=3660))))throw Error('calendar')
 }
 return s
}
export function diskStore(token,request=fetch){
 async function api(endpoint,params){
  const r=await request(root+endpoint+'?'+new URLSearchParams(params),{headers:{Authorization:'OAuth '+token},cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error(String(r.status))
  return r.json()
 }
 async function signed(endpoint,n,options){
  const info=await api(endpoint,{path:file(n),...(options?{overwrite:'false'}:{})})
  const url=new URL(info.href)
  if(url.protocol!=='https:'||!/(^|\.)yandex\.(ru|net|com)$/.test(url.hostname))throw Error('host')
  const r=await request(url.href,{...options,credentials:'omit',cache:'no-store'})
  if(!r.ok||r.status===202)throw Error(String(r.status))
  return r
 }
 async function latest(){
  let offset=0
  for(;;){
   const {_embedded:list}=await api('',{path:'app:/',sort:'-name',limit:100,offset})
   const found=list.items.find(x=>x.type==='file'&&/^projects-\d{10}\.json$/.test(x.name))
   if(found)return Number(found.name.slice(9,19))
   offset+=list.items.length
   if(offset>=list.total||!list.items.length)return 0
  }
 }
 async function read(n){return decode(await (await signed('/download',n)).text())}
 async function commit(n,json){
  decode(json)
  if(await latest()!==n)throw Error('conflict')
  await signed('/upload',n+1,{method:'PUT',body:json})
  return n+1
 }
 return {latest,read,commit}
}
