// the four things of the beach, used by a dog
const {chromium}=require('playwright');(async()=>{const [,,U,out]=process.argv;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(300000);const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto(U+'/?level=swimhole&capture&scale=0.5');await p.waitForFunction(()=>window.__game);await p.waitForTimeout(8000);
await p.evaluate(()=>{const R=__game.R,r=R.render;window.fast=v=>{R.render=v?()=>{}:r}});
const pos=()=>p.evaluate(()=>{const q=__game.dog.group.position;return [q.x,q.y,q.z,__game.dog.wet].map(v=>+(+v).toFixed(2))});
const mats=n=>p.evaluate(n=>{let r=null;const seen=[];__game.scene.traverse(o=>{if(o.name)seen.push(o.name)});return [...new Set(seen)].filter(q=>/rope|lid|towel|beach/.test(q))},n);console.log(await mats());
const walk=async(x,z,h,ms,n,key='KeyW')=>{await p.evaluate(([x,z,h])=>{__game.go(x,z,h);fast(1)},[x,z,h]);const L=[];await p.keyboard.down(key);for(let t=0;t<ms;t+=300){await p.waitForTimeout(300);L.push((await pos()).slice(0,3).join(' '))}await p.keyboard.up(key);await p.evaluate(()=>fast(0));await p.waitForTimeout(900);await p.screenshot({path:`${out}-${n}.png`});console.log(n,L.join(' | '))};
await walk(11.5,20.8,Math.PI,2700,'slide');
await walk(-6,-3,-1.57,1800,'rope');
await walk(24.2,-1,0.1,900,'cooler');
await p.evaluate(()=>{__game.go(10,4,0);fast(1)});await p.waitForTimeout(3000);console.log('wet after swim',await pos());
const T=await p.evaluate(()=>1);const [tx,tz]=process.argv[4].split(',').map(Number);await p.evaluate(([x,z])=>__game.go(x,z,0),[tx,tz]);for(let i=0;i<4;i++){await p.waitForTimeout(700);console.log('towel',await pos())}
await p.evaluate(()=>{__game.go(18,14,0)});await p.evaluate(()=>{__game.go(10,4,0)});await p.waitForTimeout(3000);await p.evaluate(()=>__game.go(20,12,0));for(let i=0;i<4;i++){await p.waitForTimeout(700);console.log('no towel',await pos())}
console.log(e);await b.close()})()
