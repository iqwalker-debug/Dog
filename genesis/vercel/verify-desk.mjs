import assert from 'node:assert/strict'
import {validate,protectHistory,stages,prove,constraints,pilotRate} from '/tmp/genesis-deployment/rules.mjs'
import {services} from '/tmp/genesis-deployment/services.mjs'
const date='2026-12-12'
const claim={area:'Axioms',name:'VAN',topic:'Operations',claim:'Seats left',unit:'seats',input:'dogs',low:'5',high:'7',slope:'-1',base:'7',rule:'at least',limit:'0',assumptions:'Seven seats',source:'Example',date}
const proof={area:'Proofs',name:'P1',claimID:'VAN',reviewer:'Reviewer',reference:'bound1',review:'Verified',date}
const trial={area:'Trials',name:'T1',claimID:'VAN',x:'6',observed:'1',evidence:'Count',use:'Capacity review',reviewer:'Reviewer',review:'Confirmed',date}
const stage=xs=>stages(validate(xs)).get('VAN')
assert.equal(stage([claim]).stage,'Axiom')
assert.equal(stage([claim,proof]).stage,'Theorem')
assert.equal(stage([claim,proof,trial]).stage,'Theory')
assert.throws(()=>stage([claim,trial]))
assert.throws(()=>stage([{...claim,base:'8'},proof]))
assert.throws(()=>stage([claim,proof,{...trial,x:'8'}]))
assert.equal(stage([claim,proof,trial,{...trial,name:'T2',observed:'0.999'}]).hold,true)
assert.throws(()=>protectHistory([claim],[{...claim,base:'8'}]))
assert.equal(prove({...claim,high:'8'}).counter,8)
for(const slope of [-2,0,2])for(const rule of ['at least','at most'])for(let limit=-10;limit<=10;limit++){
 const a={...claim,slope:String(slope),rule,limit:String(limit)}
 const expected=[5,6,7].every(x=>rule==='at least'?slope*x+7>=limit:slope*x+7<=limit)
 assert.equal(prove(a).ok,expected)
}
const row=a=>({manual:'100',assisted:a})
assert.ok(pilotRate([row('80')]).met)
assert.ok(pilotRate([row('79.999'),row('80.001')]).met)
assert.ok(!pilotRate([row('80.001')]).met)
console.log('PASS 3 stages, refused shortcuts, contradictory case, history, bound signs and exact median threshold')
const trip=(n,crew='A')=>Array.from({length:n},(_,i)=>({area:'Visits',date,name:'V'+i,dog:'D'+i,customer:'C'+i,service:'Day Trip',crew,meet:'Verified',health:'Verified',group:'Verified together',start:'09:00',end:'12:00',status:'Scheduled'}))
validate(trip(4));validate(trip(7,'A,B'))
for(const rows of [trip(5),trip(5,'A,a'),trip(8,'A,B'),trip(1,'Leah'),trip(5).map(r=>({...r,service:'Boarding night'}))])assert.throws(()=>validate(rows))
for(const field of ['health','group','meet'])assert.ok(constraints([{...trip(1)[0],[field]:'Pending'}]).length)
assert.throws(()=>validate([...trip(1),{...trip(2)[1],service:'Solo walk'}]))
assert.throws(()=>validate([{...trip(1)[0],end:'08:00'}]))
console.log('PASS crew, overlap, van, boarding, Meet & Greet, group and rabies gates')
const env={GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',GOOGLE_REFRESH_TOKEN:'test',STRIPE_READ_KEY:'test',OPENAI_API_KEY:'test',GENESIS_MODEL:'test'}
const mock=async(url,options)=>{
 assert.ok(!options.body?.toString().includes('UNSHARED'))
 return {ok:true,json:async()=>({access_token:'fake',messages:[{}],items:[{},{}],data:[{paid:true,captured:true}],output:[{content:[{type:'output_text',text:'Review'}]}]})}
}
assert.equal((await services('providers',[],{})).read,false)
const results=(await services('summary',[],env,mock)).text
assert.match(results,/Gmail candidates · 1/);assert.match(results,/Calendar events · 2/);assert.match(results,/1 paid/)
assert.match((await services('insight',[{name:'UNSHARED'}],env,mock)).text,/Review/)
assert.match((await services('summary',[],env,async()=>({ok:false}))).text,/unavailable/)
console.log('PASS simulated provider counts, failures and aggregate-only AI input')
