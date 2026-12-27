// Only fixed public milestones and designer-approved text enter the standalone page.
// Indexes refer to the built-in designer list, excluding section headings.
const publicSteps = [
 [['Бриф',0,1,2],['Предложение',3]],
 [['Договор',0,1,2],['Подтверждение старта',3,4]],
 [['Рабочее пространство',0,1,2],['План работ',3,4,5],['Проверка готовности',6,7,8,9]],
 [['Аудитория',0,1],['Конкуренты',2,3],['Референсы',4,5],['Выводы для структуры',6,7]],
 [['Состав страниц',0],['Прототип',1],['Согласование структуры',2]],
 [['Визуальное направление',0],['Согласование концепции',1]],
 [['Проверка макетов',0,1,2],['Правки',3],['Подготовка к разработке',4,5,6,7]],
 [['Финальная версия',0],['Передача дизайна',1],['Приёмка',2,3],['Завершение проекта',6]]
]
function validPublic(text){
 return !/(?:\d[ ()+.–-]*){7,}|(?:[а-яёa-z0-9-]+\.)+[а-яёa-z]{2,}|[a-z]+:\/|www\.|@|[\\/]|\b(?:mailto|tel|data):/iu.test(text)
}
function clientStages(q){
 const c=q.calendar,work=c?dates(c):[]
 let cursor=0
 const fmt=d=>d.toLocaleDateString('ru-RU',{timeZone:'UTC'})
 return publicSteps.map((steps,i)=>{
  const status=lists[0][i].flatMap((task,j)=>/^[#!]/.test(task)?[]:[q.done['0-'+i+'-'+j]===true])
  let period='Срок уточняется'
  if(c){
   const first=work[cursor]
   cursor+=c.days[i]+c.late[i]
   period=fmt(first)+' — '+fmt(work[cursor-1])
  }
  const text=q.publicUpdates?.[i]
  return {title:titles[i],period,late:Number(c?.late[i])||0,
   note:typeof text==='string'&&validPublic(text)?text:'',
   items:steps.map(([label,...ids])=>({label,done:ids.every(j=>status[j])}))}
 })
}
function clientHTML(stages){
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const items=stages.flatMap(s=>s.items),complete=items.filter(t=>t.done).length
 const current=stages.findIndex(s=>s.items.some(t=>!t.done))
 return `<!doctype html><html lang="ru"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
 <title>Дизайн сайта · Ход проекта</title>
 <style>
 *{box-sizing:border-box}body{font:16px/1.5 system-ui,sans-serif;background:#f4f4f2;color:#191919;margin:auto;padding:24px 4%;max-width:980px}
 header,section{border-radius:20px;padding:20px;margin-bottom:14px;background:white}
 header{background:#191919;color:white}h1,h2,p{margin:0}h1{font-size:clamp(23px,4vw,36px);letter-spacing:-.04em;margin:8px 0}h2{font-size:19px}
 .row{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;justify-content:space-between}
 .bar{margin-top:16px;border-radius:8px;background:#555555;height:8px;overflow:hidden}.bar div{height:100%;background:#cbfa58}
 small{font-size:13px}.tag{background:#e9e9e7;padding:4px 9px;border-radius:9px}.now{background:#cbfa58}.late{background:#191919}
 ul{list-style:none;padding:0;margin:12px 0 0;display:flex;flex-wrap:wrap;gap:8px 18px;font-size:15px}
 li:before{content:"○";margin-right:6px;color:#686865}li.done:before{content:"✓";color:#191919;font-weight:bold}
 aside{background:#f4f4f2;padding:12px;border-radius:12px;overflow-wrap:anywhere;white-space:pre-wrap;margin-top:12px}
 
 .tag{border-radius:40px}.late{color:white}
 li{display:flex;align-items:center;gap:7px}
 li:before,li.done:before{content:"";display:inline-grid;place-items:center;width:17px;height:17px;border:1px solid #ababab;border-radius:5px;margin:0;flex:none}
 li.done:before{content:"✓";font:600 13px/1 system-ui;background:#191919;border-color:#191919;color:white}
 aside{border-left:4px solid #cbfa58}
 </style><body><header><div class="row"><b>Дизайн сайта</b><small>Только просмотр</small></div>
 <h1>${current<0?'Проект завершён':'Сейчас · '+stages[current].title}</h1>
 <p>Готово ${complete} из ${items.length} пунктов · ${Math.round(complete/items.length*100)}%</p>
 <div class="bar"><div style="width:${100*complete/items.length}%"></div></div></header>
 ${stages.map((s,i)=>`<section><div class="row"><h2>0${i+1} · ${s.title}</h2>
 <small class="tag ${i===current?'now':''}">${s.items.every(t=>t.done)?'Готово':i===current?'Текущий этап':s.items.some(t=>t.done)?'В работе':'Впереди'}</small></div>
 <small>${s.period}</small> ${s.late?'<small class="tag late">+'+s.late+' раб. дн.</small>':''}
 <ul>${s.items.map(t=>`<li class="${t.done?'done':''}"><span style="position:absolute;clip-path:inset(100%)">${t.done?'Готово':'Ожидается'}</span>${t.label}</li>`).join('')}</ul>
 ${s.note?'<aside><b>Комментарий дизайнера</b><p>'+escape(s.note)+'</p></aside>':''}</section>`).join('')}
 </body></html>`
}
function showPreview(){
 const html=clientHTML(clientStages(p))
 const frame=document.createElement('iframe')
 frame.id='viewer'
 frame.title='Витрина заказчика'
 frame.setAttribute('sandbox','')
 frame.srcdoc=html
 $('#preview').showModal()
 $('#preview').append(frame)
 $('#preview').onclose=()=>frame.remove()
 $('#downloadView').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  link.download='project-status.html'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
}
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
