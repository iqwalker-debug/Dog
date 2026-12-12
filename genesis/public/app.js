'use strict'
const $=id=>document.getElementById(id)
const modules={
'Hiring':['List a role, the duties, selection criteria and review owner.','Time to fill (days)'],
'Licensing':['Record the license scope, issuing body, renewal date and evidence.','Renewals on time (%)'],
'Franchising':['Document a repeatable process and test it at a second site.','Verified processes (%)'],
'Finance':['Compare collected receipts and costs for the same period. Exclude transfers.','Operating margin (%)'],
'Marketing':['Compare acquisition costs with customers who paid.','Cost per paying customer ($)'],
'Operations':['Check actual site, staffing and compatibility before accepting work.','Verified staffed visits (%)'],
'Formation':['Track filing evidence, approval dates and missing documents.','Open formation items'],
'Company structure':['Assign decision rights, backup coverage and escalation paths.','Roles with backup (%)'],
'Goals':['Define one outcome, a deadline and the source used to measure it.','Monthly collected revenue ($)'],
'Benchmarks':['Use a comparable peer and period. Document how the measure was defined.','Peer median (%)'],
'Competition':['Record a dated, public competitor offer and compare like services.','Comparable service price ($)'],
'Standards':['Set the acceptance test and record exceptions.','Checks passed (%)'],
'Performance':['Compare observed results to a target for the same period.','On-time services (%)'],
'Liability':['Track coverage gaps and unresolved incidents by reference only.','Unresolved coverage questions'],
'Legal compliance':['Record jurisdiction, review deadline and qualified reviewer. This is a tracking tool only.','Items awaiting review'],
'Integrity':['Track conflicts, evidence gaps and independent review.','Open concerns'],
'Customer service':['Track response time and service recovery. Open a customer case for disputes.','First response (minutes)']}
const queues=['HR reconciliation','Customer reconciliation']
const groups={'Workspace':['Overview','Audit','30-day pilot'],'Resolution':queues,'Business':Object.keys(modules)}
const sections=Object.values(groups).flat(),key='genesis-pilot-1'
let page='Overview',db=[],demo=false,stored=[]
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const states=['Open','Review','Follow-up','Closed']
function valid(r){
 if(!r||typeof r!=='object'||!Object.values(r).every(x=>typeof x==='string'&&x.length<=500))return false
 if(!/^\d{4}-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)return false
 if(r.area==='30-day pilot')return r.date>='2026-12-13'&&r.date<='2027-01-11'&&['manual','assisted','missed','falseAlerts'].every(k=>r[k]&&Number.isFinite(+r[k])&&+r[k]>=0)&&+r.manual>0&&Number.isInteger(+r.missed)&&Number.isInteger(+r.falseAlerts)
 if(!states.includes(r.state)||!r.owner?.trim()||!r.name?.trim()||!r.action?.trim())return false
 if(queues.includes(r.area))return /^[A-Za-z0-9_-]{1,32}$/.test(r.name)&& (r.state!=='Closed'||['first','second','source','resolution','follow'].every(k=>r[k]?.trim())&&r.objection==='')
 return Object.hasOwn(modules,r.area)&&['target','actual'].every(k=>r[k]!==undefined&&Number.isFinite(+r[k]))&&['at least','at most'].includes(r.direction)&&!!r.metric?.trim()&&(r.state!=='Closed'||(r.source?.trim()&&!r.objection))
}
function validate(xs){
 if(!Array.isArray(xs)||!xs.every(valid))throw Error('Invalid records or missing evidence.')
 const codes=xs.map(r=>r.area+'|'+(r.area==='30-day pilot'?r.date:r.name.trim().toLowerCase()))
 if(new Set(codes).size!==codes.length)throw Error('Duplicate code or pilot date. Edit the existing entry.')
 return xs
}
function save(xs){
 validate(xs)
 if(!demo){localStorage.setItem(key,JSON.stringify(xs));stored=xs}
 db=xs
}
try{db=stored=validate(JSON.parse(localStorage.getItem(key)||'[]'))}catch{$('info').textContent='Storage unavailable or invalid. Use a private browser profile with local storage.'}
for(const [g,items] of Object.entries(groups)){
 $('nav').insertAdjacentHTML('beforeend','<small>'+g+'</small>')
 for(const s of items){
 $('navPicker').add(new Option(s,s))
 $('nav').insertAdjacentHTML('beforeend',s==='Audit'?'<a href="audit.html">Audit ↗</a>':'<button data-go="'+s+'">'+s+'</button>')
 }}
const field=(label,k,type='text',v='',req=true)=>'<label>'+label+'<input name="'+k+'" type="'+type+'" maxlength="500" '+(req?'required ':'')+(type==='number'?'step="any" ':'')+'value="'+esc(v)+'"></label>'
const pick=(k,label,opts,v)=>'<label>'+label+'<select name="'+k+'">'+opts.map(o=>'<option '+(v===o?'selected':'')+'>'+o+'</option>').join('')+'</select></label>'
const go=s=>'<button data-go="'+s+'">'+s+' →</button>'
const count=(label,n)=>'<article>'+label+'<b class=num>'+esc(n)+'</b></article>'
function flag(r){
 if(r.objection?.trim()||!r.source?.trim())return 'Hold'
 if(queues.includes(r.area))return r.state
 if(!r.actual||!r.target)return 'Unmeasured'
 return (r.direction==='at least'?+r.actual>=+r.target:+r.actual<=+r.target)?'On target':'Off target'
}
function item(r){
 const f=flag(r)
 return '<div class="row"><div class=bar><b>'+esc(r.name||r.date)+'</b><span class="tag '+(['On target','Closed'].includes(f)?'good':'flag')+'">'+esc(f)+'</span></div><p>'+esc(r.area)+' · '+esc(r.owner)+' · '+esc(r.date)+' · '+esc(r.state)+'</p>'+(r.metric?'<p>'+esc(r.metric)+' · '+esc(r.actual||'—')+' / '+esc(r.direction)+' '+esc(r.target||'—')+'</p>':'')+'<p>'+esc(r.action)+'</p>'+(r.objection?'<p class=flag>'+esc(r.objection)+'</p>':'')+'<button data-edit="'+db.indexOf(r)+'">Review</button></div>'
}
function overview(){
 const open=db.filter(r=>r.state&&r.state!=='Closed').sort((a,b)=>a.date.localeCompare(b.date))
 const held=db.filter(r=>r.state&&flag(r)==='Hold')
 return '<h1>Business overview</h1><p>Follow up on decisions, disputed records and missing evidence.</p><div class=hero><small>Audit desk</small><h2>Do the records agree?</h2><p>Compare bookings, calendar entries and receipts. Inspect every difference before deciding.</p><a href="audit.html">Open audit →</a></div><div class=grid>'+count('Open items',open.length)+count('On hold',held.length)+count('Pilot days',db.filter(r=>!r.state).length+'/30')+'</div><div class=pair>'+queues.map((q,i)=>'<article><h2>'+q+'</h2><p>'+open.filter(r=>r.area===q).length+' active · '+(i?'Service disputes and remedies':'Team concerns and follow-up')+'</p>'+go(q)+'</article>').join('')+'</div><article><div class=bar><h2>Review queue</h2>'+go('Goals')+'</div>'+(open.map(item).join('')||'<p>No open entries. Add a goal or try fictional cases.</p>')+'</article><div class=bar>'+go('30-day pilot')+'<button id=sample>'+(demo?'Exit sample':'Try sample cases')+'</button></div>'
}
function pilot(rows,r){
 let values=rows.map(x=>100*(1-x.assisted/x.manual)).sort((a,b)=>a-b),n=values.length
 const median=n?(values[Math.floor(n/2)]+values[Math.floor((n-1)/2)])/2:null
 const misses=rows.reduce((s,x)=>s+Number(x.missed),0)
 return '<h1>30-day pilot</h1><p>Dec 13, 2026 – Jan 11, 2027 · Central time</p><progress max=30 value="'+n+'"></progress><div class=grid>'+count('Days logged',n)+count('Median saved',n?median.toFixed(1)+'%':'—')+count('Missed issues',misses)+'</div><article><h2>'+(misses?'Hold · missed issue':n<10?'Insufficient paired reviews':median>=20-1e-9?'Proposed threshold met':'Below threshold')+'</h2>Compare the same records both ways. Include setup, verification and corrections. Use one pair per day. Proposed threshold is 10 or more pairs, median time saved of 20% or more and no missed confirmed issues. Time alone cannot prove savings in dollars.</article><form>'+field('Review date','date','date',r.date)+'<div class=pair>'+field('Manual minutes','manual','number',r.manual)+field('Assisted minutes','assisted','number',r.assisted)+field('Confirmed issues missed','missed','number',r.missed)+field('False alerts','falseAlerts','number',r.falseAlerts)+'</div>'+submit()+'</form>'+rows.map(x=>'<article class=bar>'+esc(x.date)+' · '+esc(x.manual)+' → '+esc(x.assisted)+' min · '+esc(x.falseAlerts)+' false alerts <button data-edit="'+db.indexOf(x)+'">Edit</button></article>').join('')
}
const submit=()=>'<div role=alert class=warn></div><button class=primary>Save entry</button>'
function editor(rows,r,i){
 const q=queues.includes(page),hr=queues[0]===page
 const f=(label,k,required=false)=>field(label,k,'text',r[k],required)
 return '<h1>'+page+'</h1><p>'+(q?'Use codes and brief neutral summaries only. Keep original records in a restricted system. Close only after review of both accounts and follow-up.':modules[page][0])+'</p>'+rows.map(item).join('')+'<form><h2>'+(i>=0?'Review entry':'New entry')+'</h2><div class=pair>'+f(q?'Case code':'Objective','name',true)+f('Review owner role','owner',true)+field('Next review','date','date',r.date)+pick('state','Status',states,r.state)+'</div>'+(q?f(hr?'Employee account':'Customer account','first')+f(hr?'Other party account':'Service team account','second')+f('Proposed remedy or agreement','resolution')+f('Follow-up result','follow'):'<div class=pair>'+field('Measure and units','metric','text',r.metric??modules[page][1])+pick('direction','Target rule',['at least','at most'],r.direction)+field('Target','target','number',r.target,false)+field('Actual','actual','number',r.actual,false)+'</div>')+f('Evidence reference','source')+f('Open objection and consequence','objection')+f('Next step or final action','action',true)+submit()+'</form>'
}
function view(s,i=-1){
 if(s==='Audit'){location.href='audit.html';return}
 page=s;$('navPicker').value=s
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('chosen',b.dataset.go===s))
 let rows=db.filter(r=>r.area===s),r=db[i]||{}
 $('app').innerHTML=(demo?'<p class=flag>Fictional sample · changes are temporary. <button id=leave>Exit sample</button></p>':'')+(s==='Overview'?overview():s==='30-day pilot'?pilot(rows,r):editor(rows,r,i))
 let form=document.querySelector('form')
 if(form)form.onsubmit=e=>{
 e.preventDefault();let row={...Object.fromEntries(new FormData(form)),area:s}
 try{if(!valid(row))throw Error(s==='30-day pilot'?'Use an in-range date, positive manual time, nonnegative assisted time and whole issue counts.':'Check fields and case code. Closure needs evidence and no objections. Cases also require both accounts, a remedy and follow-up.')
 let xs=db.slice();xs[i<0?xs.length:i]=row;save(xs);view(s)}catch(err){form.querySelector('.warn').textContent=err.message}}
 if(i>=0)form.scrollIntoView();else scrollTo(0,0)
}
$('navPicker').onchange=e=>view(e.target.value)
document.onclick=e=>{
 let b=e.target
 if(b.dataset.go)view(b.dataset.go)
 if(b.dataset.edit)view(db[b.dataset.edit].area,Number(b.dataset.edit))
 if(['sample','leave'].includes(b.id)){
 demo=!demo;db=demo?queues.map((area,i)=>({area,name:i?'C-101':'H-101',date:'2026-12-15',owner:'Reviewer',state:'Review',first:i?'Visit time disputed':'Shift change disputed',second:'Checking original schedule',source:'Log A',objection:'Timing unresolved. Review required.',action:'Compare original and revised schedule',resolution:'',follow:''})):stored;view('Overview')}
}
$('export').onclick=()=>{let a=document.createElement('a');a.download=demo?'sample.json':'genesis-workspace.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value='';try{if(demo||f.size>2000000)throw Error('Exit sample and choose a JSON file under 2 MB.');let rows=validate(JSON.parse(await f.text()));save([...db,...rows]);view('Overview');$('info').textContent='Imported '+rows.length+' records.'}catch(err){$('info').textContent=err.message}}
view(page)
