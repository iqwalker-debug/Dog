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
 const r=await fetch('/api/workspace',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(sessionToken?{'X-Genesis-Session':sessionToken}:deviceKey?{'X-Genesis-Device':deviceKey}:{})},body:JSON.stringify({op,lane,revision,remember:$('remember').checked,...extra})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Team access unavailable. Use local mode.')
 const body=await r.json()
 if(!sessionToken&&r.status===403&&op==='read'){
  $('keyInfo').open=true
  throw Error('This key has no access to '+vaults[extra.lane]+'. Check the selected workspace and Access ID below. Keep your original key.')
 }
 if(!r.ok){
  if(op==='auth.login'&&r.status===400)showSetup()
  throw Error(body.error||'Access denied')
 }
 return body
}
function clearKey(){
 $('credential').value='';$('credential').type='password';$('reveal').textContent='Show'
 $('teamNote').textContent='';$('fingerprint').textContent='';$('keyInfo').hidden=true
 $('keyInfo').open=$('enroll').open=false
 deviceId=undefined
}
const home='https://genesis-business-pilot-iqwalker-5660s-projects.vercel.app'
function showSetup(){
 $('usePass').hidden=$('passHint').hidden=true
 $('codePanel').open=true
 $('signHelp').textContent='Enter the code from your Genesis email. After sign-in, tap Add a passkey.'
}
async function checkMethods(){
 if(location.hostname.endsWith('.vercel.app')&&location.origin!==home){
  $('signHelp').textContent='Passkeys work at the main Genesis address. '
  const link=document.createElement('a')
  link.href=home+'/#setup';link.textContent='Open Genesis';$('signHelp').append(link)
  $('usePass').hidden=$('passHint').hidden=true
  return
 }
 try{
  const res=await fetch('/api/workspace?ready=1',{cache:'no-store'})
  if(!res.ok)return
  const state=await res.json()
  $('emailOwner').hidden=!state.mail
  if(state.passkey===false){
   showSetup()
   if(!state.setup)$('signHelp').textContent='No passkey is registered. Use a recovery code or the original team key.'
  }else if(state.passkey)$('signHelp').textContent='Use your saved Genesis passkey or a recovery code.'
 }catch{}
}
checkMethods()
// Keep a still-valid challenge in memory for a direct user gesture retry.
let pending
function unpack64(s){
 return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
}
function pack64(b){
 return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
function decodeOptions(options){
 const key={...options,challenge:unpack64(options.challenge)}
 if(options.user)key.user={...options.user,id:unpack64(options.user.id)}
 for(const name of ['allowCredentials','excludeCredentials'])if(options[name])key[name]=options[name].map(x=>({...x,id:unpack64(x.id)}))
 return key
}
function encodeKey(key){
 const r=key.response,response={}
 for(const name of ['clientDataJSON','attestationObject','authenticatorData','signature','userHandle'])if(r[name])response[name]=pack64(r[name])
 if(r.getTransports)response.transports=r.getTransports()
 return {id:key.id,rawId:pack64(key.rawId),type:key.type,response,clientExtensionResults:key.getClientExtensionResults()}
}
async function passkey(enroll,retry=false){
 const button=$(enroll?'continueAdd':'continuePass')
 button.hidden=true
 if(!window.PublicKeyCredential||!navigator.credentials)throw Error('Open Genesis in Safari. This browser does not support passkeys.')
 let options
 if(retry&&pending?.enroll===enroll&&Date.now()<pending.until)options=pending.options
 else{
  const result=await api(enroll?'auth.enroll':'auth.login')
  options=result.options
  pending={options,enroll,until:Date.now()+90000}
 }
 const parse=enroll?PublicKeyCredential.parseCreationOptionsFromJSON:PublicKeyCredential.parseRequestOptionsFromJSON
 const publicKey=parse?parse.call(PublicKeyCredential,options):decodeOptions(options)
 let key
 try{
  key=await (enroll?navigator.credentials.create({publicKey}):navigator.credentials.get({publicKey}))
 }catch(err){
  if(err.name==='InvalidStateError')throw Error('This device already has a Genesis passkey. Try signing in with it.')
  if(err.name==='SecurityError')throw Error('Open the main Genesis link directly in Safari.')
  button.hidden=false
  throw Error('The device did not finish. Tap Continue with device. If that fails, open Genesis in Safari or use a recovery code.')
 }
 pending=undefined
 return api('auth.finish',{challenge:options.challenge,answer:key.toJSON?key.toJSON():encodeKey(key)})
}
$('continueAdd').onclick=$('addPass').onclick=async e=>{
 $('addPass').disabled=true;$('secureNote').textContent='Waiting for your device. If no prompt appears, use Safari.'
 try{await passkey(true,e.currentTarget.id==='continueAdd');$('secureNote').textContent='Passkey saved. Use this site for your next sign-in.'}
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
 if(sessionToken==='cookie')rememberSession(0)
 if(sessionToken)fetch('/api/workspace',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Genesis-Session':sessionToken},body:JSON.stringify({op:'auth.logout'})}).catch(()=>{})
 sessionToken=deviceKey=undefined
 $('backupValue').textContent=''
}
window.addEventListener('pagehide',()=>{if(sessionToken!=='cookie')endSession()})
function rememberSession(until){
 try{if(until)localStorage.setItem('genesis-resume',String(until));else localStorage.removeItem('genesis-resume')}catch{}
}
try{$('resume').hidden=Number(localStorage.getItem('genesis-resume'))<=Date.now()}catch{}
$('resume').onclick=()=>{ $('teamLane').value='0';signIn('resume') }
$('emailOwner').onclick=async()=>{
 $('emailOwner').disabled=true
 try{await api('auth.email');$('teamNote').textContent='Check the owner inbox. The code expires in ten minutes.'}
 catch(err){$('teamNote').textContent=err.message}
 finally{$('emailOwner').disabled=false}
}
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
$('continuePass').onclick=()=>signIn('retry')
$('usePass').onclick=()=>signIn('passkey')
$('redeem').onclick=()=>signIn('code')
if(location.hash==='#setup'||new URLSearchParams(location.search).has('setup'))$('codePanel').open=true
async function signIn(method){
 const controls=['resume','continuePass','usePass','redeem','join','teamLane','generate','toggleLocal','reveal']
 for(const id of controls)$(id).disabled=true
 $('credential').readOnly=true;$('join').textContent='Signing in…';$('teamNote').textContent=''
 try{
  $('teamNote').textContent='Checking sign-in…'
  if(method!=='code')sessionToken=undefined
  deviceKey=undefined
  if(method==='resume')sessionToken='cookie'
  else if(method==='key'){await identify();deviceKey=entered()}
  else if(method==='code'){
   const code=$('onetime').value.trim().toLowerCase().replace(/[- ]/g,'')
   if(!sessionToken)sessionToken=(await api('auth.code',{code})).session
  }else sessionToken=(await passkey(false,method==='retry')).session
  const selected=Number($('teamLane').value)
  const reply=await api('read',{lane:selected})
  lane=selected
  validate(reply.rows,reply.rows);requireScope(reply.rows)
  if(verifyCloud&&selected===0){
   await completeTrial(reply)
   validate(reply.rows,reply.rows);requireScope(reply.rows)
  }
  if(sessionToken==='cookie'&&method!=='resume')rememberSession(Date.now()+600000)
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
  const until=r.expires?.[id]
  b.textContent=id.slice(0,12)+'… · '+scopes.map(x=>vaults[x]).join(', ')+' · '+(Date.parse(until||'')>Date.now()?'until '+until.slice(0,10):'expired')
  b.onclick=()=>{$('grantID').value=id;document.querySelectorAll('[data-scope]').forEach(x=>x.checked=scopes.includes(+x.dataset.scope))}
  $('assigned').append(b)
 }
 $('log').textContent=r.history.map(x=>x.at.slice(0,16)+' UTC · '+x.device.slice(0,12)+'… · '+(x.edits?vaults[x.lane]+' · '+x.count+' edits · revision '+x.revision:(x.scopes.map(i=>vaults[i]).join(', ')||'Revoked'))).join('\n')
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
