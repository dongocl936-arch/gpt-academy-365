const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
(async()=>{
check('49 routes unchanged',()=>run('epRoutes.length===49&&epGroups.length===10&&ssLinksValid()'));
check('PPTX script not in startup HTML',()=>!html.includes('<script src="slides-template.js">'));
check('loader included in startup HTML',()=>html.includes('<script src="performance-monitor.js"></script>'));
check('template not allocated at startup',()=>run('!pfSlidesReady()&&pfSlideState==="idle"'));
check('QA remains 14/14 before template',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PPTX asset and monitor in PWA shell',()=>{let s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return s.includes("prefix+'10.2-brand'")&&s.includes('./slides-template.js')&&s.includes('./performance-monitor.js')});
check('search index covers all routes',()=>run('epSearchIndex.size===49&&uiSearchIndex.size===49'));
run(`function baselineSearch(q='',g='all',role='all'){const groups=Object.hasOwn(uiRoles,role)?uiRoles[role].groups:[];const tokens=epNorm(q).split(/\\s+/).filter(Boolean);return epRoutes.filter(r=>(g==='all'||r.id===g)&&(!groups.length||groups.includes(r.id))&&tokens.every(t=>epNorm([r.label,r.group,r.keywords,uiGroupNames[r.id]].join(' ')).includes(t)))}
function baselineEp(q='',g='all'){const tokens=epNorm(q).split(/\\s+/).filter(Boolean);return epRoutes.filter(r=>(g==='all'||r.id===g)&&tokens.every(t=>epNorm([r.label,r.group,r.keywords].join(' ')).includes(t)))}
var qs=['','AI','Python','kho tri thức','lop hoc','RAG','ĐÁNH GIÁ','bài học AI','zzzxxyy','  kiểm   tra  ','điện thoại','PWA'];var pfTestGroups=['all',...epGroups.map(g=>g[0])];var pfTestRoles=Object.keys(uiRoles);`);
check('UI search exact ordered match across queries groups roles',()=>run('qs.every(q=>pfTestGroups.every(g=>pfTestRoles.every(r=>JSON.stringify(uiMatches(q,g,r))===JSON.stringify(baselineSearch(q,g,r)))))'));
check('catalog search exact ordered match',()=>run('qs.every(q=>pfTestGroups.every(g=>JSON.stringify(epSearch(q,g))===JSON.stringify(baselineEp(q,g))))'));
check('accentless search preserved',()=>run('JSON.stringify(uiMatches("kho tri thức"))===JSON.stringify(uiMatches("kho tri thuc"))'));
check('snapshot only aggregate fields',()=>run('Object.keys(pfSnapshot()).sort().join(",")==="controlled,dom,load,online,resources,template"'));
check('missing timings not zero',()=>run('pfSnapshot().dom===null&&pfSnapshot().load===null'));
check('invalid timings rejected',()=>run('pfMs(-1)===null&&pfMs(Infinity)===null&&pfMs(NaN)===null&&pfMs(null)===null'));
check('timing rounded',()=>run('pfMs(12.345)===12.3&&pfMs(0)===0'));
check('timing display missing',()=>run('pfFmt(null)==="Chưa đo được"'));
check('unknown network state distinguished',()=>run('pfSnapshot().online===null'));
check('offline status',()=>run('navigator.onLine=false;pfSnapshot().online===false'));
check('snapshot no storage writes',()=>{const before=JSON.stringify([...mem]);run('pfSnapshot()');return before===JSON.stringify([...mem])});
check('benchmark no storage writes or personal query',()=>{const before=JSON.stringify([...mem]);const b=run('pfBenchmark()');return b.searchCount===120&&b.ragCount===4&&b.search>=0&&b.rag>=0&&before===JSON.stringify([...mem])});
check('performance center accessible',()=>run('epMobile();app.innerHTML.includes("pfHub()")'));
check('performance center renders',()=>run('pfHub();app.innerHTML.includes("Trung tâm hiệu năng")&&app.innerHTML.includes("không sử dụng tài liệu cá nhân")'));
check('benchmark result renders',()=>run('pfRun();document.getElementById("pfResult").textContent.includes("120 lượt")'));
assert(await run('pfLoadSlides()')===false);check('missing DOM gracefully fails',()=>run('pfSlideState==="error"&&!pfSlideLoading'));
run('var loadedScripts=[];document.createElement=()=>({remove(){this.removed=true}});document.head={appendChild(s){loadedScripts.push(s)}}');
check('invalid PPTX does not request template',()=>{assert.throws(()=>run('ecoPptx([])'));return run('loadedScripts.length===0')});
check('valid PPTX first request stops export',()=>{assert.throws(()=>run('ecoPptx(Array.from({length:8},()=>["Tiêu đề","Nội dung"]))'),/chuẩn bị mẫu/);return run('loadedScripts.length===1&&pfSlideState==="loading"')});
check('only fixed relative path',()=>run('loadedScripts[0].src==="./slides-template.js"&&loadedScripts[0].async===true'));
check('concurrent requests share promise',()=>run('pfLoadSlides()===pfSlideLoading&&loadedScripts.length===1'));
const failed=run('pfSlideLoading');run('loadedScripts[0].onerror()');assert(await failed===false);check('failed request releases lock',()=>run('pfSlideState==="error"&&!pfSlideLoading&&loadedScripts[0].removed'));
const p2=run('pfLoadSlides()');run('loadedScripts[1].onload()');assert(await p2===false);check('load without expected template fails',()=>run('pfSlideState==="error"&&loadedScripts[1].removed'));
const p3=run('pfLoadSlides()');vm.runInContext(fs.readFileSync(path.join(dir,'slides-template.js'),'utf8'),context,{filename:'slides-template.js'});run('loadedScripts[2].onload()');assert(await p3===true);check('real template loads after retry',()=>run('pfSlidesReady()&&pfSlideState==="ready"&&!pfSlideLoading'));
check('PPTX real Blob after load',()=>run('ecoPptx(Array.from({length:8},()=>["Tiêu đề","Nội dung"])).size>1000'));
assert(await run('pfLoadSlides()')===true);check('ready template not requested again',()=>run('loadedScripts.length===3'));
check('late error cannot change successful state',()=>run('loadedScripts[2].onerror();pfSlideState==="ready"'));
check('no dynamic script eval or external dependency',()=>{let s=fs.readFileSync(path.join(dir,'performance-monitor.js'),'utf8');return !/\beval\s*\(|new Function|https?:\/\/|fetch\(/.test(s)});
check('manifest version',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
const bench=run(`(function(){let b=pfMeasure(()=>{let n=0;for(let i=0;i<150;i++)for(const q of qs)n+=baselineSearch(q).length;return n});let a=pfMeasure(()=>{let n=0;for(let i=0;i<150;i++)for(const q of qs)n+=uiMatches(q).length;return n});return {baseline:b.ms,optimized:a.ms,match:b.value===a.value,count:150*qs.length}})()`);check('benchmark result count identical',()=>bench.match);
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);console.log('Node VM search benchmark: '+JSON.stringify(bench));
})().catch(e=>{console.error(e);process.exitCode=1});
