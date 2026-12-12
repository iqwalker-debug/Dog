// Offline sidecar. Only read redacted snapshots. No network or database writes.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
export function compare({appointments,charges,offApp=[]}){
  if(!Array.isArray(appointments)||!appointments.length||!Array.isArray(charges)||!Array.isArray(offApp)) throw Error('Incomplete snapshot')
  const ids=new Set(),groups=new Map(),payments=new Map(),flags=[]
  for(const p of charges){
    if(!p.id||payments.has(p.id)) throw Error('Duplicate or absent processor ID')
    payments.set(p.id,p)
  }
  const cash=new Map()
  for(const x of offApp){
    if(!x.appointment_id||cash.has(x.appointment_id)) throw Error('Duplicate or absent off-app reference')
    cash.set(x.appointment_id,x)
  }
  for(const a of appointments){
    if(!a.id||ids.has(a.id)) throw Error('Duplicate or absent appointment ID')
    ids.add(a.id)
    const k=a.stripe_payment_id
    if(!k) flags.push([a.id,cash.has(a.id)?'Off-app log needs independent receipt':'No payment reference. Check credits or payment method'])
    else {
      if(!groups.has(k))groups.set(k,[])
      groups.get(k).push(a)
      if(cash.has(a.id))flags.push([a.id,'Multiple payment sources. Verify allocation'])
    }
  }
  let matched=0
  for(const [k,rows] of groups){
    const p=payments.get(k)
    const codes=rows.map(a=>a.id).join(', ')
    if(!p){flags.push([codes,'Missing processor record']);continue}
    if(p.status!=='succeeded'||p.currency!=='usd'||p.disputed!==false||p.amount_refunded!==0||!Number.isSafeInteger(p.amount_received)||p.amount_received<=0){
      flags.push([codes,'Check processor status, currency, dispute or refund']);continue
    }
    if(rows.some(a=>a.status!=='confirmed'||a.payment_status!=='paid'||!Number.isSafeInteger(a.paw_points_paid_service_cents)||a.paw_points_paid_service_cents<0)){
      flags.push([codes,'Check status or missing verified service amount']);continue
    }
    const amount=rows.reduce((n,a)=>n+a.paw_points_paid_service_cents,0)
    if(amount!==p.amount_received||!Number.isSafeInteger(amount))flags.push([codes,'Check service allocation, credits and tips. Difference is not debt'])
    else matched++
  }
  for(const id of cash.keys())if(!ids.has(id))flags.push([id,'Off-app log has no appointment'])
  for(const id of payments.keys())if(!groups.has(id))flags.push(['Unassigned','Processor payment outside appointment set'])
  return {status:flags.length?'HOLD':'Consistent within snapshot',matchedPaymentGroups:matched,flags}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(compare(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))),null,2))
