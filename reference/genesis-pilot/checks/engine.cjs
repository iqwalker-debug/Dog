const fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8')
const cut=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start+1);if(start<0||end<0)throw Error(a);return html.slice(start,end)}
const program=[cut('const lane=0','const pilotAudit='),cut('const modules={','for(const [g,items]'),cut('const guides={','function researchLaunch('),cut('function sampleOperations(','const topicsRD='),cut('const shortDate=','const btn='),cut('function balance(rows)','function attention('),cut('function fixtures()','function playbook('),cut('function citySignals()','function hubArt('),cut('function businessPaths()','const audioLines='),cut('function matchRatio(r)','const hall=document'),cut('function journeyState(v)','function drawJourney('),cut('const checkedPairs=','function verification(num)')].join('\n')
async function check(){
 const reset=()=>{demo=true;page='Overview';db=fixtures();validate(db);runs.length=0}
 const hub=id=>citySignals().find(h=>h.id===id)
 const plans=id=>quickPlans(hub(id))
 const choices={calendar:true,email:true,reviewDay:shortDate()}
 const trip=()=>db.find(r=>r.name==='TRIP1')
 const alternate=()=>plans('bookings').find(p=>p.kind==='solo')
 let pass=0,fail=0
 const test=async(label,cb)=>{try{reset();await cb();console.log('PASS',label);pass++}catch(e){console.log('FAIL',label,e.stack.split('\n').slice(0,5).join('\n'));fail++}}
 reset()
 console.log(citySignals().map(h=>[h.id,h.status,plans(h.id).map(x=>x.kind)]))
 await test('solo apply, recheck, undo, reject repeat undo, reapply',async()=>{
  const orig=structuredClone(trip())
  assert.equal(hub('bookings').status,'Fix')
  const a=alternate();assert.ok(a)
  const r=await applyPlan(a,choices)
  assert.deepEqual(trip(),{...orig,service:'Solo walk'})
  assert.equal(hub('bookings').status,'Change')
  assert.equal(r.task.status,'Pending')
  assert.ok(r.email&&r.calendar&&canUndo(r))
  await assert.rejects(applyPlan(a,choices))
  await undoPlan(r)
  assert.deepEqual(trip(),orig)
  assert.equal(hub('bookings').status,'Fix')
  assert.equal(list('Decisions').find(d=>d.name===r.id).status,'Declined')
  await assert.rejects(undoPlan(r))
  await applyPlan(alternate(),choices)
  validate(db)
 })
 await test('research source is context, hold clears, undo disabled',async()=>{
  const p=plans('research').find(p=>p.kind==='source')
  assert.equal(hub('research').status,'Fix')
  const r=await applyPlan(p,choices)
  assert.equal(hub('research').status,'Change')
  assert.ok(!canUndo(r));await assert.rejects(undoPlan(r));await assert.rejects(applyPlan(p,choices))
  assert.equal(list('Sources').find(x=>x.name==='SRC-'+r.id).position,'Context');validate(db)
 })
 for(const t of ['bookings','research','visits','team','marketing','profit','money']){
  await test(t+' follow-up, no export, undo, original unchanged',async()=>{
   const orig=structuredClone(db)
   const p=plans(t).find(p=>p.kind==='follow')
   const r=await applyPlan(p,{reviewDay:shortDate(),email:false,calendar:false})
   assert.equal(r.email,null);assert.equal(r.calendar,null)
   assert.deepEqual(orig,db.filter(x=>x.name!==r.id));assert.ok(canUndo(r))
   await assert.rejects(applyPlan(p,choices));await undoPlan(r)
   assert.deepEqual(orig,db.filter(x=>x.name!==r.id))
   validate(db)
  })
 }
 await test('stale date or changed task, proposal, team',async()=>{
  const a=alternate();await assert.rejects(applyPlan(a,{...choices,reviewDay:shift(today,-1)}))
  const r=await applyPlan(a,choices);db[db.indexOf(r.task)]={...r.task,question:'Different'}
  assert.ok(!canUndo(r));await assert.rejects(undoPlan(r))
  reset()
  const y=await applyPlan(alternate(),choices)
  db[db.indexOf(y.after)]={...y.after,start:'08:00'}
  await assert.rejects(undoPlan(y))
  reset()
  const z=alternate();list('Team')[0].training='Expired';assert.ok(!alternate());await assert.rejects(applyPlan(z,choices))
 })
 await test('Meet & Greet, simultaneous bookings, past visits disallow solo offer',async()=>{
  trip().meet='Pending';assert.ok(!alternate());reset()
  db.push({...trip(),name:'CONFLICT',dog:'D9',service:'Solo walk',status:'Scheduled'});validate(db);assert.ok(!alternate());reset()
  trip().date=shift(today,-1);assert.ok(!alternate())
 })
 for(const [t,prepare] of Object.entries({
  team:()=>list('Team')[0].training='Expired',
  visits:()=>db.push({...trip(),name:'OVERDUE',service:'Solo walk',date:shift(today,-3),status:'Scheduled'}),
  money:()=>db=db.filter(r=>r.channel!=='Venmo Business'),
  profit:()=>db=db.filter(r=>r.area!=='Ledger'||r.link?.startsWith('V8_')||r.kind!=='Receipt')
 })){
  await test(t+' custom Fix, hold retained, undo',async()=>{
   prepare();validate(db)
   assert.equal(hub(t).status,'Fix')
   const orig=structuredClone(db)
   const p=plans(t)[0];assert.equal(p.kind,'follow')
   const r=await applyPlan(p,choices);assert.equal(hub(t).status,'Fix')
   assert.deepEqual(orig,db.filter(x=>x.name!==r.id));assert.ok(canUndo(r))
   await undoPlan(r);assert.deepEqual(orig,db.filter(x=>x.name!==r.id))
   validate(db)
  })
 }
 await test('marketing invalid lead totals rejected before Fix',async()=>{
  list('Campaigns')[0].paid='99';assert.throws(()=>validate(db))
 })
 await test('booking multiple conflicts, valid input',async()=>{
  const x=trip()
  Object.assign(x,{name:'B'.repeat(40),crew:'A,UNASSIGNED',meet:'Pending'})
  db.push({...x,name:'C'.repeat(40),service:'Day Trip',status:'Scheduled',crew:'A',meet:'Verified',health:'Verified',group:'Verified together',end:'14:00'})
  validate(db)
  const p=plans('bookings')[0]
  console.log('Long issue text length',p.note.length)
  const r=await applyPlan(p,choices)
  assert.ok(canUndo(r))
 })
 await test('overlap added after preview invalidates booking follow-up',async()=>{
  const p=plans('bookings').find(p=>p.kind==='follow')
  db.push({...trip(),name:'CONFLICT',dog:'D9',service:'Solo walk',status:'Scheduled'})
  validate(db)
  const changed=plans('bookings').find(p=>p.kind==='follow')
  assert.notEqual(changed.note,p.note)
  await assert.rejects(applyPlan(p,choices))
 })
 await test('concurrent duplicate cannot create two tasks',async()=>{
  const a=plans('bookings').find(p=>p.kind==='follow')
  const ar=await Promise.allSettled([applyPlan(a,choices),applyPlan(a,choices)])
  assert.equal(ar.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(runs.length,1)
 })
 await test('ICS folding, Unicode, injection, no recipients or auto-send, bad date',async()=>{
  const malicious='A🐕é;,\\'.repeat(26)+'\r\nBCC: example@example.invalid\nATTENDEE:text'
  const input={uid:'abc',day:today,title:malicious,note:malicious,draft:malicious,subject:malicious}
  const {ics,eml}=actionFiles(input)
  assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
  for(const f of [ics,eml]){assert.doesNotMatch(f,/^(?:ATTENDEE|CC|BCC|TO|ORGANIZER|RRULE):/im);assert.doesNotMatch(f,/(?<!\r)\n|\r(?!\n)/)}
  assert.match(eml,/^X-Unsent: 1/m)
  assert.equal(Buffer.from(eml.split('\r\n\r\n')[1],'base64').toString(),malicious.replace(/\r?\n/g,'\r\n'))
  assert.throws(()=>actionFiles({...input,day:'2026-02-29'}))
 })
 await test('ratio badge rejects altered or missing counts',async()=>{
   const a=businessPaths()[0]
   assert.equal(matchRatio(a).text,'16.7%');assert.ok(matchRatio(a).checked)
   assert.ok(!matchRatio({...a,n:a.n+1}).checked)
   assert.equal(matchRatio({...a,total:0}).text,'Unknown')
   assert.equal(matchRatio({...a,n:1,total:16}).text,'6.3%')
 })
 await test('journey only moves from checks to scheduling review, and back',async()=>{
   assert.equal(journeyState(trip()).last,0)
   const run=await applyPlan(alternate(),choices)
   assert.equal(journeyState(trip()).last,1)
   await undoPlan(run);assert.equal(journeyState(trip()).last,0)
   const v=list('Visits').find(v=>v.status==='Completed')
   assert.equal(journeyState(v).last,4)
   db=db.filter(x=>x.link!==v.name);assert.equal(journeyState(v).last,3)
 })
 console.log({pass,fail});if(fail)process.exitCode=1
}
Function('assert','"use strict";\n'+program+'\nreturn ('+check.toString()+')()')(assert).catch(e=>{console.error(e);process.exitCode=1})
