// Venmo statement reconciler. The booking app misses Venmo-paid Day Trips, so this reads a raw
// Venmo statement CSV, links each incoming payment to a booking and flags the rest.
// Runs in the browser (audit.html) and in Node tests. Reads files only; sends nothing.
// It keeps no payer names: only transaction ID, date, amount and the payment note.
;(function(root){
const VAN_SEATS=7,WINDOW_DAYS=3
function rows(text){
 const out=[];let row=[],field='',q=false
 for(let k=0;k<=text.length;k++){const ch=text[k]??'\n'
  if(q){if(ch==='"'){if(text[k+1]==='"'){field+='"';k++}else q=false}else field+=ch;continue}
  if(ch==='"'&&!field)q=true
  else if(ch===','){row.push(field.trim());field=''}
  else if(ch==='\n'||ch==='\r'){row.push(field.trim());field='';if(row.some(Boolean))out.push(row);row=[]}
  else field+=ch}
 if(q)throw Error('Venmo file has an open quote.')
 return out
}
const isStatement=text=>/(^|\n)[^\n]*\bID\b[^\n]*Datetime[^\n]*Amount \(total\)/i.test(text)
function cents(s){
 const m=String(s).replace(/[\s,]/g,'').match(/^([+-])?\$?(\d{1,8})(?:\.(\d{1,2}))?$/)
 if(!m)throw Error('Venmo amount not readable: '+String(s).slice(0,20))
 return (m[1]==='-'?-1:1)*(Number(m[2])*100+Number((m[3]||'0').padEnd(2,'0')))
}
// Incoming, completed payments only. Payer and recipient columns are dropped here.
function readStatement(text){
 const all=rows(text),h=all.findIndex(r=>r.includes('ID')&&r.includes('Datetime')&&r.some(x=>/^Amount \(total\)$/i.test(x)))
 if(h<0)throw Error('This is not a Venmo statement export. Download it from Venmo: Statements, CSV.')
 const col=name=>all[h].findIndex(x=>x.toLowerCase()===name.toLowerCase())
 const c={id:col('ID'),at:col('Datetime'),type:col('Type'),status:col('Status'),note:col('Note'),amount:col('Amount (total)')}
 if(Object.values(c).some(i=>i<0))throw Error('Venmo statement is missing ID, Datetime, Type, Status, Note or Amount (total).')
 const seen=new Set(),pay=[]
 for(const r of all.slice(h+1)){
  const id=r[c.id];if(!id||!r[c.amount])continue
  if(r.length!==all[h].length)throw Error('A Venmo row has extra or missing columns. Export the CSV again; do not edit it in a spreadsheet.')
  if(!/^Complete$/i.test(r[c.status])||!/^(Payment|Charge)$/i.test(r[c.type]))continue
  const n=cents(r[c.amount]);if(n<=0)continue
  if(seen.has(id))throw Error('Duplicate Venmo transaction ID. Export again without overlap.')
  seen.add(id)
  const date=r[c.at].slice(0,10)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Venmo date not readable: '+r[c.at].slice(0,20))
  pay.push({tx:id,date,cents:n,note:r[c.note]||''})
 }
 return pay
}
// Bookings use the audit header: id,date,time,service,status
function readBookings(text){
 const all=rows(text)
 if(all.shift()?.map(x=>x.toLowerCase()).join(',')!=='id,date,time,service,status')throw Error('Bookings need the header id,date,time,service,status.')
 return all.map(([id,date,time,service,status])=>({id,date,service,status}))
}
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5)
const isTrip=s=>/day\s*-?\s*trip|\btrip\b/i.test(s)
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
function reconcile(bookingsText,venmoText){
 const bookings=readBookings(bookingsText),pay=readStatement(venmoText),flags=[],links=[],byId=new Map(bookings.map(b=>[b.id.toLowerCase(),b]))
 const trips=bookings.filter(b=>isTrip(b.service)&&b.status!=='cancelled'),taken=new Map()
 const usd=n=>'$'+(n/100).toFixed(2),src=p=>'Venmo '+p.tx+' • '+p.date+' • '+usd(p.cents)
 for(const p of pay){
  const named=bookings.find(b=>b.id&&new RegExp('(^|[^a-z0-9])'+esc(b.id)+'($|[^a-z0-9])','i').test(p.note))
  if(named){links.push([named.id,p.tx,p.cents]);taken.set(named.id,(taken.get(named.id)||0)+1);continue}
  const trip=isTrip(p.note),near=trips.filter(b=>{const d=days(b.date,p.date);return d>=-WINDOW_DAYS&&d<=WINDOW_DAYS&&!taken.has(b.id)})
  if(trip&&near.length===1){const b=near[0];links.push([b.id,p.tx,p.cents]);taken.set(b.id,1);flags.push([b.id,'Linked by date only. Confirm this Venmo payment is for this Day Trip',src(p),'trip'])}
  else if(trip&&near.length>1)flags.push(['Unallocated','Several Day Trips near this date. Link this Venmo payment by hand',src(p),'trip'])
  else if(trip)flags.push(['Unallocated','Venmo-paid Day Trip with no booking. Add it to the app',src(p),'trip'])
  else flags.push(['Unallocated','Venmo payment with no booking ID in the note. Check if it is a Day Trip',src(p),'other'])
 }
 // Seat check per trip date: booked trips plus Venmo trip payments with no booking.
 const seats=new Map()
 for(const b of trips)seats.set(b.date,(seats.get(b.date)||0)+1)
 for(const f of flags)if(f[3]==='trip'&&f[0]==='Unallocated')seats.set(f[2].split(' • ')[1],(seats.get(f[2].split(' • ')[1])||0)+1)
 for(const [date,n] of [...seats].sort())if(n>VAN_SEATS)flags.push([date,'Day Trip count '+n+' is over the van limit of '+VAN_SEATS+'. Check before you confirm anyone',n+' seats incl. Venmo-only payments','seats'])
 const csv='id,transaction,amount\n'+links.map(([id,tx,n])=>[id,tx,(n/100).toFixed(2)].join(',')).join('\n')
 return {payments:pay.length,linked:links.length,csv,flags,seats:Object.fromEntries(seats)}
}
root.GenesisVenmo={reconcile,readStatement,isStatement,VAN_SEATS}
})(globalThis)
