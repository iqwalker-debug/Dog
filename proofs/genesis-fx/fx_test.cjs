const {chromium}=require('playwright');const out=process.argv[2]
;(async()=>{const b=await chromium.launch()
for(const [name,vp,rm] of [['phone',{width:390,height:840},'no-preference'],['desktop',{width:1280,height:800},'no-preference'],['phone-reduced',{width:390,height:840},'reduce']]){
 const p=await b.newPage({viewport:vp,deviceScaleFactor:2,reducedMotion:rm});const errs=[]
 p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&errs.push(m.text()))
 await p.goto('http://127.0.0.1:8765');await p.waitForTimeout(700)
 const a=await p.innerText('#warp pre');await p.waitForTimeout(500);const moving=a!==await p.innerText('#warp pre')
 const sw=await p.evaluate('document.documentElement.scrollWidth')
 await p.screenshot({path:`${out}/${name}-gate.png`})
 await p.selectOption('#lane','0');await p.fill('#pass','test business passphrase')
 if(await p.isVisible('#repeat'))await p.fill('#repeat','test business passphrase')
 await p.click('#enter');await p.waitForSelector('#app h1');await p.click('#sample');await p.waitForTimeout(120)
 const mid=await p.$$eval('.num',e=>e.map(x=>x.textContent));await p.waitForTimeout(900)
 const end=await p.$$eval('.num',e=>e.map(x=>x.textContent))
 await p.screenshot({path:`${out}/${name}-overview.png`})
 console.log(name,'width',sw,'| surface moving:',moving,'| tiles at 120ms:',mid,'final:',end,'| errors:',errs)
 if(errs.length||moving===(rm==='reduce')||sw>vp.width)throw Error('FAIL '+name)
}
console.log('PASS');await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
