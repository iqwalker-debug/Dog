const {chromium}=require('playwright');const out=process.argv[2];(async()=>{const b=await chromium.launch()
for(const [name,vp,rm] of [['phone',{width:390,height:840},'no-preference'],['desktop',{width:1280,height:800},'no-preference'],['phone-reduced',{width:390,height:840},'reduce']]){
const p=await b.newPage({viewport:vp,deviceScaleFactor:2,reducedMotion:rm});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errs.push(m.text()));p.on('response',r=>r.status()===404&&!r.url().includes('/api/')&&errs.push('404 '+r.url()))
await p.goto('http://127.0.0.1:8765');await p.waitForTimeout(600);await p.screenshot({path:`${out}/${name}-gate.png`})
await p.click('#toggleLocal');await p.selectOption('#lane','0');await p.fill('#pass','test business passphrase');if(await p.isVisible('#repeat'))await p.fill('#repeat','test business passphrase')
await p.click('#enter');await p.waitForSelector('#app h1');await p.click('#sample');await p.waitForTimeout(900)
await p.locator('#sample').hover();await p.mouse.down();await p.waitForTimeout(250);const pressed=await p.$eval('#sample',e=>getComputedStyle(e).transform);await p.mouse.up()
const sw=await p.evaluate('document.documentElement.scrollWidth');await p.screenshot({path:`${out}/${name}-overview.png`})
console.log(name,'| width',sw,'| pressed',pressed,'| tiles',await p.$$eval('.num',e=>e.map(x=>x.textContent)),'| errors',errs)
if(errs.length||sw>vp.width)throw Error('FAIL '+name)}
console.log('PASS');await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
