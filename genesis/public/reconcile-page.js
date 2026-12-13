// Page for reconcile.html. All work happens in this browser tab.
const R=globalThis.GenesisReconcile,$=id=>document.getElementById(id)
const add=(p,tag,text)=>{const e=document.createElement(tag);e.textContent=text;p.append(e);return e}
const urls=[]
const head='Account Statement - (@synthetic-sample)\n,ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (fee),Funding Source,Destination\n'
const v=(tx,at,note,amt)=>`,${tx},${at},Payment,Complete,"${note}",Payer,Business,"${amt}",0,Venmo balance,\n`
const sample={bookings:'id,date,time,service,status,amount\nT01,2026-12-12,08:00,Day Trip,confirmed,45\nT02,2026-12-19,08:00,Day Trip,confirmed,45\nT03,2026-12-26,08:00,Day Trip,confirmed,45\nW01,2026-12-12,10:00,Walk,confirmed,25\nT04,2026-12-27,08:00,Day Trip,cancelled,45\n',
 venmo:head+v('9001','2026-12-12T07:00:00','T01 day trip','+ $45.00')+v('9002','2026-12-18T19:00:00','Day trip Saturday','+ $45.00')+v('9003','2026-12-05T09:00:00','day-trip','+ $45.00')+v('9004','2026-12-10T09:00:00','thanks','+ $1,020.50'),
 stripe:'id,Created date (UTC),Amount,Amount Refunded,Currency,Status,Description\nch_1,2026-12-11 14:00,25.00,0.00,usd,Paid,W01\nch_2,2026-12-20 14:00,45.00,0.00,usd,Paid,Booking T04\nch_3,2026-12-21 14:00,30.00,0.00,usd,Paid,Gift card\n'}
function link(a,text,name){const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));urls.push(u);a.href=u;a.download=name}
function summary(r){
 const k=r.flags.reduce((m,f)=>(m[f.kind]=(m[f.kind]||0)+1,m),{}),c=r.counts
 const out=['# WWW payment reconcile ('+R.VERSION+')','',r.flags.length?'Status: HOLD - review the items below':'Status: No differences in these files',
  `Files: ${c.bookings} bookings (${c.trips} Day Trips), ${c.venmo} Venmo payments in, ${c.stripe} Stripe payments. Linked: ${c.linked}.`,
  `Venmo-paid Day Trips missing from bookings: ${k['missing-trip']||0}. Dates over the ${R.VAN_SEATS}-seat van: ${k['over-van']||0}.`,'']
 for(const [kind,title] of Object.entries(R.TITLES)){const f=r.flags.filter(x=>x.kind===kind);if(!f.length)continue
  out.push(`## ${title} (${f.length})`,...f.map(x=>`- ${x.date} | ${x.ref} | ${x.amount?R.usd(x.amount):'-'} | ${x.message}`),'')}
 out.push('## Day Trip dogs per date',...Object.entries(r.seats).map(([d,n])=>`- ${d}: ${n}`))
 return out.join('\n')+'\n'
}
function reset(){urls.splice(0).forEach(u=>URL.revokeObjectURL(u));$('report').hidden=true;$('error').textContent='';for(const id of ['cards','seats'])$(id).replaceChildren()}
function show(files,origin){
 reset()
 const r=R.run(files),k=r.flags.reduce((m,f)=>(m[f.kind]=(m[f.kind]||0)+1,m),{})
 $('origin').textContent=origin
 $('status').textContent=r.flags.length?'HOLD · Review required':'No differences in these files'
 $('gate').className=r.flags.length?'hold':''
 $('scope').textContent=`${r.counts.bookings} bookings (${r.counts.trips} Day Trips), ${r.counts.venmo} Venmo and ${r.counts.stripe} Stripe payments. ${r.counts.linked} linked.`
 $('missing').textContent=k['missing-trip']||0;$('over').textContent=k['over-van']||0;$('total').textContent=r.flags.length
 for(const f of r.flags){const a=add($('cards'),'article','');add(a,'small',f.ref).className='warn';add(a,'h2',R.TITLES[f.kind]);add(a,'p',[f.date,f.amount?R.usd(f.amount):''].filter(Boolean).join(' • '));add(a,'div',f.message)}
 if(!r.flags.length)add($('cards'),'p','No differences in these files.')
 for(const [d,n] of Object.entries(r.seats))add($('seats'),'div',`${d}: ${n} of ${R.VAN_SEATS}`).className='line'
 link($('dlsum'),summary(r),'reconcile-summary.md');link($('dlv'),R.linkedCsv(r,'Venmo'),'venmo_linked.csv');link($('dls'),R.linkedCsv(r,'Stripe'),'stripe_linked.csv')
 $('report').hidden=false;$('setup').open=false
}
$('demo').onclick=()=>{try{show(sample,'Synthetic sample · not real data')}catch(e){$('error').textContent='HOLD · '+e.message}}
$('clear').onclick=()=>{reset();for(const id of ['b','v','s'])$(id).value='';$('setup').open=true}
$('run').onclick=async()=>{try{
 const f=['b','v','s'].map(id=>$(id).files[0])
 if(!f[0]||!f[1])throw Error('Choose the bookings and Venmo files.')
 if(f.some(x=>x&&x.size>5e6))throw Error('Limit each file to 5 MB.')
 const [bookings,venmo,stripe]=await Promise.all(f.map(x=>x?.text()))
 show({bookings,venmo,stripe},'Your files · '+new Date().toLocaleString())
}catch(e){reset();$('error').textContent='HOLD · '+e.message}}
