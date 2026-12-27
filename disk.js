import {remember,restore,forget} from './session.js'
import {diskStore} from './disk-store.js'
const clientId='a5144e7f94a0481f848791116ca46ad7' // Public OAuth Client ID, no secrets or tokens in the repository.
const redirect='https://kruglovadarias-cpu.github.io/checkpoints/'
const pending='checkpoints-oauth-v1'
const connect=$('#connectDisk'),refresh=$('#refreshDisk'),logout=$('#exitDisk'),backup=$('#exportDisk')
const say=text=>$('#diskState').textContent=text
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const random=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
async function login(){
 const verifier=random(),nonce=random()
 const challenge=encode(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))
 localStorage.setItem(pending,JSON.stringify({nonce,verifier,time:Date.now(),calendar:activeScreen==='calendar'}))
 location.assign('https://oauth.yandex.ru/authorize?'+new URLSearchParams({
  response_type:'code',force_confirm:'yes',client_id:clientId,redirect_uri:redirect,state:nonce,
  code_challenge:challenge,code_challenge_method:'S256',scope:'cloud_api:disk.app_folder'
 }))
}
async function authorize(params){
 const prior=JSON.parse(localStorage.getItem(pending)||'null')
 if(prior&&params.get('state')===prior.nonce)localStorage.removeItem(pending)
 history.replaceState(null,'',redirect)
 if(params.has('error'))throw Error('denied')
 if(!prior||Date.now()-prior.time>900000||params.get('state')!==prior.nonce||!params.get('code'))throw Error('state')
 activeScreen='home'
 say('Проверяю вход через Яндекс…')
 const res=await fetch('https://oauth.yandex.ru/token',{method:'POST',redirect:'error',body:new URLSearchParams({
  grant_type:'authorization_code',code:params.get('code'),client_id:clientId,code_verifier:prior.verifier
 })})
 const data=await res.json()
 if(!res.ok||!data.access_token)throw Error('auth')
 if(data.scope&&!data.scope.split(' ').includes('cloud_api:disk.app_folder'))throw Error('403')
 say('Проверяю папку на Яндекс Диске…')
 return data
}
function freeze(value){
 for(const s of ['header','main','dialog'])$(s).inert=value
 refresh.disabled=logout.disabled=value
}
async function mount(store){
 let revision=await store.latest()
 activeScreen='home'
 const initial=revision?await store.read(revision):{version:2,current:0,all:[{...project('Новый проект'),placeholder:true}]}
 let saved=JSON.stringify(initial),timer,busy=false,queued=false
 const dirty=()=>saved!==JSON.stringify(state)
 const status=()=>say(revision?'Яндекс Диск · сохранено':'Яндекс Диск · создай первый проект')
 function display(s){
  state=s;p=s.all[s.current];saved=JSON.stringify(s)
  render();route()
  if(!dirty())status()
 }
 async function push(){
  if(!dirty())return
  if(busy){queued=true;return}
  busy=true;refresh.disabled=logout.disabled=true
  const snapshot=JSON.stringify(state)
  try{
   revision=await store.commit(revision,snapshot)
   saved=snapshot
   window.syncViews?.(JSON.parse(snapshot))
   if(dirty())schedule()
   else status()
  }catch(e){
   if(p.liveView&&$('#preview').open)$('#liveStatus').textContent='Пока не сохранено на Диск. Проверь подключение и обнови проект.'
   say(['409','412','conflict'].includes(e.message)?'На Диске другая версия. Скачай свою копию перед обновлением.':'Не сохранено на Диск. Скачай копию или повтори попытку.')
   refresh.textContent='Проверить версию'
  }finally{busy=false;refresh.disabled=logout.disabled=false;if(queued){queued=false;schedule()}}
 }
 function schedule(){
  clearTimeout(timer)
  if(!dirty()){status();return}
  say('Сохраняю на Яндекс Диск…')
  timer=setTimeout(push,1300)
 }
 async function pull(manual){
  if(busy||document.querySelector('dialog[open]')||(!manual&&(dirty()||document.activeElement?.matches('input,textarea,select')||$('#feedback').textContent==='Есть несохранённые изменения'||$('#add input').value)))return
  busy=true
  if(manual)freeze(true)
  try{
   const n=await store.latest()
   if(n<revision)throw Error('older')
   if(n===revision){if(dirty())schedule();else status();return}
   if(!manual){say('Есть изменения с другого устройства. Нажми «Обновить».');return}
   if(dirty()&&!confirm('Заменить несохранённые изменения версией с Диска? Для сохранения своей версии сначала нажми «Отмена» и скачай копию.'))return
   const next=await store.read(n)
   revision=n;display(next);refresh.textContent='Обновить'
  }catch{say('Не удалось проверить Диск. Скачай копию и проверь подключение.')}
  finally{busy=false;if(manual)freeze(false);if(queued){queued=false;schedule()}}
 }
 connect.hidden=true;refresh.hidden=logout.hidden=backup.hidden=false
 $('footer').textContent='Проекты Диска доступны после входа. Перед сменой устройства дождись отметки «сохранено». Для загрузки правок нажми «Обновить».'
 backup.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
  a.download='checkpoints-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 }
 refresh.onclick=()=>pull(true)
 logout.onclick=()=>{if(dirty()){say('Дождись сохранения на Диске или скачай копию перед выходом.');if(!confirm('Выйти без сохранения последних изменений?'))return;clearTimeout(timer);saved=JSON.stringify(state)}signOut()}
 window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=true}})
 window.addEventListener('online',()=>pull(false))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else pull(false)})
 saveDisk=schedule
 display(initial)
 window.addEventListener('storage',e=>{
  if(e.key==='checkpoints-logout'){
   clearTimeout(timer)
   saveDisk=()=>{}
   if(!dirty())location.reload()
   else{freeze(true);say('Выполнен выход. Скачай копию изменений и закрой вкладку.')}
  }
 })
}
async function signOut(){
 try{
  await forget()
  localStorage.setItem('checkpoints-logout',String(Date.now()))
  location.replace(redirect+'?local=1')
 }catch{say('Не удалось завершить сеанс. Удали данные сайта в настройках браузера.')}
}
if(clientId&&location.origin+location.pathname===redirect){
 say('Только в браузере · для проектов на Диске войди через Яндекс')
 connect.hidden=false
 connect.onclick=()=>login().catch(()=>say('Не удалось начать вход. Разреши хранение данных для сайта.'))
 const params=new URLSearchParams(location.search||location.hash.slice(1))
 const callback=params.has('code')||params.has('error')
 freeze(true);connect.disabled=true
 let token=null
 if(!callback)try{token=await restore()}catch{say('Не удалось восстановить вход. Войди снова.')}
 if(callback||token){
  freeze(true);connect.disabled=true;say('Открываю проекты Яндекс Диска…')
  try{
   const data=callback?await authorize(params):null
   await mount(diskStore(data?data.access_token:token))
   if(data)try{await remember(data.access_token,data.expires_in)}catch{say('Вход только на эту вкладку. Браузер не сохранил сеанс.')}
  }
  catch(e){
   if(token&&['401','403'].includes(e.message))await forget().catch(()=>{})
   else if(token){logout.hidden=false;logout.onclick=signOut}
   const reasons={state:'Вход прерван. Повтори его в том же браузере.',denied:'Яндекс не выдал доступ к папке приложения.',auth:'Яндекс не принял код входа. Повтори вход.',401:'Диск не принял авторизацию.',403:'Нет доступа к папке приложения.',404:'Диск не нашёл папку приложения. Открой Диск в этом аккаунте и повтори вход.',format:'Не удалось прочитать файл проектов.'}
   const msg=reasons[e.message]||('Сбой на этапе «'+$('#diskState').textContent+'»')
   $('#diskState').dataset.error='true'
   say(msg+' Сейчас открыт локальный список.')
   connect.textContent='Повторить вход'
  }
 }
 connect.disabled=false;freeze(false)
}
