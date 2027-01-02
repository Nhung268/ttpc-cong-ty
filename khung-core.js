/* khung-core.js — dùng chung cho mọi trang con của web tổng (cs1/, cs2/, ...).
   Trang con nạp:  <script src="../supabase.js"></script><script src="../khung-core.js"></script>
   rồi:            KHUNG.ready('cs2').then(ME => { ... })
   - Dùng chung phiên đăng nhập với trang chủ (cùng tên miền, cùng storageKey).
   - Chưa đăng nhập -> chuyển về trang chủ, đăng nhập xong tự quay lại trang con.
   - ME = { ma_hs, ho_ten, chi_nhanh, bo_phan, vi_tri, is_admin, ten_dn,
            role,      // vai trò ở khu này: 'admin' | mã vai trò trong khung_area_role | 'sale' (chỉ có tên trong danh sách sale) | 'rieng' (chỉ có quyền tích riêng) | ''
            sale,      // true nếu có tên trong danh sách Sale sản xuất của khu này (cộng thêm mục bán hàng)
            tabs,      // mảng mã tab con được xem = mẫu vai trò (+ sale) ± chỉnh riêng khung_user_tab (Admin = null nghĩa là tất cả)
            muc,       // {tab: 'lam'|'xem'} (Admin = null: được làm tất cả)
            can(tab),  // được xem tab con này không
            canEdit(tab) } // được thêm/sửa/xóa ở tab này không (mức 'Được làm'); 'Chỉ xem' thì ẩn nút sửa. Máy chủ: khung_can_edit_tab(khu, tab)
   - Không vào được khu này (role rỗng) -> hiện thông báo, không gọi callback. */
(function(){
 const SB_URL='https://cpeidiipzmletxgnmfxl.supabase.co';
 const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNwZWlkaWlwem1sZXR4Z25tZnhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDQwNzcsImV4cCI6MjExMjMyMDA3N30.mOaG7sT4w-3PfhmsmB_fzMRnGBH6fLGTJFtCrX-mN88';
 const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{storageKey:'ttpc-khung-auth'}});
 const q=async p=>{const{data,error}=await p;if(error)throw new Error(error.message);return data};
 const home=()=>{const seg=location.pathname.replace(/\/[^/]*$/,'/').split('/').filter(Boolean);return'../?next='+encodeURIComponent((seg.pop()||'')+'/')};
 const block=(t,m)=>{document.body.innerHTML=`<div style="max-width:520px;margin:60px auto;font:16px system-ui;padding:20px;background:#fff;border:1px solid #ddd;border-radius:10px"><h2>${t}</h2><p>${m}</p><p><a href="../">Về trang chủ web tổng</a></p></div>`};
 async function ready(area){
  const{data:{session}}=await sb.auth.getSession();
  if(!session){location.href=home();return new Promise(()=>{})}
  const ma=await q(sb.rpc('khung_me'));
  if(!ma){block('Tài khoản chưa được cấp quyền','Tài khoản không gắn với nhân viên đang làm, hoặc đã bị khóa. Báo Admin kiểm tra.');return new Promise(()=>{})}
  const[p]=await q(sb.from('khung_staff').select('ma_hs,ho_ten,chi_nhanh,bo_phan,vi_tri,is_admin,ten_dn').eq('ma_hs',ma));
  const ar=await q(sb.from('khung_area_role').select('role').eq('ma_hs',ma).eq('area',area));
  const sale=(await q(sb.from('khung_sale').select('ma_hs').eq('ma_hs',ma).eq('area',area))).length>0;
  const raw=ar[0]?.role||'';
  const ut=await q(sb.from('khung_user_tab').select('tab,cho').eq('ma_hs',ma).eq('area',area)); // chỉnh quyền riêng từng người
  const role=p.is_admin?'admin':(raw||(sale?'sale':'')||(ut.some(x=>x.cho)?'rieng':''));
  if(!role){block('Không có quyền vào khu này','Báo Admin cấp vai trò cho chị/anh trong Quản trị › Tài khoản & vai trò.');return new Promise(()=>{})}
  let tabs=null,muc=null;
  if(role!=='admin'){ // mức từng tab: 'lam' (được làm) hoặc 'xem' (chỉ xem); không có = ẩn
   muc={};(await q(sb.rpc('khung_tabs_cua_toi',{p_area:area}))).forEach(x=>{if(x.tab&&x.muc)muc[x.tab]=x.muc});tabs=Object.keys(muc)}
  return Object.assign({},p,{role,sale,tabs,muc,can:t=>tabs===null||tabs.includes(t),canEdit:t=>muc===null||muc[t]==='lam'});
 }
 // Đăng nhập 1 lần cho Kho dao cụ nhúng trong khung: kho dao hỏi "vé" (ttpc-sso-req), web tổng trả access token của phiên đang đăng nhập.
 // Chỉ trả cho đúng trang kho dao; kho dao gửi vé về máy chủ kho dao (hàm sso-web-tong) để kiểm với web tổng rồi mới cấp phiên.
 window.addEventListener('message',async e=>{
  if(!/^https:\/\/([a-z0-9-]+\.)?kho-dao-ttpc-moi\.pages\.dev$/.test(e.origin)||!e.data||e.data.type!=='ttpc-sso-req'||!e.source)return;
  let token=null;try{const{data:{session}}=await sb.auth.getSession();token=session?session.access_token:null}catch(_){}
  e.source.postMessage({type:'ttpc-sso',token},e.origin);
 });
 async function logout(){await sb.auth.signOut();location.href='../'}
 async function log(viec){try{const ma=await q(sb.rpc('khung_me'));await sb.from('khung_log').insert({ma_hs:ma,viec})}catch(e){}}
 // Nút "Trang chủ" luôn hiện ở góc dưới trên điện thoại và khi chạy như app (không có nút quay lại của trình duyệt)
 function homeBtn(){
  if(document.getElementById('khung-home'))return;
  if(!document.getElementById('khung-home-css')){const st=document.createElement('style');st.id='khung-home-css';
  st.textContent='#khung-home{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;display:none;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;background:#1f6feb;color:#fff;font:600 15px system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.25)}#khung-home:active{opacity:.8}@media (max-width:900px){#khung-home{display:flex}}@media (display-mode:standalone){#khung-home{display:flex}}html.khung-app #khung-home{display:flex}@media print{#khung-home{display:none!important}}';
  document.head.append(st)}
  if(navigator.standalone)document.documentElement.classList.add('khung-app');
  const a=document.createElement('a');a.id='khung-home';a.href='../';a.setAttribute('aria-label','V\u1ec1 trang ch\u1ee7');
  a.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>Trang ch\u1ee7';
  document.body.append(a);
 }
 const start=()=>{homeBtn();new MutationObserver(()=>{if(!document.getElementById('khung-home'))homeBtn()}).observe(document.body,{childList:true})};
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
 window.KHUNG={sb,ready,logout,log,homeBtn};
})();
