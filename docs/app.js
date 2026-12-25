const $=s=>document.querySelector(s),modal=$('dialog'),form=$('form'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const starter={dreams:[],tasks:[],logs:[],subjects:[]};let data=JSON.parse(localStorage.pagesBloom||'null')||structuredClone(starter),page=0
function day(n=0){let d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')}
const time=m=>m%1?time(Math.floor(m)).replace(/^0m$/,'')+' '+Math.round((m%1)*60)+'s':m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m',sum=l=>l.reduce((a,x)=>a+Math.round(x.min*60),0)/60,goal=id=>esc(data.dreams.find(g=>g.id==id)?.title||'General'),btn=(t,f,c='link')=>'<button class="'+c+'" onclick="'+f+'">'+t+'</button>'
let art='<svg viewBox="0 0 1100 250" preserveAspectRatio="none"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c6b5f2"/><stop offset=".62" stop-color="#ffdbcd"/><stop offset="1" stop-color="#f5bcbd"/></linearGradient><linearGradient id="veil"><stop stop-color="#eee8ff"/><stop offset=".34" stop-color="#eee8ff"/><stop offset=".69" stop-color="#eee8ff" stop-opacity="0"/></linearGradient></defs><rect width="1100" height="250" fill="url(#sky)"/><circle cx="830" cy="107" r="48" fill="#fff4d9"/>'
for(let i=0;i<65;i++)art+='<circle cx="'+(500+i*173%600)+'" cy="'+(i*i*13%121)+'" r="1.1" fill="white"/>'
for(let j=0;j<4;j++){
let y=x=>125+j*36+27*Math.sin(x/83+j*1.3)+14*Math.cos(x/46+j)-Math.max(x-900,0)*.32+3*Math.sin(x*.16)+2*Math.cos(x*.34)
let c=['#c19fce','#a589c6','#8169ad','#534378'][j]
art+='<path fill="'+c+'" d="M0 300 '+Array.from({length:551},(_,i)=>'L'+i*2+' '+y(i*2)).join(' ')+'V300Z"/>'
if(j>=2)for(let x=500;x<1110;x+=5){let h=(j==3?70:22)*(.2+Math.sin(x*73)**4);art+='<path fill="'+c+'" transform="translate('+x+' '+(y(x)+7)+') scale('+h/50+')" d="M0 -50L-6 -27H-3L-10 -13H-6L-13 0H13L6 -13H10L3 -27H6Z"/>'}}
art+='<path stroke="#645183" fill="none" stroke-width="2" d="M680 76q7 -2 11 5q3 -8 11 -9M716 52q6 0 9 5q3 -7 9 -7M657 55q5 0 8 4q2 -6 8 -6"/><rect width="1100" height="250" fill="url(#veil)"/></svg>'
function save(){try{localStorage.pagesBloom=JSON.stringify(data);queueSync()}catch{alert('Storage full. Changes are temporary. Export a backup before leaving.')}modal.close();render()}
const pieState={period:0,offset:0,selected:null,showRest:false}
function pieRange(period,offset){
 const start=new Date(day()+'T12:00')
 function advance(d,n){
 if(period<2)d.setDate(d.getDate()+n*(period?7:1))
 else if(period===2)d.setMonth(d.getMonth()+n)
 else d.setFullYear(d.getFullYear()+n)
 }
 if(period===1)start.setDate(start.getDate()-(start.getDay()+6)%7)
 if(period>=2)start.setDate(1)
 if(period===3)start.setMonth(0)
 advance(start,offset)
 const end=new Date(start);advance(end,1)
 const iso=d=>d.toLocaleDateString('sv-SE')
 const format=(d,options)=>d.toLocaleDateString('en-GB',options)
 const last=new Date(end);last.setDate(last.getDate()-1)
 const short={day:'numeric',month:'short'}
 const title=[format(start,{weekday:'short',...short,year:'numeric'}),format(start,short)+' – '+format(last,{...short,year:'numeric'}),format(start,{month:'long',year:'numeric'}),String(start.getFullYear())][period]
 start.setHours(0,0,0,0);end.setHours(0,0,0,0)
 return {from:iso(start),until:iso(end),title,span:Math.max(0,Math.floor((Math.min(Date.now(),end)-start)/1000))}
}
function clockText(s){return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')}
function pieReport(){
 const range=pieRange(pieState.period,pieState.offset),map=new Map(),palette=['#4285ef','#41bdb4','#9671db','#f59a64','#df6595','#5eae74','#d8a331','#5570ae']
 let tracked=0
 for(const log of data.logs){
 if(log.date<range.from||log.date>=range.until)continue
 const sec=Math.round(log.min*60);if(!(sec>0))continue
 const id=subjectId(log),name=subjectName(id)||'No subject',key=subjectName(id)?'s'+id:'none'
 if(!map.has(key))map.set(key,{key,name,seconds:0,items:[]})
 let group=map.get(key);group.seconds+=sec;tracked+=sec;group.items.push(log)
 }
 const groups=[...map.values()].sort((a,b)=>b.seconds-a.seconds)
 groups.forEach(g=>g.color=trackColor(Number(g.key.slice(1))))
 let rest=pieState.showRest?Math.max(0,range.span-tracked):0
 if(rest)groups.push({key:'rest',name:'Untracked',seconds:rest,items:[],color:'#d7dce9'})
 const total=tracked+rest
 let pos=0
 for(const g of groups){g.begin=pos;g.share=g.seconds/total;pos+=g.share;g.end=pos}
 return {range,groups,tracked}
}
function adjustPie(field,value){
 pieState[field]=value
 if(field==='period')pieState.offset=0
 pieState.selected=null
 $('#studyPie').innerHTML=pieHTML()
}
function choosePie(i){
 const g=pieReport().groups[i];if(!g)return
 pieState.selected=g.key;$('#studyPie').innerHTML=pieHTML()
}
function tapPie(e){
 let r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 if(Math.hypot(x,y)<r.width*.265)return adjustPie('selected',null)
 let a=(Math.atan2(x,-y)/(Math.PI*2)+1)%1
 choosePie(pieReport().groups.findIndex(g=>a<g.end))
}
function pieHTML(){
 const {range,groups,tracked}=pieReport(),s=pieState,focus=groups.find(g=>g.key===s.selected)
 const colors=groups.map(g=>(focus&&focus!==g?'#ebe8f3':g.color)+' '+100*g.begin+'% '+100*g.end+'%').join(',')
 const percent=g=>g.share<.005?'<1%':Math.round(100*g.share)+'%'
 return `<style>
 #studyPie{font-variant-numeric:tabular-nums;min-width:0;text-align:center}
 #studyPie .tabs{display:flex;background:#f1eff7;border-radius:30px;padding:4px;margin:12px 0 16px}
 #studyPie .tabs button{flex:1;padding:8px 0;border-radius:24px;background:transparent;font-size:13px}
 #studyPie .tabs button[aria-pressed=true]{background:white;color:#6341a0;box-shadow:0 2px 7px #44336415}
 #studyPie .donut{width:min(100%,275px);aspect-ratio:1;margin:20px auto;border-radius:50%;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 18px #38276013}
 #studyPie .core{display:grid;align-content:center;background:white;border-radius:50%;width:53%;height:53%;box-shadow:0 0 10px #33275516;gap:4px}
 #studyPie .legend{width:100%;background:transparent;display:grid;text-align:left;grid-template-columns:10px minmax(0,1fr) auto 44px;align-items:center;gap:8px;padding:13px 2px;border-top:1px solid #eeeaf5;border-radius:0;font-size:14px}
 #studyPie .legend[aria-pressed=true]{background:#f8f6fc}
 #studyPie .legend small{text-align:right}
 #studyPie .legend span{overflow-wrap:anywhere}
 #studyPie button:disabled{opacity:.3;cursor:default}
 #studyPie label{display:flex;align-items:center;justify-content:center;gap:8px;margin:8px 0;color:#706784;font-size:13px}
 #studyPie input{margin:0;width:17px;height:17px}
 </style>
 <div class=row><h3>Subjects & projects</h3><button onclick="pieState.offset=0;adjustPie('period',0)">Today</button></div>
 <div class=tabs>${['Day','Week','Month','Year'].map((t,i)=>`<button aria-pressed="${i===s.period}" onclick="adjustPie('period',${i})">${t}</button>`).join('')}</div>
 <div style="display:flex;gap:4px;align-items:center;justify-content:space-between"><button aria-label="Previous period" onclick="adjustPie('offset',${s.offset-1})">‹</button><b>${range.title}</b><button aria-label="Next period" ${s.offset===0?'disabled':''} onclick="adjustPie('offset',${s.offset+1})">›</button></div>
 <div class=donut onclick="tapPie(event)" style="background:${colors?'conic-gradient('+colors+')':'#edeaf5'}">
 <div class=core><small>${focus?percent(focus):'Tracked'}</small><b style="font-size:clamp(15px,4vw,21px)">${clockText(focus?focus.seconds:tracked)}</b>${focus?'<small>Tap to reset</small>':''}</div></div>
 ${focus?`<b>${esc(focus.name)}</b><br><small>Total tracked · ${clockText(tracked)}</small>`:''}
 ${!tracked?'<p>No sessions yet. Pick a subject when you start a timer or log time.</p>':''}
 ${groups.map((g,i)=>`<button class=legend aria-pressed="${focus===g}" onclick="${focus===g?"adjustPie('selected',null)":'choosePie('+i+')'}"><span style="border-radius:100%;height:10px;background:${g.color}"></span><span>${esc(g.name)}</span><b>${clockText(g.seconds)}</b><small>${percent(g)}</small></button>${focus===g?g.items.map(l=>`<div style="display:flex;justify-content:space-between;gap:8px;text-align:left;background:#faf9fc;padding:9px"><small>${esc(l.title)} · ${esc(l.date)}</small><small>${clockText(Math.round(l.min*60))}</small></div>`).join(''):''}`).join('')}
 <label><input type=checkbox ${s.showRest?'checked':''} onchange="adjustPie('showRest',this.checked)"> Include untracked time</label>
 ${s.showRest?'<small>Elapsed time minus logged sessions, down to zero.</small>':''}`
}

function render(n=page){
page=n
let {dreams,tasks,logs}=data
$('nav').innerHTML=['Today','Vision board','Activity'].map((t,i)=>btn(t,'render('+i+')',i==n?'active':'link')).join('')
let list=tasks.filter(t=>!t.done||t.done==day()),done=list.filter(t=>t.done).length
let days=Array.from({length:7},(_,i)=>day(i-6)),mins=days.map(d=>sum(logs.filter(l=>l.date==d)))
let cards=dreams.map((g,i)=>{
let ts=tasks.filter(t=>t.g==g.id),k=ts.filter(t=>t.done).length
return `<article><div class=cover style="background-image:${g.img?'url('+g.img+')':['linear-gradient(130deg,#dfd2fc,#bba6ef)','linear-gradient(135deg,#c3e0fb,#92bbd5)','linear-gradient(125deg,#ffdfc5,#f6b9be)'][i%3]}">${g.img?'':['🎓','🤖','✈️'][i%3]}</div><h3>${esc(g.title)}</h3><p>${esc(g.note||'')}</p><small>${k} of ${ts.length} tasks complete · ${time(sum(logs.filter(l=>l.g==g.id)))}</small><progress value="${k}" max="${ts.length||1}"></progress><div class=row>${btn('Edit vision','edit(0,'+g.id+')')}${btn('+ Task','edit(1,null,'+g.id+')')}</div></article>`}).join('')
let board='<div class=row><h2>My vision board</h2>'+btn('＋ Add vision','edit(0)')+'</div><div class=cards>'+cards+'</div>'
$('main').innerHTML=n==1?board:n==2?`<div class=row><h2>Activity · ${time(sum(logs))}</h2>${btn('＋ Log time','edit(2)','primary')}</div><article style="margin:18px 0"><div class=row><h2>Tasks</h2>${btn('＋ Add task','edit(1)')}</div><p>${done} of ${list.length} tasks complete</p>${list.map(t=>`<section><input aria-label="Complete task" type=checkbox ${t.done?'checked':''} onchange="toggle(${t.id})"><div style="${t.done?'text-decoration:line-through':''}">${esc(t.title)}<small>✦　${goal(t.g)}</small></div>${btn('•••','edit(1,'+t.id+')')}</section>`).join('')}</article>
<article><h3>Study & work sessions</h3>${[...logs].sort((a,b)=>b.date.localeCompare(a.date)).map(l=>`<section><div>${esc(l.title)}<small>${l.date} · ${esc(subjectName(subjectId(l))||"General")} · ${goal(l.g)}</small></div>${time(l.min)}${btn('Edit','edit(2,'+l.id+')')}</section>`).join('')||'Log your first session to see it here.'}<h3>Completed tasks</h3>${tasks.filter(t=>t.done).map(t=>'<section><div>'+esc(t.title)+'<small>'+t.done+' · '+goal(t.g)+'</small></div>'+btn('Reopen','toggle('+t.id+')')+'</section>').join('')||'Check off a task to record it here.'}</article>`:
`<div class=hero>${art}<div class=tag>${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}).toUpperCase()}</div><h1>Hello <i>✧</i></h1><p>${mins[6]?time(mins[6])+' of focused work today.':'What will bring you closer to your dreams today?'}</p>${btn('＋ Log study or work','edit(2)','primary')}</div>
<div id=timer></div><div id=subjects></div><article style="margin:22px 0"><div class=row><h2>Focus time</h2><small>Last 7 days</small></div><div class=row style="border-bottom:1px solid #eeeaf5;padding-bottom:12px"><strong style="color:#7047b0;font-size:23px">${clockText(Math.round(mins.reduce((a,b)=>a+b,0)*60))}</strong>${btn('View activity →','render(2)')}</div><div id=studyPie style="max-width:540px;margin:12px auto 0">${pieHTML()}</div></article>`+board
$('main').innerHTML+='<footer><small>Local copy on this device</small> '+btn('Export backup','backup()')+btn('Import backup','document.querySelector("#restore").click()')+'<input hidden type=file id=restore accept=".json" onchange="restoreFile(this)"></footer>'
showTimer();drawTargets()
}
function toggle(id){let t=data.tasks.find(t=>t.id==id);t.done=t.done?null:day();save()}
function edit(k,id=null,g=-1){
let a=[data.dreams,data.tasks,data.logs][k],old=a.find(x=>x.id===id),x=old||{g}
form.innerHTML=`<h2>${old?'Edit':'New'} ${['vision','task','session'][k]}</h2><label>${['My dream','Next step','What did you work on?'][k]}<input required pattern=".*\\S.*" maxlength=150 name=title value="${esc(x.title||'')}"></label>`+(k?`<label>Vision<select name=g><option value="-1">General</option>${data.dreams.map(d=>'<option value="'+d.id+'" '+(x.g==d.id?'selected':'')+'>'+esc(d.title)+'</option>').join('')}</select></label>`:`<label>Why it matters<textarea name=note>${esc(x.note||'')}</textarea></label><label>Cover photo<input type=file accept="image/*" name=photo></label>`)+(k==2?`${subjectSelect(subjectId(x))}<label>Minutes<input name=min type=number required step=any min=0 max=1440 value="${x.min||30}"></label><label>Date<input required name=date type=date max="${day()}" value="${x.date||day()}"></label>`:'')+`<div class=row>${old?'<button type=button id=del>Delete</button>':''}<button type=button onclick="modal.close()">Cancel</button><button class=primary>Save</button></div>`
if(old)$('#del').onclick=()=>{if(confirm(k?'Delete this entry?':'Delete vision? Linked tasks and sessions will move to General.')){if(!k)[...data.tasks,...data.logs].forEach(t=>{if(t.g==id)t.g=-1});a.splice(a.indexOf(old),1);save()}}
form.onsubmit=async e=>{e.preventDefault();let v=Object.fromEntries(new FormData(form)),file=v.photo;delete v.photo
if(k)v.g=+v.g
if(k==2){v.min=+v.min;v.sid=+v.sid}
if(file?.size){try{let b=await createImageBitmap(file),c=document.createElement('canvas');c.width=680;c.height=320;let r=Math.max(680/b.width,320/b.height);c.getContext('2d').drawImage(b,(680-b.width*r)/2,(320-b.height*r)/2,b.width*r,b.height*r);v.img=c.toDataURL('image/jpeg',.8)}catch{return alert('Choose a JPG or PNG photo.')}}
if(old)Object.assign(old,v);else a.unshift({...v,id:Date.now()});save()}
modal.showModal()}
function backup(){let a=document.createElement('a');a.download='Bloom-'+day()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(data)]));a.click()}
async function restoreFile(el){try{let d=JSON.parse(await el.files[0].text());for(let k of ['dreams','tasks','logs'])if(!Array.isArray(d[k])||d[k].some(x=>!Number.isSafeInteger(x.id)||typeof x.title!='string'||(x.img!==undefined&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.img))||(x.done!=null&&!/^\d{4}-\d\d-\d\d$/.test(x.done))||(k=='logs'&&(!Number.isFinite(x.min)||!/^\d{4}-\d\d-\d\d$/.test(x.date)))))throw Error()
if(d.subjects!==undefined&&(!Array.isArray(d.subjects)||d.subjects.some(z=>!Number.isSafeInteger(z.id)||typeof z.name!='string'||!Number.isInteger(z.minutes)||z.minutes<(z.project?0:1)||z.minutes>1440)))throw Error()
if(!d.dreams.length&&!d.tasks.length&&!d.logs.length&&!d.subjects?.length)throw Error()
if(localStorage.pagesBloom||timer||session)return alert('To prevent overwriting progress, import only in an empty, unconnected browser. Keep both backups.')
if(confirm('Import '+d.logs.length+' sessions, '+d.tasks.length+' tasks, '+d.dreams.length+' visions and '+(d.subjects||[]).length+' subjects? Check these counts first.')){
if(db)await record('original',d)
localStorage.pagesBloom=JSON.stringify(d);data=d;render();sync()}}catch{alert('Cannot restore this backup. Check file and storage space.')}}
let timer=JSON.parse(localStorage.pagesBloomTimer||'null'),notice=''
function trackColor(id){
 const colors=['#3579e7','#da4464','#229679','#a65cda','#d87533','#258da8','#7063db','#b37c18']
 const index=subjects().findIndex(s=>s.id===id)
 return index<0?'#858198':colors[index]||'hsl('+((index*137)%360)+',55%,42%)'
}
function stopwatchList(){
 return `<article style="margin-top:20px">
 <div class=row><h2>Stopwatch</h2>${btn('＋ Project','projectForm()')}</div>
 <small>Tap play to start. Stop when you finish.</small>
 <div style="margin-top:14px">${subjects().filter(s=>!s.hidden).map(s=>{
 const c=trackColor(s.id)
 return `<section style="gap:10px;padding:12px 0">
 <button aria-label="Start ${esc(s.name)}" onclick="playTrack(${s.id})" style="background:${c};border-radius:50%;padding:0 0 0 3px;color:white;width:42px;height:42px;flex:none;font-size:17px">▶</button>
 <div style="min-width:0"><b>${esc(s.name)}</b><small>${s.project?'Project':'Subject'} · ${clockText(stats(s).completed)} today</small></div>
 <button aria-label="Settings for ${esc(s.name)}" onclick="projectForm(${s.id})" style="padding:10px;background:transparent;color:#75648d">•••</button></section>`
 }).join('')||'<p>Add a project or a subject to start tracking.</p>'}</div>${subjects().some(s=>s.hidden)?'<details><summary>Hidden projects</summary>'+subjects().filter(s=>s.hidden).map(s=>btn('Show '+esc(s.name),'unhideProject('+s.id+')')).join('')+'</details>':''}</article>`
}
function projectForm(id){
 const item=subjects().find(s=>s.id===id)
 form.innerHTML=`<h2>${item?'Tracking settings':'New project'}</h2>
 ${!item||item.project?`<label>Project name<input name=project required maxlength=80 placeholder="Robotics Projects" value="${esc(item?.name||'')}"></label>`:`<p>${esc(item.name)}</p>`}
 <label>Linked vision<select name=vision><option value="-1">General</option>${data.dreams.map(g=>`<option value="${g.id}" ${item?.vision===g.id?'selected':''}>${esc(g.title)}</option>`).join('')}</select></label>
 <div class=row>${item?.project?'<button type=button id=archive>Hide</button>':''}<button type=button onclick="modal.close()">Cancel</button><button class=primary>Save</button></div>`
 if(item?.project)$('#archive').onclick=()=>{item.hidden=true;save()}
 form.onsubmit=e=>{
 e.preventDefault()
 const name=form.elements.project?.value.trim()||(!item?.project&&item?.name)
 if(!name)return alert('Enter a project name.')
 const match=subjects().find(s=>s!==item&&s.name.toLowerCase()===name.toLowerCase())
 if(match?.hidden&&!item){match.hidden=false;save();return}
 if(match)return alert('This name is already in use.')
 const vision=+form.elements.vision.value
 if(item)Object.assign(item,{name,vision})
 else subjects().push({id:Date.now(),name,vision,project:true,minutes:0})
 save()
 }
 modal.showModal()
}
function playTrack(id){
 if(timer)return
 const s=subjects().find(x=>x.id===id)
 if(!s)return
 const now=Date.now()
 timer={id:now,sid:id,g:data.dreams.some(g=>g.id===s.vision)?s.vision:-1,title:s.name,stopwatch:true,total:Number.MAX_SAFE_INTEGER,used:0,start:now}
 remember()
 $('#timer')?.scrollIntoView?.({block:'nearest'})
}
function unhideProject(id){subjects().find(s=>s.id===id).hidden=false;save()}
function showTimer(){
let box=$('#timer');if(!box)return
box.innerHTML=(timer?'':stopwatchList())+'<article style="margin-top:20px"><div class=row><h2>'+(timer?.stopwatch?'Stopwatch':'Focus timer')+'</h2><small id=status></small></div>'+(timer?
`<div class=row style="flex-wrap:wrap"><div style="flex:1;min-width:155px"><strong>${esc(timer.title)}</strong><br><small>${goal(timer.g)}</small></div><b id=clock style="font:36px monospace;color:#7047b0"></b><div>${btn(timer.start?'Pause':'Resume','pauseTimer()','primary')} ${btn(timer.stopwatch?'■ Stop & save':'Finish & log','finishTimer()','')} ${btn('Discard','discardTimer()')}</div></div>`:
`<form id=focus style="display:flex;align-items:end;gap:12px;flex-wrap:wrap"><label style="flex:2;min-width:180px;margin:0">Vision<select name=g required><option value="">Choose a dream</option>${data.dreams.map(d=>'<option value="'+d.id+'">'+esc(d.title)+'</option>').join('')}<option value="-1">General</option></select></label>${subjectSelect()}<label style="flex:2;min-width:170px;margin:0">Study topic<input name=topic placeholder="e.g. Control Systems" maxlength=100></label><label style="width:95px;margin:0">Minutes<input type=number name=duration min=1 max=720 value=25 required></label><button class=primary style="height:44px">▶ Start timer</button></form>`)+'</article>'
if(!timer){$('#status').textContent=notice||'Auto-log on completion'
$('#focus').onsubmit=e=>{e.preventDefault();let v=new FormData(e.target),now=Date.now();timer={id:now,sid:+v.get('sid'),g:+v.get('g'),title:v.get('topic').trim()||subjectName(+v.get('sid'))||'Study session',total:+v.get('duration')*60000,used:0,start:now};remember()}}
else tick()
}
function remember(){if(timer)localStorage.pagesBloomTimer=JSON.stringify(timer);else localStorage.removeItem('pagesBloomTimer');showTimer();drawTargets();queueSync()}
function elapsed(){return Math.min(timer.total,timer.used+(timer.start?Math.max(0,Date.now()-timer.start):0))}
function pauseTimer(){timer.used=elapsed();timer.start=timer.start?0:Date.now();remember()}
function discardTimer(){if(confirm('Discard this session without logging it?')){timer=null;notice='';remember()}}
function finishTimer(){
let t=timer;if(!t)return
let ms=elapsed(),end=ms===t.total&&t.start?t.start+t.total-t.used:Date.now()
let min=Math.max(1,Math.floor(ms/1000))/60
let entry={id:t.id,sid:t.sid,title:t.title,g:t.g,min,date:new Date(end).toLocaleDateString('sv-SE')}
if(!data.logs.some(l=>l.id===t.id))data.logs.unshift(entry)
try{localStorage.pagesBloom=JSON.stringify(data);queueSync()}catch{timer.used=ms;timer.start=0;timer.blocked=true;localStorage.pagesBloomTimer=JSON.stringify(timer);alert('Storage full. Export a backup and free space, then choose Finish & log.');return}
if(t.stopwatch)Object.assign(pieState,{offset:0,period:0,selected:null})
notice='Saved · '+clockText(Math.round(min*60));timer=null;remember();render()
}
function tick(){
if(!timer)return
if(timer.stopwatch){
 const stamp=clockText(Math.floor(elapsed()/1000))
 document.title=stamp+' · Bloom'
 if($('#clock')){$('#clock').textContent=stamp;$('#status').textContent=timer.start?'Tracking':'Paused'}
 return
}
let left=Math.ceil((timer.total-elapsed())/1000)
if(!left&&!timer.blocked)return finishTimer()
let stamp=Math.floor(left/60).toString().padStart(2,'0')+':'+String(left%60).padStart(2,'0')
document.title=stamp+' · Bloom'
if($('#clock')){$('#clock').textContent=stamp;$('#status').textContent=timer.start?'Focusing':'Paused'}
}
window.addEventListener('storage',e=>{
if(e.key==='pagesBloom')data=JSON.parse(e.newValue)
if(e.key==='pagesBloomTimer')timer=JSON.parse(e.newValue)
render()
})
function subjects(){return data.subjects??=[].map((name,i)=>({name,id:i+1,minutes:60}))}
function subjectName(id){return subjects().find(s=>s.id===id)?.name}
function subjectId(l){return l.sid??subjects().find(s=>s.name.toLowerCase()===l.title?.trim().toLowerCase())?.id??0}
function subjectSelect(id=0){return `<label style="flex:2;min-width:170px;margin:0">Subject<select name=sid><option value=0>No subject</option>${subjects().map(s=>`<option value="${s.id}" ${s.id===id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`}
function duration(sec){return Math.floor(sec/3600)+'h '+Math.floor(sec%3600/60)+'m'+(sec%60?' '+sec%60+'s':'')}
function stats(s){
let completed=data.logs.filter(l=>l.date===day()&&subjectId(l)===s.id).reduce((a,l)=>a+Math.round(l.min*60),0)
return {completed,remaining:Math.max(0,s.minutes*60-completed)}}
function drawTargets(){
let box=$('#subjects');if(!box)return
box.innerHTML=`<article><div class=row><h2>Daily study targets</h2>${btn('＋ Subject','targetEdit()')}</div><p>Today · ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long'})} · Resets at midnight</p><div class=targets>${subjects().filter(s=>!s.project).map(s=>{
let {completed,remaining}=stats(s)
return `<div class=subject><div class=row><b>${esc(s.name)}</b>${btn('Edit','targetEdit('+s.id+')')}</div><small>Goal · ${duration(s.minutes*60)}</small><progress value="${completed}" max="${s.minutes*60}"></progress><div class=row><small>Completed<br><strong>${duration(completed)}</strong></small><small>Remaining<br><strong>${duration(remaining)}</strong></small></div><div style="margin-top:12px">${remaining?'':'✓ Target reached　'}${timer?'':btn('▶ Study','chooseSubject('+s.id+')')}${btn('＋ Log','logSubject('+s.id+')')}</div></div>`}).join('')}</div></article>`
}
function chooseSubject(id){let f=$('#focus').elements;f.sid.value=id;if(data.dreams.some(d=>d.id===0))f.g.value=0;if(!f.g.value)f.g.value=-1;$('#timer').scrollIntoView({block:'center'});f.topic.focus()}
function logSubject(id){edit(2,null,data.dreams.some(d=>d.id===0)?0:-1);form.elements.sid.value=id;form.elements.title.value=subjectName(id)}
function targetEdit(id){
let s=subjects().find(t=>t.id===id),m=s?.minutes??60
form.innerHTML=`<h2>${s?'Edit':'New'} daily target</h2><label>Subject name<input name=subject required maxlength=80 value="${esc(s?.name||'')}"></label><div class=row><label>Hours<input name=hours type=number min=0 max=24 required value=${Math.floor(m/60)}></label><label>Minutes<input type=number name=minutes min=0 max=59 required value=${m%60}></label></div><div class=row>${s?'<button type=button id=remove>Remove</button>':''}<button type=button onclick="modal.close()">Cancel</button><button class=primary>Save</button></div>`
if(s)$('#remove').onclick=()=>{if(confirm('Remove this target? Study sessions stay in Activity.')){data.subjects=subjects().filter(t=>t!==s);save()}}
form.onsubmit=e=>{e.preventDefault();let f=form.elements,name=f.subject.value.trim(),minutes=60*Number(f.hours.value)+Number(f.minutes.value)
if(!name||subjects().some(t=>t!==s&&t.name.toLowerCase()===name.toLowerCase()))return alert('Enter a unique subject name.')
if(minutes<1||minutes>1440)return alert('Choose 1 minute to 24 hours.')
if(s){for(let l of data.logs)if(subjectId(l)===s.id)l.sid=s.id;Object.assign(s,{name,minutes})}
else subjects().push({id:Date.now(),name,minutes})
save()}
modal.showModal()
}
let currentDay=day()
const tables=['subjects','dreams','tasks','logs'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function capture(){subjects();return structuredClone({subjects:data.subjects,dreams:data.dreams,tasks:data.tasks,logs:data.logs,timer})}
function reconcile(base,local,remote){
 if(!remote)return local
 let next={},defaults={...starter,subjects:[].map((name,i)=>({id:i+1,name,minutes:60}))}
 for(let table of tables){
  const index=list=>new Map(list.map(x=>[x.id,x]))
  let l=index(local[table]),r=index(remote[table]),b=index(base?.[table]||[]),seed=index(defaults[table])
  next[table]=[]
  for(let id of new Set([...r.keys(),...l.keys()])){
   let a=l.get(id),z=r.get(id),old=b.get(id),item
   if(same(a,z)||same(a,old))item=z
   else if(same(z,old))item=a
   else if(!a||!z)item=a||z
   else if(!base&&same(a,seed.get(id)))item=z
   else if(!base&&same(z,seed.get(id)))item=a
   else {
    item={...z}
    for(let key of new Set([...Object.keys(a),...Object.keys(z)])){
     if(!same(a[key],old?.[key])&&same(z[key],old?.[key]))item[key]=a[key]
    }
    if(table==='tasks'&&a.done&&!z.done&&!old?.done)item.done=a.done
   }
   if(item)next[table].push(item)
  }
 }
 next.logs.sort((a,b)=>b.id-a.id)
 let a=local.timer,z=remote.timer,o=base?.timer||null
 next.timer=same(a,o)?z:same(z,o)?a:!a||!z?(o&&((a||z)?.id===o.id)?null:a||z):a.id>z.id?a:z
 if(next.timer&&next.logs.some(l=>l.id===next.timer.id))next.timer=null
 return next
}
let busy=false,db,offlineReady=false,dirty=0
const statusLine=text=>$('#syncStatus').textContent=text
function record(key,value){return new Promise((resolve,reject)=>{
 const tx=db.transaction('copies',value===undefined?'readonly':'readwrite'),store=tx.objectStore('copies')
 const request=value===undefined?store.get(key):store.put(value,key)
 tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error)
})}
async function prepare(){
 let request=indexedDB.open('BloomPagesBackups',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('copies')
 db=await new Promise((ok,no)=>{request.onsuccess=()=>ok(request.result);request.onerror=no})
 if(!await record('original'))await record('original',capture())
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>offlineReady=true).catch(()=>{})
 sync()
}
function queueSync(){
 dirty++;statusLine(navigator.onLine?'Saving changes…':'Offline · saved here')
 clearTimeout(waitingSync);waitingSync=setTimeout(sync,650)
}
const sessionKey='bloomSessionV1'
let session=JSON.parse(localStorage.getItem(sessionKey)||'null')
async function authorize(grant,info){
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(PROJECT)||!PUBLIC_KEY.startsWith('sb_publishable_'))throw Error('Check config.js')
 const response=await fetch(PROJECT+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify(info),redirect:'error'})
 if(!response.ok)throw Error('Check email, password and project settings.')
 const result=await response.json()
 if(localStorage.pagesBloomOwner&&localStorage.pagesBloomOwner!==result.user.id)throw Error('Use the original account in this browser.')
 localStorage.pagesBloomOwner=result.user.id
 session={access:result.access_token,refresh:result.refresh_token,expires:Date.now()+result.expires_in*1000}
 localStorage.setItem(sessionKey,JSON.stringify(session))
}
function login(){
 form.innerHTML='<h2>Connect to Bloom</h2><p>Use the account created in your Supabase project. Connect only on a personal device. This browser keeps a local copy for offline study.</p><label>Email<input type=email name=email autocomplete=username required></label><label>Password<input type=password name=pass autocomplete=current-password required></label><button type=button onclick="modal.close()">Cancel</button> <button class=primary>Sign in</button><p id=error></p>'
 form.onsubmit=async e=>{e.preventDefault();try{
 await authorize('password',{email:form.elements.email.value.trim(),password:form.elements.pass.value})
 form.reset();modal.close();localStorage.removeItem('pauseBloom');sync()
 }catch(err){$('#error').textContent=err.message}}
 modal.showModal()
}
async function api(query,method='GET',body){
 session=JSON.parse(localStorage.getItem(sessionKey)||'null')
 if(!session)throw Error()
 if(session.expires<Date.now()+60000)await authorize('refresh_token',{refresh_token:session.refresh})
 const res=await fetch(PROJECT+'/rest/v1/bloom_state?'+query,{method,headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+session.access,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(res.status===409)return []
 if(!res.ok)throw Error()
 return res.json()
}

async function sync(){
 $('#connect').textContent=session?'Reconnect account':'Connect account'
 if(!session){statusLine('Local only · connect to sync');return}
 if(localStorage.pauseBloom){statusLine('Sync paused · saved here');return}
 if(!navigator.onLine){statusLine('Offline · saved here');return}
 if(!db||busy||modal.open||document.hidden)return
 busy=true
 try{
 const previous=await record('base'),before=capture(),seq=dirty
 const [head]=await api('select=rev')
 if(!head&&!localStorage.pagesBloom&&!before.timer){statusLine('Connected · waiting for data or your first entry');return}
 const result=!head?{rev:'0',snapshot:null}:head.rev===previous?.rev?head:(await api('select=rev,snapshot'))[0]
 if(dirty!==seq||modal.open||localStorage.pauseBloom)return
 const remote=result.snapshot===undefined?previous.snapshot:result.snapshot
 const merged=!previous&&!localStorage.pagesBloom&&!before.timer&&remote?remote:reconcile(previous?.snapshot,before,remote)
 let rev=result.rev
 if(!same(merged,before)){
  if(document.activeElement?.closest?.('#focus')||$('#focus')?.elements.topic.value||$('#focus')?.elements.sid.value>0&&!timer){statusLine('Sync waiting · finish timer setup');return}
  await record('recent',before)
  if(dirty!==seq||modal.open||localStorage.pauseBloom)return
  const {timer:newTimer,...updated}=merged
  localStorage.pagesBloom=JSON.stringify(updated)
  if(newTimer)localStorage.pagesBloomTimer=JSON.stringify(newTimer);else localStorage.removeItem('pagesBloomTimer')
  data=updated;timer=newTimer;render()
 }
 if(!same(merged,remote)){
  if(localStorage.pauseBloom)return
  const [row]=await api('select=rev'+(rev==='0'?'':'&rev=eq.'+rev),rev==='0'?'POST':'PATCH',{rev:crypto.randomUUID(),snapshot:merged})
  if(!row){queueSync();return}
  rev=row.rev
 }
 if(!previous||rev!==previous.rev)await record('base',{rev,snapshot:merged})
 if(localStorage.pauseBloom)statusLine('Sync paused · saved here');else if(dirty===seq)statusLine('✓ Synced · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))
 else queueSync()
 }catch(e){statusLine('Sync pending · check connection or sign in')}
 finally{busy=false}
}
async function downloadCopy(key){
 const copy=await record(key)
 if(!copy)return alert('No copy available yet.')
 const a=document.createElement('a');a.download='Bloom-'+key+'-'+day()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}));a.click()
}
function syncMenu(){
 form.innerHTML='<h2>Sync & backups</h2><p>Changes save on this device first. Keep Bloom open while online to sync with your other devices. '+(offlineReady?'Offline launch is ready.':'Keep this page open to work offline. Offline launch is not confirmed.')+'</p><p>Backups belong to this browser. Download a copy before clearing site data.</p><div style="display:grid;gap:10px"><button type=button onclick="downloadCopy(\'original\')">Download pre-sync backup</button><button type=button onclick="downloadCopy(\'recent\')">Download last local copy before merge</button><button type=button id=pauseCloud>'+(localStorage.pauseBloom?'Resume sync':'Pause sync on this device')+'</button><button class=primary>Close & check sync</button></div>'
 $('#pauseCloud').onclick=()=>{if(localStorage.pauseBloom)localStorage.removeItem('pauseBloom');else localStorage.pauseBloom='yes';modal.close();sync()}
 form.onsubmit=e=>{e.preventDefault();modal.close();sync()};modal.showModal()
}
addEventListener('online',sync);addEventListener('offline',sync);addEventListener('pageshow',sync)
document.addEventListener('visibilitychange',sync)
setInterval(sync,20000)
var waitingSync;render();tick();setInterval(()=>{if(timer)tick();else document.title='Bloom · Study planner'
if(day()!==currentDay&&!modal.open){currentDay=day();render()}},500)

prepare().catch(()=>statusLine('Sync paused · check browser storage'))
