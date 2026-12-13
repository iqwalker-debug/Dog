// Checks the optional Sentry reporter with a fake network. No real DSN or request.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createReporter} from '/tmp/genesis-deployment/sentry.mjs'
let calls=[]
const fake=async(url,init)=>{calls.push({url,init});return {ok:true}}
assert.equal(await createReporter('',fake)(Error('x'),'save'),false)
assert.equal(calls.length,0,'no DSN means no network call')
assert.equal(await createReporter('not a dsn',fake)(Error('x'),'save'),false)
assert.equal(await createReporter('http://k@o1.ingest.sentry.io/42',fake)(Error('x'),'save'),false,'http DSN refused')
assert.equal(calls.length,0)
const report=createReporter('https://pubkey@o1.ingest.us.sentry.io/4242',fake,{VERCEL_ENV:'preview'})
const err=Error('Blob failed for a@b.co key=abc '+'f'.repeat(64))
assert.equal(await report(err,'save'),true)
assert.equal(calls.length,1)
const {url,init}=calls[0]
assert.equal(url,'https://o1.ingest.us.sentry.io/api/4242/envelope/')
assert.match(init.headers['X-Sentry-Auth'],/sentry_key=pubkey/)
const [head,item,event]=init.body.split('\n').map(l=>JSON.parse(l))
assert.equal(head.event_id,event.event_id);assert.equal(item.type,'event')
assert.equal(event.environment,'preview');assert.equal(event.tags.op,'save')
const value=event.exception.values[0].value
for(const bad of ['a@b.co','abc','f'.repeat(64)])assert.ok(!value.includes(bad),'message is cleaned: '+bad)
assert.ok(event.exception.values[0].stacktrace.frames.length>0)
assert.ok(!init.body.includes('/home/'),'no absolute paths')
assert.equal(await createReporter('https://k@h.io/1',async()=>{throw Error('offline')})(err,'x'),false,'network failure never throws')
// Handler wiring: a storage failure is reported once and still returns 503.
const {createHandler}=await import('/tmp/genesis-deployment/api/workspace.mjs')
const seen=[]
const handler=createHandler({read:async()=>{throw Error('down')},write:async()=>{}},createHash('sha256').update('1'.repeat(64)).digest('hex'),async()=>null,{log:()=>{},report:async(e,op)=>{seen.push([e.message,op])}})
let status;const res={setHeader(){},status(c){status=c;return this},json(){return this}}
await handler({method:'POST',headers:{'content-type':'application/json','x-genesis-device':'1'.repeat(64)},body:{op:'load',lane:0}},res)
assert.equal(status,503);assert.deepEqual(seen,[['down','load']])
console.log('PASS sentry reporter')
