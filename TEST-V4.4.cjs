const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

(async()=>{
const results=[];const run=s=>vm.runInContext(s,context);const check=(n,v)=>{assert(v,n);results.push(n)};
check('config permits publishable key only',run(`ccValidateConfig('https://abcdefghijklmnopqrst.supabase.co/','sb_publishable_1234567890').url==='https://abcdefghijklmnopqrst.supabase.co'`));
for(const [url,key] of [['https://evil.test','sb_publishable_1234567890'],['https://abcdefghijklmnopqrst.supabase.co','sb_secret_1234567890'],['https://abcdefghijklmnopqrst.supabase.co','eyJtoken'],['http://abcdefghijklmnopqrst.supabase.co','sb_publishable_1234567890']]){
check('reject '+url+' '+key.slice(0,9),run(`(()=>{try{ccValidateConfig(${JSON.stringify(url)},${JSON.stringify(key)});return false}catch{return true}})()`));}
check('escaping HTML',run(`ccEsc('<img onerror="x">')==='&lt;img onerror=&quot;x&quot;&gt;'`));
check('UUID rejects injection',run(`(()=>{try{ccId("x');alert(1)");return false}catch{return true}})()`));
check('empty text rejected',run(`(()=>{try{ccText('  ',10);return false}catch{return true}})()`));
check('past due rejected',run(`(()=>{try{ccDate('2000-01-01');return false}catch{return true}})()`));
check('default hub no session',run(`ccHub();app.innerHTML.includes('Chưa đăng nhập')&&ccSession===null`));
const calls=[];context.fetch=async(url,opts)=>{calls.push({url,opts});return {ok:true,status:200,text:async()=>JSON.stringify([{id:'11111111-1111-1111-1111-111111111111',title:'<script>bad</script>'}])}};
run(`ccConfig=ccValidateConfig('https://abcdefghijklmnopqrst.supabase.co','sb_publishable_1234567890');ccSession={token:'mock.jwt',expires:Date.now()+100000};ccMe={role:'student',alias:'HS01'}`);
await run('ccList()');check('student UI join only and escaped room title',run(`app.innerHTML.includes('Tham gia lớp')&&!app.innerHTML.includes('Tạo lớp')&&app.innerHTML.includes('&lt;script&gt;')`));
check('RPC auth and no caching',calls[0].opts.headers.Authorization==='Bearer mock.jwt'&&calls[0].opts.headers.apikey.startsWith('sb_publishable_')&&calls[0].opts.cache==='no-store'&&calls[0].opts.redirect==='error');
check('RPC allowlist',await run(`ccRPC('other').then(()=>false,()=>true)`));
run(`ccMe={role:'teacher',alias:'GV01'}`);await run('ccList()');check('teacher UI create only',run(`app.innerHTML.includes('Tạo lớp')&&!app.innerHTML.includes('Tham gia lớp')`));
context.fetch=async()=>({ok:true,status:200,text:async()=>JSON.stringify({id:'11111111-1111-1111-1111-111111111111',title:'Lop',teacher:false,members:[],tasks:[{id:'22222222-2222-2222-2222-222222222222',title:'Bai',body:'<b>text</b>',due:'2099-01-01',mine:{answer:'</textarea><script>x</script>',score:8,feedback:'ok',submitted_at:'2026-12-08'}}]})});
await run(`ccOpen('11111111-1111-1111-1111-111111111111')`);check('graded answer readonly and escaped',run(`app.innerHTML.includes('readonly')&&!app.innerHTML.includes('Nộp / cập nhật bài')&&app.innerHTML.includes('&lt;/textarea&gt;')`));
run(`ccSession.expires=0`);check('expired token reset',await run(`ccRPC('list').then(()=>false,()=>ccSession===null)`));
check('old QA unchanged',run(`qaChecks().length===9&&qaChecks().every(x=>x.ok)`));
check('backup excludes cloud sessions',run(`!v3Keys.some(k=>/cloud|connected/i.test(k))`));
check('SW includes modules',fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes("'./connected-classroom.js'"));
const sql=fs.readFileSync(path.join(dir,'CLOUD-V4.4.sql'),'utf8');check('SQL static RLS declarations',(sql.match(/enable row level security/g)||[]).length===5);check('SQL static RPC definitions',(sql.match(/create function public.ga44_/g)||[]).length===11&&(sql.match(/security definer set search_path=''/g)||[]).length===11);check('SQL static privilege statements',sql.includes('from public,anon,authenticated')&&sql.includes('to authenticated;'));
console.log(results.map((x,i)=>`${i+1}. PASS ${x}`).join('\n'));console.log('TOTAL '+results.length);})().catch(e=>{console.error(e);process.exitCode=1});
