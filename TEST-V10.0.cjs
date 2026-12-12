const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this[k]=f},replaceChildren(){this.innerHTML=""},append(){},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},createElement(){return element()},createTextNode(t){return t},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({performance:require("perf_hooks").performance,console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('release dashboard present at start',()=>run('uxStartPanel().includes("dsRelease100()")&&uxStartPanel().includes("Trung tâm phát hành V10.0")'));
check('release counts derived from catalog',()=>run('var s100=dsReleaseSnapshot100();s100.routes===49&&s100.groups===10&&s100.journeys===7&&s100.steps===29'));
check('fresh session not ready',()=>run('dr98Review.clear();var s100=dsReleaseSnapshot100();!s100.ready&&s100.manual.pass===0&&s100.manual.required===15&&s100.manual.optionalPending===3'));
check('current structure and integration counts',()=>run('var s100=dsReleaseSnapshot100();s100.qa.pass===16&&s100.integration.pass===14&&s100.integration.total===14'));
check('release dashboard renders actual counts',()=>run('dsRelease100()&&app.innerHTML.includes("49 công cụ")&&app.innerHTML.includes("0/15")&&app.innerHTML.includes("Cần tiếp tục rà soát")'));
check('dashboard links to current guides',()=>run('app.innerHTML.includes("GUIDE-V10.0.txt")&&app.innerHTML.includes("TEST-V10.0.txt")&&app.innerHTML.includes("VERIFY-RELEASE.cjs")'));
check('dashboard links to QA, pilot and deployment',()=>run('app.innerHTML.includes("qa97Hub()")&&app.innerHTML.includes("dr98Hub()")&&app.innerHTML.includes("prHub()")'));
check('dashboard states pilot-only limitation',()=>run('app.innerHTML.includes("dữ liệu mẫu")&&app.innerHTML.includes("Không dùng kết quả luyện tập làm điểm chính thức")&&app.innerHTML.includes("không phải chữ ký số")'));
check('release view does not write local storage',()=>{const before=JSON.stringify([...mem]);run('dsRelease100()');return before===JSON.stringify([...mem])});
check('required passed but optional pending does not qualify',()=>run('dr98Items.filter(x=>!x[3]).forEach(x=>dr98Set(x[0],"pass"));!dsReleaseSnapshot100().ready'));
check('all required and optional addressed qualifies only for sample pilot',()=>run('dr98Items.filter(x=>x[3]).forEach(x=>dr98Set(x[0],"skip"));dsReleaseSnapshot100().ready&&dsRelease100()&&app.innerHTML.includes("Đạt checklist nội bộ cho thử nghiệm dữ liệu mẫu")'));
check('failed optional service blocks readiness',()=>run('dr98Set("gpu","fail");!dsReleaseSnapshot100().ready&&dsReleaseSnapshot100().manual.fail===1'));
check('failed required item blocks readiness',()=>run('dr98Set("gpu","skip");dr98Set("lab","fail");!dsReleaseSnapshot100().ready'));
check('broken route blocks readiness',()=>run('dr98Set("lab","pass");var o100=globalThis.alHub;globalThis.alHub=undefined;var a100=dsReleaseSnapshot100().ready;globalThis.alHub=o100;!a100'));
check('report refresh reflects changes',()=>run('dr98Review.clear();dsRelease100();dr98Set("lab","pass");dsRelease100()&&app.innerHTML.includes("1/15")'));
check('safe error display does not disclose exception',()=>run('var o100=dr98Snapshot;dr98Snapshot=()=>{throw Error("PRIVATE100")};var a100=dsRelease100();dr98Snapshot=o100;!a100&&!app.innerHTML.includes("PRIVATE100")'));
check('previous approval invalidated on release navigation',()=>run('qa97Hub();var a100=!!qa97Preview;dsRelease100();a100&&qa97Preview===null'));
check('checklist state retained on navigation',()=>run('dr98Set("lab","pass");dsRelease100();dsReleaseSnapshot100().manual.pass===1'));
check('guide remains reachable with release dashboard link',()=>run('ecoHelp();app.innerHTML.includes("dsRelease100()")&&app.innerHTML.includes("GUIDE-V10.0.txt")'));
check('manifest and cache release versions match',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'"));
check('PWA assets unique and present',()=>{const a=[...fs.readFileSync(path.join(dir,'sw.js'),'utf8').matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]);return a.length===84&&new Set(a).size===84&&a.every(f=>fs.existsSync(path.join(dir,f)))&&a.includes('GUIDE-V10.0.txt')&&a.includes('TEST-V10.0.txt')});
check('current docs include backup, compatibility and no certification',()=>{const t=fs.readFileSync(path.join(dir,'GUIDE-V10.0.txt'),'utf8');return t.includes('V9.6 trở lên')&&t.includes('Không nhập tên')&&t.includes('không mã hóa')&&t.includes('VERIFY-RELEASE.cjs')&&t.includes('RUN-TESTS.cjs')});
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
