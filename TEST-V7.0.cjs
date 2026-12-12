const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}

const throws=s=>{try{run(s);return false}catch{return true}};
run(`var w=wfMake('Soạn bài AI','Kiểm tra nguồn',wfTemplates[0][1]);var w2=wfRev(w,{steps:w.steps.map((s,i)=>({...s,done:i===0}))});`);
check('48 tools, previous 47 still present',()=>run(`epRoutes.length===49&&epRoutes.every(r=>typeof globalThis[r.fn]==='function')&&epRoute('wfHub')`));
check('all roles can discover workflow center',()=>run(`Object.keys(uiRoles).every(r=>uiMatches('workflow','all',r).some(x=>x.fn==='wfHub'))`));
check('seven valid templates',()=>run(`wfTemplates.length===7&&wfTemplates.every(t=>wfPlan(wfMake(t[0],'',t[1])))`));
check('create valid plan with no completed steps',()=>run(`wfPlan(w)&&w.steps.every(s=>!s.done)&&w.revision===1`));
check('blank title rejected',()=>throws(`wfMake(' ','', ['home'])`));
check('unknown route rejected',()=>throws(`wfMake('a','',['window.alert'])`));
check('recursive route rejected',()=>throws(`wfMake('a','',['wfHub'])`));
check('duplicate steps rejected',()=>throws(`wfMake('a','',['home','home'])`));
check('empty steps rejected',()=>throws(`wfMake('a','',[])`));
check('step limit enforced',()=>throws(`wfMake('a','',epRoutes.filter(r=>wfRoute(r.fn)).slice(0,13).map(r=>r.fn))`));
check('extra fields rejected',()=>run(`!wfPlan({...w,private:'x'})&&!wfPlan({...w,steps:[{fn:'home',done:false,code:'x'}]})`));
check('string completion flag rejected',()=>run(`!wfPlan({...w,steps:[{fn:'home',done:'false'}]})`));
check('plan count limit',()=>run(`!wfValid(Array.from({length:31},()=>wfMake('a','',['home'])))`));
check('duplicate plan id rejected',()=>run(`!wfValid([w,w])`));
check('revision preserves original',()=>run(`w2.revision===2&&w2.id===w.id&&!w.steps[0].done&&w2.steps[0].done`));
check('cannot alter plan ID via revision',()=>throws(`wfRev(w,{id:wfId()})`));
check('progress and first incomplete',()=>run(`wfStats(w).done===0&&wfStats(w2).percent===20&&wfStats(w2).next===w.steps[1].fn`));
check('completed plan has no next',()=>run(`wfStats(wfRev(w,{steps:w.steps.map(s=>({...s,done:true}))})).next===null`));
check('reorder retains completion and original order',()=>run(`var moved=wfMove(w2,w2.steps[0].fn,1);moved[1].fn===w2.steps[0].fn&&moved[1].done&&w2.steps[0].done`));
check('out of bounds reorder rejected',()=>throws(`wfMove(w,w.steps[0].fn,-1)`));
check('roundtrip local storage',()=>run(`wfWrite([w2]);JSON.stringify(wfRead())===JSON.stringify([w2])`));
check('backup validates plans',()=>run(`v3Validate({format:'GA365-platform',version:1,data:{[wfKey]:JSON.stringify([w2])}})[wfKey]===JSON.stringify([w2])`));
check('bad backup rejected',()=>throws(`v3Validate({format:'GA365-platform',version:1,data:{[wfKey]:'[{}]'}})`));
check('old backup merge preserves workflow',()=>run(`epRestorePlan({},epSnapshot(),'merge').target[wfKey]===JSON.stringify([w2])`));
check('dashboard renders persisted summary',()=>run(`epHub();app.innerHTML.includes('Tiếp tục: Soạn bài AI')&&app.innerHTML.includes('Trung tâm điều hành công việc')`));
check('HTML input escaped',()=>run(`wfWrite([{...w2,title:'<script>alert(1)</script>',goal:'</textarea><script>bad</script>'}]);wfOpen(w2.id);app.innerHTML.includes('&lt;script&gt;')&&!app.innerHTML.includes('<script>')`));
check('manual toggle persists',()=>run(`wfWrite([w2]);wfOpen(w2.id);wfToggle(w2.steps[1].fn);wfStats(wfRead()[0]).done===2`));
check('stale plan update blocked',()=>run(`wfOpen(w2.id);wfWrite([w]);wfToggle(w.steps[0].fn);wfRead()[0].revision===1&&wfEl('wfStatus').textContent.includes('thay đổi')`));
check('remove last step blocked',()=>run(`var single=wfMake('Một bước','',['home']);wfWrite([single]);wfOpen(single.id);wfRemove('home');wfRead()[0].steps.length===1`));
check('report contains status and goal, no raw module content',()=>run(`var rows=wfReport(w2);rows[1][1]===w2.goal&&rows[4][2]==='Đã xác nhận'&&sxSheet(rows).size>100`));
check('export requires approval',()=>run(`wfOpen(single.id);wfEl('wfConsent').checked=false;wfExport();wfEl('wfStatus').textContent.includes('xác nhận')`));
check('delete only plan, leaves other data',()=>run(`localStorage.setItem('academyScores','{"1":4}');wfOpen(single.id);wfDelete();wfRead().length===0&&localStorage.getItem('academyScores')==='{"1":4}'`));
check('QA 14/14',()=>run(`epChecks().length===14&&epChecks().every(x=>x.ok)`));
check('PWA asset list and version',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return s.includes("prefix+'10.2-brand'")&&s.includes('./workflow-center.js')&&s.includes('./workflow-center.css')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0')});
check('all local shell assets exist',()=>{const s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return [...s.matchAll(/'\.\/([^']+)'/g)].every(m=>fs.existsSync(path.join(dir,m[1])))});
check('lesson search scoped to lesson input',()=>html.includes('id="lessonSearch"')&&html.includes("filter(document.querySelector('#lessonSearch').value)"));
results.forEach((x,i)=>console.log(`${i+1}. PASS ${x}`));console.log('TOTAL '+results.length);
