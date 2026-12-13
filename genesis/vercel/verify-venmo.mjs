// Venmo reconciler checks on synthetic data only. No real payers, clients or amounts.
import assert from 'node:assert/strict'
await import('/tmp/genesis-deployment/venmo.js')
const V=globalThis.GenesisVenmo
const book='id,date,time,service,status\nT01,2026-12-12,08:00,Trip,confirmed\nT02,2026-12-19,08:00,Trip,confirmed\nW01,2026-12-12,10:00,Walk,confirmed\nT03,2026-12-26,08:00,Trip,cancelled'
const head='Account Statement - (@synthetic-test)\n,,,,,,,,,\n,ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (fee),Funding Source\n'
const row=(id,at,type,status,note,amt)=>`,${id},${at},${type},${status},"${note}",Payer 01,Business,"${amt}",0,Venmo balance\n`
const statement=head+
 row('9001','2026-12-12T07:00:00','Payment','Complete','T01 day trip for B.','+ $45.00')+
 row('9002','2026-12-18T19:00:00','Payment','Complete','Day trip Saturday','+ $45.00')+
 row('9003','2026-12-05T09:00:00','Payment','Complete','day-trip M.','+ $45.00')+
 row('9004','2026-12-10T09:00:00','Payment','Complete','thanks!','+ $1,020.50')+
 row('9005','2026-12-10T09:00:00','Payment','Pending','T02','+ $45.00')+
 row('9006','2026-12-10T09:00:00','Payment','Complete','refund','- $10.00')+
 row('9007','2026-12-11T09:00:00','Standard Transfer','Complete','','- $500.00')+
 ',,,,,,,,,\n,,,,,,In Venmo,,,\n'
assert.ok(V.isStatement(statement))
const r=V.reconcile(book,statement)
assert.equal(r.payments,4,'only completed incoming payments count')
assert.equal(r.linked,2)
assert.equal(r.csv,'id,transaction,amount\nT01,9001,45.00\nT02,9002,45.00')
const reasons=r.flags.map(f=>f[0]+' | '+f[1].split('.')[0])
assert.deepEqual(reasons,['T02 | Linked by date only','Unallocated | Venmo-paid Day Trip with no booking','Unallocated | Venmo payment with no booking ID in the note'])
assert.ok(!JSON.stringify(r).includes('Payer 01'),'no payer names in the result')
assert.ok(r.flags.some(f=>f[2].includes('$1020.50')))
// Seat limit: 7 booked trips on one date plus one Venmo-only trip payment = 8.
let many='id,date,time,service,status\n'+Array.from({length:7},(_,i)=>`S0${i},2026-12-20,08:00,Day Trip,confirmed`).join('\n')
const over=V.reconcile(many,head+row('9100','2026-12-20T06:00:00','Payment','Complete','day trip','+ $45.00'))
assert.ok(over.flags.some(f=>f[0]==='Unallocated'&&/Several Day Trips/.test(f[1])),'7 trips near the date is ambiguous')
many='id,date,time,service,status\n'+Array.from({length:7},(_,i)=>`S0${i},2026-11-20,08:00,Day Trip,confirmed`).join('\n')
const over2=V.reconcile(many,head+row('9101','2026-12-20T06:00:00','Payment','Complete','day trip','+ $45.00')+row('9102','2026-11-20T06:00:00','Payment','Complete','S03','+ $45.00'))
assert.deepEqual(over2.seats,{'2026-11-20':7,'2026-12-20':1})
assert.ok(!over2.flags.some(f=>f[3]==='seats'))
const eight=V.reconcile(many+'\nS07,2026-11-20,08:00,Day Trip,confirmed',head+row('9103','2026-11-21T06:00:00','Payment','Complete','S07','+ $45.00'))
assert.ok(eight.flags.some(f=>f[3]==='seats'&&f[0]==='2026-11-20'),'8 on one date is over the van limit')
// Bad input is refused, not guessed.
assert.throws(()=>V.reconcile(book,'id,transaction,amount\nT01,x,1'),/not a Venmo statement/)
assert.throws(()=>V.reconcile(book,head+row('9001','2026-12-12','Payment','Complete','a','+ $1')+row('9001','2026-12-12','Payment','Complete','b','+ $1')),/Duplicate/)
assert.throws(()=>V.reconcile(book,head+row('9','2026-12-12','Payment','Complete','a','+ $1.2.3')),/not readable/)
assert.throws(()=>V.reconcile('id,date\nT01,2026-12-12',statement),/header/)
assert.throws(()=>V.reconcile(book,head+',9200,2026-12-12T07:00:00,Payment,Complete,x,Payer 01,Business,+ $1,020.50,0,Venmo balance\n'),/columns/,'unquoted comma amount is refused')
console.log('PASS venmo reconciler')
