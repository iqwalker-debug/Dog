// WWW payment reconciler: bookings vs Venmo vs Stripe. Same rules as genesis/reconcile/www_reconcile.py.
// Runs in the browser (reconcile.html, audit.html) and in Node tests. Reads files only; sends nothing.
// Never reads Venmo From/To or Stripe email/name columns. Notes are read for IDs and never copied out.
;(function(root){
const VERSION='1.0 (2026-12-13)',VAN_SEATS=7,WINDOW_DAYS=3,TRIP=/day\s*-?\s*trip|\btrip\b/i
const fail=m=>{const e=Error(m);e.input=true;throw e}
function rows(text){
 const out=[];let row=[],field='',q=false
 text=String(text).replace(/^﻿/,'')
 for(let k=0;k<=text.length;k++){const ch=text[k]??'\n'
  if(q){if(ch==='"'){if(text[k+1]==='"'){field+='"';k++}else q=false}else field+=ch;continue}
  if(ch==='"'&&!field)q=true
  else if(ch===','){row.push(field);field=''}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[k+1]==='\n')k++;row.push(field);field='';if(row.some(c=>c.trim()))out.push(row);row=[]}
  else field+=ch}
 if(q)fail('A file has an open quote.')
 return out
}
function cents(s,what){
 const m=String(s).replace(/[\s,]/g,'').match(/^([+-])?\$?(\d{1,8})(?:\.(\d{1,2}))?$/)
 if(!m)fail(what+': amount not readable: '+String(s).slice(0,20))
 const n=Number(m[2])*100+Number((m[3]||'0').padEnd(2,'0'))
 return m[1]==='-'?-n:n
}
function isoDay(s,what){
 let d=String(s).trim().slice(0,10)
 if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d)return d
 const m=String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
 if(!m)fail(what+': date not readable: '+String(s).slice(0,20))
 return `${m[3]}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`
}
function col(h,names,what,required=true){
 const low=h.map(x=>x.trim().toLowerCase())
 for(const n of names){const i=low.indexOf(n.toLowerCase());if(i>=0)return i}
 if(required)fail(`${what}: missing column '${names[0]}'. Found: ${h.join(', ')}`)
 return null
}
function readBookings(text){
 const r=rows(text);if(!r.length)fail('Bookings: file is empty.')
 const h=r[0],i={};for(const k of ['id','date','service','status'])i[k]=col(h,[k],'Bookings')
 const amt=col(h,['amount','due','expected'],'',false),seen=new Set()
 return r.slice(1).map((x,n)=>{
  if(x.length!==h.length)fail(`Bookings line ${n+2}: ${x.length} columns, header has ${h.length}.`)
  const id=x[i.id].trim();if(!id||seen.has(id))fail(`Bookings line ${n+2}: empty or duplicate id.`);seen.add(id)
  return {id,date:isoDay(x[i.date],`Bookings line ${n+2}`),service:x[i.service].trim(),status:x[i.status].trim().toLowerCase(),
   due:amt!==null&&x[amt].trim()?cents(x[amt],`Bookings line ${n+2}`):null}
 })
}
const isStatement=text=>rows(text).some(r=>r.map(c=>c.trim()).includes('ID')&&r.map(c=>c.trim()).includes('Datetime'))
function readVenmo(text){
 const r=rows(text),hi=r.findIndex(x=>{const c=x.map(v=>v.trim());return c.includes('ID')&&c.includes('Datetime')})
 if(hi<0)fail('Venmo: not a Venmo statement export. In Venmo, open Statements and download the CSV.')
 const h=r[hi].map(c=>c.trim()),i={}
 for(const k of ['ID','Datetime','Type','Status','Note','Amount (total)'])i[k]=col(h,[k],'Venmo')
 const top=Math.max(...Object.values(i)),seen=new Set(),out=[]
 r.slice(hi+1).forEach((x,k)=>{const n=hi+2+k
  if(x.length<=top||!x[i.ID].trim()||!x[i['Amount (total)']].trim())return
  if(x.length!==h.length)fail(`Venmo line ${n}: wrong column count. Export the CSV again; do not edit it in a spreadsheet.`)
  if(x[i.Status].trim().toLowerCase()!=='complete')return
  if(!['payment','charge','merchant transaction'].includes(x[i.Type].trim().toLowerCase()))return
  const c=cents(x[i['Amount (total)']],`Venmo line ${n}`);if(c<=0)return
  const tx=x[i.ID].trim();if(seen.has(tx))fail(`Venmo: duplicate transaction ${tx}. Export once, with no overlap.`);seen.add(tx)
  out.push({tx,date:isoDay(x[i.Datetime],`Venmo line ${n}`),cents:c,note:x[i.Note]})
 })
 return out
}
function readStripe(text){
 const r=rows(text);if(!r.length)fail('Stripe: file is empty.')
 const h=r[0].map(c=>c.trim()),i={id:col(h,['id'],'Stripe'),date:col(h,['Created date (UTC)','Created (UTC)','Created','created'],'Stripe'),
  amount:col(h,['Amount','amount'],'Stripe'),refunded:col(h,['Amount Refunded','amount_refunded'],'',false),status:col(h,['Status','status'],'Stripe'),desc:col(h,['Description','description'],'',false)}
 const meta=h.map((c,k)=>/metadata|booking/i.test(c)?k:-1).filter(k=>k>=0),seen=new Set(),out=[]
 r.slice(1).forEach((x,k)=>{const n=k+2
  if(x.length!==h.length)fail(`Stripe line ${n}: wrong column count.`)
  if(!['paid','succeeded'].includes(x[i.status].trim().toLowerCase()))return
  const tx=x[i.id].trim();if(seen.has(tx))fail(`Stripe: duplicate payment ${tx}.`);seen.add(tx)
  const back=i.refunded!==null&&x[i.refunded].trim()?cents(x[i.refunded],`Stripe line ${n}`):0
  out.push({tx,date:isoDay(x[i.date],`Stripe line ${n}`),cents:cents(x[i.amount],`Stripe line ${n}`)-back,note:[i.desc!==null?x[i.desc]:'',...meta.map(m=>x[m])].join(' ')})
 })
 return out
}
const isTrip=s=>TRIP.test(s||''),days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5)
const usd=n=>(n<0?'-':'')+'$'+(Math.abs(n)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
function reconcile(bookings,venmo,stripe=[],{window=WINDOW_DAYS,van=VAN_SEATS}={}){
 const flags=[],links=[],taken=new Map(),add=(m,k)=>m.set(k,(m.get(k)||0)+1)
 const ids=bookings.map(b=>b.id).sort((a,b)=>b.length-a.length),byId=new Map(bookings.map(b=>[b.id,b]))
 const trips=bookings.filter(b=>isTrip(b.service)&&b.status!=='cancelled')
 const named=note=>{for(const id of ids)if(new RegExp('(?<![A-Za-z0-9])'+esc(id)+'(?![A-Za-z0-9])','i').test(note||''))return byId.get(id);return null}
 const flag=(kind,ref,date,amount,message)=>flags.push({kind,ref,date,amount,message})
 for(const [src,pays] of [['Stripe',stripe||[]],['Venmo',venmo]])for(const p of pays){
  const b=named(p.note)
  if(b){links.push({id:b.id,src,tx:p.tx,cents:p.cents});add(taken,b.id)
   if(b.status==='cancelled')flag('cancelled-paid',b.id,p.date,p.cents,`${src} payment ${p.tx} is for a cancelled booking. Check for a refund or credit.`);continue}
  if(src==='Stripe'){flag('unlinked','Unallocated',p.date,p.cents,`Stripe payment ${p.tx} names no booking ID. Link it by hand.`);continue}
  const near=trips.filter(t=>{const d=days(t.date,p.date);return d>=-window&&d<=window&&!taken.get(t.id)})
  if(isTrip(p.note)&&near.length===1){const t=near[0];links.push({id:t.id,src,tx:p.tx,cents:p.cents});add(taken,t.id)
   flag('date-link',t.id,p.date,p.cents,`Venmo ${p.tx} linked by date only. Confirm it pays for this Day Trip.`)}
  else if(isTrip(p.note)&&near.length)flag('ambiguous','Unallocated',p.date,p.cents,`Venmo ${p.tx}: ${near.length} Day Trips within ${window} days. Link it by hand.`)
  else if(isTrip(p.note))flag('missing-trip','Unallocated',p.date,p.cents,`Venmo-paid Day Trip with no booking (Venmo ${p.tx}). Add it to the app, and check the dog had a Meet & Greet.`)
  else flag('unlinked','Unallocated',p.date,p.cents,`Venmo payment ${p.tx} names no booking ID. Check if it is a Day Trip.`)
 }
 const paid=new Map();for(const l of links)paid.set(l.id,(paid.get(l.id)||0)+l.cents)
 for(const t of trips)if(!taken.get(t.id))flag('unpaid-trip',t.id,t.date,0,'Booked Day Trip with no Stripe or Venmo payment in these files.')
 for(const b of bookings)if(b.due!==null&&taken.get(b.id)&&paid.get(b.id)!==b.due)
  flag('amount',b.id,b.date,paid.get(b.id)-b.due,`Paid ${usd(paid.get(b.id))}, expected ${usd(b.due)}. Check tips, credits and refunds. A difference is not a debt.`)
 const seats=new Map();for(const t of trips)add(seats,t.date);for(const f of flags)if(f.kind==='missing-trip')add(seats,f.date)
 for(const [d,n] of [...seats].sort())if(n>van)flag('over-van',d,d,0,`${n} Day Trip dogs on ${d}, over the van limit of ${van}. Check before you confirm anyone.`)
 const order=['over-van','missing-trip','ambiguous','cancelled-paid','unpaid-trip','amount','date-link','unlinked']
 flags.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref))
 return {links,flags,seats:Object.fromEntries([...seats].sort()),counts:{bookings:bookings.length,trips:trips.length,venmo:venmo.length,stripe:(stripe||[]).length,linked:links.length}}
}
const TITLES={'over-van':'Over the van limit','missing-trip':'Venmo-paid Day Trips missing from bookings','ambiguous':'Venmo trip payments to link by hand',
 'cancelled-paid':'Payments on cancelled bookings','unpaid-trip':'Booked Day Trips with no payment found','amount':'Amount differences',
 'date-link':'Linked by date only (confirm)','unlinked':'Payments with no booking ID'}
function run({bookings,venmo,stripe},opts){return reconcile(readBookings(bookings),readVenmo(venmo),stripe?readStripe(stripe):[],opts)}
function linkedCsv(r,src){return 'id,transaction,amount\n'+r.links.filter(l=>l.src===src).map(l=>[l.id,l.tx,(l.cents/100).toFixed(2)].join(',')).join('\n')}
root.GenesisReconcile={VERSION,VAN_SEATS,TITLES,run,reconcile,readBookings,readVenmo,readStripe,isStatement,linkedCsv,usd}
})(globalThis)
