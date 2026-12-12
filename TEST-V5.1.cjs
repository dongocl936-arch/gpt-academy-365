const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}

const base=`({role:'skip',device:'skip',module:'coding',ease:'ok',outcome:'done',issue:'none',severity:'none'})`;
run(`var sample=spMake(${base}), blank=spDefault()`);
check('new registered tool and original 38 retained',()=>run(`epRoutes.length===49&&epRoute('spHub')&&epPaths.length===6`));
check('12 unique checklist items',()=>run(`spChecks.length===12&&new Set(spChecks.map(x=>x[0])).size===12`));
check('default valid and no readiness',()=>run(`spValid(blank)&&!spSummary(blank).checklistDone&&spSummary(blank).rate===null`));
check('valid structured feedback',()=>run(`spValidReport(sample)&&sample.role==='skip'`));
check('no extraneous personal field',()=>run(`!spValidReport({...sample,email:'private@example.invalid'})`));
check('invalid category rejected',()=>run(`!spValidReport({...sample,device:'arbitrary text'})`));
check('invalid identifier rejected',()=>run(`!spValidReport({...sample,id:'student-1'})`));
check('issue and severity consistent',()=>run(`!spValidReport({...sample,issue:'load'})&&!spValidReport({...sample,severity:'minor'})`));
check('report and batch import',()=>run(`spDecode(sample).length===1&&spDecode({format:'GA365-pilot-batch',version:1,reports:[sample]}).length===1`));
check('reject extra fields in batch',()=>run(`(()=>{try{spDecode({format:'GA365-pilot-batch',version:1,reports:[sample],name:'x'});return false}catch{return true}})()`));
check('deduplicate within input',()=>run(`(()=>{let r=spAdd(blank,[sample,sample]);return r.added===1&&r.skipped===1&&r.state.reports.length===1&&blank.reports.length===0})()`));
check('deduplicate across imports',()=>run(`(()=>{let a=spAdd(blank,[sample]).state;return spAdd(a,[sample]).skipped===1})()`));
check('conflicting duplicate rejected without mutation',()=>run(`(()=>{let a=spAdd(blank,[sample]).state;try{spAdd(a,[{...sample,ease:'hard'}]);return false}catch{return a.reports[0].ease==='ok'}})()`));
check('limit 500 reports',()=>run(`(()=>{let a=Array.from({length:500},()=>spMake(${base}));let s=spAdd(blank,a).state;try{spAdd(s,[sample]);return false}catch{return s.reports.length===500}})()`));
check('reject invalid checklist keys and values',()=>run(`!spValid({checks:{extra:'pass'},reports:[]})&&!spValid({checks:{backup:'na'},reports:[]})`));
check('optional checklist not applicable',()=>run(`spValid({checks:{cloud:'na',localai:'na'},reports:[]})`));
check('all applicable checks completed',()=>run(`spSummary({checks:Object.fromEntries(spChecks.map(([id,t,opt])=>[id,opt?'na':'pass'])),reports:[]}).checklistDone`));
check('one failed check prevents completion',()=>run(`!spSummary({checks:Object.fromEntries(spChecks.map(([id])=>[id,id==='backup'?'fail':'pass'])),reports:[]}).checklistDone`));
check('summary excludes skipped outcome, counts blockers',()=>run(`(()=>{let a=spMake({...${base},outcome:'blocked',issue:'load',severity:'blocker'}),b=spMake({...${base},outcome:'skip'});let x=spSummary(spAdd(blank,[sample,a,b]).state);return x.n===3&&x.eligible===2&&x.rate===50&&x.blockers===1&&x.issues.find(r=>r.id==='coding').n===1})()`));
check('summary rows never contain report ids',()=>run(`!JSON.stringify(spRows(spAdd(blank,[sample]).state)).includes(sample.id)`));
check('storage roundtrip',()=>run(`spWrite(spAdd(blank,[sample]).state);spRead().reports[0].id===sample.id`));
check('invalid stored pilot data fails without deletion',()=>run(`localStorage.setItem(spKey,'bad');try{spRead()}catch{};localStorage.getItem(spKey)==='bad'`));
check('pilot backup validates valid and rejects invalid',()=>run(`(()=>{const b={format:'GA365-platform',version:1,data:{[spKey]:JSON.stringify(spAdd(blank,[sample]).state)}};if(!v3Validate(b)[spKey])return false;try{v3Validate({...b,data:{[spKey]:'{}'}});return false}catch{return true}})()`));
check('merge old backup preserves pilot data',()=>run(`epRestorePlan({}, {[spKey]:JSON.stringify(blank)},'merge').target[spKey]===JSON.stringify(blank)`));
check('hub renders and shows voluntary no network',()=>run(`spHub();app.innerHTML.includes('School Pilot')&&app.innerHTML.includes('không gửi phản hồi lên mạng')`));
check('feedback form uses no free text fields',()=>run(`spFeedback();!app.innerHTML.includes('textarea')&&!app.innerHTML.includes('type="text"')&&app.innerHTML.includes('spConsent')`));
check('coordinator renders structured stats',()=>run(`spWrite(spAdd(blank,[sample]).state);spCoordinator();app.innerHTML.includes('1 phiếu')&&app.innerHTML.includes('Xuất báo cáo tổng hợp XLSX')`));
check('V5.2 manifest and shell',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'")&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./school-pilot.js'));
check('14 integration QA including pilot backup',()=>run(`epChecks().length===14&&epChecks().every(r=>r.ok)`));
results.forEach((s,i)=>console.log(`${i+1}. PASS ${s}`));console.log('TOTAL',results.length);
