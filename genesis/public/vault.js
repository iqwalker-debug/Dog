'use strict'
// One encrypted record set per workspace and origin. No shared server session.
const vaults=['Business','HR','Customer service']
const encode=new TextEncoder()
const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
const pack=a=>Array.from(a)
let lane,secret,salt,previous,timer
const slot=()=> 'genesis-v2-'+lane
const scope=r=>lane===0?!queues.includes(r.area):r.area===queues[lane-1]
const allowed=s=>lane===0?!queues.includes(s):s===queues[lane-1]
function requireScope(rows){if(!rows.every(scope))throw Error('Import only records from this workspace.')}
function resetClock(){clearTimeout(timer);if(secret)timer=setTimeout(lock,600000)}
function lock(){if(typeof endSession==="function")endSession();location.reload()}
async function persist(rows){
 if(cloud){const result=await api('save',{rows}); revision=result.revision; return}
 const id=slot(),iv=bytes(12),keyNow=secret
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode.encode(id)},keyNow,encode.encode(JSON.stringify(rows)))
 if(keyNow!==secret||localStorage.getItem(id)!==previous)throw Error('Workspace changed. Lock and reopen it.')
 const blob=JSON.stringify({salt:pack(salt),iv:pack(iv),cipher:pack(new Uint8Array(data))})
 localStorage.setItem(id,blob);previous=blob
}
async function unlock(e){
 e.preventDefault()
 const button=$('enter'),pass=$('pass').value
 button.disabled=true;$('lane').disabled=true
 try{
  lane=Number($('lane').value)
  previous=localStorage.getItem(slot())
  const blob=previous?JSON.parse(previous):null
  if(!blob&&($('repeat').value!==pass||!pass.trim()||pass.length<16))throw Error()
  salt=blob?new Uint8Array(blob.salt):bytes(16)
  const raw=await crypto.subtle.importKey('raw',encode.encode(pass),'PBKDF2',false,['deriveKey'])
  secret=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  if(blob){
   let plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(blob.iv),additionalData:encode.encode(slot())},secret,new Uint8Array(blob.cipher))
   const saved=JSON.parse(new TextDecoder().decode(plain));db=stored=validate(saved,saved)
   requireScope(db)
  }else await persist([])
  $('pass').value=$('repeat').value=''
  openWorkspace('Local pilot')
 }catch{secret=null;$('notice').textContent='Locked. Check the passphrase, confirmation and browser storage.'}
 finally{button.disabled=false;$('lane').disabled=false}
}
function state(){
 const exists=localStorage.getItem('genesis-v2-'+$('lane').value)!==null
 $('confirmBox').hidden=exists;$('repeat').required=!exists
 $('enter').textContent=exists?'Unlock workspace':'Create local workspace'
 $('notice').textContent='';$('pass').value=$('repeat').value=''
}
$('lane').onchange=state;$('login').onsubmit=unlock;$('lock').onclick=lock
for(const event of ['keydown','pointerdown'])document.addEventListener(event,resetClock)
window.addEventListener('pagehide',()=>{$('shell').hidden=true;secret=null})
window.addEventListener('pageshow',e=>{if(e.persisted)lock()})
try{state();if(localStorage.getItem('genesis-pilot-1'))$('legacy').textContent='Older unencrypted data exists in this browser. It has not been migrated or deleted.'}catch{$('notice').textContent='Local storage is unavailable.'}
$('summaryFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
 if(lane!==0||!secret||f.size>8192)throw Error()
 const {format,counts,from,until}=JSON.parse(await f.text())
 const labels={appointments:'Appointment starts',confirmed:'Confirmed',marked_paid:'Marked paid',check_funding:'Review funding',missing_amount:'Missing verified amount',off_app:'Off-app logs with payment time',mixed_sources:'Multiple funding sources'}
 if(format!=='www-summary-1'||![from,until].every(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d)||until<=from||Date.parse(until)-Date.parse(from)>31*86400000||Object.keys(counts).length!==7||!Object.keys(labels).every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0&&counts[k]<=counts.appointments))throw Error()
 $('summaryResult').textContent=['HOLD · Imported counts only. Verify against source records.',from+' to '+until+' (end excluded)',...Object.keys(labels).map(k=>labels[k]+' — '+counts[k]),'Categories overlap. No debt or attendance inferred.'].join('\n')
 }catch{$('summaryResult').textContent='HOLD · Invalid summary. No result.'}
}

function openWorkspace(mode){
  for(const el of document.querySelectorAll('nav button,nav a,nav small,#navPicker option'))el.hidden=el.tagName==='SMALL'?lane!==0:!allowed(el.dataset.go||el.value||'Audit')
  $('label').textContent=vaults[lane]+' · '+mode
  $('gate').hidden=true;$('shell').hidden=false
  $('snapshot').hidden=lane!==0
  view(lane?queues[lane-1]:'Overview');resetClock()
}
