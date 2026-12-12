import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {createHandler} from '/tmp/genesis-deployment/api/workspace.mjs'
const key=()=>randomBytes(32).toString('hex')
const fingerprint=k=>createHash('sha256').update(k).digest('hex')
const owner=key(),employee=key(),unassigned=key()
let snapshot={data:{revision:0,devices:{},workspaces:[[],[],[]],history:[]}}
const store={read:async()=>structuredClone(snapshot),write:async(data,etag)=>{
 if(etag!==snapshot.etag)throw Error('Conflict')
 snapshot={data,etag:String(data.revision)}
}}
const fn=createHandler(store,fingerprint(owner))
async function call(k,body,expected,handler=fn){
 let status,result
 await handler({method:'POST',headers:{'content-type':'application/json','x-genesis-device':k},body},{setHeader(){},status(n){status=n;return this},json(obj){result=obj}})
 assert.equal(status,expected);return result
}
const read={op:'read',lane:1},grant={op:'grant',device:fingerprint(employee),scopes:[1],revision:0}
await call(employee,{op:'research',lane:0,query:'test'},403)
await call(owner,read,503,createHandler(store,''))
await call('',read,401)
await call(unassigned,read,403)
await call(owner,grant,200)
await call(employee,read,200)
await call(employee,{...read,lane:2},403)
await call(employee,grant,403)
const row={area:'HR reconciliation',date:'2026-12-12',owner:'Lead',name:'H-1',action:'Review',state:'Open'}
const save={op:'save',lane:1,rows:[row],revision:1}
await call(employee,{...save,rows:[{...row,area:'Customer reconciliation'}]},400)
await call(employee,{...save,rows:[{...row,state:'Closed'}]},400)
await call(employee,save,200)
assert.deepEqual((await call(owner,read,200)).rows,[row])
await call(employee,save,409)
await call(owner,{...grant,revision:2,scopes:[]},200)
await call(employee,read,403)
await call(employee,{...save,revision:3},403)
const history=(await call(owner,{op:'permissions'},200)).history
assert.deepEqual(history.filter(x=>x.scopes).map(x=>x.scopes),[[1],[]])
assert.deepEqual(history.filter(x=>x.edits).map(x=>x.edits),[[0]])
// Revocation must work at capacity, and history must not grow without bound.
const full=key()
snapshot={data:{revision:7,devices:{[fingerprint(employee)]:[1]},workspaces:[[{...row,action:'x'.repeat(1400000)}],[],[]],history:Array.from({length:1500},()=>({at:'2026-12-12T00:00:00.000Z',device:fingerprint(full),scopes:[1]}))},etag:'7'}
await call(owner,{op:'grant',device:fingerprint(full),scopes:[1],revision:7},413)
await call(owner,{op:'grant',device:fingerprint(employee),scopes:[],revision:7},200)
await call(employee,read,403)
assert.equal(snapshot.data.history.length,1000)
console.log('PASS unpaired, anonymous, unknown, scoped read and write, denied self-grant, cross-role denial, closure hold, stale write, revocation, history, revocation at capacity, history cap. In-memory storage double.')
const nextOwner=key()
const rotated=createHandler(store,fingerprint(nextOwner))
await call(owner,read,403,rotated)
assert.equal((await call(nextOwner,read,200,rotated)).admin,true)
console.log('PASS prior owner denied and replacement owner recognized on rotated instance using fictional credentials')
// Employee keys expire; grants without an expiry date count as expired; security events are logged without secrets.
let clock=Date.parse('2026-12-12T12:00:00Z')
const events=[]
const timed=createHandler(store,fingerprint(owner),undefined,{log:e=>events.push(e),now:()=>clock,days:30})
const worker=key()
snapshot={data:{revision:0,devices:{[fingerprint(worker)]:[2]},workspaces:[[],[],[]],history:[]},etag:'0'}
await call(worker,{op:'read',lane:2},403,timed)
await call(owner,{op:'grant',device:fingerprint(worker),scopes:[2],revision:0},200,timed)
assert.equal(snapshot.data.expires[fingerprint(worker)],'2027-01-11T12:00:00.000Z')
await call(worker,{op:'read',lane:2},200,timed)
clock+=30*864e5+1
await call(worker,{op:'read',lane:2},403,timed)
await call('',{op:'read',lane:2},401,timed)
assert.deepEqual(events.map(e=>[e.op,e.status,e.actor]),[['read',403,fingerprint(worker).slice(0,12)],['grant',200,'owner'],['read',403,fingerprint(worker).slice(0,12)],['read',401,'anonymous']])
const text=JSON.stringify(events)
for(const secret of [owner,worker,fingerprint(owner),fingerprint(worker)])assert.ok(!text.includes(secret))
console.log('PASS legacy grant without expiry denied, 30-day expiry set on grant, access before expiry, denial after expiry, security events logged without keys or full digests')

// A team member with business access must not certify evidence as the owner.
const rev=data=>data.data.revision
await call(owner,{op:'grant',device:fingerprint(employee),scopes:[0],revision:rev(snapshot)},200)
await call(employee,{op:'save',lane:0,revision:rev(snapshot),rows:[...snapshot.data.workspaces[0],{area:'Reconciliations'}]},403)
console.log('PASS owner-only cloud reconciliation')
