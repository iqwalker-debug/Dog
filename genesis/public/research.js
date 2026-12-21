'use strict'
// No network request for outside research until an owner approves a public query.
const guides={
 'Pet care':['Would a different Day Trip day recover lost visits?','Net contribution per staffed hour (USD)','Keep all eligibility, staffing and compatibility checks.','Keep the current roster and measure lost bookings.','Match comparable weeks. Separate new bookings from customers switching days.'],
 Restaurants:['Would smaller prep batches cut food waste?','Waste cost per serving (USD)','Do not increase unavailable orders.','Keep the current batch size.','Match weekday, menu and number served. Count stockouts too.'],
 'Home services':['Would a tighter travel radius improve earnings?','Contribution per crew hour (USD)','Keep confirmed appointments.','Keep existing routes and service area.','Match job type. Include travel time and lost work.'],
 Retail:['Would a new reorder point reduce unavailable stock?','Stockout days per month','Do not exceed the inventory cash limit.','Keep current reorder rules.','Compare similar products and control for promotions.'],
 'Professional services':['Would a shorter intake form save staff time?','Minutes per completed intake','Do not increase corrections or missed requirements.','Use the current intake form.','Compare similar cases and count rework time.'],
 Other:['','','','','Define a comparable group and track what else changes.']
}
function sampleResearch(){
 const name='DAY-01',date=shift(today,-7),brief=name
 return [{area:'Briefs',name,date,industry:'Pet care',market:'Austin, TX',question:guides['Pet care'][0],measure:guides['Pet care'][1],baseline:'24',forecast:'29',threshold:'28',direction:'at least',alternative:guides['Pet care'][3],risk:guides['Pet care'][2],owner:'Operations lead',review:today},
 {area:'Sources',name:'DAY-LOG',brief,date,title:'Fictional attendance log',kind:'Business records',url:'VISITS-01',finding:'Two owners reported a schedule conflict. This does not establish demand.',position:'Supports',expires:shift(today,14)}]
}
function researchLaunch(){
 const index=[...researchIndex(db).values()],active=index.filter(b=>!b.result),due=active.filter(b=>b.plan.review<=shortDate()).length
 return '<article class="researchLaunch bar"><div><small>Focused research</small><h2>'+(due?due+' due for review':active.length?active.length+' open decisions':'What should change next?')+'</h2><p>One question. A forecast. A result you can check.</p></div>'+btn('Research','Open research →')+'</article>'
}
const briefNames={industry:'Industry',market:'Market or service area',question:'Decision to test',measure:'Metric and units',baseline:'Baseline',forecast:'Expected result',threshold:'Pass threshold',direction:'Target rule',alternative:'What happens if nothing changes?',risk:'Safeguard that must hold',owner:'Review role',review:'Review date',title:'Source title',kind:'Source type',url:'Public HTTPS link or internal record code',finding:'What does it establish?',position:'Effect on this decision',expires:'Use through',actual:'Observed result',evidence:'Result reference',guard:'Safeguard',lesson:'What else could explain the result?',decision:'Next step'}
const longFields=['question','alternative','risk','finding','lesson']
function researchForm(area,brief,defaults={}){
 let html='<form class="desk researchForm" data-area="'+area+'"><h2>'+({Briefs:'Plan a decision',Sources:'Record a source',Outcomes:'Check the result'})[area]+'</h2>'
 if(brief)html+='<input type=hidden name=brief value="'+esc(brief)+'">'
 if(area==='Briefs')html+='<p>Choose an industry for a starter question. Use Other for a custom study. Enter fictional data only.</p>'
 html+='<div class=pair>'
 if(area==='Briefs')html+=field('Brief code','name','text','')
 html+=field(area==='Sources'?'Source date':area==='Outcomes'?'Result date':'Start date','date','date',shortDate())
 for(const [k,kind] of Object.entries(researchFields[area])){
  if(k==='brief')continue
  const v=defaults[k]??({position:'Context',decision:'Wait',guard:'Unknown',review:shift(shortDate(),7)}[k]||'')
  if(Array.isArray(kind))html+=pick(k,briefNames[k],kind,v)
  else if(longFields.includes(k))html+='<label class=wide>'+briefNames[k]+'<textarea required maxlength=500 name="'+k+'">'+esc(v)+'</textarea></label>'
  else html+=field(briefNames[k],k,kind==='signed'?'number':kind==='date'?'date':'text',v)
 }
 return html+'</div><p>Saved research is read-only. Start a new brief to revise the forecast. No actions are sent.</p><p role=alert class=warn></p><button class=primary>'+({Briefs:'Save forecast',Sources:'Save evidence',Outcomes:'Record result'})[area]+'</button> <button type=button data-study="list">Cancel</button></form>'
}
function sourceLink(url,title){
 return httpsSource(url)?'<a class=sourceUrl rel="noopener noreferrer" target=_blank href="'+esc(url)+'">'+esc(title)+' ↗</a>':esc(title)
}
function researchCard(entry){
 const {plan:p,sources,result:r}=entry
 const {gaps,delta,change,status}=verdict(entry,shortDate())
 const action=(type,title)=>'<button data-study="'+type+'" data-id="'+esc(p.name)+'">'+title+'</button>'
 return '<article class=brief><div class=bar><small>'+esc(p.industry)+' / '+esc(p.name)+'</small><span class="tag '+(status==='Target met'?'good':'flag')+'">'+status+'</span></div>'+
 '<h2>'+esc(p.question)+'</h2><p>'+esc(p.market)+' · '+esc(p.owner)+' · Review '+p.review+'</p><b>'+esc(p.measure)+'</b>'+
 '<div class=metrics>'+tile('Before',p.baseline,'Baseline')+tile('Forecast',p.forecast,'Expected')+tile('Observed',r?.actual||'—',p.direction+' '+p.threshold)+'</div>'+
 '<p><b>Keep current approach</b> · '+esc(p.alternative)+'</p><p><b>Safeguard</b> · '+esc(p.risk)+'</p>'+
 '<p><b>Test design</b> · '+esc(guides[p.industry][4])+'</p>'+
 (r?'<div class=reading><b>Actual minus forecast</b> '+decimal(delta)+'<br><b>Change from baseline</b> '+decimal(change)+'<p>'+esc(r.evidence)+' · '+r.date+' · '+esc(r.guard)+'</p><p>'+esc(r.lesson)+'</p><strong>'+esc(r.decision)+'</strong> · Recorded decision only. A result does not prove causation.</div>':'')+
 (gaps.length?'<div class=flag>'+gaps.map(esc).join('<br>')+'</div>':'')+
 '<details><summary>Evidence · '+sources.length+'</summary>'+sources.map(s=>'<section class=row><b>'+sourceLink(s.url,s.title)+'</b><p>'+esc(s.kind)+' · '+esc(s.date)+' through '+esc(s.expires)+' · '+esc(s.position)+'</p><p>'+esc(s.finding)+' · '+esc(s.url)+'</p></section>').join('')+'</details>'+
 (r?'':action('Sources','Add evidence')+' '+action('Outcomes','Log result')+' '+action('search','Research sources'))+' '+action('print','Print brief')+'</article>'
}
function weeklyResearch(entries){
 const day=shortDate(),prior=shift(day,-6)
 const period=(start,end)=>list('Ledger').filter(r=>r.kind!=='Transfer'&&r.date>=start&&r.date<=end)
 const current=period(prior,day),previous=period(shift(day,-13),shift(day,-7))
 const deadlines=entries.filter(e=>!e.result&&e.plan.review<=shift(day,7))
 const holds=entries.filter(e=>!e.result&&verdict(e,day).gaps.length)
 const candidate=deadlines[0]||holds[0]||entries.find(e=>!e.result)
 const change=current.length&&previous.length?balance(current).net-balance(previous).net:null
 const prompt=candidate?verdict(candidate,day).gaps[0]||'Collect the result on '+candidate.plan.review+'.':'All decisions reviewed.'
 const metric=change===null?'Enter both weeks to compare net cash.':'Net cash changed by '+fmt(change)+' against the preceding seven days. Check coverage before attributing this to a decision.'
 return '<article class="weeklyResearch"><small>Seven-day brief · '+prior+' to '+day+'</small><h2>'+esc(candidate?.plan.question||'No open questions')+'</h2><p>'+esc(prompt)+'</p><div class=bar><b>'+deadlines.length+' due by '+shift(day,7)+'</b><b>'+holds.length+' on hold</b></div><p>'+metric+'</p></article>'
}
function researchView(mode='list',id='',defaults={}){
 page='Research'
 const index=researchIndex(db),entry=index.get(id)
 const active=[...index.values()].sort((a,b)=>Number(!!a.result)-Number(!!b.result)||a.plan.review.localeCompare(b.plan.review))
 const header='<div class="bar researchTitle"><div><small>Genesis Axiom AI</small><h1>Focused research</h1></div><button data-study="Briefs" class=primary>+ New brief</button></div>'
 let content
 if(mode==='list')content=active.length?weeklyResearch(active)+scorecard(active)+active.map(researchCard).join(''):'<article class=emptyResearch><h2>Start with a decision you can reverse.</h2><p>Use your records and local sources. Set a target before the test and compare it with the result.</p><div class=quick>'+Object.keys(guides).map(k=>'<button data-study=Briefs data-industry="'+esc(k)+'">'+k+'</button>').join('')+'</div></article>'
 else if(mode==='search')content=searchPanel(entry.plan)
 else if(mode==='print')content=researchCard(entry)+'<button data-study=list>Back to research</button>'
 else content=(entry?'<p>'+esc(entry.plan.question)+' · '+esc(entry.plan.measure)+'</p>':'')+researchForm(mode,id,defaults)
 $('app').innerHTML='<div class=researchPage>'+(demo?'<p class=flag>Fictional research · temporary <button id=leave>Exit sample</button></p>':'')+header+(mode==='list'?visionDesk():'')+content+'</div>'
 scrollTo(0,0)
 if(mode==='print'){document.querySelectorAll('.researchPage details').forEach(d=>d.open=true);window.print();return}
 if(mode==='search'){prepareSearch(id);return}
 const f=$('app').querySelector('form')
 if(!f)return
 if(mode==='Briefs'){
  const last=active.at(-1)?.plan
  if(last&&!defaults.industry){f.elements.industry.value=last.industry;f.elements.market.value=last.market}
  const preset=()=>{
   const [question,measure,risk,alternative]=guides[f.elements.industry.value]
   for(const [key,value] of Object.entries({question,measure,risk,alternative}))f.elements[key].value=defaults[key]??value
   f.elements.direction.value=defaults.direction||(['Restaurants','Retail','Professional services'].includes(f.elements.industry.value)?'at most':'at least')
  }
  f.elements.industry.onchange=preset;preset()
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  const b=f.querySelector('.primary');b.disabled=true
  try{
   const row={area:mode,name:hex(bytes(12)),...Object.fromEntries(new FormData(f))}
   for(const k in row)row[k]=row[k].trim()
   if(row.date>shortDate())throw Error('Use an observed date no later than today.')
   if(!validResearch(row))throw Error('Check the brief code, source reference and dates. Use at most three decimal places. Review must follow start.')
   await save([...db,row]);researchView();$('info').textContent=demo?'Saved to temporary sample.':'Research saved.'
  }catch(err){f.querySelector('.warn').textContent=err.message;b.disabled=false}
 }
}
function searchPanel(p){
 return '<article><small>Research sources</small><h2>'+esc(p.question)+'</h2><p>Start with a local benchmark or look for evidence against your forecast. A reference is not a verified result.</p>'+
 sourceLink('https://austin.sizeup.com/','SizeUp Austin')+' '+sourceLink('https://data.census.gov/','US Census')+' '+sourceLink('https://www.bls.gov/','US labor data')+
 '<div id=online hidden><label>Public research question<textarea maxlength=280 id=queryText></textarea></label><p>Only this text is sent to OpenAI web search. Exclude company, staff and customer details. Provider fees may apply.</p><button id=runSearch>Run public search</button></div><p id=webStatus role=status>Manual research is available. Add your own sources to the brief.</p><div id=webAnswer></div><button data-study=Sources data-id="'+esc(p.name)+'">Add evidence</button> <button data-study=list>Back</button></article>'
}
async function prepareSearch(id){
 const status=$('webStatus'),button=$('runSearch'),input=$('queryText'),answer=$('webAnswer')
 if(!cloud||demo||$('permissions').hidden)return
 try{
  const config=await api('providers')
  if(!button.isConnected||!config.search)return
  $('online').hidden=false
  const plan=researchIndex(db).get(id).plan
  input.value=('Find recent primary evidence supporting and challenging this '+plan.industry+' decision in '+plan.market+'. '+plan.question).slice(0,280)
  status.textContent='Review the exact text above. Remove any private details before searching.'
  button.onclick=async()=>{
   const query=input.value.trim()
   if(!query||!confirm('Send only this public query to OpenAI for a web search?'))return
   button.disabled=true;answer.replaceChildren();status.textContent='Checking public sources…'
   try{
    const data=await api('research',{query})
    if(!answer.isConnected)return
    status.textContent='AI draft · Verify every source and date yourself.'
    const summary=document.createElement('p');summary.textContent=data.text;answer.append(summary)
    for(const link of data.links){
     const div=document.createElement('div');div.innerHTML=sourceLink(link.url,link.title)
     const pick=document.createElement('button');pick.textContent='Review source'
     pick.onclick=()=>researchView('Sources',id,{url:link.url,title:link.title,kind:'Public research',position:'Context'})
     div.append(pick);answer.append(div)
    }
   }catch(err){status.textContent=err.message}
   finally{button.disabled=false}
  }
 }catch{status.textContent='Web search unavailable. Add sources manually.'}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-study]')
 if(!b||!secret||lane!==0)return
 researchView(b.dataset.study,b.dataset.id,{industry:b.dataset.industry})
})

// Use all registered studies, including unfavorable outcomes and missing reviews.
function scorecard(entries){
 const groups=new Map(),day=shortDate()
 const abs=x=>x<0n?-x:x
 for(const e of entries){
  const p=e.plan,key=JSON.stringify([p.market,p.industry,p.measure])
  if(!groups.has(key))groups.set(key,{p,w:0,t:0,l:0,weak:0,late:0,open:0,log:[],model:0n,naive:0n})
  const g=groups.get(key)
  if(!e.result){if(p.review<=day)g.late++;else g.open++;continue}
  const v=verdict(e,day),error=abs(v.delta),base=abs(v.change)
  const label=error<base?'Closer':error===base?'Tie':'Worse'
  if(v.gaps.length)g.weak++
  if(error<base)g.w++;else if(error===base)g.t++;else g.l++
  g.model+=error;g.naive+=base
  g.log.push('<li>'+esc(p.name)+' · '+label+' · '+decimal(error)+' vs '+decimal(base)+' · '+v.status+' · '+esc(e.result.decision)+'</li>')
 }
 return '<article class=scorecard><small>Decision history</small><h2>Did the forecast beat no change?</h2><p>Compare absolute errors in the same measure. Lower is better. Includes all recorded results, even holds. Accuracy alone cannot establish business impact or AI authorship.</p>'+
 [...groups.values()].map(g=>'<details class=row><summary>'+esc([g.p.industry,g.p.market,g.p.measure].join(' · '))+'</summary><p>'+g.w+' closer · '+g.t+' tied · '+g.l+' worse</p><p>'+g.weak+' held results · '+g.late+' due without a result · '+g.open+' upcoming</p>'+
 (g.log.length?'<p>Total error · forecast '+decimal(g.model)+' vs unchanged baseline '+decimal(g.naive)+'</p><ol>'+g.log.join('')+'</ol>':'<p>No completed comparison.</p>')+'</details>').join('')+'</article>'
}
