const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:',reload(){}},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
(async()=>{
run(`var base89={academyScores:'{"1":4}',academyTheme:'dark'}; var storage89=(seed={},fault)=>{const m=new Map(Object.entries(seed)),ops=[];return {m,ops,getItem:k=>m.get(k)??null,setItem(k,v){ops.push(['set',k]);if(fault)fault('set',k,v);m.set(k,v)},removeItem(k){ops.push(['remove',k]);if(fault)fault('remove',k);m.delete(k)}}};`);
check('all routes, groups and checks',()=>run('epRoutes.length===49&&epGroups.length===10&&epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('valid links',()=>run('ssLinksValid()'));
check('no writes for identical target',()=>run(`(()=>{let s=storage89(base89);epApply(base89,s);return s.ops.length===0})()`));
check('only changed key written',()=>run(`(()=>{let s=storage89(base89);epApply({...base89,academyScores:'{"1":5}'},s);return s.ops.length===1&&s.ops[0][1]==='academyScores'&&s.m.get('academyTheme')==='dark'})()`));
check('unrelated keys untouched',()=>run(`(()=>{let s=storage89({...base89,other:'preserve'});epApply({},s);return s.m.size===1&&s.m.get('other')==='preserve'})()`));
check('invalid target no writes',()=>run(`(()=>{let s=storage89(base89);try{epApply({academyScores:'{"1":99}'},s);return false}catch{return s.ops.length===0&&s.m.get('academyTheme')==='dark'}})()`));
check('unknown target key no writes',()=>run(`(()=>{let s=storage89(base89);try{epApply({invalid:'x'},s);return false}catch{return s.ops.length===0}})()`));
check('removal before addition frees quota',()=>run(`(()=>{let s=storage89(base89);epApply({academyScores:'{"1":5}'},s);return s.ops[0][0]==='remove'&&s.ops[0][1]==='academyTheme'})()`));
check('rollback preserves untouched groups',()=>run(`(()=>{let s=storage89({...base89,other:'keep'},(op,k,v)=>{if(op==='set'&&v==='{"1":5}')throw Error('quota')});try{epApply({...base89,academyScores:'{"1":5}'},s);return false}catch(e){return e.message.includes('đã hoàn tác')&&s.m.get('academyTheme')==='dark'&&s.m.get('academyScores')===base89.academyScores&&s.ops.every(o=>o[1]==='academyScores')}})()`));
check('rollback restores removed group after failed addition',()=>run(`(()=>{let s=storage89(base89,(op,k,v)=>{if(op==='set'&&v==='{"1":5}')throw Error('quota')});try{epApply({academyScores:'{"1":5}'},s);return false}catch{return s.m.get('academyTheme')==='dark'&&s.m.get('academyScores')===base89.academyScores}})()`));
check('rollback failure clearly reported',()=>run(`(()=>{let s=storage89(base89,(op,k,v)=>{if(op==='set')throw Error('quota')});try{epApply({academyScores:'{"1":5}'},s);return false}catch(e){return e.message.includes('không thể hoàn tác đầy đủ')}})()`));
check('merge old backup retains other groups',()=>run(`epRestorePlan({academyScores:'{"1":5}'},base89,'merge').target.academyTheme==='dark'`));
check('replace previews deletion',()=>run(`epRestorePlan({academyScores:'{"1":5}'},base89,'replace').rows.some(r=>r.key==='academyTheme'&&r.action==='remove')`));
run(`var prepare89=()=>{epData();localStorage.setItem('academyTheme','dark');localStorage.setItem('academyScores','{"1":4}');document.getElementById('epRestoreMode').value='merge';epRestorePending={incoming:{academyScores:'{"1":5}'},current:epSnapshot()};epPreviewMode();document.getElementById('epRestoreApprove').checked=true;confirm=()=>true;};prepare89();`);
check('preview binds selected mode',()=>run('epRestorePending.mode==="merge"'));
check('changed mode blocked before confirmation',()=>run(`document.getElementById('epRestoreMode').value='replace';epCommitRestore();localStorage.getItem('academyTheme')==='dark'&&localStorage.getItem('academyScores')===base89.academyScores`));
check('cancel consumes approval without writing',()=>run(`prepare89();confirm=()=>false;epCommitRestore();!document.getElementById('epRestoreApprove').checked&&localStorage.getItem('academyScores')===base89.academyScores`));
check('change during confirmation blocked',()=>run(`prepare89();confirm=()=>{localStorage.setItem('academyScores','{"1":6}');return true};epCommitRestore();localStorage.getItem('academyScores')==='{"1":6}'`));
check('change mode during confirmation blocked',()=>run(`prepare89();confirm=()=>{document.getElementById('epRestoreMode').value='replace';return true};epCommitRestore();localStorage.getItem('academyTheme')==='dark'&&localStorage.getItem('academyScores')===base89.academyScores`));
check('leaving tool invalidates pending restore',()=>run(`prepare89();ecoStop();epRestorePending===null`));
check('leave during confirmation blocks apply',()=>run(`prepare89();confirm=()=>{ecoStop();return true};epCommitRestore();localStorage.getItem('academyScores')===base89.academyScores`));
check('approved merge updates intended group',()=>run(`prepare89();epCommitRestore();epRestorePending===null&&localStorage.getItem('academyScores')==='{"1":5}'&&localStorage.getItem('academyTheme')==='dark'`));
check('legacy direct import UI removed',()=>run(`v3Data();!app.innerHTML.includes('v3Restore(this)')&&app.innerHTML.includes('epData()')`));
check('release guide referenced',()=>run(`ssRelease();app.innerHTML.includes('GUIDE-V10.0.txt')&&app.innerHTML.includes('FULL FREE · PILOT')`));
check('manifest version',()=>JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
check('shell version and files exist',()=>{let s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return s.includes("prefix+'10.2-brand'")&&[...s.matchAll(/'\.\/([^']+)'/g)].every(m=>fs.existsSync(path.join(dir,m[1])))});
check('public configuration remains empty',()=>run(`ccDefaults.url===''&&ccDefaults.key===''`));
results.forEach((s,i)=>console.log(`${i+1}. PASS ${s}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
