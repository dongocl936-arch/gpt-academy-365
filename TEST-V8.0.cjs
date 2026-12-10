const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
check('12 unique shortcuts',()=>run('ssModules.length===12&&new Set(ssModules.map(m=>m[0])).size===12'));
check('all shortcut functions resolve',()=>run('ssLinksValid()'));
check('catalog stays 49 and 10',()=>run('epRoutes.length===49&&epGroups.length===10'));
check('overview includes all',()=>run('ssRoleModules("all").length===12'));
check('student direct learning',()=>run('ssRoleModules("student").some(m=>m[0]==="learning"&&m[3]==="alHub")'));
check('teacher direct copilot',()=>run('ssRoleModules("teacher").some(m=>m[0]==="teaching"&&m[3]==="tcHub")'));
check('manager direct intelligence',()=>run('ssRoleModules("manager").some(m=>m[0]==="school"&&m[3]==="siHub")'));
check('AI direct multi-agent',()=>run('ssRoleModules("ai").some(m=>m[0]==="agents"&&m[3]==="maHub")'));
check('unknown role empty',()=>run('ssRoleModules("constructor").length===0&&ssRoleModules("unknown").length===0'));
check('role filtering no new permission',()=>run('ssRoleModules("student").every(m=>m[5].includes("student"))&&ssRoleModules("manager").every(m=>m[5].includes("manager"))'));
check('immutable shortcut registry',()=>run('Object.isFrozen(ssModules)&&ssModules.every(m=>Object.isFrozen(m)&&Object.isFrozen(m[5]))'));
check('dashboard panel',()=>run('uiSetRole("all");epHub();app.innerHTML.includes("Trung tâm trường học thông minh")&&app.innerHTML.includes("epCatalog")&&app.innerHTML.includes("ssOpen(\'learning\')")'));
check('student panel filters',()=>run('uiRoleHome("student");app.innerHTML.includes("ssOpen(\'learning\')")&&!app.innerHTML.includes("ssOpen(\'school\')")'));
check('manager panel filters',()=>run('uiRoleHome("manager");app.innerHTML.includes("ssOpen(\'school\')")&&!app.innerHTML.includes("ssOpen(\'learning\')")'));
check('invalid shortcut no navigation',()=>run('var before=app.innerHTML;ssOpen("constructor")===false&&ssOpen("eval")===false&&app.innerHTML===before'));
check('adaptive opens',()=>run('ssOpen("learning")&&app.innerHTML.includes("Lộ trình học thích ứng")'));
check('teaching opens',()=>run('ssOpen("teaching")&&app.innerHTML.includes("Teaching Copilot")'));
check('school opens',()=>run('ssOpen("school")&&app.innerHTML.includes("School Intelligence")'));
check('agents opens',()=>run('ssOpen("agents")&&app.innerHTML.includes("Multi-Agent System")'));
check('direct route recorded by parent',()=>run('uiState.recent.includes("auHub")'));
check('privacy link opens',()=>run('ssOpen("privacy")&&app.innerHTML.includes("Quản lý dữ liệu V10.0")'));
check('snapshot no writes',()=>{const before=JSON.stringify([...mem]);run('ssSnapshot()');return JSON.stringify([...mem])===before});
check('snapshot counts',()=>run('var snap=ssSnapshot();snap.routes===49&&snap.groups===10&&snap.links===12&&snap.linkCheck&&snap.checks===14&&snap.passed===14'));
check('states reconcile',()=>run('Object.values(snap.states).reduce((a,b)=>a+b,0)===v3Keys.length'));
check('manual defaults not verified',()=>run('snap.manual.length===7&&snap.manual.every(x=>!x)'));
check('set and clear manual',()=>run('ssToggle(0,true)&&ssSnapshot().manual[0]&&ssToggle(0,false)&&!ssSnapshot().manual[0]'));
check('invalid manual input rejected',()=>run('!ssToggle(-1,true)&&!ssToggle(7,true)&&!ssToggle(0,"true")&&ssReview.size===0'));
check('manual retained across navigation only session',()=>run('ssToggle(2,true);epHub();ssRelease();ssSnapshot().manual[2]&&app.innerHTML.includes("ssToggle(2,this.checked)")'));
check('readiness view labels',()=>run('app.innerHTML.includes("Không phải chứng nhận bảo mật")&&app.innerHTML.includes("không lưu qua lần tải lại")'));
check('manual reset',()=>run('ssReset();ssReview.size===0&&ssSnapshot().manual.every(x=>!x)'));
check('report contains counts not content',()=>run('ssReport(ssSnapshot()).includes("49; phân hệ: 10")&&ssReport(ssSnapshot()).includes("Không bao gồm nội dung dữ liệu")'));
check('invalid data reported, not overwritten',()=>{const key=run('v3Keys[0]');mem.set(key,'PRIVATE-FIXTURE-DO-NOT-EXPORT');const ok=run('var invalidSnap=ssSnapshot();invalidSnap.states.invalid>=1&&invalidSnap.passed<invalidSnap.checks&&!ssReport(invalidSnap).includes("PRIVATE-FIXTURE")');const unchanged=mem.get(key)==='PRIVATE-FIXTURE-DO-NOT-EXPORT';mem.delete(key);return ok&&unchanged});
check('export TXT Blob',()=>run('var out=[];sxDownload=(name,b)=>out.push({name,b});ssExport();out.length===1&&out[0].name.endsWith(".txt")&&out[0].b instanceof Blob&&out[0].b.size>100'));
check('manual marks never change automatic checks',()=>run('ssToggle(1,true);ssSnapshot().passed===snap.passed&&ssSnapshot().manual[1]'));
check('cache asset coverage',()=>{const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');const cache=new Set([...sw.matchAll(/\x27\.\/([^\x27]+)\x27/g)].map(x=>x[1]));return [...html.matchAll(/<script src="([^"]+)"/g),...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].every(x=>cache.has(x[1]))&&[...cache].every(x=>fs.existsSync(path.join(dir,x)))&&cache.has('smart-school.css')&&cache.has('smart-school.js')});
check('manifest version',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
check('sidebar readiness button',()=>html.includes('onclick="ssRelease()"'));
check('mobile CSS',()=>fs.readFileSync(path.join(dir,'smart-school.css'),'utf8').includes('@media(max-width:480px)'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
