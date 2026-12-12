const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},parentElement:{},setAttribute(){},addEventListener(){},replaceChildren(){},append(){},appendChild(){},focus(){}});const document={createElement:()=>element(),createTextNode:s=>s,querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:',reload(){}},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
check('all 49 tools by default',()=>run('uxSearch().length===49'));
check('stable catalog order without query',()=>run('uxSearch().map(r=>r.fn).join()===epRoutes.map(r=>r.fn).join()'));
check('all aliases reference registered tools',()=>run('Object.keys(uxAliases).every(fn=>!!epRoute(fn))'));
check('accent folding',()=>run('uxSearch("giáo án").map(r=>r.fn).join()===uxSearch("giao an").map(r=>r.fn).join()'));
check('lesson plan synonym ranks first',()=>run('uxSearch("giáo án")[0].fn==="taHub"'));
check('presentation synonym',()=>run('uxSearch("tạo slide")[0].fn==="ecoSlidesHub"'));
check('restore synonym',()=>run('uxSearch("khôi phục")[0].fn==="epData"'));
check('pilot synonym',()=>run('uxSearch("khảo sát")[0].fn==="spHub"'));
check('exact label ranks first',()=>run('uxSearch("Coding Lab")[0].fn==="codeHub"'));
check('multi token matching',()=>run('uxSearch("Python, thuật toán").some(r=>r.fn==="olympicHub")'));
check('punctuation and spaces',()=>run('uxSearch("  PowerPoint! ")[0].fn==="ecoSlidesHub"'));
check('unknown query empty',()=>run('uxSearch("zzzzqxxx").length===0'));
check('angle brackets rejected',()=>run('uxSearch("<script>").length===0'));
check('controls rejected',()=>run('uxSearch("Python\\n").length===0'));
check('punctuation only empty',()=>run('uxSearch("!!!").length===0'));
check('invalid query type empty',()=>run('uxSearch({}).length===0'));
check('invalid group empty',()=>run('uxSearch("", "__proto__").length===0'));
check('invalid role empty',()=>run('uxSearch("", "all", "constructor").length===0'));
check('role limits results',()=>run('uxSearch("", "all", "student").every(r=>uiRoles.student.groups.includes(r.id))'));
check('group limits results',()=>run('uxSearch("python", "coding").every(r=>r.id==="coding")'));
check('role and group intersection',()=>run('uxSearch("python","coding","teacher").length===0'));
check('long input bounded',()=>run('uxNormalize("a".repeat(200)).length===120'));
check('search does not write',()=>{let b=JSON.stringify([...mem]);run('uxSearch("giáo án")');return b===JSON.stringify([...mem])});
check('dashboard shows quick actions before catalog',()=>run('epHub();app.innerHTML.indexOf("uxGuide()")<app.innerHTML.indexOf("epCatalog")&&app.innerHTML.includes("uxClearSearch()")'));
check('dashboard retains folded legacy panels',()=>run('app.innerHTML.includes("ux-fold")&&app.innerHTML.includes("dsJourney(\'teach\')")&&app.innerHTML.includes("ssOpen(\'learning\')")'));
check('guide title escapes markup',()=>run('uxFold("<script>","OK").includes("&lt;script&gt;")'));
check('ranked results rendered',()=>run('document.getElementById("epSearch").value="giáo án";document.getElementById("epGroup").value="all";epRender();document.getElementById("epCatalog").innerHTML.includes("Trợ lý giáo viên")'));
check('clear restores blank search and group',()=>run('uxClearSearch()&&document.getElementById("epSearch").value===""&&document.getElementById("epGroup").value==="all"'));
check('global search keeps query',()=>run('uiRoleHome("student");document.getElementById("epSearch").value="giáo án";uxAllSearch()&&uiState.role==="all"&&document.getElementById("epSearch").value==="giáo án"&&document.getElementById("epCatalog").innerHTML.includes("Trợ lý giáo viên")'));
check('empty result helpful message',()=>run('document.getElementById("epSearch").value="zzzzzz";epRender();document.getElementById("epCatalog").innerHTML.includes("Tìm toàn hệ thống")'));
check('guide default and steps',()=>run('uxGuide()&&app.innerHTML.includes("Mở bước 4")&&!app.innerHTML.includes("Mở bước 5")'));
check('all seven guides render',()=>run('dsJourneys.every(j=>uxGuide(j.id)&&app.innerHTML.includes(j.title)&&app.innerHTML.includes("Mở bước "+j.steps.length))'));
check('invalid guide does not change view',()=>run('var old92=app.innerHTML;!uxGuide("constructor")&&app.innerHTML===old92'));
check('guide does not mutate storage',()=>{let b=JSON.stringify([...mem]);run('uxGuide("teach")');return b===JSON.stringify([...mem])});
check('guide uses label and fixed route buttons',()=>run('uxGuide("deploy")&&app.innerHTML.includes("uxJourney")&&app.innerHTML.includes("dsStep(\'deploy\',4)")'));
check('no extra storage key or routes',()=>run('epRoutes.length===49&&epGroups.length===10&&dsJourneys.length===7&&dsLinksValid()&&epChecks().every(x=>x.ok)'));
check('existing favorites retained',()=>run('uiFavorite("home");uxGuide("learn");uiRead().favorites.includes("home")'));
check('pilot retains original schema',()=>run('spValid(spDefault())'));
check('CSS focus and touch targets',()=>{let s=fs.readFileSync(path.join(dir,'professional-ui.css'),'utf8');return s.includes('.ux-fold>summary:focus-visible')&&s.includes('.ux-actions button{min-height:44px')&&s.includes('@media(max-width:480px)')});
check('PWA includes all current assets',()=>{let s=fs.readFileSync(path.join(dir,'sw.js'),'utf8'),a=[...s.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return a.length===84&&new Set(a).size===84&&a.every(x=>fs.existsSync(path.join(dir,x)))&&a.includes('user-experience.js')&&s.includes("prefix+'10.2-brand'")});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
