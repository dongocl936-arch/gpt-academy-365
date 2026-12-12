const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},parentElement:{},setAttribute(){},addEventListener(){},replaceChildren(){},append(){},appendChild(){},focus(){}});const document={createElement:()=>element(),createTextNode:s=>s,querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:',reload(){}},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
run(`var base91={role:'learner',device:'mobile',module:'student',ease:'easy',outcome:'done',issue:'none',severity:'none'}, full91=Object.fromEntries(spChecks.map(([id,t,opt])=>[id,opt?'na':'pass'])), make91=(n,over={})=>Array.from({length:n},()=>spMake({...base91,...over})), state91={checks:full91,reports:make91(20)}, mix91={checks:full91,reports:[...make91(5),...make91(4,{role:'teacher',device:'desktop',module:'coding',outcome:'partial',ease:'hard',issue:'load',severity:'major'}),...make91(1,{module:'knowledge',outcome:'skip',issue:'access',severity:'blocker'})]};`);
check('empty data no rate and no readiness',()=>run('prAnalyze(spDefault()).all.rate===null&&!prAnalyze(spDefault()).ready'));
check('strict filter default',()=>run('prFilterValid(prDefault())'));
reject('unknown role rejected','prAnalyze(state91,{...prDefault(),role:"constructor"})');
reject('unknown device rejected','prAnalyze(state91,{...prDefault(),device:"other"})');
reject('extra field rejected','prAnalyze(state91,{...prDefault(),extra:"x"})');
reject('missing field rejected','prAnalyze(state91,{role:"all"})');
reject('invalid data rejected','prAnalyze({checks:{},reports:[{}]})');
check('all data counts',()=>run('prAnalyze(mix91).all.n===10&&prAnalyze(mix91).all.eligible===9&&prAnalyze(mix91).all.done===5'));
check('skipped excluded denominator',()=>run('Math.abs(prAnalyze(mix91).all.rate-500/9)<1e-9'));
check('severity counted',()=>run('prAnalyze(mix91).all.blocker===1&&prAnalyze(mix91).all.major===4'));
check('ease separate from outcome',()=>run('prAnalyze(mix91).all.hard===4&&prAnalyze(mix91).all.easeRated===10'));
check('role filter',()=>run('prAnalyze(mix91,{...prDefault(),role:"teacher"}).view.n===4'));
check('device filter',()=>run('prAnalyze(mix91,{...prDefault(),device:"desktop"}).view.n===4'));
check('module filter',()=>run('prAnalyze(mix91,{...prDefault(),module:"student"}).view.n===5'));
check('intersection empty',()=>run('prAnalyze(mix91,{role:"teacher",device:"mobile",module:"all"}).view.n===0'));
check('filtered view never changes global gates',()=>run('JSON.stringify(prAnalyze(mix91,{...prDefault(),module:"student"}).gates)===JSON.stringify(prAnalyze(mix91).gates)'));
check('blocker priority before major',()=>run('prAnalyze(mix91).priorities.map(x=>x.id).join(",")==="knowledge,coding"'));
check('20 rated successful and complete checklist passes reference gates',()=>run('prAnalyze(state91).ready'));
check('19 rated fails minimum',()=>run('!prAnalyze({...state91,reports:state91.reports.slice(0,19)}).ready'));
check('80 percent boundary passes',()=>run('prAnalyze({...state91,reports:[...make91(16),...make91(4,{outcome:"partial"})]}).ready'));
check('75 percent fails',()=>run('!prAnalyze({...state91,reports:[...make91(15),...make91(5,{outcome:"partial"})]}).ready'));
check('major fails even when completed',()=>run('!prAnalyze({...state91,reports:[...make91(19),...make91(1,{issue:"load",severity:"major"})]}).ready'));
check('blocker fails even when completed',()=>run('!prAnalyze({...state91,reports:[...make91(19),...make91(1,{issue:"load",severity:"blocker"})]}).ready'));
check('pending checklist fails',()=>run('!prAnalyze({...state91,checks:{...full91,backup:"pending"}}).ready'));
check('failed checklist fails',()=>run('!prAnalyze({...state91,checks:{...full91,backup:"fail"}}).ready'));
check('no mutation',()=>run('var before91=JSON.stringify(mix91);prAnalyze(mix91);JSON.stringify(mix91)===before91'));
check('report excludes UUID and small group details',()=>run('var report91=prReport(prAnalyze(mix91));!mix91.reports.some(r=>report91.includes(r.id))&&report91.includes("Học tập: 5 phiếu")&&!report91.includes("Lập trình: 4 phiếu")&&!report91.includes("Kho tri thức: 1 phiếu")'));
check('report independent of filter',()=>run('prReport(prAnalyze(mix91,{...prDefault(),role:"teacher"}))===report91'));
check('hub link on original tool',()=>run('spHub();app.innerHTML.includes("prHub()")'));
check('hub renders and no storage writes',()=>{run('spWrite(mix91)');const b=JSON.stringify([...mem]);return run('prHub();!!prDraft&&app.innerHTML.includes("prApprove")&&app.innerHTML.includes("Không phải chứng nhận")')&&b===JSON.stringify([...mem])});
check('no approval blocks export',()=>run('var exports91=[];sxDownload=(n,b)=>exports91.push([n,b]);document.getElementById("prApprove").checked=false;prExport();exports91.length===0'));
check('approved export',()=>run('document.getElementById("prApprove").checked=true;prExport();exports91.length===1&&exports91[0][0]==="GA365-V9.1-pilot-review.txt"&&exports91[0][1] instanceof Blob'));
check('changed data blocks export',()=>run('spWrite(state91);prExport();exports91.length===1&&prDraft===null'));
check('cancel confirmation blocks export',()=>run('prHub();confirm=()=>false;prExport();exports91.length===1'));
check('changed during confirmation blocks export',()=>run('confirm=()=>{spWrite(mix91);return true};prExport();exports91.length===1&&prDraft===null'));
check('navigation clears approval snapshot and invalidates import',()=>run('confirm=()=>true;prHub();var seq91=spImportSeq;ecoStop();prDraft===null&&spImportSeq===seq91+1'));
check('bad stored data not deleted',()=>run('localStorage.setItem(spKey,"bad");prHub();prDraft===null&&localStorage.getItem(spKey)==="bad"&&app.innerHTML.includes("Không đọc được")'));
check('schema and catalog unchanged',()=>run('spWrite(mix91);epRoutes.length===49&&epGroups.length===10&&dsJourneys.length===7&&epChecks().every(x=>x.ok)'));
check('current shell files present',()=>{const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8');const assets=[...sw.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return assets.length===84&&new Set(assets).size===84&&assets.every(a=>fs.existsSync(path.join(dir,a)))&&assets.includes('pilot-review.js')&&sw.includes("prefix+'10.2-brand'")});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
