'use strict'
const panels=['Overview','Operations desk','Money','Growth','Genesis AI']
const labels=['Home','Operations','Money','Growth','Genesis AI']
const areas=[
 ['Overview','Goals','30-day pilot','Brand'],
 ['Operations desk','Visits','Team','Pipeline','Renewals','Operations','Customer service','Hiring','Company structure','Standards','Licensing','Formation','Legal compliance','Liability','Integrity'],
 ['Money','Ledger','Finance','Audit'],
 ['Growth','Campaigns','Marketing','Competition','Benchmarks','Franchising','Performance'],
 ['Genesis AI','Profit desk','Frameworks','Readings','Reconciliations','Visions','Research','Axioms','Deductions','Surveys','Proofs','Trials','Reviews','Decisions']]
const icons=['M3 10 12 3 21 10V21H14V14H10V21H3Z','M4 6H20V21H4ZM8 3V9M16 3V9M4 12H20','M3 6H21V19H3ZM21 10H14V15H21M4 6L16 3','M3 18L9 12L13 15L21 6M14 6H21V13','M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z']
const shortDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date())
const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const today=shortDate()
const list=k=>db.filter(r=>r.area===k)
const fmt=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100)
const cents=s=>Number(milli(s)/10n)
const rate=(n,d)=>d>0?(100*n/d).toFixed(1)+'%':'—'
const btn=(area,label=area)=>'<button data-go="'+area+'">'+esc(label)+'</button>'
const tile=(label,value,note)=>'<article class=metric><small>'+esc(label)+'</small><b>'+esc(value)+'</b><span>'+esc(note)+'</span></article>'
let tab=0
$('primary').innerHTML=labels.map((l,i)=>'<button data-go="'+panels[i]+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+l+'</button>').join('')
function activate(s){
 tab=areas.findIndex(items=>items.includes(s));if(tab<0)tab=0
 document.body.classList.add('business')
 const brand=list('Brand')[0]
 document.body.dataset.accent=brand?.accent||'Mint'
 $('primary').hidden=false
 $('primary').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-current',String(i===tab)))
 $('topics').innerHTML='<small>'+esc(brand?.title||'Genesis Axiom AI')+' · '+labels[tab]+'</small><div class=chips>'+areas[tab].map(k=>'<button data-go="'+k+'" aria-pressed="'+(k===s)+'">'+esc(k===panels[tab]?labels[tab]:k)+'</button>').join('')+'</div>'
 $('topics').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function openAudit(){
 if(lane!==0||!secret)return
 $('auditFrame').src='audit.html';$('auditDesk').showModal()
}
$('backDesk').onclick=()=>$('auditDesk').close()
$('auditDesk').onclose=()=>{$('auditFrame').src='about:blank';resetClock()}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===$('auditFrame').contentWindow&&e.data==='audit-active')resetClock()})
document.addEventListener('click',e=>{
 if(e.target.closest('.hero a')){e.preventDefault();openAudit()}
})
function theme(light){
 document.body.classList.toggle('light',light)
 $('theme').textContent=light?'Dark':'Light'
 // The accessible name must contain the visible word (WCAG 2.5.3).
 $('theme').setAttribute('aria-label','Switch to '+(light?'dark':'light')+' theme')
}
try{theme(localStorage.getItem('genesis-theme')==='light')}catch{}
$('theme').onclick=()=>{theme(!document.body.classList.contains('light'));try{localStorage.setItem('genesis-theme',document.body.classList.contains('light')?'light':'dark')}catch{}}
let start
$('app').addEventListener('touchstart',e=>{
 start=lane===0&&e.touches.length===1&&!e.target.closest('input,select,button,form,a,details,.plot')?e.touches[0]:null
},{passive:true})
$('app').addEventListener('touchend',e=>{
 if(!start)return
 const p=e.changedTouches[0],dx=p.clientX-start.clientX,dy=p.clientY-start.clientY
 if(start.clientX>36&&Math.abs(dx)>95&&Math.abs(dy)<40&&!$('app').querySelector('form'))view(panels[Math.max(0,Math.min(4,tab+(dx<0?1:-1)))])
 start=null
},{passive:true})
function balance(rows){
 const total=k=>rows.filter(r=>r.kind===k).reduce((s,r)=>s+cents(r.amount),0)
 const receipts=total('Receipt')-total('Refund'),costs=total('Expense')
 return {receipts,costs,net:receipts-costs}
}
function windowRows(k,n=30,end=today){return list(k).filter(r=>r.date>=shift(end,1-n)&&r.date<=end)}
function totals(){
 const cash=windowRows('Ledger').filter(r=>r.kind!=='Transfer'),v=windowRows('Visits').filter(r=>r.status==='Completed')
 const prior=new Set(windowRows('Visits',30,shift(today,-30)).filter(r=>r.status==='Completed').map(r=>r.customer.toUpperCase()))
 const current=new Set(v.map(r=>r.customer.toUpperCase()))
 return {...balance(cash),cash,v,prior:prior.size,retained:[...prior].filter(c=>current.has(c)).length}
}
function attention(){
 const out=[]
 for(const r of db){
  const add=reason=>out.push({r,reason})
  if(r.state&&r.state!=='Closed'&&(flag(r)==='Hold'||r.date<=today||flag(r)==='Off target'))add(flag(r)==='Hold'?'Evidence missing or disputed':flag(r)==='Off target'?'Off target':'Review due')
  if(r.area==='Visits'&&r.status==='Proposed'){
   const conflicts=constraints([...db.filter(v=>v!==r),{...r,status:'Scheduled'}])
   add(conflicts[0]||'Review staffing and approve schedule manually')
  }
  if(r.area==='Renewals'&&r.date<=shift(today,30))add(r.date<today?'Deadline passed · verify renewal':'Due within 30 days')
  if(r.area==='Pipeline'&&r.date<=today&&!['Cleared','Inactive'].includes(r.stage))add(r.next)
  if(r.area==='Team'&&r.training!=='Current')add('Review training')
  if(r.area==='Decisions'&&r.date<=today&&['Approved','Pending'].includes(r.status))add('Check the decision and result')
 }
 return out.sort((a,b)=>a.r.date.localeCompare(b.r.date))
}
function alerts(){
 return '<article><h2>Needs a decision</h2>'+ (attention().map(({r,reason})=>'<div class="row bar"><div><small>'+esc(r.area)+' · '+r.date+'</small><br><b>'+esc(r.name)+'</b><p>'+esc(reason)+'</p></div><button data-edit="'+db.indexOf(r)+'">Review</button></div>').join('')||'<p>No flagged entries in this workspace. Check source coverage before you rely on this result.</p>')+'</article>'
}
// Area map: one tile per business area. Status uses shape + word + color, never color alone.
const areaStates={hold:['■','Hold'],watch:['▲','Watch'],ok:['●','On track'],empty:['○','No records']}
function areaState(area){
 const fs=db.filter(r=>r.area===area).map(flag)
 if(!fs.length)return 'empty'
 if(fs.includes('Hold'))return 'hold'
 return fs.every(f=>['On target','Closed'].includes(f))?'ok':'watch'
}
const legend=()=>'<ul class=legend aria-label="Status key">'+Object.entries(areaStates).map(([k,[icon,word]])=>'<li class="st '+k+'"><span aria-hidden=true>'+icon+'</span>'+word+'</li>').join('')+'</ul>'
function areaMap(){
 const areas=Object.keys(modules),st=areas.map(areaState)
 const n=k=>st.filter(x=>x===k).length
 return '<article class=areamap><div class=bar><h2>Business map</h2><small>'+n('ok')+' on track · '+n('watch')+' watch · '+n('hold')+' hold</small></div>'+legend()+
 '<div class=tiles>'+areas.map((a,i)=>{const [icon,word]=areaStates[st[i]],c=db.filter(r=>r.area===a).length
  return '<button class="tile st '+st[i]+'" data-go="'+esc(a)+'"><b>'+esc(a)+'</b><span><i aria-hidden=true>'+icon+'</i> '+word+(c?' · '+c:'')+'</span></button>'}).join('')+'</div></article>'
}
function overview(){
 const t=totals(),n=list('Visits').filter(r=>r.date===today&&live(r)).length
 return '<div class=sunrise><div class=orbit></div><h1>Today</h1><p>'+today+' · Austin, TX</p><small>Central time</small></div><div class=metrics>'+
 tile('On schedule',n,'Visits today')+tile('Net receipts',t.cash.length?fmt(t.receipts):'—','Last 30 days')+tile('To review',attention().length,'Business only')+'</div>'+areaMap()+
 '<div class=quick><a class=switch href="map/">Owner map ↗</a><a class=switch href="reconcile.html">Venmo check ↗</a>'+btn('Profit desk','Profit desk ↗')+btn('Axiom studio')+btn('Integrations')+btn('Visits','+ Visit')+btn('Ledger','+ Transaction')+btn('Research','Research')+'</div>'+researchLaunch()+alerts()+oldOverview()
}
function money(){
 const t=totals(),has=t.cash.length>0
 const weeks=Array.from({length:4},(_,i)=>{const end=shift(today,7*(i-3));return {end,...balance(windowRows('Ledger',7,end))}})
 const max=Math.max(1,...weeks.map(x=>Math.abs(x.net)))
 return '<h1>Money</h1><p>Last 30 days · USD · Entered activity only. Transfers excluded.</p><div class=metrics>'+
 tile('Receipts',has?fmt(t.receipts):'—','After refunds')+tile('Costs',has?fmt(t.costs):'—','Cash expenses')+tile('Net cash',has?fmt(t.net):'—','Cash margin '+rate(t.net,t.receipts))+'</div>'+
 '<article><h2>Weekly net cash</h2><p>Week ending (CT) · net cash (USD). Select a bar for details.</p><div class=plot>'+weeks.map(w=>'<details><summary>'+w.end+' <i class="'+(w.net<0?'loss':'')+'" style="width:'+Math.max(1,42*Math.abs(w.net)/max)+'%"></i> '+fmt(w.net)+'</summary>Receipts '+fmt(w.receipts)+' · costs '+fmt(w.costs)+'</details>').join('')+'</div><p>Weeks without entries show zero entered. Coverage is unverified.</p></article>'+
 '<article><h2>Next 30 days</h2><p>Scenario estimate using the last 30 days of receipts and fixed cash costs. No seasonal adjustment.</p>'+
 (has?[-20,0,20].map(delta=>'<div class="bar row">Receipts '+(delta>0?'+':'')+delta+'% <b>'+fmt(Math.round(t.receipts*(100+delta)/100)-t.costs)+' net</b></div>').join(''):'Add ledger entries to calculate estimates.')+'</article>'+btn('Ledger','Open ledger')+' '+btn('Audit','Reconcile receipts')
}
function operations(){
 const rows=list('Visits').filter(r=>r.date>=today&&live(r)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
 const team=list('Team')
 return '<h1>Operations</h1><p>Upcoming visits · Austin time. Enter one row per dog per service day. Boarding counts by night.</p>'+btn('Visits','+ Schedule a visit')+
 '<article><h2>Schedule</h2>'+ (rows.map(r=>'<div class="row bar"><div>'+r.date+' · '+r.start+'–'+r.end+'<br><b>'+esc(r.dog)+' · '+esc(r.service)+'</b> · '+esc(r.crew)+'</div><button data-edit="'+db.indexOf(r)+'">Review</button></div>').join('')||'No scheduled visits.')+'</article>'+
 '<article><h2>Reporting lines</h2>'+btn('Team','Edit team')+team.map(r=>'<details class=row><summary>'+esc(r.manager)+' → '+esc(r.name)+' · '+esc(r.role)+'</summary>Backup · '+esc(r.backup)+'<br>Training · '+esc(r.training)+'</details>').join('')+'</article>'+alerts()
}
function growth(){
 const t=totals()
 return '<h1>Growth</h1><p>Completed visits by household code. Compare the last 30 days with the prior 30.</p><div class=metrics>'+
 tile('Retained',rate(t.retained,t.prior),t.retained+' of '+t.prior+' prior households')+tile('Completed',t.v.length,'Visits in 30 days')+tile('Campaigns',list('Campaigns').length,'All recorded')+'</div>'+
 '<article><h2>Acquisition costs</h2>'+btn('Campaigns','Add campaign')+list('Campaigns').map(r=>'<div class=row><b>'+esc(r.name)+' · '+esc(r.channel)+'</b><p>'+rate(+r.paid,+r.leads)+' paid · '+(+r.paid?fmt(cents(r.spend)/+r.paid):'—')+' per new household</p></div>').join('')+'</article>'+btn('Competition')+' '+btn('Benchmarks')
}
function topicEvidence(topic){
 const rows=[...stages(db).values()].filter(a=>a.claim.topic===topic)
 return '<article class=topicEvidence><div class=bar><strong>Evidence · '+esc(topic)+'</strong><button data-axiom="'+esc(topic)+'">+ Axiom</button></div>'+
 (rows.length?'<details><summary>'+['Axiom','Theorem','Theory'].map(name=>name+' '+rows.filter(a=>a.stage===name).length).join(' · ')+'</summary>'+catalog(rows)+'</details>':'<p>Start with a measurable claim and its assumptions.</p>')+'</article>'
}
function visionDesk(){
 return '<article class=rd><small>Genesis Axiom AI · Research &amp; development</small><h2>Your own AI R&amp;D team</h2><p>What do you want your business to become?</p>'+btn('Visions','Define your vision →')+' <a class=switch href="blind.html" target="_blank" rel="noopener">Blind AI tests ↗</a>'+
 list('Visions').slice().reverse().map(v=>'<section class=row><b>'+esc(v.name)+' · '+esc(v.future)+'</b><p>For '+esc(v.people)+' · '+esc(v.promise)+'</p><p>Protect · '+esc(v.protect)+'</p><p>'+esc(v.question)+'<br>Measure · '+esc(v.metric)+'</p><button data-plan="'+esc(v.name)+'">Design a test</button> '+btn('Axioms','Write an Axiom')+' <button data-linkvision="'+esc(v.name)+'">Link a deduction</button></section>').join('')+'</article>'
}
function questionnaire(a){
 const d=a.plan,b=a.bounds
 return '<section class=row><small>Questionnaire · '+esc(d.group)+'</small><h3>'+esc(d.prompt)+'</h3><p>Yes / No / Unsure / Prefer to skip</p><p>What else affected your choice? Leave out personal details.</p><p>Minimum yes share · '+d.cutoff+'% of invitees</p>'+
 (b?'<p class="'+(a.surveyOK?'good':'flag')+'">'+b.status+' · '+b.lo+' to '+b.hi+' possible yes replies out of '+b.n+' · need '+b.need+'</p><p>'+b.missing+' missing · '+a.survey.unsure+' uncertain · '+esc(a.survey.context)+'</p><p>Record check · '+esc(a.survey.check)+' · '+a.survey.agreement+(a.surveyOK?'':' · Hold')+'</p>':
 '<button data-forclaim="'+esc(a.claim.name)+'" data-step="Surveys">Record survey totals</button>')+
 '<p>Assumes accurate replies. Counts cover invitees only. If both explanations still fit, collect a different observation.</p></section>'
}
function reasoning(a){
 if(!a.plan)return '<p>Unlinked claim · Create a vision and link a deduction before field testing.</p>'+btn('Visions','Vision')+' '+btn('Deductions','Link plan')
 const {vision:v,plan:d,study:{plan:p,result:r}}=a
 return '<section class=rd><small>Owner vision · '+esc(v.name)+'</small><h3>'+esc(v.future)+'</h3><p>'+esc(v.people)+' · '+esc(v.promise)+'</p><ol>'+
 [['Assume',a.claim.assumptions],['Because',d.because],['Predict',d.prediction],['Rival explanation',d.rival],['Fail if',d.failure],['Test',d.test]].map(([k,v])=>'<li><b>'+k+'</b> · '+esc(v)+'</li>').join('')+
 '</ol>'+questionnaire(a)+playbook(a)+'<b>'+esc(p.name)+' · '+esc(p.question)+'</b><p>'+esc(p.measure)+' · '+p.baseline+' → '+p.direction+' '+p.threshold+' by '+p.review+'<br>Protect · '+esc(p.risk)+'</p><p>'+(r?'Actual '+r.actual+' · '+esc(r.decision)+' · '+esc(r.lesson):'No outcome yet')+'</p>'+btn('Research','Inspect sources and result')+
 (a.reviews||[]).map(q=>'<details><summary>'+q.date+' · '+esc(q.decision)+(q===a.review?'':' · earlier review')+'</summary>'+Object.keys(books.Reviews.fields).map(k=>'<p><b>'+books.Reviews.fields[k][0]+'</b> · '+esc(q[k])+'</p>').join('')+'</details>').join('')+
 (a.retired?'<p>Retired</p>':'<button data-forclaim="'+esc(a.claim.name)+'" data-step="Reviews">Review the evidence</button>')+'</section>'
}
function planOptions(area,k,label,v){
 const type=({frame:'Frameworks',claimID:'Axioms',vision:'Visions',brief:'Briefs'})[k]
 const items=list(type).filter(x=>type!=='Frameworks'||x.method==='Comparison group').filter(x=>type!=='Briefs'||!list('Outcomes').some(o=>o.brief===x.name)||x.name===v)
 return '<label>'+label+'<select name="'+k+'" required><option value="">Select a record</option>'+items.map(x=>'<option value="'+esc(x.name)+'" '+(v===x.name?'selected':'')+'>'+esc(x.name+' · '+(x.future||x.question||x.claim||x.title))+'</option>').join('')+'</select></label>'
}
function catalog(records=[...stages(db).values()]){
 return '<article><h2>Axiom → Theorem → Theory</h2><p>Lean verifies a numerical bound. Arb checks every integer in its domain. A reviewer must check that the business claim matches the equation. A field test applies only to the recorded conditions.</p>'+
 (records.map(entry=>{
 const {claim:a,stage,proof,history,hold}=entry
 const id=certificate(a)
 return '<details class=row open><summary>'+esc(a.name)+' · '+esc(a.topic)+' · '+stage+(hold?' · Hold':'')+(entry.review?' · '+entry.review.decision:'')+'</summary><p>'+esc(a.claim)+'</p><b>y = '+esc(a.slope)+' × x + ('+esc(a.base)+') · '+esc(a.unit)+'</b><p>'+esc(a.input)+' from '+a.low+' to '+a.high+' · '+a.rule+' '+a.limit+'</p><p>'+esc(a.assumptions)+' · '+esc(a.source)+'</p><p class="'+(id>=0?'good':'flag')+'">'+(id>=0?'Lean + Arb · bound'+id:proof.ok?'Local math passes · formal checks pending':'Counterexample at x = '+proof.counter)+' · worst endpoint '+proof.edge+' gives '+proof.value+'</p>'+
 reasoning(entry)+history.map(r=>'<div class=row>'+r.date+' · '+esc(r.reviewer)+' · '+esc(r.review)+'<br>'+esc(r.reference||r.evidence)+(r.area==='Trials'?'<br>Predicted '+decimal(model(a,r.x))+' · observed '+esc(r.observed)+'<br>'+esc(r.use):'')+'</div>').join('')+
 '<button data-verify="'+db.indexOf(a)+'">Download model</button> <button data-forclaim="'+esc(a.name)+'" data-step="Proofs">Record proof</button> '+(stage!=='Axiom'?'<button data-forclaim="'+esc(a.name)+'" data-step="Trials">Log field test</button>':'')+'</details>'
 }).join('')||'<p>Add an Axiom or try the fictional records on Home.</p>')+'</article>'
}
function intelligence(){
 const t=totals()
 return '<h1>Genesis Axiom AI</h1>'+btn('Profit desk','Open profit desk →')+visionDesk()+researchLaunch()+'<p>Rule checks run locally. Review every recommendation before you act.</p>'+alerts()+
 '<article><h2>Check your assumptions</h2><p>'+(!t.cash.some(r=>r.channel==='Venmo Business')||!t.cash.some(r=>r.channel==='Stripe')?'Stripe or Venmo entries are missing. Verify both before drawing a conclusion about revenue.':'Verify the dates and reconcile receipts before treating both sources as complete.')+'</p>'+
 btn('Decisions','Record decision')+' '+btn('30-day pilot','Test time saved')+
 '<div id=providerPanel><p id=availability></p><button hidden id=syncSources>Read source counts</button> <button hidden id=askModel>Draft AI review</button><p id=providerResult role=status></p></div></article>'+catalog()
}
function recordForm(area,r){
 const spec=books[area],locked=immutable(r)
 const note={Frameworks:'Register before review day or field testing. Use a unique code. Weekly change checks raw contribution. Comparison subtracts a matched group change. Stress subtracts extra cost. Forecast error checks accuracy only. Enter zero for unused amounts.',Readings:'Use the same periods and USD. Select a comparable group that did not receive the change. Enter one final reading.',Reconciliations:'Use independent totals for two complete weeks. Include Stripe, Venmo Business and other sources. Check every roster, clearance, cost and note. Leave unresolved items on hold. Save a new record to correct a review.',Visions:'Use your own words. Start with the future you want for your customers. Save to design a test.',Deductions:'Choose a vision, a matching brief and an untested Axiom. Link them before the review day. Identify one way your reasoning could fail.',Surveys:'Enter fictional totals once per plan. Count each invitee once. Record declined answers as skipped. Leave people who never replied out of the response counts.',Reviews:'UK REF-inspired business review. These are provisional judgments. Compare an alternative, measure the benefit and challenge the method. Advance requires all three supported, a confirmed trial and a successful Repeat result. The Theory applies only within the recorded scope.',Visits:'Enter a time interval on one date. Split overnight care by night. A proposal can be saved before clearance. Review compatibility for all dogs before scheduling.',Ledger:'Use a unique transaction code. Link a visit or campaign code, or enter NONE. Record refunds as positive amounts.',Axioms:'Define y = slope × x + fixed output. Use nonnegative integer inputs and at most three decimal places for coefficients. Only registered numerical bounds qualify for promotion.',Proofs:'Verify the model, assumptions and proof reference before selecting Verified. History cannot be edited.',Trials:'Use independent measurements. A mismatch puts the claim on hold until a new proof review. One observation does not establish general validity.',Renewals:'US tracking only. Enter the actual deadline and jurisdiction from the source record.'}
 return '<form class=desk><h2>'+(locked?'Read-only evidence':r.name?'Review entry':'New entry')+'</h2><p>'+esc(note[area]||'Use fictional records and codes only.')+'</p><div class=pair>'+
 (area==='Brand'?'<input name=name type=hidden value=PROFILE>':field('Unique code','name','text',r.name))+
 field(spec.dateLabel,'date','date',r.date||today)+Object.entries(spec.fields).map(([k,[label,type]])=>['Reconciliations','Frameworks','Readings','Deductions','Surveys','Reviews'].includes(area)&&['frame','brief','vision','claimID'].includes(k)?planOptions(area,k,label,r[k]):Array.isArray(type)?pick(k,label,type,r[k]):field(label,k,['money','int','signed'].includes(type)?'number':type==='time'?'time':'text',r[k])).join('')+
 '</div>'+(locked?'':submit())+'</form>'
}
function renderPanel(s,i){
 page=s
 const rows=list(s)
 if(s==='Brand'&&rows.length)i=db.indexOf(rows[0])
 const r=db[i]||{}
 const presets=s==='Axioms'&&i<0?'<article><h2>Verified equations</h2><p>Load a numeric Operations template. Review its assumptions before saving.</p>'+['One handler','Van seats','Boarding'].map((v,j)=>'<button data-preset="'+j+'">'+v+'</button>').join(' ')+'</article>':''
 const output=({'Operations desk':operations,Money:money,Growth:growth,'Genesis AI':intelligence})[s]
 $('app').innerHTML=(demo?'<p class=flag>Fictional sample · edits are temporary. <button id=leave>Exit sample</button></p>':'')+
 (output?output():'<h1>'+esc(s)+'</h1>'+presets+recordForm(s,r)+(s==='Visions'?visionDesk():immutable({area:s})?catalog():'')+rows.map(x=>'<article><div class=bar><b>'+esc(x.name)+' · '+x.date+'</b><button data-edit="'+db.indexOf(x)+'">'+(immutable(x)?'Read':'Edit')+'</button></div><p>'+Object.keys(books[s].fields).map(k=>esc(x[k])).join(' · ')+'</p></article>').join(''))
 const f=$('app').querySelector('form')
 if(f&&['Surveys','Reviews'].includes(s)){
  const context=document.createElement('section');f.before(context)
  f.elements.claimID.onchange=()=>{
   const a=stages(db).get(f.elements.claimID.value)
   context.innerHTML=a?.plan?(s==='Reviews'?reasoning(a):questionnaire(a)):''
  }
 }
 if(f&&immutable(r))for(const c of f.elements)c.disabled=true
 if(f)f.onsubmit=async e=>{
  e.preventDefault()
  const row={...Object.fromEntries(new FormData(f)),area:s}
  const next=db.slice();next[i<0?next.length:i]=row
  const submitter=f.querySelector('button')
  if(!submitter||submitter.disabled)return
  submitter.disabled=true
  try{
   if(!validBook(row))throw Error('Check the code, date, amounts and limits. Use short codes without spaces. End must follow start.')
   await save(next);view(s==='Reconciliations'?'Profit desk':s);if(['Reconciliations','Readings','Frameworks'].includes(s)){view('Profit desk');showProfit(row.brief||list('Frameworks').find(x=>x.name===row.frame)?.brief)}$('info').textContent=demo?'Sample updated.':'Saved '+row.name
  }catch(err){f.querySelector('.warn').textContent=err.message;submitter.disabled=false}
 }
 if(s==='Genesis AI')providers()
 scrollTo(0,0)
}
async function providers(){
 const status=$('availability'),result=$('providerResult')
 status.textContent='Sources offline · Gmail, Calendar, Stripe and Venmo. CSV comparison is available in Audit.'
 if(!cloud||demo||$('permissions').hidden)return
 try{
  const p=await api('providers');if(!status.isConnected)return
  status.textContent=p.sources.join(' · ')
  for(const [id,op,enabled] of [['syncSources','summary',p.read],['askModel','insight',p.ai]]){
   const b=$(id);if(!b)continue
   b.hidden=!enabled;b.onclick=async()=>{
    b.disabled=true;result.textContent='Checking…'
    try{result.textContent=(await api(op)).text}
    catch(e){result.textContent=e.message}
    finally{b.disabled=false}
   }
  }
 }catch(e){status.textContent=e.message}
}
document.addEventListener('click',e=>{
 const b=e.target
 if(b.dataset.plan){
  const v=list('Visions').find(x=>x.name===b.dataset.plan)
  view('Research');researchView('Briefs','',{industry:'Other',question:v.question,risk:v.protect,measure:v.metric})
 }
 if(b.dataset.linkvision){
  view('Deductions');document.querySelector('[name=vision]').value=b.dataset.linkvision
 }
 if(b.dataset.axiom){
  view('Axioms')
  const f=$('app').querySelector('form')
  f.elements.namedItem('topic').value=b.dataset.axiom
  f.elements.namedItem('name').focus()
 }
 if(b.dataset.preset){
  const j=Number(b.dataset.preset)
  const template={...certified[j],input:'Dogs',unit:['dogs','empty seats','free places'][j],
   claim:['One handler covers at most four dogs.','The count of empty van seats is nonnegative.','The count of free boarding places is nonnegative.'][j],
   assumptions:['One qualified handler. Verify group safety separately.','Seven seats, two eligible handlers and verified group.','Four places and verified compatibility.'][j]}
  const form=$('app').querySelector('form')
  form.elements.namedItem('topic').value='Operations'
  for(const [k,v] of Object.entries(template))form.elements.namedItem(k).value=v
  form.elements.namedItem('name').focus()
 }
 if(b.dataset.forclaim){view(b.dataset.step);document.querySelector('[name=claimID]').value=b.dataset.forclaim;document.querySelector('[name=claimID]').onchange?.();document.querySelector('form.desk').scrollIntoView()}
 if(b.dataset.verify){
  const r=db[b.dataset.verify],a=document.createElement('a')
  const model=Object.fromEntries(Object.keys(certified[0]).map(k=>[k,r[k]]))
  a.href=URL.createObjectURL(new Blob([JSON.stringify([model])],{type:'application/json'}));a.download='bound.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
})
function fixtures(){
 const claim={area:'Axioms',name:'VAN',topic:'Operations',claim:'Unused van seats cannot fall below zero for 5–7 dogs.',unit:'seats',input:'dogs',...certified[1],assumptions:'Seven seats and two eligible handlers. Verify compatibility separately.',source:'Fictional policy example',date:today}
 const date=shift(today,-7)
 return [{area:'Visions',name:'TRUST',date,future:'Become the most dependable Day Trip option for working families.',people:'Families with changing shifts',promise:'More trips they can actually attend',protect:guides['Pet care'][2],metric:guides['Pet care'][1],question:guides['Pet care'][0]},...sampleResearch(),...sampleOperations(today),sampleClose(today),{...claim,date},
 {area:'Deductions',name:'ROUTE',vision:'TRUST',brief:'DAY-01',claimID:'VAN',date,because:'A day change only helps if eligible riders fit. A free seat alone says nothing about demand.',prediction:'An alternate day recovers visits and meets the contribution target.',rival:'Families simply switch days.',failure:'No net new visits or a missed contribution target.',group:'Families invited to both days',prompt:'Last month, did a schedule conflict stop you from booking a trip?',cutoff:'40',test:'Compare matched weeks. Count new and shifted visits separately.'},{area:'Proofs',name:'P1',date:today,claimID:'VAN',reviewer:'Sample reviewer',reference:'Bounds.lean · bound1',review:'Verified'},
 {area:'Visits',name:'TRIP1',customer:'H1',date:today,service:'Day Trip',dog:'D1',start:'09:00',end:'13:00',crew:'A',meet:'Verified',health:'Pending',group:'Unknown',status:'Proposed'},
 ...[125,190,145,240].map((n,i)=>({area:'Ledger',date:shift(today,-21+7*i),kind:'Receipt',channel:i%2?'Stripe':'Venmo Business',name:'R'+i,link:'NONE',amount:String(n)})),
 {area:'Ledger',name:'C1',link:'NONE',date:today,kind:'Expense',channel:'Bank',amount:'85'},
 {area:'Campaigns',name:'LOCAL',date:today,channel:'Pet fair',leads:'18',paid:'3',spend:'60'}]
}

// Reconstruct the playbook from the scoped workspace after every save.
function playbook(a){
 const p=a.study.plan,d=a.plan
 const memory=list('Outcomes').filter(o=>list('Briefs').some(b=>b.name===o.brief&&b.industry===p.industry&&b.measure===p.measure))
 const prompts=[
  ['Data reviewer','Audit the invitation list for coverage, duplicates and nonresponse. Which independent record could contradict the replies?'],
  ['Model reviewer','List necessary assumptions. Give the smallest counterexample and distinguish arithmetic from a business outcome.'],
  ['Independent challenger','Give two explanations for the same observations. Propose the cheapest measurement that separates them. State what remains unknown.']]
 return '<details class=rd><summary>R&amp;D playbook · '+esc(a.claim.name)+'</summary><p>1. Check records. 2. Test alternatives independently. 3. Compare the result with the forecast. 4. Keep or revise the method.</p>'+
 '<button data-eval="'+esc(a.claim.name)+'">Run parallel checks</button><div role=status></div>'+
 '<h3>Independent prompts</h3><p>Use separate sessions. Review the text before sharing. Add only the observations each reviewer needs.</p>'+
 prompts.map(([role,q])=>'<details><summary>'+role+'</summary><p>'+esc(p.question)+' Measure · '+esc(p.measure)+'. '+q+' Report missing evidence before making a recommendation.</p></details>').join('')+
 '<h3>Workspace memory</h3><p>Same industry and measure. Check local conditions before reuse. Keep this history out of blind tests.</p>'+
 (memory.map(o=>'<p>'+esc(o.brief)+' · '+o.date+' · '+esc(o.decision)+' · '+esc(o.lesson)+'</p>').join('')||'<p>No matching outcome yet.</p>')+
 (a.reviews||[]).map(q=>'<p>'+q.date+' · '+esc(q.decision)+' · Next test · '+esc(q.next)+'</p>').join('')+
 '<button data-retest="'+esc(a.claim.name)+'">Draft next test</button></details>'
}
function isolatedCheck(track,data){
 return new Promise((resolve,reject)=>{
  const w=new Worker('evaluate.js')
  const end=()=>{clearTimeout(timer);w.terminate()}
  const timer=setTimeout(()=>{end();reject(Error('Timeout'))},5000)
  w.onmessage=e=>{end();resolve([track,e.data])}
  w.onerror=()=>{end();reject(Error('Check failed'))}
  w.postMessage({track,data})
 })
}
document.addEventListener('click',async e=>{
 const b=e.target,id=b.dataset.eval||b.dataset.retest
 if(!id)return
 const a=stages(db).get(id),p=a.study.plan
 if(b.dataset.retest){
  view('Research')
  researchView('Briefs','',{industry:p.industry,market:p.market,question:a.review?.next||p.question,measure:p.measure,direction:p.direction,alternative:p.alternative,risk:p.risk})
  return
 }
 const box=b.nextElementSibling
 b.disabled=true;box.textContent='Checking…'
 try{
  const {gaps,status}=verdict(a.study,shortDate())
  const tasks={Survey:a.bounds,Model:a.claim,Evidence:{gaps,status,count:a.study.sources.length,agrees:a.survey?.agreement==='Agrees'},Challenge:{rival:a.plan.rival,failure:a.plan.failure,test:a.plan.test}}
  const results=await Promise.all(Object.entries(tasks).map(([k,v])=>isolatedCheck(k,v)))
  box.innerHTML=results.map(([k,lines])=>'<p><b>'+k+'</b> · '+esc(lines.join(' '))+'</p>').join('')
 }catch{box.textContent='Checks incomplete. Hold for manual review.'}
 finally{b.disabled=false}
})
