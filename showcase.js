// Only public descriptions and explicit progress flags are included in the snapshot.
// Positions refer to built-in tasks after headings and notes have been removed.
const publicSteps = [
 ['Бриф и задачи сайта',['Подобрать бриф для проекта','Обсудить ответы на бриф','Определить цели сайта и аудиторию','Согласовать предложение'],['Заполнить бриф','Назначить ответственного за согласования','Проверить состав работ и сроки']],
 ['Согласование старта',['Уточнить объём работ и сроки',null,'Подтвердить условия проекта'],[]],
 ['Подготовка к работе',['Организовать материалы проекта','Создать файл дизайна в Figma','Открыть доступ для комментариев','Определить порядок согласования','Запланировать показы и правки','Согласовать сбор обратной связи','Составить список материалов','Проверить тексты и фотографии','Уточнить, чего не хватает для старта','Проверить технические требования'],['Уточнить платформу, если она выбрана','Передать логотип и фирменный стиль','Прислать описание компании','Передать список услуг или товаров','Прислать фотографии','Уточнить контакты для сайта','Проверить доступ к материалам','Проверить доступ к макетам']],
 ['Исследование',['Описать аудиторию сайта','Выбрать основной сценарий посетителя','Изучить сайты конкурентов','Сравнить подачу предложений','Собрать визуальные примеры','Выбрать подходящие приёмы','Сформулировать выводы для структуры','Определить порядок блоков'],['Уточнить, кто ваши клиенты','Поделиться примерами, если они есть','Проверить выводы исследования']],
 ['Структура и прототип',['Определить страницы и блоки','Показать путь посетителя на прототипе, если он входит в проект','Утвердить структуру сайта'],['Проверить состав страниц','Пройти путь посетителя','Дать обратную связь по структуре']],
 ['Визуальная концепция',['Показать первый экран, цвета и шрифты','Согласовать визуальный стиль'],['Оценить первый экран','Проверить цвета, шрифты и фотографии']],
 ['Макеты и проверка',['Проверить страницы и версии для разных экранов','Проверить тексты и читаемость','Заменить временные материалы','Внести согласованные правки','Собрать утверждённые экраны','Упорядочить стили и компоненты','Описать переходы и интерактивные элементы','Подготовить графику для разработки'],['Проверить страницы и версии для устройств','Сверить тексты, цены и фотографии','Собрать комментарии к макетам']],
 ['Передача дизайна',['Утвердить финальную версию','Передать макеты и исходники'],['Проверить доступ к макетам в Figma','Проверить полученный комплект файлов']]
]

function validPublic(text){
 return !/(?:\d[ ()+.–-]*){7,}|(?:[а-яёa-z0-9-]+\.)+[а-яёa-z]{2,}|[a-z]+:\/|www\.|@|[\\/]|\b(?:mailto|tel|data):/iu.test(text)
}

function clientStages(q){
 const c=q.calendar,work=c?dates(c):[]
 const fmt=d=>d.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
 let cursor=0
 return publicSteps.map(([title,designer,customer],i)=>{
  function tasksFor(role,names){
   let n=0
   return lists[role][i].flatMap((t,j)=>{
    if(/^[#!]/.test(t))return []
    const label=names[n++]
    return label?[{label,done:q.done[role+'-'+i+'-'+j]===true}]:[]
   })
  }
  const days=c?c.days[i]:defaults[i], late=c?c.late[i]:0
  const start=cursor
  cursor+=days+late
  const first=c?fmt(work[start]):'',last=c?fmt(work[cursor-1]):''
  const period=c?(first===last?first:first+' — '+last):'Раб. дни '+(start+1)+'–'+cursor
  const text=q.publicUpdates?.[i]
  return {paid:i===7&&q.done['0-7-5']===true,signed:i===7&&q.actSigned===true,title,start,days,late,first,last,period,items:tasksFor(0,designer),client:tasksFor(1,customer),
   note:typeof text==='string'&&validPublic(text)?text:''}
 })
}
function clientHTML(stages){
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const finished=a=>a.filter(t=>t.done).length
 const items=stages.flatMap(s=>s.items),complete=finished(items)
 const current=stages.findIndex(s=>s.items.some(t=>!t.done))
 const last=stages[stages.length-1],total=last.start+last.days+last.late
 const days=stages.reduce((sum,s)=>sum+s.days,0)
 const pc=n=>100*n/total+'%'
 const dated=!!stages[0].first
 const checklist=a=>'<ul>'+a.map(t=>`<li class="${t.done?'done':''}"><span class="sr">${t.done?'Готово':'Ожидается'}</span>${t.label}</li>`).join('')+'</ul>'
 return `<!doctype html><html lang="ru"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>Дизайн сайта · Ход проекта</title>
 <style>
 *{box-sizing:border-box}body{font:14px/1.42 -apple-system,BlinkMacSystemFont,Arial,sans-serif;letter-spacing:-.015em;background:#f4f4f2;color:#191919;margin:auto;padding:18px;max-width:1060px}
 header,section,article{border-radius:20px;padding:22px 26px;margin-bottom:14px;background:white}
 header{background:#191919;color:white}h1,h2,h3,p{margin:0}h1{font-size:clamp(24px,4vw,38px);letter-spacing:-.05em;line-height:1.1;margin:10px 0}h2{font-size:22px;letter-spacing:-.04em}h3{font-size:14px;margin-top:15px}
 .row{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between}
 .hero{display:grid;grid-template-columns:1fr auto;align-items:center;gap:16px}.percent{font-size:clamp(32px,6vw,60px);color:#cbfa58;font-weight:550;letter-spacing:-.06em}
 .bar{margin:15px 0 10px;border-radius:8px;background:#555;height:8px;overflow:hidden}.bar div{height:100%;background:#cbfa58}
 small,.sub{font-size:13px;color:#61615f}header small{color:#ddd}.tag{background:#f0f0ef;padding:5px 11px;border-radius:30px;font-size:12px;color:#191919;white-space:nowrap}.now,.planned{background:#cbfa58}.late,.ready{background:#191919;color:white}
 a{color:inherit;text-decoration:none}header a{display:inline-block;font-weight:600}.axis,.line{display:grid;grid-template-columns: minmax(190px,27%) minmax(0,1fr) 54px;gap:14px;align-items:center}.axis{font-size:12px;color:#666;margin:15px 0 4px}.line{border-top:1px solid #eee;padding:8px 0}.line:hover{background:#f6f6f5}.line b{font-size:13px}.line small{display:block;font-size:11px}.line strong{text-align:right;font-size:13px;font-variant-numeric:tabular-nums}
 .plot{background:repeating-linear-gradient(90deg,#ededeb 0 1px,transparent 1px 10%);display:flex;align-items:center;height:30px}
 .planned,.delay{height:19px;border-radius:6px;flex-shrink:0}.delay{background:#191919}
 .legend{display:flex;gap:15px;flex-wrap:wrap;font-size:12px;margin:8px 0;color:#555}.key:before{content:'';display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:3px;background:#cbfa58;vertical-align:-1px}.key.black:before{background:#191919}
 .columns{display:grid;grid-template-columns:1fr 1fr;gap:0 30px}ul{list-style:none;padding:0;margin:9px 0 0}li{display:flex;align-items:flex-start;gap:9px;padding:6px 0;border-top:1px solid #eee}
 li:before{content:"";display:inline-grid;place-items:center;width:16px;height:16px;border:1px solid #aaa;border-radius:5px;margin-top:1px;flex:none}
 li.done:before{content:"✓";font:600 13px/1 system-ui;background:#191919;border-color:#191919;color:white}
 .sr{position:absolute;clip-path:inset(100%)}aside{border-left:4px solid #cbfa58;background:#f4f4f2;padding:12px;border-radius:12px;overflow-wrap:anywhere;white-space:pre-wrap;margin-top:12px}
 article:target{outline:2px solid #191919}article{scroll-margin-top:12px}footer{text-align:center;padding:10px}
 @media(max-width:670px){body{padding:8px}section,article,header{padding:16px;border-radius:16px}.columns{grid-template-columns:1fr}.hero{gap:6px}.line,.axis{grid-template-columns:1fr auto;gap:4px}.line .plot{grid-column:1/-1;grid-row:2;height:14px}.planned,.delay{height:12px}.axis .row{display:none}.line small{font-size:12px}h2{font-size:20px}}
 </style><body id="top"><header>
 <div class="row"><b>Дизайн сайта</b><small>Снимок на ${new Date().toLocaleDateString('ru-RU')}</small></div>
 <div class="hero"><div><h1>${current<0?'Дизайн передан':stages[current].title}</h1>
 ${current<0?'Все этапы дизайна пройдены':'Этап '+(current+1)+' из '+stages.length+' · '+stages[current].period}</div><div class="percent">${Math.round(complete/items.length*100)}%</div></div>
 <div class="bar"><div style="width:${100*complete/items.length}%"></div></div>
 <div class="row"><small>Задачи дизайнера · готово ${complete} из ${items.length}</small>${current<0?'':'<a class="tag now" href="#stage'+current+'">К текущему этапу ↓</a>'}</div></header>
 <section><div class="row"><h2>Календарь проекта</h2><b>${dated?stages[0].first+' — '+last.last:'Предварительный план'}</b></div>
 <div class="legend"><span class="key">План · ${days} раб. дн.</span>${total>days?'<span class="key black">Переносы · +'+(total-days)+' раб. дн.</span>':''}<span>${dated?'Без суббот и воскресений':'Дата старта ещё не определена'}</span></div>
 <div class="axis"><span>Этапы ↓</span><div class="row"><span>День 1</span><span>День ${total}</span></div><span>Готово</span></div>
 ${stages.map((s,i)=>`<a class="line" href="#stage${i}"><div><b>0${i+1}　${s.title}</b><small>${s.period}${s.late?' · +'+s.late+' раб. дн.':''}</small></div><div class="plot"><div class="planned" style="margin-left:${pc(s.start)};width:${pc(s.days)}"></div>${s.late?'<div class="delay" style="width:'+pc(s.late)+'"></div>':''}</div><strong>${finished(s.items)} / ${s.items.length}</strong></a>`).join('')}</section>
 ${stages.map((s,i)=>`<article id="stage${i}"><div class="row"><h2>0${i+1} · ${s.title}</h2>
 <span class="tag ${i===current?'now':finished(s.items)===s.items.length?'ready':''}">${finished(s.items)===s.items.length?'Готово':i===current?'Текущий этап':finished(s.items)?'В работе':'Впереди'}</span></div>
 <small>${s.period}</small>
 <div class="columns"><div><h3>Дизайнер · ${finished(s.items)} из ${s.items.length}</h3>${checklist(s.items)}</div>
 ${s.client.length?'<div><h3>От заказчика · '+finished(s.client)+' из '+s.client.length+'</h3>'+checklist(s.client)+'</div>':''}</div>
 ${s.note?'<aside><b>Комментарий дизайнера</b><p>'+escape(s.note)+'</p></aside>':''}
 <footer><a href="#top">↑ К календарю</a></footer></article>`).join('')}
 <section class="flags"><h2>Завершение проекта</h2>${checklist([{label:'Оплачено',done:stages[7].paid},{label:'Акт подписан',done:stages[7].signed}])}</section>
 </body></html>`
}
// Store editing credentials only in the designer's project, never in a viewer URL.
const portal='https://checkpoints-view-ds27.rusticfoal33.chatgpt.site'
const encoder=new TextEncoder()
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const fresh=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const jobs=new Map(),sent=new Map(),states=new Map()
const info=()=>$('#liveStatus')
const linkOf=({id,key})=>portal+'/#'+id+'.'+key
function onlyPublic(q){
 return JSON.stringify({stages:clientStages(q).map(({items,client,...s})=>({...s,items:items.map(x=>x.done),client:client.map(x=>x.done)}))})
}
function reflect(){
 const live=p.liveView
 const status=live&&states.get(live.id)
 $('#makeLink').hidden=!!live
 $('#copyLink').hidden=$('#revokeLink').hidden=!live
 $('#copyLink').disabled=!!live&&status!=='ok'
 $('#retryLink').hidden=status!=='error'
 $('#liveURL').hidden=!live||status!=='ok'
 $('#liveURL').value=live&&status==='ok'?linkOf(live):''
 info().textContent=!live?'Доступ по ссылке выключен.':status==='ok'?'Просмотр без входа · обновление каждые 15 секунд':status==='error'?'Не удалось обновить витрину. Повтори попытку.':'Обновляем витрину…'
}
async function transmit(live,json){
 let data=null
 if(json!==null){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(live.key.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt'])
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(json))
  data=btoa(String.fromCharCode(...iv,...new Uint8Array(encrypted)))
 }
 const r=await fetch(portal+'/board/'+live.id,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:live.secret,data}),keepalive:true,signal:AbortSignal.timeout(16000)})
 if(!r.ok)throw Error(String(r.status))
}
function syncOne(q){
 const live=q.liveView
 if(!live||live.removing)return
 const id=live.id,json=onlyPublic(q)
 if(sent.get(id)===json&&!jobs.has(id)){states.set(id,'ok');if(p.liveView?.id===id)reflect();return}
 if(jobs.get(id)?.json===json)return
 states.set(id,'pending')
 const job={json}
 job.promise=Promise.resolve(jobs.get(id)?.promise).then(()=>transmit(live,json)).then(()=>{
  sent.set(id,json);states.set(id,'ok')
 }).catch(()=>{sent.delete(id);states.set(id,'error')}).finally(()=>{
  if(jobs.get(id)===job)jobs.delete(id)
  else states.set(id,'pending')
  if(p.liveView?.id===id)reflect()
 })
 jobs.set(id,job)
 if(p.liveView?.id===id)reflect()
}
function syncViews(data){for(const q of data.all)if(q.liveView)syncOne(q)}
function previewContent(){
 const html=clientHTML(clientStages(p))
 const frame=$('#viewer')
 const old=frame.src
 frame.src=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
 if(old.startsWith('blob:'))URL.revokeObjectURL(old)
 $('#downloadView').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  link.download='project-status.html';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
}
function showPreview(){
 const frame=document.createElement('iframe')
 frame.id='viewer';frame.title='Витрина заказчика';frame.setAttribute('sandbox','')
 $('#preview').append(frame)
 $('#paidFlag').checked=!!p.done['0-7-5'];$('#actFlag').checked=p.actSigned===true
 $('#preview').showModal()
 $('#preview').onclose=()=>{URL.revokeObjectURL(frame.src);frame.remove()}
 previewContent();reflect()
 if(p.liveView&&!jobs.has(p.liveView.id))syncOne(p)
}
$('#paidFlag').onchange=e=>{p.done['0-7-5']=e.target.checked;render();save();previewContent()}
$('#actFlag').onchange=e=>{p.actSigned=e.target.checked;save();previewContent()}
$('#makeLink').onclick=async()=>{
 const q=p
 if(q.liveView)return
 $('#makeLink').disabled=true
 try{
 const secret=fresh(),key=fresh()
 const id=hex(await crypto.subtle.digest('SHA-256',encoder.encode(secret)))
 q.liveView={secret,key,id};save();reflect()
 }finally{$('#makeLink').disabled=false}
}
$('#retryLink').onclick=()=>syncOne(p)
$('#copyLink').onclick=async()=>{
 try{await navigator.clipboard.writeText(linkOf(p.liveView));info().textContent='Ссылка скопирована'}
 catch{$('#liveURL').select();info().textContent='Нажми ⌘C, чтобы скопировать ссылку'}
}
$('#revokeLink').onclick=async()=>{
 if(!confirm('Отключить ссылку? Она перестанет открываться у всех, кому её отправляли.'))return
 const q=p,live=q.liveView
 $('#revokeLink').disabled=true;$('#copyLink').disabled=true
 try{
 await jobs.get(live.id)?.promise
 await transmit(live,null)
 delete q.liveView;sent.delete(live.id);states.delete(live.id);save();reflect()
 info().textContent='Ссылка отключена'
 }catch{info().textContent='Не удалось отключить ссылку. Проверь соединение и повтори.'}
 finally{$('#revokeLink').disabled=false}
}
window.addEventListener('online',()=>syncViews(state))
setInterval(()=>{for(const q of state.all)if(q.liveView&&states.get(q.liveView.id)==='error')syncOne(q)},30000)
function loadUpdate(i){
 const field=$('#publicText')
 field.value=p.publicUpdates?.[i]||''
 field.setCustomValidity('')
 $('#feedback').textContent=''
}
$('#publicText').oninput=e=>{
 e.target.setCustomValidity('')
 $('#feedback').textContent='Есть несохранённые изменения'
}
$('#publishNote').onsubmit=e=>{
 e.preventDefault()
 const field=$('#publicText'),value=field.value.trim()
 if(!validPublic(value)){
  field.setCustomValidity('Уберите ссылки, адреса и пути к файлам.')
  field.reportValidity()
  return
 }
 p.publicUpdates??={}
 if(value)p.publicUpdates[p.step]=value
 else delete p.publicUpdates[p.step]
 save()
 $('#feedback').textContent=value?'Сохранено для витрины':'Комментарий убран'
}
$('#seeView').onclick=showPreview
$('#exitView').onclick=()=>$('#preview').close()
loadUpdate(p.step)
