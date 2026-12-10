// V10.0: fixed journey step identifiers within existing Workflow Center schema.
const uw96Routes=Object.freeze(dsJourneys.flatMap(j=>j.steps.map(([fn,parent,label],index)=>Object.freeze({key:`uw96_${j.id}_${index}`,id:j.id,index,fn,parent,label}))));
function uw96Route(key){return typeof key==='string'?uw96Routes.find(r=>r.key===key&&!!epRoute(r.parent)&&typeof globalThis[r.fn]==='function'):undefined;}
function uw96Keys(id){const j=dsFind(id);if(!j)throw Error('Lộ trình không hợp lệ.');const keys=uw96Routes.filter(r=>r.id===id).map(r=>r.key);if(keys.length!==j.steps.length||!keys.every(wfRoute))throw Error('Lộ trình chưa sẵn sàng.');return keys;}
function uw96Make(id,title='',goal=''){const j=dsFind(id);if(!j||typeof title!=='string'||typeof goal!=='string')throw Error('Thông tin không hợp lệ.');return wfMake(title.trim()||j.title,goal.trim()||j.desc,uw96Keys(id));}
function uw96IsGuided(p){return wfPlan(p)&&p.steps.some(s=>!!uw96Route(s.fn));}
function uw96Hub(id='learn'){
 const j=dsFind(id);if(!j)return false;ecoStop();wfCurrent=null;
 let a;try{a=wfRead();}catch{app.innerHTML='<article><h2>Không đọc được quy trình</h2><p>Hãy sao lưu và kiểm tra dữ liệu. Không tự sửa hoặc xóa.</p><button onclick="epData()">Quản lý dữ liệu</button></article>';return false;}
 const guided=a.filter(uw96IsGuided);
 app.innerHTML=`<article><small>GPT ACADEMY 365 · V10.0 · FULL FREE</small><h2>Quy trình giáo dục thống nhất</h2><p>7 lộ trình, 29 bước điều hướng. Lưu tiến độ trong Workflow Center. Không tự chạy công cụ, không chuyển bản nháp tự động và không tự đánh dấu hoàn thành. Lưu kết quả trước khi rời công cụ. Dùng dữ liệu mẫu, không nhập thông tin cá nhân.</p><label for="uw96Journey">Lộ trình<select id="uw96Journey" onchange="uw96Hub(this.value)">${dsJourneys.map(x=>`<option value="${x.id}"${x.id===id?' selected':''}>${exEsc(x.title)}</option>`).join('')}</select></label><h3>${exEsc(j.title)}</h3><ol>${uw96Keys(id).map(k=>`<li>${exEsc(wfLabel(k))}</li>`).join('')}</ol><label for="uw96Title">Tên kế hoạch (tùy chọn)<input id="uw96Title" maxlength="120"></label><label for="uw96Goal">Mục tiêu (tùy chọn)<textarea id="uw96Goal" maxlength="1000"></textarea></label><p>Chỉ tạo checklist mới, không thay đổi hồ sơ đã lưu. Các bước mới cần V10.0 trở lên khi khôi phục bản sao.</p><label><input id="uw96Approve" type="checkbox"> Tôi đã xem trước lộ trình và muốn lưu kế hoạch.</label><button onclick="uw96Create('${j.id}')" ${a.length>=30?'disabled':''}>Tạo kế hoạch theo lộ trình</button><button class="secondary" onclick="epOpen('wfHub')">Tất cả kế hoạch</button><p id="uw96Status" role="status"></p></article><article><h3>Quy trình đã lưu (${guided.length}) · tổng kế hoạch ${a.length}/30</h3>${guided.map(p=>{const s=wfStats(p);return `<div class="wf-row"><div><strong>${exEsc(p.title)}</strong><p>${s.done}/${s.total} bước · ${s.percent}%</p><progress value="${s.done}" max="${s.total}" aria-label="Tiến độ"></progress></div><button onclick="wfOpen('${p.id}')">Tiếp tục</button></div>`;}).join('')||'<p>Chưa có quy trình liên thông đã lưu.</p>'}<button class="secondary" onclick="epHub()">Về tổng quan</button></article>`;
 uiNavSync(null);uiFocusApp();return true;
}
function uw96Create(id){
 try{
  if(!dsFind(id)||!app.innerHTML.includes('id="uw96Journey"')||wfEl('uw96Journey')?.value!==id||!wfEl('uw96Approve')?.checked)throw Error('Cần chọn và xác nhận lộ trình.');
  const title=wfEl('uw96Title').value,goal=wfEl('uw96Goal').value,p=uw96Make(id,title,goal),before=wfRead();
  if(!wfValid([...before,p]))throw Error('Đã đạt giới hạn kế hoạch hoặc dữ liệu quá lớn.');
  if(!confirm('Tạo kế hoạch mới: '+p.title+'\n'+p.steps.map((s,i)=>(i+1)+'. '+wfLabel(s.fn)).join('\n')+'\n\nKhông chạy công cụ hoặc tự lưu sản phẩm.'))return false;
  if(!app.innerHTML.includes('id="uw96Journey"')||wfEl('uw96Journey')?.value!==id||!wfEl('uw96Approve')?.checked||wfEl('uw96Title').value!==title||wfEl('uw96Goal').value!==goal||JSON.stringify(before)!==JSON.stringify(wfRead()))throw Error('Dữ liệu hoặc xác nhận đã thay đổi. Mở lại lộ trình.');
  wfWrite([...before,p]);wfOpen(p.id);return true;
 }catch(e){const el=wfEl('uw96Status');if(el)el.textContent='Không tạo được kế hoạch. Kiểm tra xác nhận, giới hạn và dữ liệu hiện tại.';return false;}
}
