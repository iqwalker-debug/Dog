import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {identity} from '/tmp/genesis-deployment/identity.mjs'
const digest=x=>createHash('sha256').update(x).digest('hex')
const code=randomBytes(16).toString('hex'),owner=digest('fictional'),origin='https://test.invalid'
let state={keys:[],challenges:[],sessions:[],used:[]}
const store={read:async()=>({data:structuredClone(state)}),write:async d=>{state=d}}
const auth=identity(store,origin,digest(code)+'.'+(Date.now()+60000))
const call=(body,session,site=origin,handler=auth)=>handler({headers:{host:'test.invalid',origin:site,'x-genesis-session':session},body},(status,result)=>({status,result}),owner)
const setup={op:'auth.code',code}
assert.equal((await call(setup,null,origin,identity(store,origin,digest(code)+'.0'))).status,403)
assert.equal((await call(setup,null,'https://other.invalid')).status,403)
assert.equal((await call({op:'auth.enroll'})).status,403)
const {session}=(await call(setup)).result
assert.ok(session)
assert.equal((await call(setup)).status,403)
assert.equal(await call({op:'read'},session),true)
const {backup}=(await call({op:'auth.backup'},session)).result
assert.ok(backup)
const recovery={op:'auth.code',code:backup}
const next=(await call(recovery)).result.session
assert.equal((await call({op:'read'},session)).status,401)
assert.equal((await call(recovery)).status,403)
assert.equal((await call({op:'auth.logout'},next)).status,200)
assert.equal((await call({op:'read'},next)).status,401)
console.log('PASS expired setup, wrong origin, unauthorized enrollment, single-use setup and recovery, session revocation, logout')
// The delivery transport is replaced. No real recipient or credential is used.
process.env.GENESIS_OWNER_EMAIL='owner@example.invalid'
process.env.GENESIS_FROM='sender@example.invalid'
process.env.RESEND_API_KEY='fictional'
let mailed
globalThis.fetch=async(url,opts)=>{
 assert.equal(url,'https://api.resend.com/emails')
 const message=JSON.parse(opts.body)
 assert.deepEqual(message.to,['owner@example.invalid'])
 mailed=message.text.split('\n').at(-1)
 return {ok:true}
}
assert.equal((await call({op:'auth.email'})).status,200)
assert.equal((await call({op:'auth.email'})).status,429)
assert.ok(mailed&&mailed.length===32)
const {createHandler}=await import('/tmp/genesis-deployment/api/workspace.mjs')
let cookie
const server=createHandler({read:async()=>({data:{revision:0,workspaces:[[]]}})},owner,auth)
async function post(body,session){
 let status,result
 await server({body,method:'POST',headers:{host:'test.invalid',origin,'content-type':'application/json','x-genesis-session':session,cookie:cookie?.split(';')[0]}},{status(n){status=n;return this},json(o){result=o},setHeader(k,v){if(k==='Set-Cookie')cookie=v}})
 return {status,result}
}
assert.equal((await post({op:'auth.code',code:mailed,remember:true})).result.session,'cookie')
assert.match(cookie,/Secure; HttpOnly; SameSite=Strict; Path=\/; Max-Age=600/)
assert.equal((await post({op:'read',lane:0},'cookie')).result.admin,true)
assert.equal((await post({op:'auth.code',code:mailed})).status,403)
assert.equal((await post({op:'auth.logout'},'cookie')).status,200)
assert.match(cookie,/Max-Age=0/)
assert.equal((await post({op:'read',lane:0},'cookie')).status,401)
console.log('PASS simulated email request, cooldown, redemption, replay, cookie resume and explicit lock')
