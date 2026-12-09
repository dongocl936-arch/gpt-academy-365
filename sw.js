// Versioned app shell: install as a unit and wait until old clients close.
const prefix='ga365:'+self.registration.scope+':',cache=prefix+'5.0';
const assets=['./','./index.html','./lessons.js','./videos.js','./assessment.js','./certificate.js','./gamification.js','./tools.js','./personalized.js','./quality.js','./tutor.js','./practice.js','./simulation.js','./local-ai.js','./rag.js','./classroom.js','./teacher.js','./exam-studio.js','./platform.js','./stability.js','./smart-export.js','./analytics.js','./curriculum.js','./coding.js','./coding-worker.js','./olympic-data.js','./judge.js','./teaching-assistant.js','./agents.js','./slides-template.js','./ecosystem.js','./knowledge.js','./smart-learning.js','./qa.js','./cloud-config.js','./connected-classroom.js','./agent-builder.js','./education-platform.js','./judge-worker.js','./manifest.json','./icon-192.png','./icon-512.png'];
const urls=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||r.headers.has('range')||u.origin!==self.location.origin)return;
 if(r.mode==='navigate'&&(u.pathname===new URL(self.registration.scope).pathname||u.pathname===new URL('index.html',self.registration.scope).pathname)){e.respondWith(caches.open(cache).then(c=>c.match(new URL('index.html',self.registration.scope).href)).then(x=>x||fetch(r)));return;}
 if(urls.has(u.href))e.respondWith(caches.open(cache).then(c=>c.match(r)).then(x=>x||fetch(r)));
});
