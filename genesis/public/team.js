'use strict'
let sessionToken,cloud=false,revision=-1,deviceKey,deviceId
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
function entered(){return $('credential').value.trim().toLowerCase()}
async function identify(){
 const value=entered()
 if(!/^[a-f0-9]{64}$/.test(value))throw Error('Paste the full 64-character private key from your password manager.')
 const digest=hex(await crypto.subtle.digest('SHA-256',encode.encode(value)))
 if(value!==entered())throw Error('Key changed. Try again.')
 deviceId=digest
 $('fingerprint').textContent=digest
 $('keySummary').textContent='Access ID · '+digest.slice(0,8)+'…'+digest.slice(-4)
 $('keyInfo').hidden=false
}
async function api(op,extra={}){
 const r=await fetch('/api/workspace',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(sessionToken?{'X-Genesis-Session':sessionToken}:deviceKey?{'X-Genesis-Device':deviceKey}:{})},body:JSON.stringify({op,lane,revision,...extra})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Team access unavailable. Use local mode.')
 const body=await r.json()
 if(!sessionToken&&r.status===403&&op==='read'){
  $('keyInfo').open=true
  throw Error('This key has no access to '+vaults[extra.lane]+'. Check the selected workspace and Access ID below. Keep your original key.')
 }
 if(!r.ok)throw Error(body.error||'Access denied')
 return body
}
function clearKey(){
 $('credential').value='';$('credential').type='password';$('reveal').textContent='Show'
 $('teamNote').textContent='';$('fingerprint').textContent='';$('keyInfo').hidden=true
 $('keyInfo').open=$('enroll').open=false
 deviceId=undefined
}
async function passkey(enroll){
 if(!window.PublicKeyCredential||!PublicKeyCredential.parseRequestOptionsFromJSON||!PublicKeyCredential.parseCreationOptionsFromJSON)throw Error('Open this page in an updated Safari or Chrome browser.')
 const {options}=await api(enroll?'auth.enroll':'auth.login')
 const key=enroll?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(options)}):await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(options)})
 return api('auth.finish',{challenge:options.challenge,answer:key.toJSON()})
}
$('addPass').onclick=async()=>{
 $('addPass').disabled=true
 try{await passkey(true);$('secureNote').textContent='Passkey saved. Use this site for your next sign-in.'}
 catch(err){$('secureNote').textContent=err.message}
 finally{$('addPass').disabled=false}
}
$('backup').onclick=async()=>{
 if(!confirm('Replace any previous recovery code? Save the new code before locking.'))return
 $('backup').disabled=true
 try{
  const result=await api('auth.backup')
  $('backupValue').textContent=result.backup
  $('secureNote').textContent='Save this single-use code privately now. It disappears when you lock.'
 }catch(err){$('secureNote').textContent=err.message}
 finally{$('backup').disabled=false}
}
function endSession(){
 if(sessionToken)fetch('/api/workspace',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Genesis-Session':sessionToken},body:JSON.stringify({op:'auth.logout'})}).catch(()=>{})
 sessionToken=deviceKey=undefined
 $('backupValue').textContent=''
}
window.addEventListener('pagehide',endSession)
const verifyCloud=new URLSearchParams(location.search).get('verify')==='TEST-01'
function signLabel(){
 $('trialHint').hidden=!(verifyCloud&&$('teamLane').value==='0')
 if(verifyCloud&&$('teamLane').value==='0'){
  $('join').textContent='Sign in and verify TEST-01'
  return
 }
 $('join').textContent='Sign in to '+vaults[+$('teamLane').value]}
$('teamLane').onchange=()=>{$('teamNote').textContent='';signLabel()}
$('toggleLocal').onclick=()=>{
 const local=$('login').hidden
 endSession();$('onetime').value='';clearKey();state()
 $('login').hidden=!local;$('team').hidden=local
 $('toggleLocal').textContent=local?'Back to team sign-in':'Use local passphrase'
}
$('generate').onclick=async()=>{
 $('legacyKey').open=true
 if(entered()){$('teamNote').textContent='Clear the private key field first. A new key cannot restore access.';return}
 $('credential').value=hex(bytes(32));await identify();$('keyInfo').open=true
 $('teamNote').textContent='Save your private key now. Share only the Access ID for approval.'
}
$('copyID').onclick=async()=>{
 try{await identify();await navigator.clipboard.writeText(deviceId);$('copyID').textContent='Access ID copied'}
 catch{$('teamNote').textContent='Select the Access ID and copy it manually.'}
}
$('credential').oninput=()=>{
 $('keyInfo').hidden=true;$('fingerprint').textContent='';$('teamNote').textContent='';$('copyID').textContent='Copy Access ID'
 if(/^[a-f0-9]{64}$/.test(entered()))identify().catch(()=>{})
}
$('reveal').onclick=()=>{const show=$('credential').type==='password';$('credential').type=show?'text':'password';$('reveal').textContent=show?'Hide':'Show'}
$('team').onsubmit=e=>{e.preventDefault();signIn($('codePanel').open&&$('onetime').value?'code':'key')}
$('onetime').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();signIn('code')}}
$('usePass').onclick=()=>signIn('passkey')
$('redeem').onclick=()=>signIn('code')
if(location.hash==='#setup')$('codePanel').open=true
async function signIn(method){
 const controls=['usePass','redeem','join','teamLane','generate','toggleLocal','reveal']
 for(const id of controls)$(id).disabled=true
 $('credential').readOnly=true;$('join').textContent='Signing in…';$('teamNote').textContent=''
 try{
  if(method!=='code')sessionToken=undefined
  deviceKey=undefined
  if(method==='key'){await identify();deviceKey=entered()}
  else if(method==='code'){
   const code=$('onetime').value.trim().toLowerCase().replace(/[- ]/g,'')
   if(!sessionToken)sessionToken=(await api('auth.code',{code})).session
  }else sessionToken=(await passkey(false)).session
  const selected=Number($('teamLane').value)
  const reply=await api('read',{lane:selected})
  lane=selected
  validate(reply.rows);requireScope(reply.rows)
  if(verifyCloud&&selected===0){
   await completeTrial(reply)
   validate(reply.rows);requireScope(reply.rows)
  }
  revision=reply.revision;db=stored=reply.rows;secret=true;cloud=true
  $('permissions').hidden=!reply.admin
  $('onetime').value='';$('legacyKey').open=false
  $('security').hidden=!reply.admin
  $('security').open=method==='code'
  clearKey();openWorkspace('Team pilot')
  if(verifyCloud&&selected===0){
   view('Goals')
   $('info').textContent='PASS · TEST-01 is closed. Cloud storage returned the saved result.'
   $('info').className='box good'
   history.replaceState(null,'',location.pathname)
  }
 }catch(err){deviceKey=undefined;$('teamNote').textContent=err.message
  if(sessionToken&&method==='code')$('teamNote').textContent+=' Retry Verify and sign in without leaving this page.';else sessionToken=undefined}
 finally{for(const id of controls)$(id).disabled=false;$('credential').readOnly=false
  signLabel()}
}
async function loadGrants(){
 const r=await api('permissions')
 $('assigned').replaceChildren()
 for(const [id,scopes] of Object.entries(r.devices)){
  const b=document.createElement('button')
  b.textContent=id.slice(0,12)+'… · '+scopes.map(x=>vaults[x]).join(', ')
  b.onclick=()=>{$('grantID').value=id;document.querySelectorAll('[data-scope]').forEach(x=>x.checked=scopes.includes(+x.dataset.scope))}
  $('assigned').append(b)
 }
 $('log').textContent=r.history.map(x=>x.at.slice(0,16)+' UTC · '+x.device.slice(0,12)+'… · '+(x.scopes.map(i=>vaults[i]).join(', ')||'Revoked')).join('\n')
}
$('permissions').ontoggle=()=>{if($('permissions').open)loadGrants().catch(e=>$('adminNote').textContent=e.message)}
$('grant').onclick=async()=>{
 const device=$('grantID').value.trim()
 const scopes=Array.from(document.querySelectorAll('[data-scope]:checked'),x=>+x.dataset.scope)
 if(!/^[a-f0-9]{64}$/.test(device)){$('adminNote').textContent='Enter a valid access ID.';return}
 if(!confirm((scopes.length?'Grant '+scopes.map(i=>vaults[i]).join(', '):'Revoke all access')+' for '+device+'?'))return
 try{const r=await api('grant',{device,scopes});revision=r.revision;$('adminNote').textContent='Permissions saved.';await loadGrants()}catch(e){$('adminNote').textContent=e.message}
}

signLabel()
async function completeTrial(reply){
 if(!reply.admin)throw Error('Owner access is required for TEST-01.')
 const original={"area":"Goals","name":"TEST-01 · Cloud save","owner":"Pilot reviewer","date":"2026-12-13","state":"Review","metric":"Successful reads from a second session","direction":"at least","target":"1","actual":"","source":"Fictional staging test","objection":"Persistence unverified until this entry appears in a second session.","action":"Open Goals in a second team session. If this entry appears, record 1, clear the objection and close it."}
 const closed={...original,state:'Closed',actual:'1',source:'Verified after signing back in',objection:'',action:'Cloud persistence confirmed'}
 const match=(a,b)=>a&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>a[k]===b[k])
 const i=reply.rows.findIndex(r=>r.area===original.area&&r.name===original.name)
 if(i<0)throw Error('TEST-01 was not found in this team workspace. No changes made.')
 const current=reply.rows[i]
 if(!match(current,closed)){
  if(!match(current,original)&&!match(current,{...original,actual:'1'}))throw Error('TEST-01 has other edits. No changes made. Review it under Goals.')
  const rows=reply.rows.slice()
  rows[i]=closed
  await api('save',{rows,revision:reply.revision})
 }
 const result=await api('read')
 if(!result.admin||!match(result.rows[i],closed))throw Error('Cloud readback was not verified. Lock and retry.')
 Object.assign(reply,result)
}
