import {readFileSync,appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const routes=['/','/gut-reset','/essentials','/planners','/planners/clean-label-pantry-swap-bible','/planners/travel-workday-clean-eating-planner','/tools/gut-quiz','/tools/bloating-timer','/tools/label-scanner','/legal/privacy','/legal/terms','/legal/refund-policy','/buyers/swap-bible','/blog','/blog/bloating-digestion-ajirna','/blog/calm-meal-routine','/blog/collagen-peptides','/blog/desk-job-brain-fog','/blog/evening-wind-down','/blog/gut-friendly-swaps','/blog/magnesium-glycinate-vs-citrate','/blog/old-food-traditions-agree','/blog/over-nourished-balance','/blog/read-food-labels','/diet-plans','/diet-plans/40-plus','/diet-plans/active-days','/diet-plans/budget-meals','/diet-plans/clean-label-gen-z','/diet-plans/eating-well-through-menopause','/diet-plans/foods-for-skin','/diet-plans/fourth-trimester-meals','/diet-plans/mediterranean-style','/diet-plans/nourishment-as-you-age','/diet-plans/plant-forward','/diet-plans/student-meals','/diet-plans/travel-meals','/diet-plans/working-people','/editorial-policy','/free-meal-map','/our-experts'];
const pages=routes.map(r=>r==='/'?'index.html':r.slice(1)+'/index.html');
const paths=[...pages,'assets/js/site.js','assets/js/tools.js','assets/css/styles.css','assets/img/favicon.svg','assets/img/og-image.svg','buyers/swap-bible/app.js','api/_lib/gate.js','api/_content/prose.js','api/redeem.js','api/companion-content.js','assets/data/swap_registry.json','robots.txt','sitemap.xml','llms.txt','vercel.json'];
const files=paths.map(file=>{
 const bytes=readFileSync(file); const data=bytes.toString('utf8');
 assert(bytes.length && bytes.equals(Buffer.from(data)),file);
 if(file.endsWith('.js')) assert(!data.includes('<<<<<<<') && data.trim().length>100,file);
 return {file,data};
});
JSON.parse(files.at(-1).data);
console.log('Validated',files.length,'production files');
if(process.argv.includes('--check')) process.exit(0);
const {VERCEL_TOKEN:token,VERCEL_ORG_ID:team,VERCEL_PROJECT_ID:project,GITHUB_STEP_SUMMARY:summary,GITHUB_SHA}=process.env;
if(!token||team!=='team_phZqbqYndRdvZclvTsAWHWli'||project!=='prj_w1oX5VZ1jS2CvP2WkU7ybvMrK27n') throw Error('Missing token or incorrect Vercel target');
async function api(path,body){
 const res=await fetch(`https://api.vercel.com/${path}?teamId=${team}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(60000)});
 const value=await res.json();if(!res.ok)throw Error(`${res.status}: ${value.error?.message}`);return value;
}
const current=()=>api(`v9/projects/${project}`);
const p=await current();assert.equal(p.id,project);assert.equal(p.name,'rooted-vitality');
const d=await api('v13/deployments',{name:p.name,project,target:'production',files,meta:{sourceCommit:GITHUB_SHA}});
function log(s){console.log(s);appendFileSync(summary,s+'\n')}
log(`Deployment: ${d.id} — ${d.inspectorUrl || 'See Vercel dashboard'}\n`);
let promoted=false;
for(let i=0;i<100;i++){
 const s=await api(`v13/deployments/${d.id}`);
 if(['ERROR','CANCELED'].includes(s.readyState))throw Error(s.readyState);
 if(s.readyState==='READY'&&s.readySubstate==='PROMOTED'&&(await current()).targets?.production?.id===d.id){promoted=true;break}
 await wait(5000);
}
assert(promoted,'Promotion not confirmed; inspect deployment before retrying');
log('READY / PROMOTED\n\n|Route|HTTP|Matches source|\n|---|---|---|');
for(const [i,r] of routes.entries()){
 let status,match;
 for(let n=0;n<3;n++){
 try{const res=await fetch('https://rooted-vitality.vercel.app'+r,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(7000)});status=res.status;match=(await res.text())===files[i].data;}catch{status='Network error';match=false}
 if(status===200&&match)break;await wait(1500);
 }
 log(`|${r}|${status}|${match?'Yes':'No'}|`);if(!match||status!==200)process.exitCode=1;
}
