// npm run dev, then: node tools/gait_lab.cjs http://localhost:5173 outDir lab,frenchie,golden [strips=1]   (needs playwright)
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [,,base,out,breeds,strips='1']=process.argv;fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const br of breeds.split(',')){const p=await b.newPage({viewport:{width:320,height:240}});p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>m.type()=='error'&&console.log('ERR',m.text().slice(0,300)));
await p.goto(`${base}/tools/gait_lab.html?breed=${br}${process.env.Q||''}`);await p.waitForFunction(()=>window.loaded&&window.ready(),null,{timeout:120000});
for(const [n,v,turn] of [['walk',1.2,0],['trot',2.5,0],['run',5,0],['sprint',7,0],['turn',3,1.6]]){const m=await p.evaluate(([v,t])=>{reset();go(180,v,t);return measure(v,t)},[v,turn]);console.log(br,n,JSON.stringify(m));
 if(strips=='1')for(const view of n=='turn'?['back']:['side','back']){const d=await p.evaluate(([w,v,t,T])=>strip(w,v,t,T),[view,v,turn,m.T||0.5]);fs.writeFileSync(`${out}/${br}-${n}-${view}.jpg`,Buffer.from(d.split(',')[1],'base64'));}}
console.log(br,'cost ms/update',await p.evaluate(()=>[cost(1.2),cost(5)]));await p.close();}await b.close()})();
