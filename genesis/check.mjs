import assert from 'node:assert/strict'
import {compare} from './reconcile.mjs'
const row={id:'A',stripe_payment_id:'P',payment_status:'paid',status:'confirmed',paw_points_paid_service_cents:2000}
const receipt={id:'P',status:'succeeded',amount_received:4000,amount_refunded:0,currency:'usd',disputed:false}
const data={appointments:[row,{...row,id:'B'}],charges:[receipt]}
assert.equal(compare(data).matchedPaymentGroups,1)
assert.equal(compare({...data,charges:[]}).status,'HOLD')
assert.equal(compare({...data,offApp:[{appointment_id:'B'}]}).status,'HOLD')
assert.equal(compare({...data,charges:[{...receipt,amount_refunded:100}]}).status,'HOLD')
assert.throws(()=>compare({...data,charges:[receipt,receipt]}))
assert.equal(compare({...data,appointments:[{...row,paw_points_paid_service_cents:null}]}).status,'HOLD')
console.log('PASS split, missing, off-app conflict, refunded, duplicate, unknown')
