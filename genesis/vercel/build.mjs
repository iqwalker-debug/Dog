import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out='/tmp/genesis-deployment/'
mkdirSync(out+'api',{recursive:true})
for(const asset of ['index.html','app.js','vault.js','audit.html','vercel.json','team.js','theme.css','motion.js','fx.js'])copyFileSync('../public/'+asset,out+asset)
for(const asset of ['package.json','api/workspace.mjs','identity.mjs'])copyFileSync(asset,out+asset)
const js=read('../public/app.js','utf8')
write(out+'rules.mjs',js.slice(js.indexOf('const modules='),js.indexOf('async function save'))+'\nexport {validate,queues}\n')
