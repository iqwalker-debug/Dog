'use strict'
// Run from any directory with node checks/entries-test.cjs.
// For an external copy use node /tmp/entries-test.cjs /path/to/site.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const root=process.argv[2] ? path.resolve(process.argv[2]) :
 fs.existsSync(path.join(__dirname,'engine.cjs')) ? path.dirname(__dirname) : process.cwd()
const checks=path.join(root,'checks')
const engine=fs.readFileSync(path.join(checks,'engine.cjs'),'utf8')
const marker=engine.indexOf('async function check(){')
assert.ok(marker>0,'Expected the extraction preamble from checks/engine.cjs')
const {program,cut}=Function('require','__dirname',engine.slice(0,marker)+'\nreturn {program,cut}')(require,checks)
// Exercise the actual browser validation, save and reminder functions in memory.
const logic=[program,cut('function flag(r)','function item(r)'),cut('function attention()','function alerts()')].join('\n')
async function entries(){
 let pass=0,fail=0
 const test=async(label,check)=>{
  try{demo=true;page='Overview';db=fixtures();validate(db);runs.length=0;await check();pass++;console.log('PASS',label)}
  catch(e){fail++;console.error('FAIL',label,e.message)}
 }
 const append=r=>save([...db,r])
 const replace=(r,changes)=>save(db.map(x=>x===r?{...x,...changes}:x))
 const rejected=async(change,label)=>{
  const before=structuredClone(db)
  await assert.rejects(change,label)
  assert.deepEqual(db,before,'Rejected record must not alter saved sample data')
 }
 const goal={area:'Goals',name:'Weekly visits',owner:'Lead',date:today,state:'Open',action:'Compare with the roster',source:'VISITS-01',metric:'Visits',target:'4',actual:'2',direction:'at least',objection:''}
 const closed={...goal,state:'Closed'}
 const ledger={area:'Ledger',name:'PAY-TEST',date:today,channel:'Venmo Business',kind:'Receipt',amount:'17.35',link:'NONE'}
 const pending={area:'Decisions',name:'NEXT-TEST',date:today,owner:'Lead',question:'Review attendance',basis:'Roster',status:'Pending',outcome:'Pending'}
 const trip=()=>list('Visits').find(r=>r.name==='TRIP1')
 const cleared=()=>({...trip(),meet:'Verified',health:'Verified',group:'Verified together',status:'Scheduled'})
 await test('goal needs an objective, owner, metric, action, valid date and direction',async()=>{
  for(const k of ['name','owner','metric','action','date','direction'])await rejected(()=>append({...goal,[k]:' '}),k)
  await rejected(()=>append({...goal,date:'2026-02-29'}),'invalid date')
  await append(goal)
  assert.equal(flag(list('Goals')[0]),'Off target')
  assert.ok(attention().some(x=>x.r===goal))
  await rejected(()=>append({...goal,name:'weekly visits'}),'duplicate objective')
 })
 await test('unmeasured open goal stays open, evidence hold remains visible',async()=>{
  const r={...goal,actual:'',target:''}
  await append(r);assert.equal(flag(r),'Unmeasured')
  await replace(r,{objection:'Attendance disputed',state:'Review'})
  assert.equal(flag(list('Goals')[0]),'Hold')
 })
 await test('closed goal rejects unresolved objections or missing evidence',async()=>{
  for(const fields of [{objection:'Conflict'},{source:''},{source:'  '}])await rejected(()=>append({...closed,...fields}),JSON.stringify(fields))
  await append({...closed,actual:'4'})
  assert.equal(flag(list('Goals')[0]),'On target')
  assert.ok(!attention().some(x=>x.r.area==='Goals'))
 })
 for(const k of ['actual','target']){
  await test('closed goal requires a finite measurement for '+k,async()=>{
   for(const value of ['bad','Infinity','NaN','1e999','','   '])await rejected(()=>append({...closed,[k]:value}),k+' '+JSON.stringify(value))
  })
 }
 await test('zero and fractional goal measurements retain their meaning',async()=>{
  const row={...closed,target:'0',actual:'0',direction:'at most'}
  await append(row);assert.equal(flag(row),'On target')
  await replace(row,{actual:'0.01'});assert.equal(flag(list('Goals')[0]),'Off target')
 })
 await test('proposed visit may lack clearance, scheduled and completed group visits may not',async()=>{
  const draft={...trip(),name:'TEST-PROPOSAL',meet:'Pending'}
  await append(draft)
  assert.ok(attention().some(x=>x.r===draft))
  for(const status of ['Scheduled','Completed']){
   for(const fields of [{meet:'Pending'},{health:'Pending'},{group:'Unknown'},{group:'Incompatible'}]){
    await rejected(()=>replace(draft,{...cleared(),name:draft.name,status,...fields}),status+JSON.stringify(fields))
   }
  }
  await replace(draft,{...cleared(),name:draft.name})
  assert.equal(db.at(-1).status,'Scheduled')
 })
 await test('uncleared group history permits a verified solo walk only after meeting',async()=>{
  await rejected(()=>replace(trip(),{service:'Solo walk',meet:'Pending',status:'Scheduled'}),'missing meeting')
  await replace(trip(),{service:'Solo walk',status:'Scheduled'})
  assert.equal(trip().status,'Scheduled')
 })
 await test('five Day Trip dogs require two eligible handlers, eighth dog blocked',async()=>{
  const group=(n,crew)=>Array.from({length:n},(_,i)=>({...cleared(),name:'TEST-'+i,dog:'TESTDOG-'+i,crew}))
  await rejected(()=>save([...db,...group(5,'A')]),'one handler')
  await rejected(()=>save([...db,...group(5,'A,A')]),'repeated handler')
  await rejected(()=>save([...db,...group(8,'A,B')]),'over capacity')
  await save([...db,...group(7,'A,B')])
 })
 await test('ledger rejects invalid amounts, duplicates and missing links',async()=>{
  for(const amount of ['','0','-1.00','1.001','1e2','NaN'])await rejected(()=>append({...ledger,amount}),amount)
  await rejected(()=>append({...ledger,link:''}),'missing link')
  await append(ledger)
  await rejected(()=>append({...ledger,name:'pay-test'}),'duplicate transaction')
 })
 await test('receipts, refunds and costs change net cash, transfers do not',async()=>{
  const start=totals().net
  await append(ledger)
  await append({...ledger,name:'R-TEST',kind:'Refund',amount:'0.55'})
  await append({...ledger,name:'E-TEST',kind:'Expense',amount:'1.20'})
  await append({...ledger,name:'X-TEST',kind:'Transfer',amount:'42.00'})
  assert.equal(totals().net-start,1560)
 })
 await test('pending decision appears when due and cannot be reviewed without a result',async()=>{
  for(const k of ['owner','question','basis','outcome'])await rejected(()=>append({...pending,[k]:''}),k)
  await append(pending)
  assert.ok(attention().some(x=>x.r===pending))
  await rejected(()=>replace(pending,{status:'Reviewed'}),'still pending')
  await replace(pending,{status:'Reviewed',outcome:'Count verified'})
  assert.ok(!attention().some(x=>x.r.name===pending.name))
 })
 await test('future follow-up stays out of today’s reminders',async()=>{
  await append({...pending,date:shift(today,1)})
  assert.ok(!attention().some(x=>x.r.name===pending.name))
 })
 console.log({pass,fail});if(fail)process.exitCode=1
}
Function('assert','"use strict";\n'+logic+'\nreturn ('+entries.toString()+')()')(assert).catch(e=>{console.error(e);process.exitCode=1})
