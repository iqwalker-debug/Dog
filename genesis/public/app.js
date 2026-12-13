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
// These specifications are used by the editor and the server validator.
const dimensions=['originality','significance','rigour']
const grades=['Unassessed','Revise','Supported']
// Evaluate each predeclared method on the same observed change. No vote pooling.
const methodNames=['Weekly change','Comparison group','Cost stress','Forecast error']
function compareFrames(rows,p,audit){
 const observed=audit.change,results=rows.filter(r=>r.area==='Frameworks'&&r.brief===p.name).map(f=>{
  const test=rows.find(r=>r.area==='Readings'&&r.frame===f.name)
  const target=milli(f.minimum)/10n
  let amount=observed
  if(f.method==='Comparison group')amount=test?observed-(milli(test.after)-milli(test.before))/10n:null
  if(f.method==='Cost stress')amount-=milli(f.reserve)/10n
  if(f.method==='Forecast error'){
   const diff=observed-milli(f.expected)/10n
   amount=(diff<0n?-diff:diff)
  }
  const decision=amount===null||audit.gaps.some(x=>!x.startsWith('No positive'))?'Wait':
   (f.method==='Forecast error'?amount<=target:amount>=target)?'Pass':'Fail'
  return {f,test,amount,decision}
 })
 return results
}
function scenarioValue(r){
 const gross=BigInt(r.units)*milli(r.price)/10n,shifted=BigInt(r.moved)*milli(r.price)/10n
 return gross-shifted-(milli(r.labor)+milli(r.other))/10n
}
const books={
 Frameworks:{dateLabel:'Registration date',fields:{
  brief:['Open brief','code'],title:['Framework title','text'],method:['Method',methodNames],
  rival:['Rival explanation','text'],failure:['What would change your mind?','text'],minimum:['Required gain or maximum absolute forecast error (USD)','money'],
  expected:['Forecast change in contribution (USD)','signed'],reserve:['Stress test extra cost (USD)','money'],evidence:['Required evidence or comparison group','text']}},
 Readings:{dateLabel:'Measurement date',fields:{frame:['Comparison framework','code'],before:['Comparison week contribution (USD)','signed'],after:['Comparison test period contribution (USD)','signed'],source:['Independent measurement reference','text']}},
 Scenarios:{dateLabel:'Estimate date',fields:{brief:['Brief','code'],units:['Units','int'],moved:['Shifted','int'],price:['Unit price','money'],labor:['Labor','money'],other:['Other costs','money']}},
 Reconciliations:{dateLabel:'Reconciliation date',fields:{
  brief:['Research brief','code'],prior:['Prior week completed units','int'],current:['Test week completed units','int'],
  salesPrior:['Prior net receipts (USD)','signed'],salesNow:['Test net receipts (USD)','signed'],
  costPrior:['Prior direct costs (USD)','money'],costNow:['Test direct costs (USD)','money'],
  evidence:['Independent records code','code'],coverage:['Attendance, labor, costs, refunds and all payment channels',['Incomplete','Reconciled']],
  conflict:['Roster, notes and eligibility cross-check',['Unresolved','Clear']]}},
 Visions:{dateLabel:'Vision date',fields:{
  future:['What do you want your business to become?','text'],people:['Who will benefit?','text'],promise:['What will change for them?','text'],protect:['What must you protect?','text'],question:['What must be true for this to work?','text'],metric:['How will you measure success?','text']}},
 Deductions:{dateLabel:'Plan date',fields:{
  vision:['Owner vision','code'],claimID:['Axiom','code'],brief:['Open research brief','code'],because:['Why does the bound matter to this vision?','text'],prediction:['If the assumptions hold, what should you observe?','text'],rival:['What else could explain the result?','text'],failure:['Which observation would disprove the prediction?','text'],test:['Smallest test that separates the explanations','text'],
  group:['Which people qualify for one invitation each?','text'],prompt:['Neutral yes or no question about past behavior','text'],cutoff:['Minimum yes share of all invited people (%)','int']}},
 Surveys:{dateLabel:'Survey close date',fields:{
  claimID:['Linked Axiom','code'],invited:['Unique eligible people invited','int'],yes:['Yes','int'],no:['No','int'],unsure:['Unsure or skipped','int'],context:['Which group might be missing?','text'],check:['Independent record used to check replies','text'],agreement:['Record check',['Unverified','Agrees','Conflicts']]}},
 Reviews:{dateLabel:'Review date',fields:{
  claimID:['Theorem','code'],reviewer:['Reviewer role','text'],
  originality:['Originality',grades],prior:['Closest alternative and source','text'],advance:['What did you add beyond it?','text'],
  significance:['Significance',grades],benefit:['Who benefited and by how much compared with the alternative?','text'],
  rigour:['Rigour',grades],challenge:['How did you check the rival explanation and the model assumptions?','text'],
  scope:['Where does the result apply?','text'],gap:['What limits the claim or prevents a stronger judgment?','text'],next:['Next independent test','text'],decision:['Recommendation',['Hold','Revise','Retire','Advance']]}},
 Axioms:{dateLabel:'Claim date',fields:{
  topic:['Business area',Object.keys(modules)],claim:['Bounded business claim','text'],unit:['Unit of output','text'],
  input:['Input name','text'],low:['Smallest integer input','int'],high:['Largest integer input','int'],
  slope:['Output per input','signed'],base:['Fixed output','signed'],rule:['Required bound',['at least','at most']],limit:['Threshold','signed'],
  assumptions:['Assumptions and exclusions','text'],source:['Source for model inputs','text']}},
 Proofs:{dateLabel:'Proof review date',fields:{claimID:['Axiom code','code'],reviewer:['Reviewer role','text'],reference:['Proof reference','text'],review:['Review',['Pending','Verified','Rejected']]}},
 Trials:{dateLabel:'Field test date',fields:{claimID:['Theorem code','code'],x:['Observed integer input','int'],observed:['Measured output','signed'],evidence:['Measurement reference','text'],use:['Practical use and decision affected','text'],reviewer:['Reviewer role','text'],review:['Practical relevance',['Pending','Confirmed','Rejected']]}},

 Visits:{dateLabel:'Service date',fields:{
  dog:['Dog code','code'],customer:['Household code','code'],service:['Service',['Day Trip','Boarding night','Solo walk','Solo drop-in']],
  start:['Start CT','time'],end:['End CT','time'],crew:['Staff codes, comma separated','list'],
  meet:['Meet & Greet',['Pending','Verified']],health:['Rabies proof',['Pending','Verified']],
  group:['Group compatibility',['Unknown','Incompatible','Verified together']],status:['Booking',['Proposed','Scheduled','Completed','Cancelled']]}},
 Ledger:{dateLabel:'Posting date',fields:{kind:['Type',['Receipt','Refund','Expense','Transfer']],channel:['Source',['Stripe','Venmo Business','Cash','Rover','Bank']],amount:['Amount (USD)','money'],link:['Visit or campaign code','code']}},
 Campaigns:{dateLabel:'Review date',fields:{channel:['Channel','text'],spend:['Spend (USD)','money'],leads:['Leads','int'],paid:['New paying households','int']}},
 Pipeline:{dateLabel:'Next review',fields:{role:['Position','text'],stage:['Stage',['Applied','Interview','Training','Cleared','Inactive']],reviewer:['Review role','text'],next:['Next action','text']}},
 Team:{dateLabel:'Review date',fields:{role:['Role','text'],manager:['Reports to (code or ROOT)','code'],backup:['Backup role','text'],training:['Training',['Pending','Current','Expired']]}},
 Renewals:{dateLabel:'Renewal deadline',fields:{type:['Item',['License','Insurance','Filing','Standard','Contract']],jurisdiction:['US jurisdiction','text'],owner:['Review role','text'],status:['Review',['Pending','Verified']],evidence:['Reference or pending','text']}},
 Decisions:{dateLabel:'Follow-up date',fields:{owner:['Assigned role','text'],question:['Recommendation','text'],basis:['Evidence or assumption','text'],status:['Decision',['Pending','Approved','Declined','Reviewed']],outcome:['Result or pending','text']}},
 Brand:{dateLabel:'Updated',fields:{title:['Business name','text'],accent:['Accent',['Mint','Sky','Orchid']]}}
}
const isBook=r=>Object.hasOwn(books,r.area)
const codeRE=/^[a-z0-9_-]{1,40}$/i
// Exact fixed-point arithmetic. Numeric input is bounded before conversion.
const certified=[{"low":"1","high":"4","slope":"1","base":"0","rule":"at most","limit":"4"},{"low":"5","high":"7","slope":"-1","base":"7","rule":"at least","limit":"0"},{"low":"1","high":"4","slope":"-1","base":"4","rule":"at least","limit":"0"}]
const certificate=a=>certified.findIndex(m=>Object.keys(m).every(k=>m[k]===a[k]))
const milli=v=>{const [i,f='']=String(v).replace(/^-/,'').split('.');return (String(v).startsWith('-')?-1n:1n)*(BigInt(i)*1000n+BigInt(f.padEnd(3,'0')))}
const decimal=v=>(v<0n?'-':'')+(BigInt(v<0n?-v:v)/1000n)+'.'+String((v<0n?-v:v)%1000n).padStart(3,'0')
const model=(a,x)=>milli(a.slope)*BigInt(x)+milli(a.base)
function prove(a){
 const bound=milli(a.limit)
 const pass=y=>a.rule==='at least'?y>=bound:y<=bound
 const edge=(milli(a.slope)>=0n)===(a.rule==='at least')?a.low:a.high
 const analytical=pass(model(a,edge))
 let counter=null
 for(let x=Number(a.low);x<=Number(a.high);x++){
  if(!pass(model(a,x))){counter=x;break}
 }
 return {edge,value:decimal(model(a,edge)),counter,ok:analytical&&counter===null}
}
// Completion bounds for this invitation list, assuming truthful classified replies.
function surveyBounds(r,cutoff){
 const n=+r.invited,lo=+r.yes,hi=n-r.no,missing=hi-lo-r.unsure
 const need=Math.ceil(n*cutoff/100)
 return {n,lo,hi,missing,need,status:lo>=need?'Supported':hi<need?'Below target':'Unresolved'}
}
function stages(xs){
 const index=new Map(),visions=new Map(),plans=new Map(),results=new Map(),used=new Set()
 const studies=researchIndex(xs)
 for(const r of xs){
  if(r.area==='Visions')visions.set(r.name,r)
  if(r.area==='Briefs')plans.set(r.name,r)
  if(r.area==='Outcomes'){
   const a=[...index.values()].find(a=>a.plan?.brief===r.brief)
   if(a&&r.decision==='Repeat'&&(!a.surveyOK||a.survey.date>r.date||a.hold||!a.confirmed||a.confirmed>r.date))throw Error('Repeat needs a confirmed field test and a supported survey checked against records.')
   results.set(r.brief,r)
  }
  if(r.area==='Surveys'){
   const a=index.get(r.claimID)
   if(!a?.plan||a.retired||a.survey||results.has(a.plan.brief)||r.date<a.plan.date)throw Error('Choose a linked Axiom with an open brief and no closed survey.')
   a.survey=r;a.bounds=surveyBounds(r,a.plan.cutoff)
   a.surveyOK=a.bounds.status==='Supported'&&r.agreement==='Agrees'&&!/^(pending|unknown|none|tbd|n\/a|-)$/i.test(r.check)
   continue
  }
  if(r.area==='Deductions'){
   const a=index.get(r.claimID),v=visions.get(r.vision),p=plans.get(r.brief)
   if(!v||!a||!p||a.plan||used.has(r.brief)||results.has(r.brief)||a.history.some(h=>h.area==='Trials'))throw Error('Use an existing vision, an untested Axiom and an unused open brief.')
   if(v.date>p.date||r.date<v.date||r.date<a.date||r.date<p.date||r.date>=p.review)throw Error('Link the plan after its inputs and before the review day.')
   if(v.metric!==p.measure||v.protect!==p.risk)throw Error('Use the exact vision measure and safeguard in the brief.')
   used.add(r.brief);Object.assign(a,{vision:v,plan:r,study:studies.get(r.brief),date:r.date})
   continue
  }
  if(r.area==='Reviews'){
   const a=index.get(r.claimID),out=a&&results.get(a.plan?.brief)
   if(!a?.plan||r.date<a.date||a.retired)throw Error('Select a linked plan in date order. Retired plans are final.')
   if(r.decision==='Advance'){
    if(!dimensions.every(k=>r[k]==='Supported'))throw Error('Support each REF criterion separately before advancing.')
    if(!a.surveyOK||!a.confirmed||a.hold||!out||out.date>r.date||out.date<a.confirmed||out.decision!=='Repeat'||verdict(a.study,out.date).status!=='Target met')throw Error('Require a matching confirmed trial followed by a successful brief with Repeat and a met safeguard.')
    a.stage='Theory'
   }else if(a.stage==='Theory')a.stage='Theorem'
   a.retired=r.decision==='Retire';a.review=r;a.date=r.date
   ;(a.reviews??=[]).push(r)
   continue
  }
  if(r.area==='Axioms'){
   const proof=prove(r)
   index.set(r.name,{claim:r,stage:'Axiom',proof,history:[],hold:!proof.ok,date:r.date})
  }
  if(!['Proofs','Trials'].includes(r.area))continue
  const a=index.get(r.claimID)
  if(!a||a.retired||r.date<a.date)throw Error('Select an existing claim with the exact code. Record events in date order.')
  a.history.push(r);a.date=r.date;a.confirmed=null;a.review=null
  if(r.area==='Proofs'){
   if(r.review==='Verified'&&certificate(a.claim)<0)throw Error('This model needs Lean and Arb checks in CI before promotion.')
   if(r.review==='Verified'&&!a.proof.ok)throw Error('The mathematical bound fails. Save a new corrected Axiom.')
   a.stage=r.review==='Verified'?'Theorem':'Axiom'
   a.hold=r.review!=='Verified'
  }else{
   if(a.stage==='Axiom')throw Error('Verify the proof before logging a field test.')
   if(+r.x<+a.claim.low||+r.x>+a.claim.high)throw Error('Observed input falls outside the proved domain.')
   const exact=model(a.claim,r.x)===milli(r.observed)
   a.hold=a.hold||!exact||r.review==='Rejected'
   a.stage='Theorem'
   if(!a.hold&&r.review==='Confirmed')a.confirmed=r.date
  }
 }
 return index
}
// Shared validation for browser, imports and cloud saves.
const industries=['Pet care','Restaurants','Home services','Retail','Professional services','Other']
const researchFields={
 Briefs:{industry:industries,market:'text',question:'text',measure:'text',baseline:'signed',forecast:'signed',threshold:'signed',direction:['at least','at most'],alternative:'text',risk:'text',owner:'text',review:'date'},
 Sources:{brief:'code',title:'text',url:'ref',finding:'text',position:['Supports','Challenges','Context'],kind:['Business records','Public research'],expires:'date'},
 Outcomes:{brief:'code',actual:'signed',evidence:'text',guard:['Met','Breached','Unknown'],lesson:'text',decision:['Repeat','Change','Stop','Wait']}
}
function dateOK(v){return typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v}
function httpsSource(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!!u.host&&!u.username&&!u.password}catch{return false}
}
function validResearch(r){
 const fields=researchFields[r.area]
 if(!codeRE.test(r.name)||Object.keys(r).length!==Object.keys(fields).length+3)return false
 if(r.date>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date()))return false
 for(const [key,type] of Object.entries(fields)){
  const v=r[key]
  if(!v||v.trim()!==v||v.length>500)return false
  if(Array.isArray(type)&&!type.includes(v))return false
  if(type==='signed'&&!/^-?\d{1,9}(\.\d{1,3})?$/.test(v))return false
  if(type==='code'&&!codeRE.test(v))return false
  if(type==='date'&&(!dateOK(v)||v<r.date))return false
 }
 if(r.area==='Sources')return r.kind==='Public research'?httpsSource(r.url):codeRE.test(r.url)
 return r.area!=='Briefs'||r.review>r.date
}
function researchIndex(rows){
 const bundles=new Map()
 for(const row of rows){
  if(!Object.hasOwn(researchFields,row.area))continue
  if(row.area==='Briefs'){bundles.set(row.name,{plan:row,sources:[]});continue}
  const entry=bundles.get(row.brief)
  if(!entry||entry.result)throw Error('Choose an open brief. A completed review is final.')
  if(row.area==='Sources')entry.sources.push(row)
  else{
   if(row.date<entry.plan.review||entry.sources.some(s=>s.date>row.date))throw Error('Review on or after the scheduled date and evidence dates.')
   entry.result=row
   if(row.decision==='Repeat'&&verdict(entry,row.date).status!=='Target met')throw Error('Repeat requires current evidence, a met target and a met safeguard.')
  }
 }
 return bundles
}
function verdict({plan:p,sources,result:r},asOf){
 const day=r?.date||asOf,active=sources.filter(s=>s.date<=day&&s.expires>=day),gaps=[]
 if(p.date>day)gaps.push('The study has not started.')
 if(!active.some(s=>s.kind==='Business records'))gaps.push('Add current business records.')
 if(!active.some(s=>s.kind==='Public research'))gaps.push('Check an external source.')
 if(active.some(s=>s.position==='Challenges'))gaps.push('Review conflicting evidence in a new brief.')
 if(!active.some(s=>s.position==='Supports'))gaps.push('No current source supports the proposal.')
 if(r&&r.guard!=='Met')gaps.push('The safeguard failed or remains unknown.')
 const delta=r?milli(r.actual)-milli(p.forecast):null
 const change=r?milli(r.actual)-milli(p.baseline):null
 const met=r&&(p.direction==='at least'?milli(r.actual)>=milli(p.threshold):milli(r.actual)<=milli(p.threshold))
 return {gaps,delta,change,status:gaps.length?'Hold':r?(met?'Target met':'Target missed'):day>=p.review?'Review due':'Tracking'}
}
const immutable=r=>['Frameworks','Readings','Scenarios','Reconciliations','Visions','Deductions','Surveys','Reviews','Briefs','Sources','Outcomes','Axioms','Proofs','Trials'].includes(r.area)
function protectHistory(old,next){
 for(const [i,r] of old.entries())if(immutable(r)&&JSON.stringify(r)!==JSON.stringify(next[i]))throw Error('Add a new review. Evidence history is read-only.')
}
function validBook(r){
 if(!codeRE.test(r.name)||Object.keys(r).length!==3+Object.keys(books[r.area].fields).length)return false
 for(const [key,[,kind]] of Object.entries(books[r.area].fields)){
  const v=r[key]
  if(!v?.trim()||v!==v.trim())return false
  if(Array.isArray(kind)?!kind.includes(v):
   kind==='time'?!/^([01]\d|2[0-3]):[0-5]\d$/.test(v):
   kind==='code'?!codeRE.test(v):
   kind==='list'?!v.split(',').every(x=>codeRE.test(x.trim())):
   kind==='signed'?!/^-?\d{1,9}(\.\d{1,3})?$/.test(v):
   kind==='money'?!/^\d{1,8}(\.\d{1,2})?$/.test(v):
   kind==='int'?!/^\d{1,7}$/.test(v):false)return false
 }
 if(['Visions','Deductions','Surveys','Reviews'].includes(r.area)){
  if(r.date>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date()))return false
  if(r.decision==='Advance'&&Object.values(r).some(v=>/^(pending|unknown|n\/a|none|tbd|-)$/i.test(v)))return false
 }
 if(['Frameworks','Readings','Scenarios'].includes(r.area)){
  if(r.date>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date()))return false
  if(r.area==='Scenarios')return +r.units<=10000&&+r.moved<=+r.units&&+r.price>0
  return r.area==='Frameworks'?milli(r.expected)%10n===0n&&(r.method!=='Cost stress'||+r.reserve>0):milli(r.before)%10n===0n&&milli(r.after)%10n===0n&&!/^(pending|none|unknown|tbd)$/i.test(r.source)
 }
 if(r.area==='Reconciliations')return [r.salesPrior,r.salesNow].every(x=>milli(x)%10n===0n)&&! /^(none|unknown|pending|tbd|na|-)$/i.test(r.evidence)&&r.date<=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date())
 if(r.area==='Deductions')return +r.cutoff>0&&+r.cutoff<=100
 if(r.area==='Surveys')return +r.invited>0&&+r.yes + +r.no + +r.unsure<=+r.invited
 if(r.area==='Axioms')return +r.low<=+r.high&&+r.high-+r.low<=10000
 if(r.area==='Brand')return r.name==='PROFILE'&&r.title.length<=42
 if(r.area==='Proofs'&&r.review==='Verified'&&r.reference.toLowerCase()==='pending')return false
 if(r.area==='Trials'&&r.review==='Confirmed'&&[r.evidence,r.use].some(x=>x.toLowerCase()==='pending'))return false
 if(r.area==='Campaigns')return +r.paid<=+r.leads
 if(r.area==='Decisions'&&r.status==='Reviewed')return r.outcome.toLowerCase()!=='pending'
 if(r.area==='Ledger')return +r.amount>0
 return r.area!=='Visits'||r.end>r.start
}
const codes=s=>new Set(s.toUpperCase().split(',').map(x=>x.trim()))
const live=r=>['Scheduled','Completed'].includes(r.status)
function constraints(records){
 const problems=new Set(),visits=records.filter(r=>r.area==='Visits'&&live(r))
 const days=new Map()
 for(const v of visits){
  if(!days.has(v.date))days.set(v.date,[])
  days.get(v.date).push(v)
 }
 for(const rows of days.values()){
  const board=rows.filter(r=>r.service==='Boarding night')
  if(board.length>4)problems.add('Boarding limit is four dogs per night.')
  for(const r of rows){
   const group=r.service==='Day Trip'||r.service==='Boarding night'
   if(r.meet!=='Verified')problems.add(r.name+' needs a Meet & Greet.')
   if(group&&(r.health!=='Verified'||r.group!=='Verified together'))problems.add(r.name+' needs verified rabies proof and group compatibility. Use solo service while compatibility is unknown.')
   const crew=codes(r.crew)
   const team=records.filter(t=>t.area==='Team')
   if(r.status==='Scheduled'&&team.length&&[...crew].some(c=>!team.some(t=>t.name.toUpperCase()===c&&t.training==='Current')))problems.add(r.name+' needs a current team training record.')
   if([...crew].some(c=>c==='LEAH'||c==='UNASSIGNED')&&!(r.service==='Solo drop-in'&&!crew.has('UNASSIGNED')))problems.add(r.name+' needs eligible staff.')
   const same=rows.filter(x=>x.start<=r.start&&r.start<x.end)
   for(const x of same){
    if(x===r)continue
    if(x.dog.toUpperCase()===r.dog.toUpperCase())problems.add(r.name+' overlaps another visit for the same dog.')
    const together=group&&x.service===r.service&&x.start===r.start&&x.end===r.end
    if(!together&&[...codes(x.crew)].some(c=>crew.has(c)))problems.add(r.name+' has a staff conflict.')
    if(r.service==='Day Trip'&&x.service==='Day Trip'&&!together)problems.add('One van cannot run overlapping trips.')
   }
   if(r.service==='Day Trip'){
    const trip=same.filter(x=>x.service==='Day Trip')
    if(trip.length>7)problems.add('Van limit is seven dogs.')
    if(trip.length>=5&&crew.size<2)problems.add('Five or more dogs need two handlers on every booking.')
    if(trip.some(x=>[...codes(x.crew)].sort().join()!==[...crew].sort().join()))problems.add('Use the same handler list for the whole trip.')
   }
  }
 }
 return [...problems]
}
function pilotRate(rows){
 const ratios=rows.map(r=>{const d=milli(r.manual);return [d-milli(r.assisted),d]})
 ratios.sort(([a,b],[c,d])=>a*d<b*c?-1:a*d>b*c?1:0)
 const n=ratios.length
 if(!n)return {median:null,met:false}
 const [a,b]=ratios[Math.floor((n-1)/2)],[c,d]=ratios[Math.floor(n/2)]
 const num=a*d+c*b,den=2n*b*d
 return {median:100*Number(num)/Number(den),met:5n*num>=den}
}
function valid(r){
 if(!r||typeof r!=='object'||!Object.values(r).every(x=>typeof x==='string'&&x.length<=500))return false
 if(!/^\d{4}-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)return false
 if(Object.hasOwn(researchFields,r.area))return validResearch(r)
 if(isBook(r))return validBook(r)
 if(r.area==='30-day pilot')return r.date>='2026-12-13'&&r.date<='2027-01-11'&&['manual','assisted','missed','falseAlerts'].every(k=>r[k]&&Number.isFinite(+r[k])&&+r[k]>=0)&&['manual','assisted'].every(k=>/^\d{1,6}(\.\d{1,3})?$/.test(r[k]))&&+r.manual>0&&Number.isInteger(+r.missed)&&Number.isInteger(+r.falseAlerts)
 if(!states.includes(r.state)||!r.owner?.trim()||!r.name?.trim()||!r.action?.trim())return false
 if(queues.includes(r.area))return /^[A-Za-z0-9_-]{1,32}$/.test(r.name)&& (r.state!=='Closed'||['first','second','source','resolution','follow'].every(k=>r[k]?.trim())&&r.objection==='')
 return Object.hasOwn(modules,r.area)&&['target','actual'].every(k=>r[k]!==undefined&&Number.isFinite(+r[k]))&&['at least','at most'].includes(r.direction)&&!!r.metric?.trim()&&(r.state!=='Closed'||(r.source?.trim()&&!r.objection))
}
// Linked operating records. Use consecutive seven-day windows ending on the review date.
// A weekly difference measures contribution, not the causal effect of an experiment.
function operatingReview(rows,p,signoff){
 const shiftDay=n=>new Date(Date.parse(p.review)+86400000*n).toISOString().slice(0,10)
 const pet=p.industry==='Pet care',gaps=[]
 const weeks=[-7,0].map(offset=>{
  const from=shiftDay(offset-6),to=shiftDay(offset)
  const window=rows.filter(r=>r.date>=from&&r.date<=to)
  const visits=window.filter(r=>r.area==='Visits'&&r.service==='Day Trip'&&r.status==='Completed')
  const ids=new Set(visits.map(v=>v.name))
  const ledger=rows.filter(r=>r.area==='Ledger'&&r.kind!=='Transfer'&&
   (pet&&ids.has(r.link)||r.link===p.name&&r.date>=from&&r.date<=to))
  if(pet){
   if(ids.has(p.name))gaps.push('Use distinct brief and visit codes.')
   if(!visits.length)gaps.push('Missing completed Day Trip records for '+from+'.')
   if(window.some(v=>v.area==='Visits'&&v.service==='Day Trip'&&v.status==='Scheduled'))gaps.push('Reconcile unfinished trips.')
   for(const v of visits){
    if(!ledger.some(l=>l.link===v.name&&l.kind==='Receipt'))gaps.push('Missing receipt for '+v.name+'.')
    if([...codes(v.crew)].some(id=>!rows.some(t=>t.area==='Team'&&t.name.toUpperCase()===id&&t.training==='Current'&&t.date<=v.date)))gaps.push('Check staff training for '+v.name+'.')
   }
   if(ledger.some(l=>l.link===p.name&&l.kind!=='Expense'))gaps.push('Link pet receipts and refunds to visits.')
  }
  if(!ledger.some(l=>l.kind==='Receipt'))gaps.push('Missing receipts for '+from+'.')
  const sum=kind=>ledger.filter(l=>l.kind===kind).reduce((total,l)=>total+milli(l.amount)/10n,0n)
  const sales=sum('Receipt')-sum('Refund'),cost=sum('Expense')
  return {from,to,visits,ledger,sales,cost,net:sales-cost}
 })
 const [before,after]=weeks,change=after.net-before.net
 if(pet){
  gaps.push(...constraints(rows))
  if(after.visits.length<=before.visits.length)gaps.push('No increase in completed visits across the entire week.')
 }
 if(change<=0n)gaps.push('No positive change in recorded contribution.')
 if(!signoff)gaps.push('Reconcile both weeks against independent records.')
 else{
  if(signoff.date<p.review||signoff.coverage!=='Reconciled'||signoff.conflict!=='Clear')gaps.push('Review coverage, unmatched payments and contrary evidence.')
  if(pet&&(+signoff.prior!==before.visits.length||+signoff.current!==after.visits.length))gaps.push('Independent attendance totals disagree.')
  if([before,after].some((w,i)=>w.sales!==milli(i?signoff.salesNow:signoff.salesPrior)/10n||w.cost!==milli(i?signoff.costNow:signoff.costPrior)/10n))gaps.push('Independent financial totals disagree.')
 }
 return {weeks,change,gaps:[...new Set(gaps)]}
}
function checkOperations(xs,previous){
 const frames=new Map(),readings=new Set(),briefs=new Map(),reviews=new Map(),links=new Map(),closed=new Set()
 for(const [i,r] of xs.entries()){
  if(r.area==='Briefs')briefs.set(r.name,r)
  if(r.area==='Deductions')links.set(r.claimID,r.brief)
  if(r.area==='Frameworks'||r.area==='Scenarios'){
   const p=briefs.get(r.brief)
   if(!p||closed.has(r.brief)||r.date<p.date)throw Error('Choose an open brief and check dates.')
   if(r.area==='Frameworks'){
    if(r.date>=p.review||reviews.has(r.brief)||[...links].some(([id,b])=>b===r.brief&&xs.slice(0,i).some(t=>t.area==='Trials'&&t.claimID===id)))throw Error('Register methods before trials, reconciliation and review day. Start a new brief.')
    frames.set(r.name,r)
   }
  }
  if(r.area==='Readings'){
   const f=frames.get(r.frame)
   if(!f||f.method!=='Comparison group'||closed.has(f.brief)||readings.has(r.frame)||r.date<briefs.get(f.brief).review)throw Error('Choose an unmeasured comparison on or after review day.')
   readings.add(r.frame)
  }
  if(r.area==='Reconciliations'){
   if(!briefs.has(r.brief)||closed.has(r.brief))throw Error('Choose an open brief.')
   if(reviews.get(r.brief)?.date>r.date)throw Error('Reconcile in date order.')
   reviews.set(r.brief,r)
  }
  if(r.area==='Outcomes')closed.add(r.brief)
  if(i<previous.length&&JSON.stringify(previous[i])===JSON.stringify(r))continue
  if(r.area==='Outcomes'&&r.decision==='Repeat'||r.area==='Reviews'&&r.decision==='Advance'){
   const id=r.brief||links.get(r.claimID),p=briefs.get(id),audit=reviews.get(id)
   if(p&&(p.industry==='Pet care'||audit||[...frames.values()].some(f=>f.brief===id))){
    if(audit?.date>r.date)throw Error('The review must precede the decision.')
    const op=operatingReview(xs,p,audit),gaps=op.gaps
    for(const item of compareFrames(xs.slice(0,i),p,op))if(item.decision!=='Pass'||item.test?.date>r.date)gaps.push('Review framework '+item.f.name+'.')
    if(gaps.length)throw Error('Profit desk · '+gaps.join(' '))
   }
  }
 }
}
function validate(xs,previous=[]){
 if(!Array.isArray(xs)||!xs.every(valid))throw Error('Invalid records or missing evidence.')
 const codes=xs.map(r=>r.area+'|'+(r.area==='30-day pilot'?r.date:r.name.trim().toLowerCase()))
 if(new Set(codes).size!==codes.length)throw Error('Duplicate code or pilot date. Edit the existing entry.')
 stages(xs);checkOperations(xs,previous);const holds=constraints(xs);if(holds.length)throw Error(holds.join(' '))
 return xs
}
async function save(xs){
 validate(xs,db);requireScope(xs);protectHistory(db,xs)
 if(!demo){await persist(xs);stored=xs}
 db=xs
}
for(const [g,items] of Object.entries(groups)){
 $('nav').insertAdjacentHTML('beforeend','<small>'+g+'</small>')
 for(const s of items){
 $('navPicker').add(new Option(s,s))
 $('nav').insertAdjacentHTML('beforeend',s==='Audit'?'<a href="audit.html">Audit ↗</a>':'<button data-go="'+s+'">'+s+'</button>')
 }}
const field=(label,k,type='text',v='',req=true)=>'<label>'+label+'<input name="'+k+'" type="'+type+'" maxlength="500" '+(req?'required ':'')+(type==='number'?'step="any" ':'')+'value="'+esc(v)+'"></label>'
const pick=(k,label,opts,v)=>'<label>'+label+'<select name="'+k+'">'+opts.map(o=>'<option '+(v===o?'selected':'')+'>'+o+'</option>').join('')+'</select></label>'
const go=s=>queues.includes(s)?'<span class=muted>Lock and switch workspace to review</span>':'<button data-go="'+s+'">'+s+' →</button>'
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
function oldOverview(){
 const open=db.filter(r=>r.state&&r.state!=='Closed').sort((a,b)=>a.date.localeCompare(b.date))
 return '<div class="hero compact"><small>Audit desk</small><h2>Do the records agree?</h2><p>Compare bookings, calendar entries and receipts. Review each difference.</p><a href="audit.html">Open audit →</a></div><div class=pair>'+queues.map((q,i)=>'<article><h2>'+q+'</h2><p>'+'Restricted workspace · '+(i?'Service disputes and remedies':'Team concerns and follow-up')+'</p>'+go(q)+'</article>').join('')+'</div><article><div class=bar><h2>Review queue</h2>'+go('Goals')+'</div>'+(open.map(item).join('')||'<p>No open entries. Add a goal or try fictional cases.</p>')+'</article><div class=bar>'+go('30-day pilot')+''+(demo?'':'<button id=sample>Try sample objective</button>')+'</div>'
}
function pilot(rows,r){
 const n=rows.length,{median,met}=pilotRate(rows)
 const misses=rows.reduce((s,x)=>s+Number(x.missed),0)
 return '<h1>30-day pilot</h1><p>Dec 13, 2026 – Jan 11, 2027 · Central time</p><progress max=30 value="'+n+'"></progress><div class=grid>'+count('Days logged',n)+count('Median saved',n?(!met&&median.toFixed(1)==='20.0'?'<20%':median.toFixed(1)+'%'):'—')+count('Missed issues',misses)+'</div><article><h2>'+(misses?'Hold · missed issue':n<10?'Insufficient paired reviews':met?'Proposed threshold met':'Below threshold')+'</h2>Compare the same records both ways. Include setup, verification and corrections. Use one pair per day. Proposed threshold is 10 or more pairs, median time saved of 20% or more and no missed confirmed issues. Time alone cannot prove savings in dollars.</article><form>'+field('Review date','date','date',r.date)+'<div class=pair>'+field('Manual minutes','manual','number',r.manual)+field('Assisted minutes','assisted','number',r.assisted)+field('Confirmed issues missed','missed','number',r.missed)+field('False alerts','falseAlerts','number',r.falseAlerts)+'</div>'+submit()+'</form>'+rows.map(x=>'<article class=bar>'+esc(x.date)+' · '+esc(x.manual)+' → '+esc(x.assisted)+' min · '+esc(x.falseAlerts)+' false alerts <button data-edit="'+db.indexOf(x)+'">Edit</button></article>').join('')
}
const submit=()=>'<div role=alert class=warn></div><button class=primary>Save entry</button>'
function editor(rows,r,i){
 const q=queues.includes(page),hr=queues[0]===page
 const f=(label,k,required=false)=>field(label,k,'text',r[k],required)
 return '<h1>'+page+'</h1><p>'+(q?'Use codes and brief neutral summaries only. Keep original records in a restricted system. Close only after review of both accounts and follow-up.':modules[page][0])+'</p>'+rows.map(item).join('')+'<form><h2>'+(i>=0?'Review entry':'New entry')+'</h2><div class=pair>'+f(q?'Case code':'Objective','name',true)+f('Review owner role','owner',true)+field('Next review','date','date',r.date)+pick('state','Status',states,r.state)+'</div>'+(q?f(hr?'Employee account':'Customer account','first')+f(hr?'Other party account':'Service team account','second')+f('Proposed remedy or agreement','resolution')+f('Follow-up result','follow'):'<div class=pair>'+field('Measure and units','metric','text',r.metric??modules[page][1])+pick('direction','Target rule',['at least','at most'],r.direction)+field('Target','target','number',r.target,false)+field('Actual','actual','number',r.actual,false)+'</div>')+f('Evidence reference','source')+f('Open objection and consequence','objection')+f('Next step or final action','action',true)+submit()+'</form>'
}
function view(s,i=-1){
 if(!secret||!allowed(s))return
 if(s==='Audit'){openAudit();return}
 if(lane===0)activate(s)
 if(lane===0&&s==='Integrations'){integrations();return}
 if(lane===0&&s==='Axiom studio'){studio();return}
 if(lane===0&&s==='Profit desk'){showProfit();return}
 if(lane===0&&s==='Research'){researchView();return}
 if(lane===0&&(Object.hasOwn(books,s)||panels.slice(1).includes(s))){renderPanel(s,i);return}
 page=s;$('navPicker').value=s
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('chosen',b.dataset.go===s))
 let rows=db.filter(r=>r.area===s),r=db[i]||{}
 $('app').innerHTML=(demo?'<p class=flag>Fictional sample · changes are temporary. <button id=leave>Exit sample</button></p>':'')+(s==='Overview'?overview():s==='30-day pilot'?pilot(rows,r):editor(rows,r,i))
 if(lane===0&&Object.hasOwn(modules,s))$('app').querySelector('h1').insertAdjacentHTML('afterend',topicEvidence(s))
 let form=document.querySelector('#app form:not(.desk)')
 if(form)form.onsubmit=async e=>{
 e.preventDefault();let row={...Object.fromEntries(new FormData(form)),area:s}
 try{if(!valid(row))throw Error(s==='30-day pilot'?'Use an in-range date, positive manual time, nonnegative assisted time and whole issue counts.':'Check fields and case code. Closure needs evidence and no objections. Cases also require both accounts, a remedy and follow-up.')
 let xs=db.slice();xs[i<0?xs.length:i]=row;await save(xs);view(s)}catch(err){form.querySelector('.warn').textContent=err.message}}
 if(i>=0)form.scrollIntoView();else scrollTo(0,0)
}
$('navPicker').onchange=e=>view(e.target.value)
document.onclick=e=>{
 let b=e.target
 if(b.dataset.go)view(b.dataset.go)
 if(b.dataset.edit)view(db[b.dataset.edit].area,Number(b.dataset.edit))
 if(['sample','leave'].includes(b.id)){
 demo=!demo;db=demo?[{area:"Goals",owner:"Pilot",name:"Example objective",state:"Review",action:"Verify baseline",date:"2027-01-11",source:"Sample",metric:"Checks",target:"10",actual:"2",direction:"at least",objection:""},{area:"Finance",owner:"Pilot",name:"Margin check",state:"Closed",action:"Compare receipts and costs",date:"2026-12-31",source:"Sample ledger",metric:"Operating margin (%)",target:"15",actual:"18",direction:"at least",objection:""},{area:"Liability",owner:"Pilot",name:"Coverage question",state:"Review",action:"Confirm policy limit",date:"2027-01-05",source:"Sample",metric:"Unresolved coverage questions",target:"0",actual:"1",direction:"at most",objection:"Policy document missing"}].concat(fixtures()):stored;view("Overview")}
}
$('export').onclick=()=>{let a=document.createElement('a');a.download=demo?'sample.json':'genesis-workspace.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value='';try{if(demo||f.size>2000000)throw Error('Exit sample and choose a JSON file under 2 MB.');let rows=validate(JSON.parse(await f.text()));await save([...db,...rows]);view('Overview');$('info').textContent='Imported '+rows.length+' records.'}catch(err){$('info').textContent=err.message}}
