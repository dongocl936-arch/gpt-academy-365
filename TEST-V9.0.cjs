const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},parentElement:{},setAttribute(){},addEventListener(){},replaceChildren(){},append(){},appendChild(){},focus(){}});const document={createElement:()=>element(),createTextNode:s=>s,querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:',reload(){}},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
check('49 registered tools, 10 groups',()=>run('epRoutes.length===49&&epGroups.length===10'));
check('seven journeys and 29 steps',()=>run('dsJourneys.length===7&&dsJourneys.reduce((n,j)=>n+j.steps.length,0)===29'));
check('all links resolve and parent routes registered',()=>run('dsLinksValid()'));
check('registry deeply frozen',()=>run('Object.isFrozen(dsJourneys)&&dsJourneys.every(j=>Object.isFrozen(j)&&Object.isFrozen(j.steps)&&j.steps.every(Object.isFrozen))'));
check('all roles overview',()=>run('dsForRole("all").length===7'));
check('student journeys',()=>run('dsForRole("student").map(j=>j.id).join(",")==="learn,code"'));
check('teacher journeys',()=>run('dsForRole("teacher").map(j=>j.id).join(",")==="teach,assess"'));
check('manager journeys',()=>run('dsForRole("manager").map(j=>j.id).join(",")==="manage,deploy"'));
check('AI journey',()=>run('dsForRole("ai").map(j=>j.id).join(",")==="agents"'));
check('unknown role rejected',()=>run('dsForRole("constructor").length===0&&dsForRole(null).length===0'));
check('dashboard renders new and old launchpads',()=>run('uiRoleHome("all");app.innerHTML.includes("AI EDUCATION PLATFORM")&&app.innerHTML.includes("dsJourney(\'teach\')")&&app.innerHTML.includes("ssOpen(\'learning\')")&&app.innerHTML.includes("epCatalog")'));
check('role filters new journey panel',()=>run('uiRoleHome("student");app.innerHTML.includes("dsJourney(\'learn\')")&&!app.innerHTML.includes("dsJourney(\'manage\')")'));
check('invalid journey and step no navigation',()=>run('var old90=app.innerHTML;!dsJourney("constructor")&&!dsStep("eval",0)&&!dsStep("learn",-1)&&!dsStep("learn",4)&&!dsStep("learn","0")&&app.innerHTML===old90'));
check('viewing journey no writes',()=>{const before=JSON.stringify([...mem]);const ok=run('dsJourney("manage")&&app.innerHTML.includes("dsStep(\'manage\',2)")&&app.innerHTML.includes("Không tự đánh dấu")');return ok&&before===JSON.stringify([...mem])});
check('roles not authorization',()=>run('uiState.role==="student"&&dsJourney("manage")'));
check('help points to current docs',()=>run('ecoHelp();app.innerHTML.includes("GUIDE-V10.0.txt")&&app.innerHTML.includes("TEST-V10.0.txt")&&app.innerHTML.includes("không phải quyền máy chủ")'));
check('guide does not write or fetch',()=>{const before=JSON.stringify([...mem]);run('dsGuide()');return before===JSON.stringify([...mem])});
check('existing QA passes',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
const beforeNavigation=JSON.stringify([...mem].filter(([k])=>k!=='academyUiV61'));
const journeys=JSON.parse(run('JSON.stringify(dsJourneys)'));
for(const j of journeys){for(let i=0;i<j.steps.length;i++){const [fn,parent]=j.steps[i];check('launch '+j.id+' step '+(i+1)+' '+fn,()=>run(`dsStep(${JSON.stringify(j.id)},${i})&&uiState.recent[0]===${JSON.stringify(parent)}&&app.innerHTML.length>100&&!app.innerHTML.includes('Không mở được bước này')`));}}
check('no unexpected data writes from navigation',()=>JSON.stringify([...mem].filter(([k])=>k!=='academyUiV61'))===beforeNavigation);
check('PWA assets exist',()=>{const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');const assets=[...sw.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return assets.length===84&&new Set(assets).size===84&&assets.every(a=>fs.existsSync(path.join(dir,a)))&&assets.includes('digital-school.js')&&assets.includes('GUIDE-V10.0.txt')&&assets.includes('TEST-V10.0.txt')&&sw.includes("prefix+'10.2-brand'")});
check('manifest version and new script',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0')&&html.includes('src="digital-school.js"'));
check('readiness includes journey status',()=>run('ssSnapshot().journeys===7&&ssSnapshot().journeyCheck&&ssReport(ssSnapshot()).includes("Lộ trình V10.0: 7")'));
check('public Cloud config empty',()=>run('ccDefaults.url===""&&ccDefaults.key===""'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
