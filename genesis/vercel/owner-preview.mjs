// Assemble the fictional Business workspace without account code, credentials or provider access.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const read=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
const html=read('index.html')
const styles=html.slice(html.indexOf('<style>'),html.indexOf('<link rel=stylesheet'))
const app=read('app.js').split("$('export').onclick")[0]
const embed=s=>JSON.stringify(s).replaceAll('<','\\u003c')
const audit=read('audit.html').replace('<link rel=stylesheet href="theme.css">',()=>'<style>'+read('theme.css')+'</style>').replace("parent.postMessage('audit-active',location.origin)","parent.postMessage('audit-active','*')")
const blind=read('blind.html').replace('<script src="blind.js"></script>',()=>'<script>'+read('blind.js')+'</script>').replace("script-src 'self'","script-src 'unsafe-inline'")
const desk=read('desk.js').replace("$('auditFrame').src='audit.html'","$('auditFrame').srcdoc=pilotAudit")
 .replace("$('auditFrame').src='about:blank'","$('auditFrame').removeAttribute('srcdoc')")
 .replace("new Worker('evaluate.js')","new Worker(pilotWorker)")
 .replace("try{theme(localStorage.getItem('genesis-theme')==='light')}catch{}","theme(false)")
 .replace(/^\$\('theme'\)\.onclick=.*$/m,"$('theme').onclick=()=>theme(!document.body.classList.contains('light'))")
if(!desk.includes('new Worker(pilotWorker)')||!desk.includes('srcdoc=pilotAudit')||app.includes("$('restore').onclick"))throw Error('Review owner preview wiring')
const preview=`<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<meta name=robots content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; worker-src blob:; frame-src 'self' about:; form-action 'none'; base-uri 'none'; connect-src 'none'">
<title>Genesis Axiom AI • Owner pilot</title>
${styles}<style>${read('theme.css')}
${read('desk.css')}
#pilotPanel{background:radial-gradient(ellipse at top right,#234e72,transparent 60%),linear-gradient(125deg,#0c3840,#101b30);border:1px solid #356171;border-radius:22px;padding:clamp(16px,3vw,32px);margin-bottom:16px;color:#e4f6ff}
#pilotPanel h1{font-size:clamp(25px,4vw,44px);letter-spacing:-.04em;color:white;max-width:20em;margin:.4em 0}
#pilotPanel p{color:#d2e4ed;max-width:45em}#pilotPanel small{color:#92f4d7}
#pilotPanel .pills{display:flex;flex-wrap:wrap;gap:8px}
#pilotPanel .pills button{min-height:46px;font-size:15px}
#pilotPanel .pills button:first-child{background:#94f3d7;color:#102936}
#pilotPanel summary{color:#bdf1ff}
#pilotPanel .segments{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:14px 0}
#pilotPanel .segments span{height:5px;background:#446275;border-radius:5px}
#pilotPanel .segments .done{background:#78f3d2}
#pilotPanel textarea{min-height:76px;color:#f4f9fa;background:#0f253b}
#pilotPanel label{color:#d9ecfa}
#leave,#sample,#nav,#navPicker,#app [data-study=search]{display:none!important}
#pilotTop{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px}
#pilotTop button{padding:8px 12px;font-size:14px}
#pilotTop small{margin-right:auto}
@media print{#pilotTop,.pills{display:none!important}}
</style>
<body class=workspace><div id=shell><aside><strong><span>◈</span> Genesis Axiom AI</strong><select id=navPicker hidden></select><div id=primary hidden></div><nav id=nav hidden></nav></aside>
<main><div id=pilotTop><small>Owner pilot · fictional data only</small><button id=theme>Light</button><button id=guide>Guide</button><button id=restart>Reset</button></div>
<noscript>Open the downloaded HTML in a web browser with JavaScript enabled.</noscript>
<section id=pilotPanel>
<small>WALKER WANDERWOOFS / DECISION LAB</small>
<h1>Would an extra Day Trip pay for itself?</h1>
<p>Four bookings came in. Three shifted from another day. Test what happens if only two shifted.</p>
<div class=segments id=progress></div>
<div class=pills><button id=simulate>Try the numbers →</button><button data-go="Axiom studio">Design an Axiom</button><button data-go="Integrations">Test integrations</button><button id=methodsLink>Compare methods</button><button id=checks>Check a booking</button><button id=blindLink>Blind AI test</button></div>
<details id=feedback><summary>Test checklist and feedback</summary>
<p>1. Change shifted units from 3 to 2. The estimate should move from −$15 to +$35.</p>
<p>2. Choose Draft test under an idea. Check whether the forecast carried over.</p>
<p>3. Compare methods. Change capacity to 1 and inspect the queue warning.</p>
<p>4. Open the audit. Inspect a fictional booking difference.</p>
<label>What was confusing or missing?<textarea id=notes maxlength=1800 placeholder="Keep feedback free of private information."></textarea></label>
<button id=report>Save feedback</button><p id=feedbackNote role=status></p></details>
<p style="font-size:13px">Use Guide to return here. No sign-in or live accounts. Reset or reload clears this session. Nothing is sent.</p>
</section>
<p id=info role=status></p><div id=topics></div><div id=app></div>
<dialog id=auditDesk><button id=backDesk>← Back to pilot</button><iframe id=auditFrame title="Pilot tools" sandbox="allow-scripts allow-forms allow-downloads allow-modals"></iframe></dialog>
</main></div>
<script>
const lane=0,secret=true,cloud=false,allowed=s=>!queues.includes(s),requireScope=rows=>{if(rows.some(r=>!allowed(r.area)))throw Error('Business sample only')},resetClock=()=>{}
const bytes=n=>crypto.getRandomValues(new Uint8Array(n)),hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')
const pilotAudit=${embed(audit)},pilotBlind=${embed(blind)},pilotWorker=URL.createObjectURL(new Blob([${embed(read('evaluate.js'))}],{type:'text/javascript'}))
</script>
${[app,read('research.js'),read('profit.js'),read('studio.js'),desk].map(src=>'<script>'+src+'</script>').join('\\n')}
<script>
const progress=new Set()
const steps=['Adjusted shifted units','Drafted an idea','Tested capacity','Opened the audit']
function mark(i){
 if(i>=0)progress.add(i)
 $('progress').innerHTML=steps.map((name,j)=>'<span title="'+name+'" class="'+(progress.has(j)?'done':'')+'"></span>').join('')
 $('feedback').querySelector('summary').textContent='Test checklist · '+progress.size+' of 4 tried'
}
function jump(id){
 if(page!=='Profit desk')view('Profit desk')
 $('pilotPanel').hidden=true
 $(id).scrollIntoView({block:'start'})
}
$('simulate').onclick=()=>jump('scenario')
$('methodsLink').onclick=()=>jump('methods')
$('guide').onclick=()=>{$('pilotPanel').hidden=false;scrollTo(0,0)}
$('restart').onclick=()=>{if(confirm('Clear all pilot edits and feedback?'))location.reload()}
$('checks').onclick=()=>{mark(3);openAudit()}
$('blindLink').onclick=()=>{$('auditFrame').srcdoc=pilotBlind;$('auditDesk').showModal()}
document.addEventListener('input',e=>{
 if(e.target.id==='simmoved'&&e.target.value==='2')mark(0)
 if(e.target.id==='capacity'&&e.target.value==='1')mark(2)
})
document.addEventListener('click',e=>{
 const b=e.target.closest('a,button')
 if(!b)return
 if(b.id==='sample'||b.id==='leave'){e.stopImmediatePropagation();return}
 if(b.matches('[data-draft]'))mark(1)
 if(b.matches('.hero a,[data-go=Audit]'))mark(3)
 if(b.matches('a[href="blind.html"]')){e.preventDefault();$('blindLink').click()}
 if(b.matches('[data-go],[data-draft],[data-study],[data-edit],[data-step]'))$('pilotPanel').hidden=true
},true)
$('report').onclick=()=>{
 const lines=steps.map((s,i)=>(progress.has(i)?'Tried · ':'Untested · ')+s)
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['Genesis owner feedback',...lines,$('notes').value].join('\\n')],{type:'text/plain'}))
 a.download='Genesis-feedback.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 $('feedbackNote').textContent='Download requested. Share only if you choose.'
}
demo=true;db=fixtures();mark(-1);view('Profit desk')
</script></body></html>`
writeFileSync(process.argv[2]||fileURLToPath(new URL('../owner-pilot.html',import.meta.url)),preview)
