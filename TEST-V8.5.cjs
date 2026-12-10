const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',value:'',isConnected:true,dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,btoa,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context),results=[];function check(name,fn){assert(fn(),name);results.push(name)}
function reject(name,s){check(name,()=>{assert.throws(()=>run(s));return true})}
async function rejectAsync(name,s){await assert.rejects(run(s));results.push(name);}
(async()=>{
run(`var mgr={uid:'11111111-1111-4111-8111-111111111111',role:'manager',alias:'manager_demo',active:true,revision:1},tea={uid:'22222222-2222-4222-8222-222222222222',role:'teacher',alias:'teacher_demo',active:true,revision:1},stu={uid:'33333333-3333-4333-8333-333333333333',role:'student',alias:'student_demo',active:true,revision:1};`);
check('all 49 routes and 10 groups preserved',()=>run('epRoutes.length===49&&epGroups.length===10&&ssLinksValid()'));
check('assessment namespace intact',()=>run('iaHub();app.innerHTML.includes("Intelligent Assessment")'));
check('IAM link in data center',()=>run('epData();app.innerHTML.includes("iam85Hub()")'));
check('IAM link in school management',()=>run('smHub();app.innerHTML.includes("iam85Hub()")'));
check('IAM link in school data',()=>run('sdHub();app.innerHTML.includes("iam85Hub()")'));
check('IAM link in cloud center',()=>run('cs84Hub();app.innerHTML.includes("iam85Hub()")'));
check('offline no IAM session or network',()=>run('iam85Hub();iam85Session===null&&app.innerHTML.includes("Đăng nhập thử nghiệm")'));
check('three valid roles',()=>run('[mgr,tea,stu].every(x=>iam85Account(x).role===x.role)'));
reject('invalid role','iam85Account({...tea,role:"admin"})');
reject('invalid UID','iam85Account({...tea,uid:"not-uuid"})');
reject('invalid alias HTML','iam85Account({...tea,alias:"<script>"})');
reject('invalid status','iam85Account({...tea,active:1})');
reject('invalid revision','iam85Account({...tea,revision:0})');
reject('extra account property','iam85Account({...tea,email:"fake@example.test"})');
check('empty list valid',()=>run('iam85List([]).length===0'));
reject('duplicate UID','iam85List([tea,{...tea,alias:"other"}])');
reject('duplicate alias','iam85List([tea,{...stu,alias:tea.alias}])');
reject('list limit','iam85List(Array(101).fill(tea))');
check('valid audit event',()=>run('var ev={event_id:"1",actor:mgr.uid,target:tea.uid,action:"disable",revision:2,happened_at:"2026-12-10T05:00:00+00:00"};iam85Audit([ev]).length===1'));
reject('audit rejects duplicate event','iam85Audit([ev,ev])');
reject('audit rejects other action','iam85Audit([{...ev,action:"delete"}])');
reject('audit rejects extra property','iam85Audit([{...ev,password:"secret"}])');
await rejectAsync('RPC requires active session','iam85RPC("list")');
run(`var calls=[],serverMe=mgr,serverRows=[mgr,tea,stu],audit=[],failWrite=false;ccFetch=async(path,body,token,config)=>{calls.push({path,body,token});if(path.includes('grant_type'))return {access_token:'fake-token',expires_in:3600};if(path.endsWith('ga85_me'))return serverMe;if(path.endsWith('ga44_me'))return {role:'teacher'};if(path.endsWith('ga85_list')){if(serverMe?.role!=='manager'||!serverMe.active)throw Error('deny');return JSON.parse(JSON.stringify(serverRows));}if(path.endsWith('ga85_audit_list'))return audit;if(path.endsWith('ga85_set_active')){if(failWrite||serverMe?.role!=='manager'||!serverMe.active)throw Error('deny');const target=serverRows.find(x=>x.uid===body.p_uid);if(!target||target.role==='manager'||target.revision!==body.p_expected||target.active===body.p_active)throw Error('conflict');target.active=body.p_active;target.revision++;audit.push({...ev,event_id:String(audit.length+1),action:target.active?'enable':'disable',revision:target.revision});return {uid:target.uid,active:target.active,revision:target.revision};}return null};function demoLogin(){iam85Hub();iam85El('iam85Url').value='https://'+'a'.repeat(20)+'.supabase.co';iam85El('iam85Key').value='sb_publishable_demo1234567890';iam85El('iam85Email').value='demo@example.test';iam85El('iam85Password').value='fake-password';return iam85Run(iam85Login);}`);
await run('demoLogin()');
check('login validates server role and clears password',()=>run('iam85Session.me.role==="manager"&&iam85El("iam85Password").value===""&&calls.length===2'));
check('session stored only in RAM',()=>run('!Array.from(localStorage.getItem(smKey)||"").join("").includes("fake-token")')&&![...mem.values()].some(x=>x.includes('fake-token')||x.includes('fake-password')));
await rejectAsync('arbitrary RPC blocked','iam85RPC("anything")');
await run('iam85Run(e=>iam85Load(e,0))');check('manager list loads',()=>run('iam85Rows.length===3&&iam85El("iam85List").innerHTML.includes("teacher_demo")'));
run('iam85Choose(0)');check('manager target blocked',()=>run('iam85Pending===null'));
run('iam85Choose(1)');check('preview without write',()=>run('iam85Pending.active===false&&serverRows[1].active&&calls.length===3'));
await run('iam85Run(iam85Apply)');check('unapproved mutation blocked',()=>run('serverRows[1].active&&iam85Pending===null&&calls.length===3'));
run('iam85Choose(1);iam85El("iam85Approve").checked=true');await run('iam85Run(iam85Apply)');check('approved disable uses expected revision',()=>run('!serverRows[1].active&&serverRows[1].revision===2&&calls.at(-1).body.p_expected===1'));
run('iam85Choose(1);iam85El("iam85Approve").checked=true');await run('iam85Run(iam85Apply)');check('approved enable',()=>run('serverRows[1].active&&serverRows[1].revision===3'));
await run('iam85Run(iam85LoadAudit)');check('audit loads event metadata',()=>run('iam85El("iam85Audit").innerHTML.includes("Mở khóa")&&audit.length===2'));
run('iam85Choose(1);iam85El("iam85Approve").checked=true;serverRows[1].revision++');await run('iam85Run(iam85Apply)');check('conflict clears old list without retry',()=>run('iam85Rows.length===0&&serverRows[1].active&&iam85El("iam85Status").textContent.includes("không tự thử lại")'));
run('serverMe=stu');await run('demoLogin()');check('student sees own role without management UI',()=>run('iam85Session.me.role==="student"&&!app.innerHTML.includes("Tải danh sách tài khoản")'));
await rejectAsync('student list blocked before network','iam85RPC("list",{p_offset:0})');
await rejectAsync('student mutation blocked before network','iam85RPC("set_active",{p_uid:tea.uid,p_expected:1,p_active:false})');
run('serverMe={...tea,active:false}');await run('demoLogin()');check('disabled account blocked',()=>run('iam85Session===null'));
run('serverMe=null');await run('demoLogin()');check('unprovisioned account blocked',()=>run('iam85Session===null'));
run('serverMe=mgr');await run('demoLogin()');run('iam85Session.expires=0');await rejectAsync('expired session blocked','iam85RPC("me")');
await run('demoLogin()');run('serverMe=null');await run('iam85Run(iam85Refresh)');check('refresh revocation clears session',()=>run('iam85Session===null&&iam85Rows.length===0'));
run('serverMe=mgr');await run('demoLogin()');run('var resolveLate;ccFetch=()=>new Promise(r=>resolveLate=r)');const late=run('iam85Run(e=>iam85Load(e,0))');run('ecoStop();resolveLate([mgr,tea])');await late;check('leaving ignores late list',()=>run('iam85Session===null&&iam85Rows.length===0'));
check('no IAM backup storage key',()=>run('!v3Keys.some(k=>/iam85|identity/i.test(k))'));
check('QA 14/14',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
const sql=fs.readFileSync(path.join(dir,'CLOUD-V8.5.sql'),'utf8');
check('SQL static: two RLS tables and revoked access',()=>['ga85_accounts','ga85_audit'].every(t=>sql.includes(`alter table public.${t} enable row level security;`))&&sql.includes('revoke all on public.ga85_accounts,public.ga85_audit from public,anon,authenticated'));
check('SQL static: manager and target role checks, revision lock',()=>sql.includes("role='manager' and active for update")&&sql.includes("role in ('student','teacher') for update")&&sql.includes('target_row.revision<>p_expected')&&sql.includes('p_uid=auth.uid()'));
check('SQL static: both cloud RPCs gate active teacher',()=>sql.includes("ga85_accounts where uid=auth.uid() and role='teacher' and active")&&sql.includes("ga85_accounts where uid=v_uid and role='teacher' and active for update"));
check('SQL static: mutation and audit transaction',()=>sql.includes('update public.ga85_accounts set active=p_active,revision=revision+1')&&sql.includes('insert into public.ga85_audit(actor,target,action,revision)')&&sql.includes('begin;')&&sql.endsWith('commit;\n'));
check('PWA module and version',()=>html.includes('src="identity-access.js"')&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("'./identity-access.js'")&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'))).name.includes('V10.0'));
results.forEach((r,i)=>console.log(`${i+1}. PASS ${r}`));console.log('TOTAL '+results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
