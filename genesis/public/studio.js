'use strict'
// This sandbox reads selected files into memory only. Each source uses a user-defined field map.
const streams=[
 ['Bookings','Replit, Rover, Calendly, Acuity, Jobber, Mindbody','booking,day,due','V1,2026-12-01,50\nV2,2026-12-02,80'],
 ['Calendar','Google Calendar, Apple Calendar, Outlook','booking,day','V1,2026-12-01\nV2,2026-12-03'],
 ['Receipts','Stripe, Venmo Business, PayPal, Square, Shopify, bank export','booking,transaction,amount','V1,R1,50\nV2,R2,70'],
 ['Costs','QuickBooks, Xero, FreshBooks, Wave','expense,amount','C1,15\nC2,30'],
 ['Leads','HubSpot, Pipedrive, Salesforce, Gmail, Mailchimp','lead,converted','A,1\nB,0'],
 ['Labor','Gusto, Homebase, Clockify, Deputy','shift,hours,rate','S1,2,20\nS2,1,25'],
 ['Survey','Google Forms, Typeform, SurveyMonkey','response,answer','A,yes\nB,no\nC,skip'],
 ['Stock','Square, Shopify, Lightspeed, Airtable','sku,onhand,reorder','A,5,3\nB,2,4'],
 ['Advertising','Google Ads, Meta Ads, TikTok Ads','campaign,spend,leads','AD1,50,5\nAD2,60,6'],
 ['Custom metric','Excel, Google Sheets, Notion, CSV or JSON','code,value','M1,20\nM2,35']
]
function readTable(raw){
 const s=raw.replace(/^\uFEFF/,'').trim()
 if(!s||s.length>500000)throw Error('Choose a nonempty file under 500 KB.')
 let headers,rows
 if(s.startsWith('[')){
  const data=JSON.parse(s)
  if(!data.length||data.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Use an array of records.')
  headers=Object.keys(data[0])
  rows=data.map(r=>headers.map(k=>Object.hasOwn(r,k)&&['string','number'].includes(typeof r[k])?String(r[k]):''))
 }else{
  const table=[]
  let word='',row=[],quoted=false,ended=false
  for(let i=0;i<=s.length;i++){
   const c=s[i]??'\n'
   if(quoted){
    if(c==='"'){if(s[i+1]==='"'){word+='"';i++}else{quoted=false;ended=true}}
    else word+=c
   }else if(c===','||c==='\n'||c==='\r'){
    row.push(word.trim());word='';ended=false
    if(c!==','){if(c==='\r'&&s[i+1]==='\n')i++;table.push(row);row=[]}
   }else if(ended)throw Error('Invalid quoted field.')
   else if(c==='"'&&!word)quoted=true
   else word+=c
  }
  if(quoted)throw Error('Unclosed CSV field.')
  headers=table.shift();rows=table
 }
 if(!headers||headers.length>100||headers.some(k=>!k)||new Set(headers).size!==headers.length||!rows.length||rows.length>2000||rows.some(r=>r.length!==headers.length))throw Error('Use unique headers and 1–2,000 complete rows of equal width.')
 return {headers,rows}
}
function normalizeTable(index,table,map){
 const fields=streams[index][2].split(','),seen=new Set()
 if(new Set(map).size!==fields.length||map.some(x=>x<0))throw Error('Choose a different column for each field.')
 return table.rows.map((r,i)=>{
  const item={}
  fields.forEach((k,j)=>{
   const v=r[map[j]].trim()
   const ok=k==='day'?dateOK(v):k==='answer'?['yes','no','skip'].includes(v):k==='converted'?['1','0'].includes(v):
    ['amount','due','rate','hours','spend','value'].includes(k)?/^-?\d{1,7}(\.\d{1,2})?$/.test(v)&&(+v>=0||k==='value'||index===2):
    ['onhand','reorder','leads'].includes(k)?/^\d{1,7}$/.test(v):codeRE.test(v)
   if(!ok)throw Error('Check '+k+' on data row '+(i+1)+'.')
   item[k]=v
  })
  const key=(item.transaction||item[fields[0]]).toUpperCase()
  if(seen.has(key))throw Error('Duplicate code on data row '+(i+1)+'.')
  seen.add(key);return item
 })
}
function compareImports(t){
 const flags=[],book=t[0]||[],cal=t[1]||[],paid=t[2]||[]
 const sum=(i,k)=>(t[i]||[]).reduce((n,r)=>n+milli(r[k])/10n,0n)
 const delta=sum(0,'due')-sum(2,'amount')
 if(!t[0]||!t[1]||!t[2])flags.push('Load bookings, calendar and receipts to compare.')
 else{
  const dates=new Map(cal.map(x=>[x.booking,x.day])),totals=new Map(),ids=new Set(book.map(r=>r.booking))
  for(const r of paid)totals.set(r.booking,(totals.get(r.booking)||0n)+milli(r.amount))
  for(const r of book){
   if(dates.get(r.booking)!==r.day)flags.push(r.booking+' · missing or different calendar day')
   if((totals.get(r.booking)||0n)!==milli(r.due))flags.push(r.booking+' · receipt difference')
  }
  for(const id of new Set([...dates.keys(),...totals.keys()]))if(!ids.has(id))flags.push(id+' · no booking')
 }
 const facts=[]
 if(t[0]&&t[2])facts.push('Expected minus receipts · '+usd(delta))
 if(t[3])facts.push('Recorded costs · '+usd(sum(3,'amount')))
 if(t[4])facts.push('Converted · '+t[4].filter(x=>x.converted==='1').length+' of '+t[4].length)
 if(t[5])facts.push('Labor · '+usd(t[5].reduce((n,r)=>n+(milli(r.hours)*milli(r.rate)+5000n)/10000n,0n)))
 if(t[6])facts.push('Survey · '+['yes','no','skip'].map(k=>t[6].filter(r=>r.answer===k).length+' '+k).join(' / '))
 if(t[7])facts.push('At or below reorder point · '+t[7].filter(x=>+x.onhand<=+x.reorder).length)
 if(t[8]){const n=t[8].reduce((a,r)=>a+Number(r.leads),0);facts.push('Spend per lead · '+(n?usd((sum(8,'spend')+BigInt(Math.floor(n/2)))/BigInt(n)):'no leads'))}
 if(t[9])facts.push('Metric total · '+decimal(sum(9,'value')*10n))
 return {flags,facts}
}
function integrations(){
 page='Integrations'
 const data=new Map()
 $('app').innerHTML='<div class=studio><article class=pulse><small>Local file lab · fictional data only</small><h1>Integrations</h1><p>Try common export formats. Names below suggest sources. No provider is connected here. Use matching periods and anonymous codes. Leaving this screen clears the files.</p><div class=flow><button id=examples>Try all examples</button><button id=flush>Clear files</button>'+btn('Axiom studio','Build a test')+'</div></article><article id=readout role=status></article><article><label>Source type<select id=sourceType>'+streams.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></label><p id=originName></p><button id=template>Get CSV example</button><label>Load CSV or JSON<input id=localFile type=file accept=".csv,.json"></label><textarea id=paste aria-label="Paste fictional records" maxlength=500000 rows=5></textarea><button id=columns>Map columns</button><div id=mapping></div><p role=alert id=mapWarning></p></article></div>'
 function report(){
  const {facts,flags}=compareImports(Object.fromEntries(data))
  $('readout').innerHTML='<h2>'+data.size+' of '+streams.length+' sources loaded</h2><div class=flow>'+streams.map(([name],i)=>'<button class="'+(data.has(i)?'lit':'')+'" data-type="'+i+'">'+name+(data.has(i)?' · '+data.get(i).length:'')+'</button>').join('')+'</div><p>'+facts.map(esc).join('<br>')+'</p><p class="flag">'+(flags.length?flags.length+(flags.length===1?' check · ':' checks · ')+flags.slice(0,12).map(esc).join('<br>'):'No mismatches in these rows.')+'</p><p>Payment differences do not establish debt. Exclude payouts, transfers and duplicate receipts. Use negative refunds. Check coverage separately.</p>'
 }
 function choose(){
  const [name,hint,header,rows]=streams[+$('sourceType').value]
  $('originName').textContent=hint+'. Use USD, YYYY-MM-DD dates, 0/1 for conversions and yes/no/skip for survey answers.'
  $('paste').value=header+'\n'+rows;$('localFile').value='';$('mapping').replaceChildren();$('mapWarning').textContent=''
  $('template').onclick=()=>downloadOwnerFile(name+'.csv',header+'\n'+rows,'text/csv')
 }
 $('sourceType').onchange=choose
 $('readout').onclick=e=>{if(e.target.dataset.type){$('sourceType').value=e.target.dataset.type;choose();$('sourceType').scrollIntoView()}}
 $('flush').onclick=integrations
 $('examples').onclick=()=>{streams.forEach((s,i)=>{const t=readTable(s[2]+'\n'+s[3]);data.set(i,normalizeTable(i,t,t.headers.map((_,j)=>j)))});report()}
 $('paste').oninput=()=>$('mapping').replaceChildren()
 $('localFile').onchange=async e=>{
  const file=e.target.files[0],paste=$('paste'),warn=$('mapWarning'),type=$('sourceType').value
  if(!file)return
  $('mapping').replaceChildren();paste.value=''
  try{if(file.size>500000)throw Error('Limit 500 KB.');const text=await file.text();if(paste.isConnected&&$('sourceType').value===type&&e.target.files[0]===file)paste.value=text}catch{warn.textContent='Cannot read this file. Limit 500 KB.'}
 }
 $('columns').onclick=()=>{
  const i=+$('sourceType').value,warning=$('mapWarning');warning.textContent=''
  try{
   const table=readTable($('paste').value)
   $('mapping').innerHTML=streams[i][2].split(',').map(k=>'<label>'+k+'<select><option value="-1">Select column</option>'+table.headers.map((h,j)=>'<option value="'+j+'" '+(h.toLowerCase()===k?'selected':'')+'>'+esc(h)+'</option>').join('')+'</select></label>').join('')+'<button id=applyMap>Replace this source in the lab</button>'
   $('applyMap').onclick=()=>{try{data.set(i,normalizeTable(i,table,[...$('mapping').querySelectorAll('select')].map(x=>+x.value)));report();warning.textContent='Loaded for this screen only.';$('readout').scrollIntoView()}catch(e){warning.textContent=e.message}}
  }catch{warning.textContent='Check CSV or JSON syntax, unique headers and row counts.'}
 }
 choose();report();scrollTo(0,0)
}
function downloadOwnerFile(name,content,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const axiomKits=[
 ['Create my own','What do I want to change?','Define the smallest reversible test. Name a rival explanation and an observation that would overturn your claim.','', 'Custom'],
 ['Break-even','How many added orders would cover our new costs?','Divide added fixed costs by contribution per order. Round the displayed ratio up to a whole order. If contribution is zero or negative, revisit the offer.','https://bec.www.sba.gov/','SBA'],
 ['Plan, do, check, act','Can we reduce rework without lowering quality?','Plan one change. Try it with a small group. Check errors against the baseline. Keep, adapt or reverse the change.','https://asq.org/quality-resources/pdca-cycle','ASQ'],
 ['Pareto analysis','Which recurring problem costs us the most?','Group incidents by cause. Sum the cost for each cause. Rank totals. Test a fix for the largest controllable cause. Check the other categories for displaced costs.','https://asq.org/quality-resources/pareto','ASQ'],
 ['Randomized blocks','Does the new process help across comparable days?','Group by a known difference such as weekday. Randomly assign the alternatives within each group. Compare within-group results. Preserve every safety rule.','https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm','NIST']
]
// Arithmetic parser for owner-defined metrics. No executable expressions.
function ownerMath(text,values){
 if(!text||text.length>120||/[^A-F0-9.()+*/\s-]/.test(text))throw Error('Use A to F, numbers, parentheses and + − * /.')
 const parts=text.match(/[A-F]|\d+(?:\.\d+)?|\S/g)||[]
 let i=0
 function atom(){
  const t=parts[i++]
  if(t==='-')return -atom()
  if(t==='('){const v=add();if(parts[i++]!==')')throw Error('Close the parentheses.');return v}
  if(/^[A-F]$/.test(t)){if(!Number.isFinite(values[t]))throw Error('Supply a measurement for '+t+'.');return values[t]}
  if(!Number.isFinite(Number(t)))throw Error('Check the formula.')
  return Number(t)
 }
 function product(){
  let v=atom()
  while(['*','/'].includes(parts[i])){
   const op=parts[i++],r=atom()
   if(op==='/'&&r===0)throw Error('Cannot divide by zero.')
   v=op==='*'?v*r:v/r
  }
  return v
 }
 function add(){
  let v=product()
  while(['+','-'].includes(parts[i])){const op=parts[i++],r=product();v=op==='+'?v+r:v-r}
  return v
 }
 const value=add()
 if(i!==parts.length||!Number.isFinite(value)||Math.abs(value)>999999999)throw Error('Check your formula or scale.')
 return value
}
function returnModel(benefit,fee,hours,wage,cost){
 const spend=fee+hours*wage+cost,net=benefit-spend
 return {spend,net,roi:spend?100*net/spend:null}
}
function studio(){
 page='Axiom studio'
 const vars='ABCDEF'.split('')
 $('app').innerHTML='<div class=studio><article class=pulse><small>Membership preview · no billing</small><h1>Axiom studio</h1><p>Start with a method or write your own. All tools are open in this pilot. A method can guide a test. It cannot promise a profit.</p><div class=flow>'+btn('Integrations','Check data')+btn('Profit desk','Compare options')+'<button id=toReturn>Estimate ROI</button></div></article>'+
 '<article><h2>Design a test</h2><label>Starting point<select id=kit>'+axiomKits.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></label><p id=kitHint></p>'+
 '<label>Question<input id=askOwner maxlength=260></label><label>Test plan<textarea id=protocol maxlength=450 rows=4></textarea></label><label>Which result would change your mind?<input id=disproof maxlength=190></label><label>Measure and unit<input id=measureOwner maxlength=120 value="Contribution per week (USD)"></label>'+
 '<details open><summary>Define the calculation</summary><p>Name the inputs and enter example values. Use +, -, *, / and parentheses. Leave missing values empty.</p>'+
 vars.map((k,j)=>'<div class=columns><label>'+k+' · Meaning<input id=var'+k+' maxlength=70 value="'+(['Added visits','Shifted visits','Price per visit','Added cost','',''][j])+'"></label><label>Value '+k+'<input type=number step=any id=num'+k+' value="'+(['4','3','50','65','',''][j])+'"></label></div>').join('')+
 '<label>Formula<input id=formula maxlength=120 value="(A-B)*C-D"></label></details><div class=columns><label>Direction<select id=way><option>at least</option><option>at most</option></select></label><label>Target<input type=number step=any id=goalValue value=1></label></div><div id=calculated aria-live=polite></div><button id=freezeKit>Save template file</button> <button id=draftKit>Draft research brief</button><p>Save the full template separately. The draft copies the question, measure, threshold, forecast and failure condition. Check the example forecast before saving.</p><p id=kitNotice role=status></p><label>Reopen a template<input type=file id=loadKit accept=".json"></label></article>'+
 '<article id=returns><small>Business case · example values only</small><h2>Does the membership pay for itself?</h2><p>Use one period for every field. Example prices are hypothetical. Use added contribution or verified savings after displacement. Count each cost once.</p><div class=columns>'+
 [['benefit','Added benefit ($)',150],['fee','Membership cost ($)',40],['hours','Owner hours',2],['wage','Owner time ($/hour)',25],['spend','Other implementation costs ($)',20]].map(([k,t,v])=>'<label>'+t+'<input type=number step=0.01 id=ret'+k+' value="'+v+'"></label>').join('')+'</div><div id=returnResult aria-live=polite></div><p>Compare with your current process. Hold if outcomes are unclear or safeguards fail. Keep the membership only if the repeatable value justifies the cost.</p></article></div>'
 const names=['kit','askOwner','protocol','disproof','measureOwner','formula','way','goalValue',...vars.flatMap(k=>['num'+k,'var'+k])]
 const current=()=>Object.fromEntries(names.map(k=>[k,$(k).value]))
 const hint=()=>{const kit=axiomKits[+$('kit').value];$('kitHint').innerHTML=kit[3]?sourceLink(kit[3],kit[4]+' method reference ↗'):'Your own method · no preset restrictions on the business question.'}
 function compute(){
  $('draftKit').disabled=true
  try{
   const formula=$('formula').value
   if(vars.some(k=>formula.includes(k)&&!$('var'+k).value.trim()))throw Error('Name each variable you use.')
   const raw=ownerMath(formula,Object.fromEntries(vars.map(k=>[k,$('num'+k).valueAsNumber])))
   const value=Number(raw.toFixed(6))
   const target=$('goalValue').valueAsNumber
   if(!Number.isFinite(target))throw Error('Enter a target.')
   const meets=$('way').value==='at least'?value>=target:value<=target
   $('calculated').innerHTML='<strong class=big>'+esc(value.toLocaleString('en-US',{maximumFractionDigits:6}))+'</strong><p>Example at six-decimal precision · '+(meets?'meets':'misses')+' the threshold. This checks arithmetic only.</p>'
   $('draftKit').disabled=false;return value
  }catch(e){$('calculated').textContent='Hold · '+e.message}
 }
 function returns(){
  const inputs=['benefit','fee','hours','wage','spend'].map(k=>$('ret'+k).valueAsNumber)
  if(inputs.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>1e7||i>0&&v<0)){$('returnResult').textContent='Check amounts and hours. Only benefits can be negative.';return}
  const {spend,net,roi}=returnModel(...inputs)
  $('returnResult').innerHTML='<strong class=big>'+fmt(Math.round(net*100))+' net</strong><p>Estimated ROI · '+(roi===null?'undefined at zero cost':roi.toFixed(1)+'%')+' · break-even benefit '+fmt(Math.round(spend*100))+'</p>'+bars([['Benefit',BigInt(Math.round(inputs[0]*100))],['Costs',-BigInt(Math.round(spend*100))],['Net',BigInt(Math.round(net*100))]])
 }
 $('kit').onchange=()=>{
  const i=+$('kit').value,k=axiomKits[i];hint()
  $('disproof').value='';$('askOwner').value=k[1];$('protocol').value=k[2]
  const presets=[
   ['(A-B)*C-D','Contribution per week (USD)',['Added visits','Shifted visits','Price per visit','Added cost'],[4,3,50,65]],
   ['A/(B-C)','Orders to break even (round up)',['Fixed costs','Price','Unit cost'],[120,50,30]],
   ['A-B','Fewer corrections per week',['Before','After'],[12,8]],
   ['100*A/(A+B+C)','Largest cause share (%)',['Largest cause cost','Second cause cost','Other costs'],[80,15,5]],
   ['((A-B)+(C-D))/2','Mean change across two blocks',['Test 1','Control 1','Test 2','Control 2'],[24,22,21,20]]
  ]
  const [formula,measure,labels,nums]=presets[i]
  $('formula').value=formula;$('measureOwner').value=measure
  vars.forEach((k,j)=>{$('var'+k).value=labels[j]??'';$('num'+k).value=nums[j]??''})
  $('way').value=i===1?'at most':'at least';$('goalValue').value=[1,8,50,60,1][i];compute()
 }
 $('draftKit').onclick=()=>{
  const v=current(),value=compute();if(value===undefined)return
  if(![v.askOwner,v.disproof,v.protocol,v.measureOwner].every(x=>x.trim())){$('kitNotice').textContent='Enter the question, plan, measure and failure condition.';return}
  const draft={industry:'Other',question:v.askOwner,measure:v.measureOwner,direction:v.way,threshold:v.goalValue,forecast:value.toFixed(3),risk:v.disproof,alternative:'Continue current practice.'}

  view('Research');researchView('Briefs','',draft)
 }
 $('freezeKit').onclick=()=>downloadOwnerFile('Genesis-template.json',JSON.stringify(current(),null,2),'application/json')
 $('loadKit').onchange=async e=>{
  const notice=$('kitNotice')
  try{
   const file=e.target.files[0];if(!file||file.size>20000)throw Error()
   const v=JSON.parse(await file.text())
   if(!notice.isConnected)return
   if(!names.every(k=>typeof v[k]==='string'&&v[k].length<=500)||!['at least','at most'].includes(v.way)||!['0','1','2','3','4'].includes(v.kit))throw Error()
   names.forEach(k=>$(k).value=v[k]);hint();compute();notice.textContent='Template loaded.'
  }catch{notice.textContent='Choose a saved Genesis template.'}
 }
 $('toReturn').onclick=()=>$('returns').scrollIntoView()
 $('app').querySelector('.studio').oninput=()=>{compute();returns()}
 $('kit').onchange();returns();scrollTo(0,0)
}
