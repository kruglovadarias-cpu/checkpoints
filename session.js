// Device-local storage. A non-exportable key protects against copying the
// ciphertext alone. Scripts running on the same origin must still be trusted.
async function record(mode,operation){
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('checkpoints-session-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('session')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('session',mode)
   const req=operation(tx.objectStore('session'))
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
  })
 }finally{db.close()}
}
export function forget(){return record('readwrite',s=>s.clear())}
export async function remember(token,seconds){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(token))
 const expires=Date.now()+(Number(seconds)>0?Number(seconds):2592000)*1000
 await record('readwrite',s=>s.put({key,iv,data,expires},'disk'))
}
export async function restore(){
 const item=await record('readonly',s=>s.get('disk'))
 if(!item)return null
 if(item.expires<=Date.now()){await forget();return null}
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:item.iv},item.key,item.data)
 return new TextDecoder().decode(bytes)
}
