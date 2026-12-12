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
