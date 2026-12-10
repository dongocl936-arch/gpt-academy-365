const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
(async()=>{
run(`var d={id:'SM-'+'a'.repeat(32),name:'Tin học'},p={id:'SM-'+'1'.repeat(32),department:d.id,year:2026,term:1,week:1,grade:12,subject:'Tin học',topic:'AI tạo sinh',planned:4,completed:2},s={departments:[d],plans:[p],resources:[]},empty=smEmpty(),pw='test only strong phrase 2026';smWrite(s);`);
check('49 routes and 10 groups',()=>run('epRoutes.length===49&&epGroups.length===10&&ssLinksValid()'));
check('navigation links',()=>run('sdHub();app.innerHTML.includes("cs84Hub()")&&(smHub(),app.innerHTML.includes("cs84Hub()"))&&(epData(),app.innerHTML.includes("cs84Hub()"))'));
check('offline hub no session',()=>run('cs84Hub();cs84Session===null&&app.innerHTML.includes("Đăng nhập thử nghiệm")'));
check('no new backup key',()=>run('v3Keys.includes(smKey)&&!v3Keys.some(k=>/cloud/i.test(k))'));
await run('var enc;cs84Encrypt(s,pw).then(x=>enc=x)');
check('encrypted schema only',()=>run('smShape(enc,["format","version","salt","iv","ciphertext"])&&enc.format===cs84Format&&!JSON.stringify(enc).includes("Tin học")'));
check('ciphertext valid',()=>run('cs84Envelope(enc).salt.length===16&&cs84Envelope(enc).iv.length===12'));
await run('var decoded;cs84Decrypt(enc,pw).then(x=>decoded=x)');
check('real crypto roundtrip',()=>run('JSON.stringify(decoded)===JSON.stringify(sdCanonical(s))'));
await run('var enc2;cs84Encrypt(s,pw).then(x=>enc2=x)');
check('random salt and IV',()=>run('enc.salt!==enc2.salt&&enc.iv!==enc2.iv'));
await rejectAsync('wrong password','cs84Decrypt(enc,"wrong password longer")');
await rejectAsync('tampered cipher','cs84Decrypt({...enc,ciphertext:(enc.ciphertext[0]==="A"?"B":"A")+enc.ciphertext.slice(1)},pw)');
await rejectAsync('short password','cs84Encrypt(s,"short")');
await rejectAsync('invalid source schema','cs84Encrypt({...s,secret:"private"},pw)');
reject('unknown envelope version','cs84Envelope({...enc,version:2})');
reject('unknown envelope property','cs84Envelope({...enc,extra:1})');
reject('invalid salt','cs84Envelope({...enc,salt:"bad"})');
check('empty remote revision zero',()=>run('cs84Remote({revision:0,payload:null}).revision===0'));
check('tombstone revision retained',()=>run('cs84Remote({revision:2,payload:null}).revision===2'));
reject('revision zero cannot have payload','cs84Remote({revision:0,payload:enc})');
reject('invalid revision','cs84Remote({revision:-1,payload:null})');
reject('unknown response field','cs84Remote({revision:1,payload:enc,owner:"other"})');
check('upload preview shows both versions',()=>run('var plan=cs84Plan("upload",s,empty,1,localStorage.getItem(smKey));plan.next.plans.length===1&&plan.text.includes("duLieuMayChu")&&plan.text.includes("duLieuCucBo")'));
check('replace preview no mutation',()=>run('cs84Plan("replace",s,empty,1,null).next.plans.length===0&&smRead().plans.length===1'));
check('merge preserves old',()=>run('cs84Plan("merge",s,empty,1,null).next.plans.length===1'));
reject('merge rejects changed record','cs84Plan("merge",s,{...s,plans:[{...p,completed:3}]},1,null)');
reject('no remote merge','cs84Plan("merge",s,null,0,null)');
reject('unknown mode','cs84Plan("exec",s,null,0,null)');
check('delete preview has no result',()=>run('cs84Plan("delete",s,s,1,null).next===null'));
await rejectAsync('RPC requires login','cs84RPC("get")');
run(`var calls=[],server={revision:0,payload:null},mockConflict=false;ccFetch=async(path,body,token,config)=>{calls.push({path,body,token});if(path.endsWith('ga84_get'))return JSON.parse(JSON.stringify(server));if(path.endsWith('ga84_write')){if(mockConflict||body.p_expected!==server.revision)throw Error('conflict');server={revision:server.revision+1,payload:body.p_payload};return {revision:server.revision}}if(path.includes('grant_type'))return {access_token:'test-token',expires_in:3600};if(path.endsWith('ga44_me'))return {role:'teacher'};if(path.endsWith('ga85_me'))return {uid:'11111111-1111-4111-8111-111111111111',role:'teacher',alias:'demo_teacher',active:true,revision:1};return null};cs84Hub();cs84El('cs84Url').value='https://'+'a'.repeat(20)+'.supabase.co';cs84El('cs84Key').value='sb_publishable_abcdef123456';cs84El('cs84Email').value='demo@example.test';cs84El('cs84LoginPass').value='fake login';`);
await run('cs84Run(cs84Login)');
check('login uses auth and role check only',()=>run('cs84Session.token==="test-token"&&calls.length===3&&cs84El("cs84LoginPass").value===""'));
await rejectAsync('arbitrary RPC blocked','cs84RPC("anything")');
run('cs84El("cs84Mode").value="upload";cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');
check('prepare upload only reads cloud',()=>run('cs84Pending.mode==="upload"&&calls.length===4&&server.revision===0&&cs84El("cs84Pass").value===""'));
await run('cs84Run(cs84Apply)');check('unapproved write blocked',()=>run('server.revision===0&&cs84Pending===null'));
run('cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');run('cs84El("cs84Approve").checked=true');await run('cs84Run(cs84Apply)');
check('confirmed upload only encrypted payload',()=>run('server.revision===1&&cs84Envelope(server.payload).ciphertext.length>0&&!JSON.stringify(calls.at(-1).body).includes("Tin học")'));
run('cs84El("cs84Mode").value="replace";cs84El("cs84Pass").value=pw;smWrite(empty)');await run('cs84Run(cs84Prepare)');
check('restore preview not writing',()=>run('cs84Pending.next.plans.length===1&&smRead().plans.length===0'));
run('cs84El("cs84Approve").checked=true;server.revision++');await run('cs84Run(cs84Apply)');check('remote revision changed blocks restore',()=>run('smRead().plans.length===0&&cs84El("cs84Status").textContent.includes("Xung đột")'));
run('cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');run('cs84El("cs84Approve").checked=true;smWrite(s)');await run('cs84Run(cs84Apply)');check('local stale snapshot blocked',()=>run('smRead().plans.length===1&&cs84Pending===null'));
run('smWrite(empty);cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');run('cs84El("cs84Approve").checked=true');await run('cs84Run(cs84Apply)');check('approved restore succeeds',()=>run('smRead().plans.length===1'));
run('cs84El("cs84Mode").value="upload";cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');run('cs84El("cs84Approve").checked=true;mockConflict=true');await run('cs84Run(cs84Apply)');check('server conflict does not retry',()=>run('server.revision===2&&cs84El("cs84Status").textContent.includes("không tự thử lại")'));
run('mockConflict=false;cs84El("cs84Mode").value="delete";cs84El("cs84Pass").value=pw');await run('cs84Run(cs84Prepare)');run('cs84El("cs84Approve").checked=true');await run('cs84Run(cs84Apply)');check('delete retains revision',()=>run('server.payload===null&&server.revision===3&&smRead().plans.length===1'));
run('var completeGet;ccFetch=()=>new Promise(r=>completeGet=r);cs84El("cs84Mode").value="upload";cs84El("cs84Pass").value=pw');const late=run('cs84Run(cs84Prepare)');run('ecoStop();completeGet({revision:3,payload:null})');await late;check('leaving invalidates response and session',()=>run('cs84Session===null&&cs84Pending===null'));
check('QA 14/14',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('PWA includes script and version',()=>html.includes('src="cloud-school.js"')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("'./cloud-school.js'")&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
