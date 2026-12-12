const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('18 items in six groups',()=>run('dr98Items.length===18&&new Set(dr98Items.map(x=>x[1])).size===6&&new Set(dr98Items.map(x=>x[0])).size===18'));
check('15 required and 3 optional',()=>run('dr98Items.filter(x=>!x[3]).length===15&&dr98Items.filter(x=>x[3]).length===3'));
check('default pending not ready',()=>run('var d98=dr98Snapshot();d98.pass===0&&d98.optionalPending===3&&!d98.ready&&d98.rows.every(r=>r.state==="pending")'));
check('fixed destinations exist',()=>run('dr98Items.every(i=>!i[4]||typeof globalThis[i[4]]==="function")'));
check('unknown id rejected',()=>run('!dr98Set("__proto__","pass")&&!dr98Set("unknown","pass")'));
check('unknown state rejected',()=>run('!dr98Set("lab","__proto__")&&!dr98Set("lab","yes")'));
check('required skip rejected',()=>run('!dr98Set("lab","skip")&&dr98Snapshot().rows.find(r=>r.id==="lab").state==="pending"'));
check('optional skip accepted',()=>run('dr98Set("gpu","skip")&&dr98Snapshot().optionalPending===2'));
check('manual pass increments required',()=>run('dr98Set("lab","pass")&&dr98Snapshot().pass===1'));
check('manual fail counted',()=>run('dr98Set("lab","fail")&&dr98Snapshot().pass===0&&dr98Snapshot().fail===1'));
check('pending clears state',()=>run('dr98Set("lab","pending")&&!dr98Review.has("lab")&&dr98Snapshot().fail===0'));
check('all required alone insufficient',()=>run('dr98Review.clear();dr98Items.filter(i=>!i[3]).forEach(i=>dr98Set(i[0],"pass"));dr98Snapshot().pass===15&&!dr98Snapshot().ready'));
check('all optional evaluated gives internal readiness',()=>run('dr98Items.filter(i=>i[3]).forEach(i=>dr98Set(i[0],"skip"));dr98Snapshot().ready'));
check('optional failure blocks readiness',()=>run('dr98Set("gpu","fail")&&!dr98Snapshot().ready&&dr98Set("gpu","skip")'));
check('corrupt storage blocks readiness and redacts content',()=>run('localStorage.setItem(wfKey,"PRIVATE_98");var d98=dr98Snapshot(),r98=dr98Report(d98);localStorage.removeItem(wfKey);!d98.ready&&d98.qa.issue>0&&!r98.includes("PRIVATE_98")'));
check('QA review blocks readiness',()=>run('var q98=lessons[0].quiz[1],old98=q98[0];q98[0]=lessons[0].quiz[0][0];var d98=dr98Snapshot();q98[0]=old98;!d98.ready&&d98.qa.review>0'));
check('integration failure blocks readiness',()=>run('var f98=epChecks;epChecks=()=>[{ok:false}];var d98=dr98Snapshot();epChecks=f98;!d98.ready'));
check('report contains limits',()=>run('dr98Report(dr98Snapshot()).includes("không phải chứng nhận bảo mật")&&dr98Report(dr98Snapshot()).includes("chỉ lưu trong phiên")'));
check('no storage writes by checklist',()=>{const old=JSON.stringify([...mem]);run('dr98Hub();dr98Set("lab","pending");dr98Snapshot();dr98Hub()');return old===JSON.stringify([...mem])});
check('home and readiness links',()=>run('uxStartPanel().includes("dr98Hub()")&&(ssRelease(),app.innerHTML.includes("dr98Hub()"))'));
check('render required and optional',()=>run('dr98Hub()&&app.innerHTML.includes("dr98-gpu")&&app.innerHTML.includes("dr98Approve")'));
check('unapproved export blocked',()=>run('document.getElementById("dr98Approve").checked=false;!dr98Export()'));
check('changing checklist invalidates preview',()=>run('dr98Hub();document.getElementById("dr98Approve").checked=true;dr98Set("lab","pass");!dr98Export()'));
check('changed automatic checks invalidate preview',()=>run('dr98Hub();document.getElementById("dr98Approve").checked=true;localStorage.setItem(wfKey,"bad");var ok98=dr98Export();localStorage.removeItem(wfKey);!ok98'));
check('approved report export',()=>run('var dl98=[],sx98=sxDownload;sxDownload=(name,blob)=>dl98.push([name,blob]);dr98Hub();document.getElementById("dr98Approve").checked=true;var ok98=dr98Export();sxDownload=sx98;ok98&&dl98.length===1&&dl98[0][0]==="GA365-V10.0-trien-khai.txt"&&dl98[0][1].size>100'));
check('unknown tool cannot navigate',()=>run('!dr98Open("unknown")&&!dr98Open("hosting")'));
check('fixed QA tool navigation invalidates preview',()=>run('dr98Hub();dr98Open("content")&&dr98Preview===null&&app.innerHTML.includes("qa97Approve")'));
check('cancel reset retains state',()=>run('var c98=confirm;confirm=()=>false;var ok98=dr98Reset();confirm=c98;!ok98&&dr98Review.size>0'));
check('reset clears checklist only',()=>{const old=JSON.stringify([...mem]);return run('dr98Reset()&&dr98Review.size===0&&dr98Snapshot().pass===0')&&old===JSON.stringify([...mem])});
check('49 routes 10 groups and QA retained',()=>run('epRoutes.length===49&&epGroups.length===10&&epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PWA shell resources',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8'),a=[...s.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1]);return a.length===84&&new Set(a).size===84&&a.every(x=>fs.existsSync(path.join(dir,x)))&&a.includes('deployment-readiness.js')&&s.includes("prefix+'10.2-brand'")&&html.includes('src="deployment-readiness.js"')});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
