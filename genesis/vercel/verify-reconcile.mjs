// Reconciler checks: the browser engine (reconcile.js) and the portable Python file give the same answer.
// Synthetic data only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
await import('/tmp/genesis-deployment/reconcile.js')
const R=globalThis.GenesisReconcile,dir=new URL('../reconcile/',import.meta.url).pathname
const files={bookings:readFileSync(dir+'examples/bookings.csv','utf8'),venmo:readFileSync(dir+'examples/venmo.csv','utf8'),stripe:readFileSync(dir+'examples/stripe.csv','utf8')}
const js=R.run(files)
let py;try{execFileSync('python3',['-I',dir+'www_reconcile.py','--json','--bookings',dir+'examples/bookings.csv','--venmo',dir+'examples/venmo.csv','--stripe',dir+'examples/stripe.csv'])}catch(e){py=JSON.parse(e.stdout)}
assert.deepEqual(js.counts,py.counts)
assert.deepEqual(js.seats,py.seats)
assert.deepEqual(js.flags.map(f=>[f.kind,f.ref,f.date,f.amount,f.message]),py.flags)
assert.deepEqual(js.links.map(l=>[l.id,l.src,l.tx,l.cents]),py.links)
assert.ok(!JSON.stringify(js).match(/Payer|example\.invalid|Gift card|thanks/),'no names, emails or notes in the result')
// Van limit, ambiguity and bad files.
const vh=files.venmo.split('\n').slice(0,2).join('\n')+'\n',pay=(tx,at,note)=>`,${tx},${at},Payment,Complete,"${note}",P,B,"+ $45.00",0,x,\n`
const seven='id,date,time,service,status\n'+Array.from({length:7},(_,k)=>`S${k},2026-11-20,08:00,Day Trip,confirmed\n`).join('')
assert.equal(R.run({bookings:seven,venmo:vh+pay('9100','2026-11-20T06:00:00','day trip')}).flags[0].kind,'ambiguous')
assert.deepEqual(R.run({bookings:seven+'S7,2026-11-20,08:00,Day Trip,confirmed\n',venmo:vh}).flags.filter(f=>f.kind==='over-van').map(f=>f.ref),['2026-11-20'])
assert.throws(()=>R.run({bookings:seven,venmo:vh+',9200,2026-12-12T07:00:00,Payment,Complete,x,P,B,+ $1,020.50,0,x,\n'}),/column count/)
assert.throws(()=>R.run({bookings:seven,venmo:'id,transaction,amount\nT01,x,1\n'}),/not a Venmo statement/)
assert.throws(()=>R.run({bookings:seven,venmo:vh+pay('9','2026-12-12','a')+pay('9','2026-12-12','b')}),/duplicate/)
assert.throws(()=>R.run({bookings:'id,date\nT01,2026-12-12\n',venmo:vh}),/missing column/)
console.log('PASS reconciler: browser engine matches Python on '+js.flags.length+' flags; van, ambiguity and bad files')
