import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {documentStore} from '/tmp/genesis-deployment/database.mjs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec(readFileSync('genesis/vercel/init.sql','utf8'))
const scoped=(id,key='workspace')=>documentStore(key,null,{GENESIS_INSTANCE:id,GENESIS_ORIGIN:'https://test.invalid'},db)
const a=scoped('first')
await a.write({revision:2})
assert.equal((await scoped('other').read()).data.revision,0)
assert.equal((await scoped('first','identity').read()).data.keys.length,0)
const {etag}=await a.read()
await a.write({revision:3},etag)
await assert.rejects(a.write({revision:4},etag))
await assert.rejects(a.write({revision:0}))
assert.equal((await a.read()).data.revision,3)
await db.close()
console.log('PASS synthetic Postgres deployment separation, identity separation and stale write protection')
