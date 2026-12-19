import {PGlite} from '@electric-sql/pglite'
import {summary} from './summary.mjs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec(`CREATE TABLE appointments (id text, date text,status text,payment_status text,stripe_payment_id text,paw_points_paid_service_cents int);
CREATE TABLE off_app_booking_logs (appointment_id text UNIQUE,paid_at timestamptz);
INSERT INTO appointments VALUES ('A','2026-12-11','confirmed','paid','p1',4400),('B','2026-12-11','confirmed','paid',null,null),('C','2026-12-12','confirmed','paid',null,1000),('D','2026-12-11','confirmed','paid','p2',1000),('E','2026-12-11','cancelled','unpaid',null,null);
INSERT INTO off_app_booking_logs VALUES ('D',now());`)
let r=await summary(db,'2026-12-11','2026-12-12')
assert.deepEqual(r.counts,{appointments:4,confirmed:3,marked_paid:3,check_funding:1,missing_amount:1,off_app:1,mixed_sources:1})
await assert.rejects(summary(db,'2026-12-11','2027-02-01'))
await assert.rejects(summary(db,'2026-12-11','2026-12-11'))
console.log('PASS synthetic PostgreSQL, boundary, mixed sources, missing funding and date limits')
console.log(JSON.stringify(r));await db.close()
