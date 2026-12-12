const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}

check('10 groups and unique routes',()=>run(`epGroups.length===10&&new Set(epRoutes.map(r=>r.fn)).size===epRoutes.length`));
check('all routes resolve',()=>run(`epRoutes.every(r=>typeof globalThis[r.fn]==='function')`));
check('all legacy workspace routes retained',()=>run(`Object.values(v3Menus).flat().every(([,f])=>epRoute(f))`));
check('Vietnamese search unaccented and casefold',()=>run(`epSearch('LOP HOC','classroom').length===2&&epSearch('lớp học','classroom').length===2`));
check('combined words and scope',()=>run(`epSearch('python olympic','coding').some(r=>r.fn==='olympicHub')&&epSearch('python','teacher').length===0`));
check('no arbitrary route or markup query',()=>run(`!epRoute('eval')&&epSearch('<script>').length===0`));
check('six guided paths, valid routes',()=>run(`epPaths.length===6&&epPaths.every(p=>p[1].every(fn=>epRoute(fn)))`));
check('dashboard renders',()=>run(`epHub();app.innerHTML.includes('V10.0')&&app.innerHTML.includes('epCatalog')`));
check('catalog results render',()=>run(`document.getElementById('epSearch').value='python';document.getElementById('epGroup').value='coding';epRender();document.getElementById('epCatalog').innerHTML.includes('Coding Lab')&&!document.getElementById('epCatalog').innerHTML.includes('Teacher Studio')`));
check('guided path renders',()=>run(`epPath(1);app.innerHTML.includes('Multi-Agent Education')&&app.innerHTML.includes('PowerPoint Studio')`));
check('unknown route does not execute',()=>run(`app.innerHTML='unchanged';epOpen('eval');app.innerHTML==='unchanged'`));
check('inventory empty or valid',()=>run(`epInventory().every(r=>['valid','empty'].includes(r.state))`));
check('inventory catches malformed and unavailable',()=>run(`epInventory(k=>k==='academyScores'?'bad':k==='academyTheme'?(()=>{throw Error('test')})():null).filter(r=>r.state==='invalid'||r.state==='unavailable').length===2`));
check('inventory never leaks content',()=>run(`!JSON.stringify(epInventory(k=>k==='academyScores'?'private-secret':null)).includes('private-secret')`));
check('data UI renders preview',()=>run(`epData();app.innerHTML.includes('epRestorePreview')&&app.innerHTML.includes('JSON không mã hóa')`));
check('restore merge preserves missing groups',()=>run(`(()=>{let p=epRestorePlan({academyScores:'{"1":4}'},{academyTheme:'dark'},'merge');return p.target.academyTheme==='dark'&&p.rows.find(r=>r.key==='academyTheme').action==='keep'})()`));
check('restore replace previews removal',()=>run(`(()=>{let p=epRestorePlan({academyScores:'{"1":4}'},{academyTheme:'dark'},'replace');return !('academyTheme'in p.target)&&p.rows.find(r=>r.key==='academyTheme').action==='remove'})()`));
check('restore rejects invalid input',()=>run(`(()=>{try{epRestorePlan({academyScores:'{"1":99}'},{},'merge');return false}catch{return true}})()`));
check('restore detects changed data',()=>run(`!epSame({academyTheme:'light'},{academyTheme:'dark'})&&epSame({}, {})`));
check('restore apply exact target',()=>run(`(()=>{let m=new Map([['academyTheme','dark'],['unrelated','keep']]);let s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};epApply({academyScores:'{"1":4}'},s);return !m.has('academyTheme')&&m.get('academyScores')==='{"1":4}'&&m.get('unrelated')==='keep'})()`));
check('restore rollback after injected storage failure',()=>run(`(()=>{let m=new Map([['academyTheme','dark']]),fail=true;let s={getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(fail){fail=false;throw Error('quota')}m.set(k,v)},removeItem:k=>m.delete(k)};try{epApply({academyScores:'{"1":4}'},s);return false}catch{return m.get('academyTheme')==='dark'&&!m.has('academyScores')}})()`));
check('new integrated QA 14/14',()=>run(`(()=>{let q=epChecks();if(q.some(x=>!x.ok))throw Error(JSON.stringify(q));return q.length===14})()`));
check('mobile guidance accurate',()=>run(`epMobile();app.innerHTML.includes('không đồng bộ dữ liệu')&&app.innerHTML.includes('có thể cần mạng')`));
check('PWA manifest and cache version',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("prefix+'10.2-brand'"));
check('all shell assets exist',()=>[...fs.readFileSync(path.join(dir,'sw.js'),'utf8').matchAll(/'\.\/([^']+)'/g)].every(m=>fs.existsSync(path.join(dir,m[1]))));
check('old cloud config blank',()=>run(`ccDefaults.url===''&&ccDefaults.key===''`));
results.forEach((s,i)=>console.log(`${i+1}. PASS ${s}`));console.log('TOTAL',results.length,'ROUTES',run('epRoutes.length'));
