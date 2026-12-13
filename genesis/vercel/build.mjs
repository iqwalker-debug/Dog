import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {buildOwnerMap} from './owner-map.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out='/tmp/genesis-deployment/'
mkdirSync(out+'api',{recursive:true})
for(const asset of ['index.html','app.js','vault.js','audit.html','vercel.json','team.js','theme.css','motion.js','fx.js','desk.js','profit.js','studio.js','desk.css','research.js','blind.html','blind.js','evaluate.js','favicon.svg','reconcile.js','reconcile.html','reconcile-page.js'])copyFileSync('../public/'+asset,out+asset)
buildOwnerMap('../../reference/genesis-pilot/dist/',out+'map/')
for(const asset of ['package.json','api/workspace.mjs','identity.mjs','services.mjs','database.mjs','sentry.mjs'])copyFileSync(asset,out+asset)
const js=read('../public/app.js','utf8')
write(out+'rules.mjs',js.slice(js.indexOf('const modules='),js.indexOf('async function save'))+'\nexport {validate,queues,protectHistory,stages,prove,constraints,pilotRate,researchIndex,verdict,operatingReview,compareFrames,scenarioValue}\n')
