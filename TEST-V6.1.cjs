const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=__dirname;const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');const mem=new Map();const els=new Map();const element=()=>({innerHTML:'',textContent:'',dataset:{},setAttribute(){},addEventListener(){}});const document={querySelector(k){if(!els.has(k))els.set(k,element());return els.get(k)},getElementById(k){return this.querySelector('#'+k)},querySelectorAll(){return []},documentElement:{dataset:{}}};
const context=vm.createContext({console,document,atob,localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false}),alert(){},confirm:()=>true,setTimeout,clearTimeout,setInterval,clearInterval,TextEncoder,TextDecoder,Blob,URL,crypto:require('crypto').webcrypto,Date,AbortSignal,fetch:async()=>{throw Error("unexpected network")}});
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g)){vm.runInContext(fs.readFileSync(path.join(dir,m[1]),'utf8'),context,{filename:m[1]});}
const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(inline,context,{filename:'index-inline.js'});

const run=s=>vm.runInContext(s,context);const results=[];function check(name,fn){assert(fn(),name);results.push(name)}
check('all 44 routes retained',()=>run('epRoutes.length===49&&epRoutes.every(r=>typeof globalThis[r.fn]==="function")'));
check('five role views',()=>run('Object.keys(uiRoles).length===5&&Object.keys(uiRoles).every(k=>uiRecommended[k].every(f=>epRoute(f)))'));
check('default state',()=>run('uiValidate(null).role==="all"&&uiValidate(null).favorites.length===0'));
check('invalid role rejected',()=>run(`uiValidate({role:'__proto__'}).role==='all'&&!uiSetRole('constructor')`));
check('invalid route and duplicate stripped',()=>run(`JSON.stringify(uiValidate({favorites:['eval','home','home',42],recent:['stats','stats','bogus']}))===JSON.stringify({role:'all',favorites:['home'],recent:['stats']})`));
check('favorite and recent limits',()=>run('uiValidate({favorites:epRoutes.map(r=>r.fn),recent:epRoutes.map(r=>r.fn)}).favorites.length===12&&uiValidate({recent:epRoutes.map(r=>r.fn)}).recent.length===6'));
check('role filters not authorization',()=>run(`uiMatches('','all','all').length===49&&uiMatches('','all','student').every(r=>uiRoles.student.groups.includes(r.id))&&epRoute('smHub')`));
check('manager can find school management',()=>run(`uiMatches('to chuyen mon','all','manager').some(r=>r.fn==='smHub')`));
check('Vietnamese search and group',()=>run(`uiMatches('lap trinh','coding','student').length>0&&uiMatches('python','coding','teacher').length===0`));
check('no arbitrary route via search',()=>run(`uiMatches('<script>').length===0`));
check('role save and reload',()=>run(`uiSetRole('teacher');uiRead().role==='teacher'`));
check('role renders actual dashboard',()=>run(`epHub();app.innerHTML.includes('Không gian giáo viên')&&app.innerHTML.includes('epCatalog')&&app.innerHTML.includes('PowerPoint Studio')`));
check('favorite added and persisted',()=>run(`uiFavorite('home');uiRead().favorites.includes('home')`));
check('favorite toggle removed',()=>run(`uiFavorite('home');!uiRead().favorites.includes('home')`));
check('invalid favorite no mutation',()=>run(`var beforeUi=JSON.stringify(uiState);uiFavorite('eval');JSON.stringify(uiState)===beforeUi`));
check('maximum favorite count',()=>run(`uiState.favorites=epRoutes.slice(0,12).map(r=>r.fn);uiFavorite(epRoutes[12].fn);uiState.favorites.length===12`));
check('recent ordering and unique',()=>run(`uiState.recent=[];uiRecord('home');uiRecord('stats');uiRecord('home');uiState.recent.join(',')==='home,stats'`));
check('recent limit and invalid route',()=>run(`epRoutes.slice(0,10).forEach(r=>uiRecord(r.fn));!uiRecord('eval')&&uiRead().recent.length===6`));
check('open actual route records recent',()=>run(`epOpen('stats');uiState.recent[0]==='stats'&&app.innerHTML.includes('Tiến độ học tập')`));
check('route rejects arbitrary function',()=>run(`var savedRecent=JSON.stringify(uiState.recent);epOpen('eval');JSON.stringify(uiState.recent)===savedRecent`));
check('tool button accessibility',()=>run(`uiToolCard(epRoute('home')).includes('aria-pressed=')&&uiToolCard(epRoute('home')).includes('aria-label=')`));
check('global search clears role filter',()=>run(`document.getElementById('uiGlobalQuery').value='Python';uiGlobalSearch({preventDefault(){}});uiState.role==='all'&&document.getElementById('epSearch').value==='Python'&&document.getElementById('epCatalog').innerHTML.includes('Coding Lab')`));
check('theme validated',()=>run(`setTheme('invalid');document.documentElement.dataset.theme==='light'`));
check('dark and light persisted',()=>run(`setTheme('dark');var darkOk=localStorage.getItem('academyTheme')==='dark';toggleTheme();darkOk&&localStorage.getItem('academyTheme')==='light'`));
check('preferences are separate from learning backup',()=>run(`!v3Keys.includes(uiKey)`));
check('clear preferences preserves scores',()=>run(`localStorage.setItem('academyScores','{"1":4}');uiClearPreferences();uiRead().favorites.length===0&&uiRead().recent.length===0&&localStorage.getItem('academyScores')==='{"1":4}'`));
check('all integrated QA pass',()=>run('epChecks().length===14&&epChecks().every(x=>x.ok)'));
check('semantic landmarks and skip link',()=>html.includes('class="ui-skip"')&&html.includes('<main class="ui-main">')&&html.includes('role="search"')&&html.includes('tabindex="-1"'));
check('responsive CSS, dark mode, reduced motion',()=>{let s=fs.readFileSync(path.join(dir,'professional-ui.css'),'utf8');return s.includes('@media(max-width:480px)')&&s.includes('[data-theme=dark]')&&s.includes('prefers-reduced-motion')});
check('PWA cache assets and version',()=>{let s=fs.readFileSync(path.join(dir,'sw.js'),'utf8');return s.includes("prefix+'10.2-brand'")&&s.includes('./professional-ui.js')&&s.includes('./professional-ui.css')&&JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).name.includes('V10.0')});
results.forEach((t,i)=>console.log(`${i+1}. PASS ${t}`));console.log('TOTAL '+results.length);
