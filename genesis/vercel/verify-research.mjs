import assert from 'node:assert/strict'
import {validate,protectHistory,researchIndex,verdict} from '/tmp/genesis-deployment/rules.mjs'
import {services} from '/tmp/genesis-deployment/services.mjs'
const date='2026-12-01',review='2026-12-10'
const plan={area:'Briefs',name:'TEST',industry:'Restaurants',market:'Austin',question:'Reduce waste?',measure:'USD per serving',date,review,owner:'Manager',baseline:'2.100',threshold:'2',forecast:'1.9',direction:'at most',alternative:'Same batch',risk:'Avoid shortages'}
const first={area:'Sources',brief:'TEST',name:'S1',title:'Service count',date,expires:review,kind:'Business records',url:'LOG',finding:'High waste',position:'Supports'}
const second={...first,name:'S2',kind:'Public research',url:'https://example.com',position:'Context'}
const result={area:'Outcomes',brief:'TEST',name:'O',date:review,evidence:'R1',actual:'2',guard:'Met',lesson:'Check volume',decision:'Repeat'}
const check=xs=>verdict(researchIndex(validate(xs)).get('TEST'),review)
assert.equal(check([plan]).status,'Hold')
assert.equal(check([plan,first,second]).status,'Review due')
assert.equal(check([plan,first,second,result]).status,'Target met')
assert.equal(check([plan,first,second,result]).delta,100n)
assert.equal(check([plan,first,second,result]).change,-100n)
for(const mod of [{actual:'2.001'},{guard:'Unknown'},{guard:'Breached'},{date:'2026-12-09'}])
 assert.throws(()=>check([plan,first,second,{...result,...mod}]))
for(const change of [{expires:date},{position:'Challenges'},{url:'invalid'}])
 assert.throws(()=>check([plan,first,{...second,...change},result]))
assert.throws(()=>check([plan,first,second,result,{...result,name:'O2'}]))
assert.throws(()=>protectHistory([plan],[{...plan,threshold:'1'}]))
assert.equal(check([plan,{...result,decision:'Wait'}]).status,'Hold')
const env={OPENAI_API_KEY:'fake',GENESIS_MODEL:'mock',GENESIS_WEB_RESEARCH:'enabled'}
const mock=async(url,opts)=>{
 const body=JSON.parse(opts.body)
 assert.equal(body.input,'Public question')
 assert.equal(body.store,false)
 assert.ok(!opts.body.includes('CONFIDENTIAL'))
 return {ok:true,json:async()=>({status:'completed',output:[{type:'web_search_call',status:'completed'},{content:[{type:'output_text',text:'Test',annotations:[{type:'url_citation',url:'https://example.com'},{type:'url_citation',url:'invalid'}]}]}]})}
}
const r=await services('research',[{name:'CONFIDENTIAL'}],env,mock,'Public question')
assert.equal(r.links.length,1)
await assert.rejects(services('research',[],{},mock,'Public question'))
await assert.rejects(services('research',[],env,async()=>({ok:true,json:async()=>({status:'completed',output:[]})}),'Public question'))
console.log('PASS research evidence, timeline, immutable plan, exact error, hold, guard, source checks and simulated web search')

import {stages} from '/tmp/genesis-deployment/rules.mjs'
const vision={area:'Visions',name:'V',date,future:'Accessible cafe',people:'Neighbors',promise:'Fresh food',protect:plan.risk,metric:plan.measure,question:plan.question}
const ax={area:'Axioms',name:'A',date,topic:'Operations',claim:'Spaces',unit:'spaces',input:'orders',low:'5',high:'7',slope:'-1',base:'7',rule:'at least',limit:'0',assumptions:'Seven',source:'Kitchen'}
const link={area:'Deductions',name:'D',date,vision:'V',brief:'TEST',claimID:'A',because:'Capacity',prediction:'Lower waste',rival:'Menu',failure:'More waste',test:'Compare days',group:'Visitors',prompt:'Saw shortages?',cutoff:'40'}
const survey={area:'Surveys',name:'S',claimID:'A',date,invited:'10',yes:'4',no:'4',unsure:'1',context:'Visitors',check:'Daily records',agreement:'Agrees'}
const proof={area:'Proofs',name:'P',date,claimID:'A',reviewer:'Reviewer',reference:'bound1',review:'Verified'}
const trial={area:'Trials',name:'T',date,claimID:'A',x:'6',observed:'1',reviewer:'Chef',evidence:'Log',use:'Kitchen',review:'Confirmed'}
const ref={area:'Reviews',name:'REF',date:review,claimID:'A',reviewer:'Lead',originality:'Supported',significance:'Supported',rigour:'Supported',prior:'Log',advance:'Shorter batch',benefit:'Less waste',challenge:'Matched days',scope:'Cafe',gap:'Menu',next:'Season',decision:'Advance'}
const start=[vision,plan,first,second,ax,link,proof,trial]
const full=[...start,survey,result,ref]
assert.equal(stages(validate(full)).get('A').stage,'Theory')
assert.throws(()=>validate([...start,result,ref]))
assert.throws(()=>validate([...start,survey,ref]))
for(const key of ['originality','significance','rigour'])assert.throws(()=>validate([...start,survey,result,{...ref,[key]:'Unassessed'}]))
for(const mod of [{yes:'3'},{no:'6'},{agreement:'Conflicts'},{invited:'0'},{check:'pending'}])assert.throws(()=>validate([...start,{...survey,...mod},result,ref]))
assert.throws(()=>validate([{...vision,metric:'Different'},...full.slice(1)]))
assert.throws(()=>validate([...start,survey,{...survey,name:'NEW'}]))
assert.throws(()=>validate([...full,{...ref,name:'R2',decision:'Retire'},{...ref,name:'R3'}]))
assert.equal(stages(validate([...full,{...trial,name:'T2',date:review,observed:'0'}])).get('A').stage,'Theorem')
console.log('PASS vision linkage, three separate REF holds, survey gaps, conflicts, retirement and later counterexample')
