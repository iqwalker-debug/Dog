const {chromium}=require('playwright');(async()=>{const b=await chromium.launch()
for(const rm of ['no-preference','reduce']){const p=await b.newPage({viewport:{width:390,height:840},reducedMotion:rm});const errs=[];p.on('pageerror',e=>errs.push(String(e)))
await p.goto('http://127.0.0.1:8765');await p.selectOption('#lane','0');await p.fill('#pass','test business passphrase');if(await p.isVisible('#repeat'))await p.fill('#repeat','test business passphrase')
await p.click('#enter');await p.waitForSelector('#app h1')
const early=await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{const s=getComputedStyle(document.querySelector('#app>*'));r([s.opacity,s.transform])})))
await p.waitForTimeout(400);const late=await p.$eval('#app>*',e=>[getComputedStyle(e).opacity,getComputedStyle(e).transform])
await p.locator('#sample').hover();await p.mouse.down();await p.waitForTimeout(250);const pressed=await p.$eval('#sample',e=>getComputedStyle(e).transform);await p.mouse.up()
console.log(rm,'| entry first frame',early,'| settled',late,'| pressed',pressed,'| errors',errs)}
await b.close()})()
