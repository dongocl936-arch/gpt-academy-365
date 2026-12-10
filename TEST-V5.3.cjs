const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}
run(`var d1=kbMake('Mạng máy tính','Tin học','paste',[{loc:'Trang 1',text:'DNS phân giải tên miền thành địa chỉ IP. TCP truyền dữ liệu đáng tin cậy.'}],'KB-network');var d2=kbMake('Học máy','AI','paste',[{loc:'Đoạn 1',text:'Học máy cho phép mô hình học từ dữ liệu. Mạng nơ ron là một kiến trúc.'}],'KB-ml');var d3=kbMake('Tài liệu tiếng Anh','AI','paste',[{loc:'Đoạn 1',text:'Machine learning uses data to improve a model. Neural network architectures vary.'}],'KB-en');var d4=kbMake('Khác','Khác','paste',[{loc:'Đoạn 1',text:'Cây xanh quang hợp trong ánh sáng.'}],'KB-other');kbWrite([d1,d2,d3,d4]);`);
check('38 concept groups',()=>run('irConcepts.length===38'));
check('normalization accents and punctuation',()=>run(`irNorm('TÌM KIẾM, Nhị phân!')==='tim kiem nhi phan'`));
check('whole phrase matching, no substring',()=>run(`irFeatures('scarprompted').length===0&&irFeatures('câu lệnh').includes(irFeatures('prompt')[0])`));
check('Vietnamese-English concept search',()=>run(`irSearch('machine learning','personal').some(h=>h.docId==='KB-ml'&&h.shared.length>0)`));
check('reverse English-Vietnamese retrieval',()=>run(`irSearch('học máy','personal').some(h=>h.docId==='KB-en')`));
check('lexical mode does not expand concepts',()=>run(`!irSearch('machine learning','personal','lexical').some(h=>h.docId==='KB-ml')`));
check('DNS phrase retrieval',()=>run(`irSearch('domain name system','personal')[0].docId==='KB-network'`));
check('unknown query abstention',()=>run(`irSearch('zzzxxyy','both').length===0`));
check('empty query abstention',()=>run(`irSearch('  ','both').length===0`));
check('scope personal only',()=>run(`irSearch('học máy','personal').every(h=>h.kind==='personal')`));
check('scope built-in only',()=>run(`irSearch('prompt','builtin').length>0&&irSearch('prompt','builtin').every(h=>h.kind!=='personal')`));
check('built-in type scope',()=>run(`irSearch('prompt','lesson').length>0&&irSearch('prompt','lesson').every(h=>h.kind==='lesson')`));
check('combined corpus supports both sources',()=>run(`(()=>{const rows=irSearch('DNS','both','hybrid',12);return rows.some(h=>h.kind==='personal')&&irBuiltin().length===370})()`));
check('multiple documents',()=>run(`new Set(irSearch('học máy','personal').map(h=>h.docId)).size>=2`));
check('exact substring and citation location',()=>run(`irSearch('DNS','personal').every(h=>h.body===d1.parts[h.part].text.slice(h.start,h.end)&&h.loc.startsWith('Trang 1'))`));
check('chunking offsets cover long text',()=>run(`(()=>{const text='Đây là câu văn có nội dung nguồn. '.repeat(180).trim();const d=kbMake('Dài','','paste',[{loc:'Trang 2',text}],'KB-long');const c=irChunks([d]);return c.length>1&&c[0].start===0&&c.at(-1).end===text.length&&c.every((x,i)=>x.body===text.slice(x.start,x.end)&&x.body.length<=780&&(!i||x.start<=c[i-1].end+1));})()`));
check('chunking long unbroken Unicode',()=>run(`(()=>{const text='😀'.repeat(1000);const d=kbMake('Emoji','','paste',[{loc:'Đoạn 1',text}],'KB-emoji');const c=irChunks([d]);return c.length>1&&c.every(h=>h.body===text.slice(h.start,h.end)&&!/[\\uD800-\\uDBFF]$/.test(h.body)&&! /^[\\uDC00-\\uDFFF]/.test(h.body));})()`));
check('duplicates removed',()=>run(`irRank('DNS',irChunks([d1,{...d1,id:'KB-copy'}]),6).length===1`));
check('result limit and stable order',()=>run(`irSearch('prompt','both','hybrid',2).length===2&&JSON.stringify(irSearch('prompt','both'))===JSON.stringify(irSearch('prompt','both'))`));
check('personal adapter compatibility',()=>run(`kbSearch('machine learning',[d2],3)[0].docId==='KB-ml'&&kbAgentSources('machine learning').some(h=>h.id.startsWith('KB-ml'))`));
check('builtin adapter compatibility',()=>run(`ragSearch('prompt','lesson',3).every(h=>h.d.type==='lesson'&&Number.isFinite(h.score))&&ragContext('prompt').includes('[Bài ')`));
check('Agent Builder source scope',()=>run(`(()=>{const a=abPreset(4,'AB-irtest');return abSources({...a,scope:'personal'},'machine learning').some(h=>h.id.startsWith('KB-ml'))&&abSources({...a,scope:'builtin'},'machine learning').every(h=>!h.id.startsWith('KB-'))})()`));
check('Content Studio focus adapter',()=>run(`csDoc(d2.id,'machine learning').parts[0].text.includes('Học máy')`));
check('report includes exact source IDs and bodies',()=>run(`(()=>{const h=irSearch('DNS','personal');return h.every(x=>irReport('DNS',h).includes(x.id)&&irReport('DNS',h).includes(x.body))})()`));
check('AI context bounded and only selected sources',()=>run(`(()=>{const h=irSearch('học máy','both');const s=irAIContext(h);return s.length<=3&&s.every((x,i)=>x.id===h[i].id&&x.ref==='S'+(i+1)&&h[i].body.startsWith(x.text)&&x.text.length<=780)})()`));
check('hub renders',()=>run(`ragHub();app.innerHTML.includes('Intelligent RAG')&&app.innerHTML.includes('irMode')&&app.innerHTML.includes('irAI')`));
check('result UI escapes markup',()=>run(`(()=>{const d=kbMake('DNS <script>','','paste',[{loc:'Đoạn 1',text:'DNS <script>alert(1)</script> là tên giao thức.'}],'KB-markup');kbWrite([d]);document.getElementById('irQuery').value='DNS';document.getElementById('irScope').value='personal';document.getElementById('irMode').value='hybrid';irFind();const out=document.getElementById('irResults').innerHTML;return out.includes('&lt;script&gt;')&&!out.includes('<script>')&&irCurrent()})()`));
check('stale question invalidates session',()=>run(`document.getElementById('irQuery').value='khác';!irCurrent()`));
check('no results disables export and AI',()=>run(`document.getElementById('irQuery').value='zzzxxyy';irFind();document.getElementById('irExport').disabled&&document.getElementById('irAI').disabled&&!irCurrent()`));
check('storage unchanged by queries',()=>run(`kbWrite([d1,d2,d3,d4]);const old=localStorage.getItem(kbKey);irSearch('DNS','both');old===localStorage.getItem(kbKey)`));
check('cache and registry',()=>run(`epRoute('ragHub')&&epRoutes.length===49`)&&fs.readFileSync(path.join(dir,'sw.js'),'utf8').includes('./intelligent-rag.js'));
check('QA 14 checks',()=>run(`epChecks().length===14&&epChecks().every(r=>r.ok)`));
(async()=>{
run(`irHub();document.getElementById('irQuery').value='DNS';document.getElementById('irScope').value='personal';document.getElementById('irMode').value='hybrid';irFind();localEngine={chat:{completions:{create:async()=>({choices:[{message:{content:'Nháp [S99]'}}]})}}};`);
await run('irAsk()');
check('mock Local AI invalid reference warning',()=>run(`document.getElementById('irAnswer').textContent.includes('mã tham chiếu không hợp lệ')&&document.getElementById('irAnswer').textContent.includes('ĐOẠN NGUỒN ĐÃ GỬI')&&!localBusy`));
run(`localEngine={chat:{completions:{create:async()=>{document.getElementById('irQuery').value='khác';return {choices:[{message:{content:'OLD-RESULT'}}]}}}}};`);
await run('irAsk()');
check('mock Local AI discards stale response',()=>run(`!document.getElementById('irAnswer').textContent.includes('OLD-RESULT')&&!localBusy`));
results.forEach((s,i)=>console.log(`${i+1}. PASS ${s}`));console.log('TOTAL',results.length);
})().catch(e=>{console.error(e);process.exitCode=1});
