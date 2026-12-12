'use strict'
function sampleOperations(day){
 const data=['A','B'].map(name=>({area:'Team',name,date:shift(day,-30),role:'Handler',manager:'ROOT',backup:'Lead',training:'Current'}))
 for(const [week,count] of [[-8,4],[-1,6]]){
  const date=shift(day,week)
  for(let i=0;i<count;i++){
   const name='V'+(-week)+'_'+i
   data.push({area:'Visits',date,name,service:'Day Trip',customer:'H'+i,dog:'D'+i,start:'09:00',end:'13:00',crew:'A,B',meet:'Verified',health:'Verified',group:'Verified together',status:'Completed'},
   {area:'Ledger',date,name:'PAY'+name,link:name,kind:'Receipt',channel:i%2?'Stripe':'Venmo Business',amount:'50'})
  }
  data.push({area:'Ledger',date,name:'COST'+(-week),link:'DAY-01',kind:'Expense',amount:count===4?'80':'145',channel:'Bank'})
 }
 for(const [name,method] of [['WEEK','Weekly change'],['COST','Cost stress'],['PEER','Comparison group']]){
  data.push({area:'Frameworks',date:shift(day,-7),brief:'DAY-01',name,title:method,method,rival:'General demand growth',failure:'Less than $10 gain',minimum:'10',expected:'40',reserve:'20',evidence:'Fictional peer route'})
 }
 data.push({area:'Readings',name:'PEER1',date:day,frame:'PEER',before:'100',after:'115',source:'Sample comparison route'})
 return data
}
function sampleClose(date){
 return {area:'Reconciliations',date,name:'CHECK1',brief:'DAY-01',prior:'4',current:'6',salesPrior:'200',salesNow:'300',costPrior:'80',costNow:'145',evidence:'TEST-LOG',coverage:'Reconciled',conflict:'Clear'}
}
const usd=n=>{const x=n<0n?-n:n;return (n<0n?'−':'')+'$'+(x/100n).toLocaleString('en-US')+'.'+String(x%100n).padStart(2,'0')}
const topicsRD=[
 ['Profit','Where did the margin change?','Ledger'],['Discovery','Which replies could reverse this decision?','Surveys'],
 ['Simulation','How many sales are genuinely new?','scenario'],['Experimentation','Which rival explanation survives?','Frameworks'],
 ['Competition','Which local alternative is closest?','Competition'],['Efficiency','Which resource limits growth?','methods'],
 ['Integrity','Do the records agree?','Audit'],['Institutional memory','Which forecasts missed?','Research'],
 ['Capital allocation','Which use of cash has the best downside?','methods'],['Continuous improvement','Did the new method outperform the baseline?','Reviews']]
function bars(items){
 const scale=Math.max(...items.map(x=>Math.abs(Number(x[1]))),1)
 return '<div class=bars><small>USD · change from zero</small>'+items.map(([label,n])=>'<div><span>'+esc(label)+'</span><i><em style="width:'+Math.abs(Number(n))/scale*50+'%;'+(n<0n?'right:50%;background:#ffab88':'left:50%')+'"></em></i><b>'+usd(n)+'</b></div>').join('')+'</div>'
}
function reportPanel(entry){
 const p=entry.plan,close=list('Reconciliations').filter(x=>x.brief===p.name).at(-1)
 const op=operatingReview(db,p,close),frames=compareFrames(db,p,op),[a,b]=op.weeks
 const linked=[...stages(db).values()].find(x=>x.plan?.brief===p.name)
 const status=verdict(entry,shortDate()),issues=[...op.gaps,...status.gaps]
 if(status.status==='Target missed')issues.push('The research target was missed.')
 if(linked&&!linked.surveyOK)issues.push('Check survey coverage and corroboration.')
 if(linked&&(!linked.confirmed||linked.hold))issues.push('Confirm a matching field trial.')
 if(!entry.result)issues.push('Measure the result on or after '+p.review+'.')
 if(frames.some(x=>x.decision!=='Pass'))issues.push('Resolve the framework differences before repeating.')
 const disagreement=frames.some(x=>x.decision==='Pass')&&frames.some(x=>x.decision==='Fail')
 const prior=list('Briefs').filter(t=>t.industry===p.industry&&t.name!==p.name)
 const lessons=prior.flatMap(t=>list('Outcomes').filter(o=>o.brief===t.name).map(o=>({t,o}))).sort((x,y)=>Number(y.t.measure===p.measure)-Number(x.t.measure===p.measure)||y.o.date.localeCompare(x.o.date)).slice(0,3)
 const headline=issues.length?'Review needed':entry.result?.decision==='Repeat'?'Repeat recorded':'Review recorded'
 return '<article class="pulse"><small>'+esc(p.market)+' / '+esc(p.industry)+' · '+esc(p.name)+'</small><h2>'+esc(p.question)+'</h2><div class=flow>'+['Vision','Evidence','Trial','Outcome'].map((s,i)=>'<button data-go="'+['Visions','Research','Trials','Research'][i]+'" class="'+([linked?.vision,!status.gaps.length,linked?.confirmed,entry.result][i]?'lit':'')+'">'+s+'</button>').join('')+'</div>'+
 '<div class=columns><div><small>Recorded change · two weeks</small><strong class=big>'+(!a.ledger.length||!b.ledger.length?'—':usd(op.change))+'</strong><b>'+headline+'</b><p>Net receipts less recorded direct costs. Other changes may explain the difference.</p></div>'+bars([['Prior',a.net],['Test',b.net],['Change',op.change]])+'</div></article>'+
 '<article><div class=bar><h2>Next check</h2><button id=narrate>Listen ▷</button></div><div id=spoken role=status></div><p id=nextCheck>'+esc(issues[0]||'Compare against a fresh case before expanding.')+'</p>'+
 '<div class=flow>'+btn('Ledger','Receipts')+btn('Visits','Bookings')+'<button id=closeReview>Reconcile</button>'+btn('Research','Evidence')+'</div>'+
 '<details><summary>Review checklist · '+issues.length+'</summary>'+issues.map(q=>'<p>'+esc(q)+'</p>').join('')+'</details>'+
 (close?'<p>Independent reference · '+esc(close.evidence)+' · '+close.date+' · '+close.coverage+'</p>':'')+
 '<p>Use the brief code for direct costs. For pet care, link payments to completed Day Trips. For other businesses, link all items to the brief.</p>'+
 op.weeks.map(w=>'<details><summary>'+w.from+' → '+w.to+' · '+usd(w.net)+'</summary><p>'+w.visits.length+' completed Day Trips · '+usd(w.sales)+' net receipts · '+usd(w.cost)+' costs</p>'+[...(p.industry==='Pet care'?w.visits:[]),...w.ledger].map(x=>'<p>'+esc(x.name)+' · '+esc(x.kind?x.channel+' '+x.kind+' $'+x.amount:x.service+' · '+x.crew)+' <button data-edit="'+db.indexOf(x)+'">Inspect</button></p>').join('')+'</details>').join('')+'</article>'+
 '<article><small>Cross-analysis · shared records</small><h2>'+(disagreement?'Methods disagree':frames.length?'Compare methods':'Build a research framework')+'</h2><p>Each method checks a different assumption. These are not independent votes.</p>'+
 frames.map(({f,test,amount,decision})=>'<details class=row><summary>'+esc(f.title)+' · '+(amount===null?'—':usd(amount))+' · '+decision+'</summary><p>'+esc(f.method)+' · '+(f.method==='Forecast error'?'maximum error ':'minimum gain ')+usd(milli(f.minimum)/10n)+'</p><p>Rival · '+esc(f.rival)+'<br>Reconsider if · '+esc(f.failure)+'<br>Evidence · '+esc(f.evidence)+'</p>'+(test?'<p>'+esc(test.source)+' · $'+test.before+' → $'+test.after+'</p>':'')+'</details>').join('')+
 '<button id=addFrame>+ Framework</button> '+btn('Readings','Add comparison')+'</article>'+
 '<article><small>Workspace memory</small><h2>Related results</h2>'+(lessons.map(({t,o})=>'<details><summary>'+esc(t.name)+' · '+esc(t.measure)+' · '+esc(o.decision)+'</summary><p>'+esc(t.question)+' · '+esc(t.market)+'</p><p>'+esc(o.lesson)+' · '+esc(o.evidence)+'</p></details>').join('')||'<p>No prior result in this industry. Use your current practice as a baseline.</p>')+'</article>'
}
function simulation(p){
 return '<article id=scenario><small>What if · estimates only</small><h2>What would this change earn?</h2><div class=columns><div>'+
 [['units','Added units',4],['moved','Units shifted from other days',3],['price','Price per unit ($)',50],['labor','Extra labor ($)',45],['other','Other added costs ($)',20]].map(([k,title,v])=>'<label>'+title+'<input id="sim'+k+'" type=number min=0 max="'+(['units','moved'].includes(k)?10000:99999999)+'" step="'+(['units','moved'].includes(k)?1:0.01)+'" value="'+v+'"></label>').join('')+'</div><div><div id=projection aria-live=polite></div><button id=pin>Save estimate</button><p role=status id=pinNote></p></div></div>'+
 list('Scenarios').filter(x=>x.brief===p?.name).map(x=>'<button data-scenario="'+db.indexOf(x)+'">'+x.date+' · '+usd(scenarioValue(x))+'</button>').join('')+'</article>'
}
function bindSimulation(p){
 const keys=['units','moved','price','labor','other']
 function update(){
  const row={area:'Scenarios',name:'S'+hex(bytes(8)),brief:p?.name||'DRAFT',date:shortDate()}
  for(const k of keys)row[k]=$('sim'+k).value
  const good=valid(row)
  $('pin').disabled=!good||!p
  if(!good){$('ideas').replaceChildren();$('projection').textContent='Check amounts. Shifted units cannot exceed added units.';return}
  paintIdeas(row,p)
  const gain=scenarioValue(row),price=milli(row.price)/10n,units=BigInt(row.units),cost=(milli(row.labor)+milli(row.other))/10n
  $('projection').innerHTML='<small>Estimated contribution</small><strong class=big>'+usd(gain)+'</strong>'+bars([['Gross',price*units],['Shifted',-price*BigInt(row.moved)],['Costs',-cost],['Net',gain]])+'<p>Break even at '+String((cost+price-1n)/price)+' genuinely new units. Assumes equal prices and fixed added costs.</p>'
  return row
 }
 $('scenario').oninput=update;update()
 $('scenario').onclick=async e=>{
  if(e.target.dataset.scenario){
   const r=db[Number(e.target.dataset.scenario)]
   for(const k of keys)$('sim'+k).value=r[k]
   update()
  }
  if(e.target.id==='pin'){
   const row=update();if(!row||!p)return
   const goal=$('ideaGoal').value,pin=e.target,note=$('pinNote');pin.disabled=true
   try{await save([...db,row]);if(pin.isConnected){showProfit(p.name);$('ideas').dataset.goal=goal;for(const k of keys)$('sim'+k).value=row[k];$('simunits').dispatchEvent(new Event('input',{bubbles:true}));$('scenario').scrollIntoView();$('pinNote').textContent='Estimate saved.'}}
   catch(err){note.textContent=err.message;pin.disabled=false}
  }
 }
}
function showProfit(id){
 if(window.speechSynthesis?.speaking)window.speechSynthesis.cancel()
 page='Profit desk'
 const entries=researchIndex(db),entry=entries.get(id)||[...entries.values()].find(e=>!e.result)||[...entries.values()][0],p=entry?.plan
 $('app').innerHTML='<div class=studio>'+(demo?'<button id=leave>Exit fictional sample</button>':'')+'<div class=bar><h1>Profit desk</h1>'+btn('Research','Research →')+'</div>'+
 (p?'<label>Active decision<select id=pickBrief>'+[...entries.values()].map(({plan:t})=>'<option '+(p===t?'selected':'')+' value="'+esc(t.name)+'">'+esc(t.name+' · '+t.question)+'</option>').join('')+'</select></label>'+reportPanel(entry):'<article class=pulse><h2>What do you want to improve?</h2>'+btn('Visions','Define your vision')+' '+btn('Research','Create a brief')+'</article>')+
 simulation(p)+'<article id=ideas class=signal></article><article id=livePreview></article><article id=methods></article><article><h2>Research playbooks</h2><div class=plays>'+topicsRD.map(([name,q,go])=>'<button data-path="'+go+'"><b>'+name+' ↗</b><br>'+q+'</button>').join('')+'</div></article></div>'
 $('app').querySelector('.plays').onclick=e=>{const go=e.target.closest('button')?.dataset.path;if(go){if(['scenario','methods'].includes(go))$(go).scrollIntoView();else view(go)}}
 methodsDesk();teamPulse();bindSimulation(p)
 if(p){
  $('pickBrief').onchange=e=>showProfit(e.target.value)
  for(const [key,area] of [['addFrame','Frameworks'],['closeReview','Reconciliations']])$(key).onclick=()=>{view(area);document.querySelector('form.desk [name=brief]').value=p.name}
  $('narrate').onclick=()=>{
   const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
   if(!voice){$('spoken').textContent='No local English voice available. Use the checklist below.';return}
   if(speechSynthesis.speaking){speechSynthesis.cancel();return}
   const u=new SpeechSynthesisUtterance('Recorded change '+document.querySelector('.pulse .big').textContent+'. '+$('nextCheck').textContent)
   u.voice=voice;speechSynthesis.speak(u)
  }
 }
 scrollTo(0,0)
}

// Small single-period lab. Each computation reads the same current input snapshot.
function operationsLab(d,cap,price,cost,staff,travel){
 const avg=xs=>xs.reduce((n,x)=>n+x,0)/xs.length
 const f=n=>Number(n.toFixed(2)),cash=n=>'$'+f(n)
 const options=Array.from({length:cap+1},(_,i)=>i)
 const best=(xs,score)=>xs.reduce((a,b)=>score(b)>score(a)+1e-8?b:a)
 const payoff=(q,x)=>Math.min(q,x)*price-cost*q
 const expected=q=>avg(d.map(x=>payoff(q,x)))
 const q=best(options,expected)
 const regrets=options.map(n=>Math.max(...d.map(x=>payoff(price>cost?Math.min(cap,x):0,x)-payoff(n,x))))
 const robust=best(options,n=>-regrets[n])
 const perfect=avg(d.map(x=>Math.max(0,price-cost)*Math.min(cap,x)))
 const book=best(options,n=>avg(d.map(x=>price*Math.min(n,x)+price*0.6*(cap-n)))-cost*cap)
 const gain=expected(q),rate=avg(d),util=rate/cap
 const items=travel.map((_,i)=>i)
 function perm(xs){return xs.length<2?[xs]:xs.flatMap(x=>perm(xs.filter(y=>y!==x)).map(rest=>[x,...rest]))}
 const choices=perm(items),dist=order=>order.reduce((s,j,i)=>s+Math.abs(travel[j]-(i?travel[order[i-1]]:0)),0)+Math.abs(travel[order.at(-1)])
 const route=best(choices,o=>-dist(o))
 const assign=o=>o.reduce((s,j,i)=>s+Math.abs(travel[j]-staff[i]),0)
 const pairs=best(choices,o=>-assign(o))
 const movers=Array.from({length:d.length-2},(_,i)=>avg(d.slice(i,i+3)))
 const active=d.slice(0,-1).map((n,i)=>[n,d[i+1]]).filter(([x])=>x>0)
 const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296
 const sims=Array.from({length:1000},()=>payoff(q,d[Math.floor(rand()*d.length)])).sort((a,b)=>a-b)
 const maxProfit=Math.max(...d.map(x=>payoff(q,x)))
 let stopValue=avg(d.map(x=>payoff(q,x)))
 for(let t=1;t<2;t++)stopValue=avg(d.map(x=>Math.max(payoff(q,x),stopValue)))
 const crewCap=staff.length,routeCap=Math.floor(60/Math.max(1,dist(route)))
 const limit=Math.min(cap,crewCap,routeCap)
 return [
 ['Integer optimization',q+' units','Maximize average contribution over whole quantities from zero through capacity.'],
 ['Assignment',pairs.map((j,i)=>'S'+(i+1)+'→J'+(j+1)).join(' · '),'Minimum total distance '+assign(pairs)+' km, one worker per job on one line.'],
 ['Vehicle routing',dist(route)+' km','Return to zero via '+route.map(j=>'J'+(j+1)).join(' → ')+'. One vehicle on one line. No time windows.'],
 ['Monte Carlo',cash(sims[49])+' to '+cash(sims[949]),'5th–95th percentiles for 1,000 resampled periods at '+q+' units. No unseen shocks.'],
 ['Revenue management',price<=cost?'Do not open':book+' protected','If capacity is committed, reserve these units for later full-price demand. Early demand unlimited at 60% of price.'],
 ['Queueing',util>=1?'Unstable':f(util/(cap-rate))+' periods','Mean wait before service for one exponential server at capacity per period and Poisson arrivals.'],
 ['Forecasting',f(movers.at(-1))+' units','Three-period moving average. Assumes a stable recent level.'],
 ['Decision tree',cash(perfect-gain),'Upper bound on expected value of perfect demand information per period. Empirical probabilities.'],
 ['Sensitivity',cash(Math.max(0,expected(cap+1)-gain)),'Expected gain from one more unit of capacity with reoptimization.'],
 ['Markov chain',active.length?f(100*active.filter(x=>x[1]>0).length/active.length)+'%':'No transitions','Observed chance of another nonzero period after an active period. This is not client retention.'],
 ['Newsvendor',q+' units','Empirical order quantity, zero salvage. Same objective as integer search. Count once.'],
 ['Optimal stopping',cash(stopValue),'Accept now at or above this value if two independent offers remain. Final offer mandatory. Best observed '+cash(maxProfit)+'.'],
 ['Minimax regret',robust+' units','Minimize worst observed missed profit. Maximum regret '+cash(regrets[robust])+'.'],
 ['Critical path',Math.max(dist(route),assign(pairs))+cap+' min','Illustration only. Parallel route and assignment tasks at 1 minute per km, then 1 minute per capacity unit.'],
 ['Bottleneck analysis',limit+' jobs/hour','Toy line. One job per worker per hour, one trip per job at 60 km/h and a capacity limit per hour.'],
 ['Expected contribution',cash(gain),'Average across the entered periods at the expected-value optimum.']
 ]
}
function methodsDesk(){
 const box=$('methods')
 box.innerHTML='<small>Operations lab · recalculates on input</small><h2>Compare methods</h2><p>Use fictional periods. Units are jobs per period. The routing examples use a separate one-dimensional service area.</p><label>Demand history in order, separated by commas<input id=demand value="2,4,6,1,7,4,5" maxlength=450></label><div class=columns><label>Capacity<input id=capacity type=number value=7 min=1 max=100></label><label>Price per unit ($)<input id=unitPrice type=number value=50></label><label>Cost per reserved unit ($)<input id=unitCost type=number value=24></label><label>Worker locations (km)<input id=workers value="2,7,12" maxlength=70></label><label>Job locations (km)<input id=jobsKm value="10,3,6" maxlength=70></label></div><button id=loadDemand>Load completed trips · 14 days</button><p id=feed></p><div id=signals aria-live=polite></div>'
 function calculate(){
  const series=id=>$(id).value.split(',').map(s=>s.trim()?Number(s):NaN)
  const d=series('demand'),staff=series('workers'),jobs=series('jobsKm')
  const [cap,price,cost]=['capacity','unitPrice','unitCost'].map(k=>$(k).valueAsNumber)
  if(d.length<3||d.length>90||!d.every(n=>Number.isInteger(n)&&n>=0&&n<=10000)||!Number.isInteger(cap)||cap<1||cap>100||!(price>0&&price<=100000&&cost>=0&&cost<=100000)||staff.length!==jobs.length||staff.length>6||![...staff,...jobs].every(x=>Number.isInteger(x)&&Math.abs(x)<=10000)){
   $('signals').textContent='Use 3–90 whole demand values (0–10,000), capacity 1–100, positive price, nonnegative cost and 1–6 matched integer locations.';return
  }
  const result=operationsLab(d,cap,price,cost,staff,jobs)
  const open=new Set([...box.querySelectorAll('details[open]')].map(n=>n.dataset.index))
  $('signals').innerHTML='<section class=signal><small>Expected gain vs worst regret</small><h3>'+result[0][1]+' vs '+result[12][1]+'</h3><p>'+(result[0][1]===result[12][1]?'Same quantity on these inputs. Shared inputs can create shared errors.':'Different quantities. Review the cost of unused capacity before choosing.')+' Queue · '+result[5][1]+'</p><div class=spark>'+d.map(x=>'<i title="'+x+'" style="height:'+Math.max(2,100*x/Math.max(...d,1))+'%"></i>').join('')+'</div><small>Jobs per period · oldest → newest · peak '+Math.max(...d)+'</small></section><div class=plays>'+result.map(([title,val,note],i)=>'<details data-index="'+i+'" '+(open.has(String(i))?'open':'')+'><summary>'+title+'<br><b>'+esc(val)+'</b></summary><p>'+esc(note)+'</p></details>').join('')+'</div>'
 }
 box.oninput=e=>{if(e.target.id==='demand'){$('demand').dataset.manual='yes';$('feed').textContent='Manually entered history.'}calculate()}
 $('loadDemand').onclick=()=>{
  const series=Array.from({length:14},(_,i)=>list('Visits').filter(x=>x.status==='Completed'&&x.service==='Day Trip'&&x.date===shift(shortDate(),i-14)).length)
  $('feed').textContent='Workspace snapshot through yesterday. Zero can also mean a missing day. Check coverage before use.'
  $('demand').dataset.manual='';$('demand').value=series.join(',');calculate()
 }
 calculate()
}

// Rules create drafts locally. A scenario never approves a change.
function ideaSet(row,pet){
 const units=+row.units,moved=+row.moved
 return [
  ['Keep the current plan',{...row,units:'0',moved:'0',labor:'0',other:'0'},'Use a matched period as the baseline.'],
  [pet?'Offer an alternate day':'Offer a second time slot',row,'Count people switching slots separately from new demand.'],
  [pet?'Recover an empty seat':'Fill one unused opening',{...row,units:'1',moved:'0'},'Ask the waitlist about a specific opening. Keep the full extra cost until verified.'],
  [pet?'Group nearby pickups':'Combine nearby jobs',{...row,other:(Number(row.other)*0.75).toFixed(2)},'Test a 25% reduction in nonlabor cost on a matched route. Check travel time and delays.']
 ].map(([title,r,test])=>({title,r,test,value:scenarioValue(r),risk:(milli(r.labor)+milli(r.other))/10n}))
}
function paintIdeas(row,p){
 const box=$('ideas'),items=ideaSet(row,p?.industry==='Pet care')
 const scale=Math.max(...items.map(x=>Number(x.risk)),1),span=Math.max(...items.map(x=>Math.abs(Number(x.value))),1)
 const colors=['#cad4e0','#88f6db','#ffb78a','#b1b2ff']
 box.innerHTML='<small>Local idea generator · editable estimates</small><h2>Which idea deserves a test?</h2><label>Goal<input maxlength="160" id=ideaGoal></label>'+
 '<p>Each point assumes the added costs are committed. Downside is the amount at risk if no new sales arrive. Overlapping estimates share a point.</p>'+
 '<svg viewBox="0 0 330 185" role=img aria-label="Estimated change in USD versus committed cost in USD"><path d="M57 12V148M57 80H310" stroke="#93adbd" fill="none"/><g font-size="10" fill="#dfecff"><text x="8" y="11">Gain $</text><text x="51" y="26" text-anchor="end">'+fTick(span)+'</text><text x="51" y="84" text-anchor="end">0</text><text x="51" y="143" text-anchor="end">−'+fTick(span)+'</text><text x="57" y="159">0</text><text x="295" y="159" text-anchor="end">'+fTick(scale)+'</text><text x="180" y="180" text-anchor="middle">Cost at risk · USD</text></g>'+
 items.map((x,i)=>'<circle cx="'+(57+238*Number(x.risk)/scale)+'" cy="'+(80-58*Number(x.value)/span)+'" fill="'+colors[i]+'" r="'+(8-i)+'"><title>'+esc(x.title)+' · '+usd(x.value)+'</title></circle>').join('')+'</svg>'+
 items.map((x,i)=>'<section class=row><b style="color:'+colors[i]+'">'+esc(x.title)+' · '+usd(x.value)+'</b><p>'+x.r.units+' added / '+x.r.moved+' shifted · '+usd(x.risk)+' at risk · '+(i?String((x.risk+milli(x.r.price)/10n-1n)/(milli(x.r.price)/10n))+' new to break even':'baseline')+'</p><p>'+esc(x.test)+'</p>'+(i?'<button data-try="'+i+'">Adjust</button> <button data-draft="'+i+'">Draft test</button>':'')+'</section>').join('')
 $('ideaGoal').value=box.dataset.goal??p?.question??'Increase contribution without reducing service quality'
 $('ideaGoal').oninput=e=>box.dataset.goal=e.target.value
 box.onclick=e=>{
  const k=e.target.dataset.try||e.target.dataset.draft
  if(!k)return
  const x=items[k]
  if(e.target.dataset.try){
   for(const name of ['units','moved','price','labor','other'])$('sim'+name).value=x.r[name]
   $('simunits').dispatchEvent(new Event('input',{bubbles:true}));$('scenario').scrollIntoView()
  }else{
   const goal=$('ideaGoal').value
   view('Research')
   researchView('Briefs','',{industry:p?.industry||'Other',market:p?.market||'',question:(x.title+' — '+goal+' '+x.test).slice(0,500),measure:'Change in weekly contribution (USD)',direction:'at least',baseline:'0',forecast:(Number(x.value)/100).toFixed(2),risk:p?.risk||'Maintain all existing safety checks.',alternative:'Continue current operations.'})
  }
 }
}
function fTick(n){return (n/100).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2})}
function teamPulse(){
 const target=$('livePreview')
 if(!cloud||demo){target.textContent='Local calculations · no external feed';return}
 target.innerHTML='<button id=watch>Watch team data</button><p id=liveState>Read-only preview · every 15 seconds</p><div id=previewRows></div>'
 const toggle=$('watch'),note=$('liveState'),content=$('previewRows')
 let token=0
 toggle.onclick=()=>{
  const key=++token
  if(key%2===0){toggle.textContent='Watch team data';note.textContent='Paused';return}
  toggle.textContent='Pause updates'
  async function tick(){
   const active=()=>target.isConnected&&key===token&&cloud&&!demo&&lane===0&&page==='Profit desk'
   if(!active())return
   if(!document.hidden)try{
    const reply=await api('read',{lane:0})
    if(!active())return
    validate(reply.rows,reply.rows);requireScope(reply.rows)
    const selected=$('pickBrief')?.value
    const p=reply.rows.find(r=>r.area==='Briefs'&&r.name===selected)
    const s=Array.from({length:14},(_,i)=>reply.rows.filter(x=>x.area==='Visits'&&x.status==='Completed'&&x.service==='Day Trip'&&x.date===shift(shortDate(),i-14)).length)
    if($('demand').dataset.manual!=='yes'){
     $('demand').value=s.join(',');$('methods').oninput({target:target})
     $('feed').textContent='Team preview through yesterday. Zero may mean a missing day.'
    }
    if(p){
     const op=operatingReview(reply.rows,p,reply.rows.filter(x=>x.area==='Reconciliations'&&x.brief===p.name).at(-1))
     const cross=compareFrames(reply.rows,p,op)
     content.textContent='Latest recorded change '+usd(op.change)+' · '+op.gaps.length+' gaps · '+cross.map(x=>x.f.title+' '+x.decision).join(' · ')
    }
    note.textContent='Team preview · '+new Date().toLocaleTimeString('en-US',{timeZone:'America/Chicago'})+' CT · '+(reply.revision===revision?'In sync':'New revision. Reopen before saving.')
   }catch{if(active()){content.textContent='';note.textContent='Unavailable. Treat displayed values as stale.'}}
   if(active())setTimeout(tick,15000)
  }
  tick()
 }
}
