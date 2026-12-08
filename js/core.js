const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
let view='home',cur={npsn:'',lembaga:'',rows:[],libur:{},abs:{},lain:{}};
const $=id=>document.getElementById(id);
const rp=n=>Number(n).toLocaleString('id-ID');
let LMB=[];
/* ===== NPSN Guard: data masking + sequential unlock (hanya tampilan layar; cetak/ekspor tetap penuh) ===== */
const NPS_LOCK_MS=20000;let NPU={},npsT={},npsFail=0,npsBlock=0,npsCtx=null,npsBuf='';
function npsM(n){n=String(n==null?'':n).trim();if(!n)return '-';const on=NPU[n]?' on':'';
 return '<span class="nps'+on+'" data-n="'+esc(n)+'"><span class="npm" role="button" tabindex="0" title="Klik untuk membuka NPSN" onclick="npsAsk(this.parentNode.dataset.n)" onkeydown="if(event.key===\'Enter\')npsAsk(this.parentNode.dataset.n)">'+'*'.repeat(n.length)+' 🔒</span><span class="npr">'+esc(n)+'</span><button type="button" class="npe" title="Sembunyikan NPSN" onclick="npsLock(this.parentNode.dataset.n)">🙈</button></span>'}
function npsRefresh(){document.querySelectorAll('.nps').forEach(e=>e.classList.toggle('on',!!NPU[e.dataset.n]))}
function npsAfter(){try{if(view==='bku')bkuRender()}catch(e){}}
function npsUnlock(n){NPU[n]=1;clearTimeout(npsT[n]);npsT[n]=setTimeout(()=>npsLock(n),NPS_LOCK_MS);npsRefresh();npsAfter()}
function npsLock(n){delete NPU[n];clearTimeout(npsT[n]);npsRefresh();npsAfter()}
function npsLockAll(){Object.keys(NPU).forEach(n=>{delete NPU[n];clearTimeout(npsT[n])});['npsn','bk_npsn'].forEach(npsHideIn);npsRefresh();npsAfter()}
function npsDlg(){let d=$('npd');if(d)return d;d=document.createElement('div');d.id='npd';
 d.innerHTML='<div class="nb"><h3>🔒 Buka NPSN</h3><p id="npdp"></p><div class="nbx" id="npbx"></div><div class="kp">'+[1,2,3,4,5,6,7,8,9].map(k=>'<button type="button" onclick="npsKey(\''+k+'\')">'+k+'</button>').join('')+'<button type="button" onclick="npsKey(\'C\')">⌫</button><button type="button" onclick="npsKey(\'0\')">0</button><button type="button" onclick="npsClose()">✕</button></div></div>';
 d.addEventListener('click',e=>{if(e.target===d)npsClose()});document.body.appendChild(d);return d}
function npsAsk(n,ok){n=String(n||'').trim();if(!n)return;
 if(!/^\d+$/.test(n)){if(ok)ok();else npsUnlock(n);return}
 if(Date.now()<npsBlock)return toast('Terlalu banyak percobaan salah. Coba lagi dalam '+Math.ceil((npsBlock-Date.now())/1000)+' detik');
 npsCtx={n:n,ok:ok||null};npsBuf='';const d=npsDlg();$('npdp').textContent='Masukkan '+n.length+' digit NPSN secara berurutan, dari digit ke-1 sampai ke-'+n.length+'.';npsPaint();d.style.display='flex'}
function npsPaint(cls){const L=npsCtx?npsCtx.n.length:8,b=$('npbx');b.className='nbx'+(cls?' '+cls:'');
 b.innerHTML=Array.from({length:L},(_,i)=>'<i class="'+(i<npsBuf.length?'f':i===npsBuf.length?'c':'')+'">'+(i<npsBuf.length?'●':'')+'</i>').join('')}
function npsKey(k){if(!npsCtx||$('npbx').classList.contains('bad')||$('npbx').classList.contains('ok'))return;
 if(k==='C'){npsBuf=npsBuf.slice(0,-1);return npsPaint()}
 if(!/^\d$/.test(k)||npsBuf.length>=npsCtx.n.length)return;npsBuf+=k;npsPaint();
 if(npsBuf.length===npsCtx.n.length){const c=npsCtx;
  if(npsBuf===c.n){npsFail=0;npsPaint('ok');setTimeout(()=>{npsClose();if(c.ok)c.ok();else npsUnlock(c.n)},200)}
  else{npsFail++;npsPaint('bad');
   if(npsFail>=5){npsFail=0;npsBlock=Date.now()+30000;setTimeout(()=>{npsClose();toast('5 kali salah — verifikasi NPSN dikunci 30 detik')},600)}
   else setTimeout(()=>{npsBuf='';npsPaint()},650)}}}
function npsClose(){npsCtx=null;npsBuf='';const d=$('npd');if(d)d.style.display='none'}
document.addEventListener('keydown',e=>{const d=$('npd');if(!d||d.style.display!=='flex'||!npsCtx)return;
 if(/^\d$/.test(e.key)){e.preventDefault();npsKey(e.key)}else if(e.key==='Backspace'){e.preventDefault();npsKey('C')}else if(e.key==='Escape'){e.preventDefault();npsClose()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)npsLockAll()});
/* Input NPSN: tersembunyi (type=password); ikon mata butuh verifikasi, otomatis tersembunyi lagi */
function npsEye(id){const el=$(id);if(!el)return;if(el.type==='text')return npsHideIn(id);
 const v=(el.value||'').trim();if(!/^\d{6,10}$/.test(v))return toast('Isi NPSN terlebih dahulu');
 npsAsk(v,()=>npsShowIn(id))}
function npsShowIn(id){const el=$(id);if(!el)return;el.type='text';clearTimeout(npsT['in_'+id]);npsT['in_'+id]=setTimeout(()=>npsHideIn(id),NPS_LOCK_MS)}
function npsHideIn(id){const el=$(id);if(!el)return;clearTimeout(npsT['in_'+id]);el.type='password'}
/* Pilih lembaga lewat nama (tanpa menampilkan NPSN) */
function nsekPick(){const v=($('nsek').value||'').trim().toUpperCase(),typed=($('npsn').value||'').trim(),hit=LMB.find(l=>String(l.nama||'').trim().toUpperCase()===v);
 if(hit&&hit.npsn&&(!typed||typed===hit.npsn)){$('nsek').value=v;$('npsn').value=hit.npsn;load();return}setSek()}
function bkuPickNama(){const f=$('bk_nama');if(f.readOnly)return;const v=(f.value||'').trim().toUpperCase(),k=Object.keys(BKU_DB).find(x=>String(BKU_DB[x].nama||'').trim().toUpperCase()===v);
 if(k&&!$('bk_npsn').value.trim()){$('bk_npsn').value=k;bkuCari()}}

/* Server data: Google Apps Script. Dipakai saat halaman dibuka dari GitHub Pages / file biasa (di dalam Apps Script tetap memakai google.script.run). */
const API_URL='https://script.google.com/macros/s/AKfycbyI5N5uN13SWGtWdsvuqRVtfJojmsgAhVpJpDd4uSRzoE_iy5ZQqdbN7t0UTHxEAaA6pQ/exec';
const REMOTE=['getSummary','getLembaga','getAbsen','saveLembaga','saveSet','saveAbsen','importRows','backupData','restoreData'];
/* Kode akses: diminta sekali per sesi (disimpan di sessionStorage), dicocokkan di server (properti KODE_AKSES). */
const AK='bosp_key';let akP=null;
const akGet=()=>{try{return sessionStorage.getItem(AK)||localStorage.getItem(AK)||''}catch(e){return ''}},akSet=k=>{try{sessionStorage.setItem(AK,k);localStorage.setItem(AK,k)}catch(e){}};
function akAsk(){if(!akP)akP=new Promise(r=>setTimeout(()=>{const k=prompt('Masukkan Kode Akses aplikasi:');akP=null;r(k==null?null:k.trim())},0));return akP}
function remoteCall(fn,a,t){t=t||0;const used=akGet();
 return fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:fn,args:a,key:used}),redirect:'follow'})
 .then(r=>{if(!r.ok)throw new Error('Server '+r.status);return r.json()})
 .then(j=>{if(j.ok)return j.result;
  if(j.code==='AUTH'){
   if(t){akSet('');throw new Error('Kode akses salah — coba lagi, atau kosongkan KODE_AKSES di Script Properties Apps Script jika tidak ingin memakai kode')}
   if(akGet()&&akGet()!==used)return remoteCall(fn,a,1);
   return akAsk().then(k=>{if(!k)throw new Error('Kode akses diperlukan. Jika tidak ingin memakai kode, kosongkan KODE_AKSES di Script Properties Apps Script');akSet(k);return remoteCall(fn,a,1)})}
  throw new Error(j.error||'Permintaan gagal')})}
let busy=0;
/* Server hanya dibaca (getSummary/getLembaga/getAbsen/getBku). Semua perubahan data disimpan di browser perangkat ini. */
const g0=(fn,...a)=>new Promise((ok,er)=>{busy++;$('ld').style.display='block';const done=()=>{if(--busy<=0)$('ld').style.display='none'};
 if(API_URL&&fn.indexOf('get')===0){remoteCall(fn,a).then(v=>{done();ok(v)}).catch(e=>{done();toast('Error: '+(e.message||e));er(e)});return}
 try{const v=locCall(fn,a);done();ok(v)}catch(e){done();toast(e.message||String(e));er(e)}});
/* ===== Cache lokal + antrean simpan (UI instan, simpan ke server di latar belakang) ===== */
const CK='bosp_cache_v2';let CC={lem:{},abs:{},sum:{}};try{CC=Object.assign({lem:{},abs:{},sum:{}},JSON.parse(localStorage.getItem(CK)||'{}'))}catch(e){}
const ccSave=()=>{clearTimeout(ccSave.t);ccSave.t=setTimeout(()=>{try{localStorage.setItem(CK,JSON.stringify(CC))}catch(e){}},400)};
const cl=o=>JSON.parse(JSON.stringify(o==null?null:o));
const Q=new Map();let qT=null,qP=Promise.resolve(),qN=0;
function qAdd(key,fn,args){Q.delete(key);Q.set(key,{fn:fn,args:args});$('ld').style.display='block';clearTimeout(qT);qT=setTimeout(qFlush,300)}
function qFlush(){clearTimeout(qT);if(Q.size){const it=[...Q.values()];Q.clear();qN++;qP=qP.then(()=>it.reduce((p,x)=>p.then(()=>g0(x.fn,...x.args)).catch(()=>{}),Promise.resolve())).then(()=>{qN--})}return qP}
const qIdle=()=>!Q.size&&!qN;
addEventListener('beforeunload',e=>{if(!qIdle()){qFlush();e.preventDefault();e.returnValue=''}});
const rowsN=l=>(l||[]).map(x=>({nama:String(x.nama||'').trim(),jabatan:String(x.jabatan||'').trim()||'Guru',satuan:Number(x.satuan)||0,bank:String(x.bank||'').trim(),norek:String(x.norek||'').trim()}));
/* ===== Data lokal perangkat (menimpa data server, tidak pernah dikirim ke spreadsheet) ===== */
const LK='bosp_local_v2';let LO={data:{},set:{},abs:{}};try{LO=Object.assign({data:{},set:{},abs:{}},JSON.parse(localStorage.getItem(LK)||'{}'))}catch(e){}
const loSave=()=>{try{localStorage.setItem(LK,JSON.stringify(LO))}catch(e){toast('Penyimpanan browser penuh / tidak tersedia')}};
const lTot=r=>(r||[]).reduce((t,x)=>t+(+x.satuan||0),0);
const srvC=(fn,a,C,k)=>{const emp=v=>fn==='getLembaga'&&!((v&&v.rows)||[]).length;const f=()=>g0(fn,...a).then(r=>{if(emp(r)){delete C[k]}else{C[k]=cl(r)}ccSave();return r});if(fn==='getLembaga'){return f().catch(e=>{if(C[k]&&!emp(C[k]))return cl(C[k]);throw e})}if(C[k]&&!emp(C[k])){const old=JSON.stringify(C[k]);f().then(r=>{if(fn==='getSummary'&&JSON.stringify(r)!==old)summary()}).catch(()=>{});return Promise.resolve(cl(C[k]))}return f()};
const lemMerge=(n,s)=>{s=cl(s)||{rows:[],lembaga:'',set:{}};const o=LO.data[n],r={rows:s.rows||[],lembaga:s.lembaga||'',set:Object.assign({},s.set||{},LO.set[n]||{})};
 if(o){if(o.del){r.rows=[];r.lembaga=''}else{r.rows=cl(o.rows);r.lembaga=o.lembaga||r.lembaga}}return r};
/* ===== Jalur cadangan pencarian NPSN: ambil seluruh data sheet sekali (backupData) lalu cocokkan di sisi aplikasi.
   Tidak bergantung pada versi Code.gs yang aktif & toleran format NPSN (spasi, .0, nol di depan). ===== */
let ALLP=null,ALLT=0;
const npk=v=>String(v==null?'':v).replace(/[\s\u00a0'`]/g,'').replace(/\.0+$/,'').replace(/^0+(?=\d)/,'');
const allRows=()=>{if(ALLP&&Date.now()-ALLT<300000)return ALLP;ALLT=Date.now();
 ALLP=remoteCall('backupData',[]).then(t=>{const o=typeof t==='string'?JSON.parse(t):t,m={};
  ((o&&o.data)||[]).forEach(x=>{const k=npk(x.npsn);if(!k)return;const e=m[k]=m[k]||{lembaga:'',kepsek:'',bend:'',rows:[]};
   if(!e.lembaga&&x.lembaga)e.lembaga=String(x.lembaga);if(!e.kepsek&&x.kepala)e.kepsek=String(x.kepala);if(!e.bend&&x.bend)e.bend=String(x.bend);
   e.rows.push({nama:String(x.nama||''),jabatan:String(x.jabatan||'Guru'),satuan:+x.satuan||0,bank:String(x.bank||''),norek:String(x.norek||'')})});
  return m}).catch(e=>{ALLP=null;throw e});return ALLP};
const lemFb=n=>{const k=npk(n);if(!k)return Promise.resolve(null);
 return allRows().then(m=>{const e=m[k];if(e)return{rows:e.rows,lembaga:e.lembaga,set:{kepsek:e.kepsek,bend:e.bend}};
  return srvC('getSummary',[],CC.sum,'s').then(s=>{const l=((s&&s.lembaga)||[]).find(l=>npk(l.npsn)===k);return l?{rows:[],lembaga:l.nama||'',set:{}}:null})}).catch(()=>null)};
/* Diagnosa: ketik diagNpsn('60724878') di Console untuk melihat jawaban server & penyebab NPSN tidak ditemukan */
window.diagNpsn=async function(n){n=String(n||($('npsn')&&$('npsn').value)||'').replace(/[\s\u00a0'`]/g,'');const o={npsn:n,kunci:npk(n)};
 try{const r=await remoteCall('getLembaga',[n]);o.server_getLembaga={guru:(r.rows||[]).length,lembaga:r.lembaga,set:r.set}}catch(e){o.server_getLembaga='GAGAL: '+(e.message||e)}
 try{const s=await remoteCall('getSummary',[]);o.server_jumlah_npsn=(s.lembaga||[]).length;o.di_ringkasan=(s.lembaga||[]).filter(l=>npk(l.npsn)===npk(n))}catch(e){o.server_getSummary='GAGAL: '+(e.message||e)}
 try{const m=await allRows();o.cadangan_backupData=m[npk(n)]?{guru:m[npk(n)].rows.length,lembaga:m[npk(n)].lembaga}:'tidak ada';o.cadangan_total_npsn=Object.keys(m).length}catch(e){o.cadangan_backupData='GAGAL: '+(e.message||e)}
 o.lokal_dihapus=!!(LO.data[n]&&LO.data[n].del);o.lokal_data=LO.data[n]?{guru:(LO.data[n].rows||[]).length}:'tidak ada';
 console.log(JSON.stringify(o,null,1));return o};
const g=(fn,...a)=>{
 if(!API_URL||REMOTE.indexOf(fn)<0)return g0(fn,...a);
 const n=String(a[0]==null?'':a[0]).trim(),T=v=>String(v==null?'':v).trim();
 if(fn==='getSummary')return srvC('getSummary',[],CC.sum,'s').catch(()=>({lembaga:[]})).then(s=>{
  const L=[];(s.lembaga||[]).forEach(l=>{const o=LO.data[l.npsn];if(o&&o.del)return;L.push(o?{npsn:l.npsn,nama:o.lembaga||l.nama,orang:o.rows.length,total:lTot(o.rows)}:l)});
  Object.keys(LO.data).forEach(z=>{const o=LO.data[z];if(o.del||L.some(l=>l.npsn===z))return;L.push({npsn:z,nama:o.lembaga,orang:o.rows.length,total:lTot(o.rows)})});
  const p=L.reduce((t,l)=>t+l.orang,0);return{spj:L.length,absen:p,kwitansi:p,lembaga:L}});
 if(fn==='getLembaga')return srvC('getLembaga',a,CC.lem,n).then(s=>{window.__lemErr='';return s},e=>{window.__lemErr=(e&&e.message)||String(e);return null}).then(s=>(s&&(s.rows||[]).length)?s:lemFb(n).then(f=>{if(f&&(f.rows.length||f.lembaga)){window.__lemErr='';if(f.rows.length){CC.lem[n]=cl(f);ccSave()}return f}return s})).then(s=>lemMerge(n,s));
 if(fn==='getAbsen'){const k=n+'|'+a[1];if(LO.abs[k])return Promise.resolve(cl(LO.abs[k]));return srvC('getAbsen',a,CC.abs,k).catch(()=>({}))}
 if(fn==='saveLembaga'){const l=rowsN(a[2]);LO.data[n]=l.length?{lembaga:T(a[1]),rows:l}:{lembaga:'',rows:[],del:true};loSave();return Promise.resolve(true)}
 if(fn==='saveSet'){LO.set[n]=cl(a[1])||{};loSave();return Promise.resolve(true)}
 if(fn==='saveAbsen'){LO.abs[n+'|'+a[1]]=cl(a[2])||{};loSave();return Promise.resolve(true)}
 if(fn==='importRows'){const by={};(a[0]||[]).forEach(x=>{const z=T(x.npsn);(by[z]=by[z]||[]).push(x)});const M=a[1]||{},zs=Object.keys(by);
  return Promise.all(zs.map(z=>g('getLembaga',z))).then(rs=>{zs.forEach((z,i)=>{const old={};(rs[i].rows||[]).forEach(r=>{old[T(r.nama).toUpperCase()]=r});
   const rows=rowsN(by[z].map(x=>{const o=old[T(x.nama).toUpperCase()]||{};return{nama:x.nama,jabatan:x.jabatan||o.jabatan,satuan:Number(x.satuan)||o.satuan||0,bank:x.bank||o.bank,norek:x.norek||o.norek}}));
   LO.data[z]={lembaga:by[z][0].lembaga||rs[i].lembaga||'',rows:rows};
   const m=M[z]||{},st=Object.assign({},LO.set[z]||{});if(m.kepsek)st.kepsek=m.kepsek;if(m.bend)st.bend=m.bend;LO.set[z]=st});loSave();return zs.length})}
 if(fn==='backupData'){const b=new Blob([JSON.stringify({app:'bosp-local-v2',tgl:new Date().toISOString(),lo:LO,bku:bkuLO})],{type:'application/json'}),u=URL.createObjectURL(b),e=document.createElement('a');
  e.href=u;e.download='BACKUP_BOSP_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(e);e.click();e.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);return Promise.resolve('')}
 if(fn==='restoreData')return new Promise((ok,er)=>{try{const all=JSON.parse(a[0]);let c=0;
  if(all&&all.app==='bosp-local-v2'){LO=Object.assign({data:{},set:{},abs:{}},all.lo||{});bkuLO=all.bku||{};c=Object.keys(LO.data).length}
  else if(all&&Array.isArray(all.data)){LO={data:{},set:{},abs:{}};all.data.forEach(x=>{const z=T(x.npsn),d=LO.data[z]=LO.data[z]||{lembaga:T(x.lembaga),rows:[]};d.rows.push(rowsN([x])[0]);
    const st=LO.set[z]=LO.set[z]||{};if(x.kepala&&!st.kepsek)st.kepsek=x.kepala;if(x.bend&&!st.bend)st.bend=x.bend});
   Object.keys(all.set||{}).forEach(k=>{try{const z=k.replace(/^SET_/,'');LO.set[z]=Object.assign(LO.set[z]||{},JSON.parse(all.set[k]))}catch(e){}});c=all.data.length}
  else throw new Error('Format file backup tidak dikenali');
  loSave();bkuLoc();if(bkuInited){bkuMerge();bkuRender()}ok(c)}catch(e){toast('Gagal memulihkan: '+e.message);er(e)}});
 return g0(fn,...a)};

/* Cadangan bila halaman dibuka di luar Google Apps Script (file .html biasa): data disimpan di browser perangkat ini */
function locCall(fn,a){const K='spj_local_db_v1';let D=null;try{D=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
 D=D||{};D.data=D.data||{};D.set=D.set||{};D.abs=D.abs||{};
 const sv=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch(e){throw new Error('Penyimpanan browser penuh / tidak tersedia')}},T=v=>String(v==null?'':v).trim();
 const mk=(n,lb,x)=>({npsn:n,lembaga:lb,kepala:'',bend:'',nama:T(x.nama),jabatan:T(x.jabatan)||'Guru',satuan:Number(x.satuan)||0,bank:T(x.bank),norek:T(x.norek)});
 switch(fn){
 case 'getSummary':{const ks=Object.keys(D.data),n=ks.reduce((s,k)=>s+D.data[k].rows.length,0);return{spj:ks.length,absen:n,kwitansi:n,lembaga:ks.map(k=>({npsn:k,nama:D.data[k].lembaga||'',orang:D.data[k].rows.length,total:D.data[k].rows.reduce((s,r)=>s+(+r.satuan||0),0)}))}}
 case 'getLembaga':{const n=T(a[0]),d=D.data[n];return{rows:d?d.rows:[],lembaga:d?d.lembaga:'',set:Object.assign({},D.set[n]||{})}}
 case 'saveLembaga':{const n=T(a[0]),l=a[2]||[];if(!l.length)delete D.data[n];else D.data[n]={lembaga:T(a[1]),rows:l.map(x=>mk(n,T(a[1]),x))};sv();return true}
 case 'saveSet':D.set[T(a[0])]=a[1]||{};sv();return true;
 case 'getAbsen':return D.abs[T(a[0])+'|'+a[1]]||{};
 case 'saveAbsen':D.abs[T(a[0])+'|'+a[1]]=a[2]||{};sv();return true;
 case 'importRows':{const L=a[0]||[],M=a[1]||{},by={};L.forEach(x=>{(by[T(x.npsn)]=by[T(x.npsn)]||[]).push(x)});
  Object.keys(by).forEach(n=>{const old={};((D.data[n]||{}).rows||[]).forEach(r=>{old[r.nama.toUpperCase()]=r});
   const lb=by[n][0].lembaga||(D.data[n]||{}).lembaga||'';
   D.data[n]={lembaga:lb,rows:by[n].map(x=>{const o=old[T(x.nama).toUpperCase()]||{};return mk(n,lb,{nama:x.nama,jabatan:x.jabatan||o.jabatan,satuan:Number(x.satuan)||o.satuan||0,bank:x.bank||o.bank,norek:x.norek||o.norek})})};
   const m=M[n]||{},c=D.set[n]||{};if(m.kepsek)c.kepsek=m.kepsek;if(m.bend)c.bend=m.bend;D.set[n]=c});sv();return Object.keys(by).length}
 default:throw new Error('Fitur ini hanya tersedia pada versi Google Apps Script')}}
function ask(msg,yes){return new Promise(r=>{$('dlgm').innerHTML=msg;$('dlgb').innerHTML=(yes?'<button class="btn r" id="dn">Batal</button>':'')+'<button class="btn" id="dy">'+(yes?'Ya, Lanjut':'OK')+'</button>';$('dlg').style.display='flex';
 $('dy').onclick=()=>{$('dlg').style.display='none';r(true)};if(yes)$('dn').onclick=()=>{$('dlg').style.display='none';r(false)}})}
function bantuan(){ask('<b>Bantuan</b><br>1. Klik <b>Template Excel</b>, isi kolom: npsn, nama_sekolah, nama_kepala, nama_bendahara, nama_guru, jabatan, honor, bank, rekening (honor, bank, rekening boleh kosong untuk absen).<br>2. Klik <b>Upload Excel</b> dan pilih file .xlsx. Kepala Sekolah &amp; Bendahara terisi otomatis.<br>3. Ketik NPSN (8 digit) — data otomatis dimuat.<br>4. Pilih menu SPJ, Absen, atau Kwitansi.<br>5. Menu <b>Honorarium Kegiatan</b>: klik ＋ Tambah Data Honor, isi JTM, kehadiran, tunjangan &amp; koreksi soal, atur tarif, lalu Export Excel atau Cetak (F4).<br>6. Isi Kepala Sekolah &amp; Bendahara, lalu <b>Cetak</b>.<br>7. Menu <b>Cek Pengerjaan BKU</b>: pilih periode &amp; NPSN, isi saldo, lihat hasil selisih, lalu <b>Simpan</b>. Klik label OK/CEK pada tabel untuk menghapus status bulan tersebut.<br>8. Menu <b>Persiapan SP3B</b>: klik <b>Import File PDF</b> (BKU Tahunan), klik <b>▾ TANGGAL</b> (filter seperti Excel: tahun › bulan › tanggal, bisa centang beberapa tanggal), lalu centang kode rekening (boleh lebih dari satu) — total penerimaan &amp; pengeluaran per kode terhitung otomatis.<br>9. Menu <b>Import RKAS Triwulan</b>: klik <b>Import File PDF</b> (Kertas Kerja RKAS per Triwulan dari ARKAS), pilih <b>Triwulan 1-4</b> atau Semua, centang uraian belanja/kegiatan yang diinginkan, lalu <b>Export Excel (F4)</b> — Harga, Jumlah, subtotal kegiatan, dan total sudah berumus.<br>10. Menu <b>Cetak SI</b>: setelah RKAS diimpor, SI Non Tunai, SI Tunai &amp; SI Pajak tersusun otomatis per triwulan. Lengkapi data sekolah/kop/pejabat, atur klasifikasi belanja &amp; pajak, edit tabel langsung bila perlu, lalu <b>Cetak</b> (kertas F4) atau <b>Export Excel</b>. Barang dengan kode rekening yang sama (mis. 5.2.05.01.01.0024 = Bahan Habis Pakai) digabung otomatis; gunakan menu <b>Edit Data SI</b> bila perlu koreksi.<br>11. Menu <b>Cetak Adm. BOSP</b>: pilih <b>Cetak SPTJM RKAS</b> atau <b>Cetak Surat Permohonan Pengesahan</b>, pilih jenis <b>RKAS BOSP Reguler</b> atau <b>Reguler Perubahan</b>, lengkapi nomor, tanggal &amp; penandatangan. Pagu dan rincian 7 standar terisi otomatis dari RKAS yang sudah diimpor di menu Import RKAS Triwulan.<br>12. <b>Kop surat SP3B</b>: di menu Persiapan SP3B buka panel <b>Kop Surat Sekolah</b>, pilih <b>Negeri</b> (isi 6 baris kop: instansi, dinas, nama sekolah, kecamatan, alamat &amp; kontak, email) atau <b>Swasta</b> (unggah gambar kop). Kop dipakai pada SPTJM, Realisasi &amp; Buku Kas.<br>13. <b>Dasar SP3B</b>: pilih <b>Per triwulan</b> (format Dinas, bawaan) atau <b>Kumulatif</b>; isi <b>SiLPA Kuncian</b> bila ada. Pastikan pesan hijau "saldo akhir sama dengan saldo BKU" muncul sebelum mencetak. Untuk Triwulan 1–4 dan pergantian tahun, buat Backup dulu lalu impor BKU &amp; RKAS tahun baru.<br>14. <b>Backup Data</b>: simpan cadangan berkala; tombol <b>Uji Akurasi</b> menguji rumus SP3B dengan data contoh TK &amp; SD tanpa mengubah data Anda.')}
function keluar(){ask('Keluar dari aplikasi?',1).then(y=>{if(y)location.reload()})}
function toast(t){const m=$('msg');m.textContent=t;m.style.display='block';setTimeout(()=>m.style.display='none',3500)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

BLN.forEach((b,i)=>$('bln').add(new Option(b,i)));
$('bln').value=new Date().getMonth();$('thn').value=new Date().getFullYear();$('kota').value='Bekasi';
const TB_SRC=ASSET('assets/operator-banner.webp');
const TB_HTML='<img class="tbg" src="'+TB_SRC+'" alt=""><div class="tbd"></div><div class="tbt"></div><img class="tbp" src="https://iili.io/oCm42wu.md.png" alt="Operator Sekolah" onerror="this.remove()">';
document.querySelectorAll('[data-tb]').forEach(e=>{e.innerHTML=TB_HTML});
const TBC=document.createElement('canvas').getContext('2d');
const tbW=(t,w)=>{TBC.font=w+' 100px Poppins,Arial,sans-serif';return TBC.measureText(t).width||1};
function tbSize(w,sample,txt,tgt,max,Wc){return Math.min(100*tgt*Wc/tbW(sample,w),100*max*Wc/tbW(txt,w))}
function tick(){const d=new Date(),p=n=>String(n).padStart(2,'0');
 const w=new Date(d.toLocaleString('en-US',{timeZone:'Asia/Jakarta'}));
 const t=HARI[w.getDay()]+', '+p(w.getDate())+' '+BLN[w.getMonth()]+' '+w.getFullYear(),j=p(w.getHours())+':'+p(w.getMinutes())+':'+p(w.getSeconds())+' WIB';
 document.querySelectorAll('.tbw').forEach(c=>{const Wc=c.clientWidth;if(!Wc)return;const a=c.querySelector('.tbd'),b=c.querySelector('.tbt');
  if(a){a.textContent=t;a.style.fontSize=tbSize(600,'Rabu, 02 Desember 2026',t,.2956,.3039,Wc)+'px'}
  if(b){b.textContent=j;b.style.fontSize=tbSize(700,'10:35:01 WIB',j,.197,.218,Wc)+'px'}});
 const m=$('mclk');if(m)m.textContent=t+' • '+j}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>tick());
setInterval(tick,1000);tick();
function fit(){$('stage').style.setProperty('--w',$('stage').clientWidth+'px')}addEventListener('resize',fit);
function cetak(){if(!cur.rows.length){toast('Muat data lembaga terlebih dahulu');go('spj');return}go('spj');setTimeout(()=>window.print(),400)}
const HS=[[15,232,267,75,"go('home')"],[327,498,335,390,"go('spj')"],[683,498,322,390,"go('absen')"],[1027,498,330,390,"go('kw')"]];
$('hsl').innerHTML=HS.map(h=>`<div class="hs" style="left:${h[0]/17.48}%;top:${h[1]/9}%;width:${h[2]/17.48}%;height:${h[3]/9}%" onclick="${h[4].replace(/"/g,'&quot;')}"></div>`).join('');
const VT={spj:['📄','SPJ Tanda Terima Honor','Hitung otomatis, cek kelengkapan data, lalu cetak tanda terima honorarium'],absen:['📋','Absen Kehadiran Honor','Klik sel untuk mengisi kehadiran — rekap & persentase terhitung otomatis'],bku:['📊','Cek Pengerjaan BKU','Pendampingan sinkronisasi saldo BKU dengan rekening koran'],sp3b:['🧮','Persiapan SP3B','Import BKU (PDF), filter tanggal & kode rekening'],rkas:['📑','Import RKAS Triwulan','Import PDF RKAS, pilih triwulan & uraian belanja, export Excel F4'],si:['🏦','Cetak SI','SI Non Tunai, Tunai & Pajak otomatis dari RKAS'],lain:['💼','Honorarium Kegiatan','Honorarium guru & staff: JTM, kehadiran, tunjangan & koreksi soal — format Excel F4 berumus'],kw:['🧾','Kwitansi Pembayaran Honor','Kwitansi lengkap dengan terbilang, nomor, dan materai otomatis']};
function pgSet(v){$('pg').textContent=v==='si'?'@page{size:215mm 330mm;margin:10mm 12mm}':v==='rkas'?'@page{size:330mm 215mm;margin:10mm}':v==='lain'?'@page{size:330mm 215mm;margin:8mm 10mm}':'@page{size:A4 '+(v==='kw'?'portrait':'landscape')+';margin:10mm}'}
function go(v){view=v;if(VT[v]){$('vi').textContent=VT[v][0];$('vh').textContent=VT[v][1];$('vp').textContent=VT[v][2];const w=$('v-work');w.classList.remove('fade');void w.offsetWidth;w.classList.add('fade')}scrollTo(0,0);pgSet(v);document.body.classList.toggle('home',v==='home');document.querySelectorAll('.nav[data-v]').forEach(n=>n.classList.toggle('on',n.dataset.v===v));
 $('v-home').classList.toggle('hide',v!=='home');$('v-work').classList.toggle('hide',v==='home'||v==='bku'||v==='sp3b'||v==='rkas'||v==='si');$('v-si').classList.toggle('hide',v!=='si');document.body.classList.toggle('siview',v==='si');$('v-rkas').classList.toggle('hide',v!=='rkas');document.body.classList.toggle('rkasview',v==='rkas');$('v-bku').classList.toggle('hide',v!=='bku');$('v-sp3b').classList.toggle('hide',v!=='sp3b');document.body.classList.toggle('bkuview',v==='bku');document.body.classList.toggle('sp3bview',v==='sp3b');if(v==='bku'){const b=$('v-bku');b.classList.remove('fade');void b.offsetWidth;b.classList.add('fade')}
 $('set').classList.toggle('hide',v==='bku');document.querySelectorAll('.lx').forEach(e=>e.classList.toggle('hide',v!=='lain'));if(v==='home'){summary();fit()}else if(v==='bku')bkuInit();else if(v==='sp3b')spInit();else if(v==='rkas')rkInit();else if(v==='si')siInit();else if(v==='lain'&&cur.npsn)loadAbs().then(draw,draw);else draw();}
function summary(){g('getSummary').then(s=>{[s.spj,s.absen,s.kwitansi].forEach((v,i)=>{const id='s'+(i+1);$(id).textContent=v;document.querySelectorAll('.'+id).forEach(e=>e.textContent=v)});LMB=(s.lembaga||[]).filter(l=>l&&l.nama);$('dl').innerHTML=LMB.map(l=>`<option value="${esc(l.nama)}"></option>`).join('')})}
summary();document.body.classList.add('home');fit();

    const BKU_DB = {
        "20219135": { "nama": "SD NEGERI BABELAN KOTA 01", "kec": "Babelan" },
        "20219136": { "nama": "SD NEGERI BABELAN KOTA 02", "kec": "Babelan" },
        "20219130": { "nama": "SD NEGERI BABELAN KOTA 03", "kec": "Babelan" },
        "20219129": { "nama": "SD NEGERI BABELAN KOTA 04", "kec": "Babelan" },
        "20219128": { "nama": "SD NEGERI BABELAN KOTA 05", "kec": "Babelan" },
        "20219127": { "nama": "SD NEGERI BABELAN KOTA 06", "kec": "Babelan" },
        "20219126": { "nama": "SD NEGERI BABELAN KOTA 07", "kec": "Babelan" },
        "20219125": { "nama": "SD NEGERI BABELAN KOTA 08", "kec": "Babelan" },
        "20219124": { "nama": "SD NEGERI BABELAN KOTA 09", "kec": "Babelan" },
        "20219122": { "nama": "SD NEGERI BAHAGIA 01", "kec": "Babelan" },
        "20219103": { "nama": "SD NEGERI BAHAGIA 02", "kec": "Babelan" },
        "20219086": { "nama": "SD NEGERI BAHAGIA 03", "kec": "Babelan" },
        "20219085": { "nama": "SD NEGERI BAHAGIA 04", "kec": "Babelan" },
        "20219084": { "nama": "SD NEGERI BAHAGIA 05", "kec": "Babelan" },
        "20219083": { "nama": "SD NEGERI BAHAGIA 06", "kec": "Babelan" },
        "69970952": { "nama": "SD NEGERI BAHAGIA 07", "kec": "Babelan" },
        "20219087": { "nama": "SD NEGERI BUNI BAKTI 01", "kec": "Babelan" },
        "20219088": { "nama": "SD NEGERI BUNI BAKTI 02", "kec": "Babelan" },
        "20245324": { "nama": "SD NEGERI BUNI BAKTI 03", "kec": "Babelan" },
        "20219089": { "nama": "SD NEGERI BUNI BAKTI 04", "kec": "Babelan" },
        "20218895": { "nama": "SD NEGERI HURIP JAYA 01", "kec": "Babelan" },
        "20218894": { "nama": "SD NEGERI HURIP JAYA 02", "kec": "Babelan" },
        "20218893": { "nama": "SD NEGERI HURIP JAYA 03", "kec": "Babelan" },
        "20218238": { "nama": "SD NEGERI KEBALEN 01", "kec": "Babelan" },
        "20218239": { "nama": "SD NEGERI KEBALEN 02", "kec": "Babelan" },
        "20218252": { "nama": "SD NEGERI KEBALEN 03", "kec": "Babelan" },
        "20218251": { "nama": "SD NEGERI KEBALEN 04", "kec": "Babelan" },
        "20218250": { "nama": "SD NEGERI KEBALEN 05", "kec": "Babelan" },
        "20218249": { "nama": "SD NEGERI KEBALEN 06", "kec": "Babelan" },
        "20218248": { "nama": "SD NEGERI KEBALEN 07", "kec": "Babelan" },
        "20218247": { "nama": "SD NEGERI KEDUNG JAYA 01", "kec": "Babelan" },
        "20218246": { "nama": "SD NEGERI KEDUNG JAYA 02", "kec": "Babelan" },
        "20218245": { "nama": "SD NEGERI KEDUNG JAYA 03", "kec": "Babelan" },
        "20218244": { "nama": "SD NEGERI KEDUNG PENGAWAS 01", "kec": "Babelan" },
        "20218243": { "nama": "SD NEGERI KEDUNG PENGAWAS 02", "kec": "Babelan" },
        "20218242": { "nama": "SD NEGERI KEDUNG PENGAWAS 03", "kec": "Babelan" },
        "20218241": { "nama": "SD NEGERI KEDUNG PENGAWAS 04", "kec": "Babelan" },
        "20218290": { "nama": "SD NEGERI MUARA BAKTI 01", "kec": "Babelan" },
        "20218289": { "nama": "SD NEGERI MUARA BAKTI 02", "kec": "Babelan" },
        "20218288": { "nama": "SD NEGERI MUARA BAKTI 03", "kec": "Babelan" },
        "20218287": { "nama": "SD NEGERI MUARA BAKTI 04", "kec": "Babelan" },
        "20218136": { "nama": "SD NEGERI PANTAI HURIP 01", "kec": "Babelan" },
        "20218135": { "nama": "SD NEGERI PANTAI HURIP 02", "kec": "Babelan" },
        "20218134": { "nama": "SD NEGERI PANTAI HURIP 03", "kec": "Babelan" },
        "20218133": { "nama": "SD NEGERI PANTAI HURIP 04", "kec": "Babelan" },
        "70001627": { "nama": "SD FIKRUL AKBAR ISLAMIC SCHOOL", "kec": "Babelan" },
        "70061083": { "nama": "SD IBNU SINA WORLD ISLAMIC SCHOOL", "kec": "Babelan" },
        "69753154": { "nama": "SD IT ATTAQWA 02", "kec": "Babelan" },
        "70043949": { "nama": "SD MUTIARA PERTIWI 2", "kec": "Babelan" },
        "69963153": { "nama": "SDIT AL FATTAH", "kec": "Babelan" },
        "20267936": { "nama": "SDIT ASSUADAA", "kec": "Babelan" },
        "20245409": { "nama": "SDIT BINA INSANI", "kec": "Babelan" },
        "20247246": { "nama": "SDIT DARUTTAQWA", "kec": "Babelan" },
        "70040886": { "nama": "SDIT GLOBAL INSANI 2", "kec": "Babelan" },
        "70004316": { "nama": "SDIT GLOBAL MADANI", "kec": "Babelan" },
        "69980411": { "nama": "SDIT INSAN TAQWA BEKASI", "kec": "Babelan" },
        "60725220": { "nama": "SDIT KUN FAYAKUN", "kec": "Babelan" },
        "20251913": { "nama": "SDIT MODERN BANI LUQMAN", "kec": "Babelan" },
        "70033634": { "nama": "SDIT MUHAMMAD AL-FATIH", "kec": "Babelan" },
        "70012697": { "nama": "SDS CALVARY 2", "kec": "Babelan" },
        "20245419": { "nama": "SDS IT ATTAQWA", "kec": "Babelan" },
        "69853557": { "nama": "SDS IT BINA INSAN CITA", "kec": "Babelan" },
        "69852843": { "nama": "SDS IT HANIYA", "kec": "Babelan" },
        "69883591": { "nama": "SDS IT IBNUL JAZARI", "kec": "Babelan" },
        "69852844": { "nama": "SDS PLUS AL-BINA", "kec": "Babelan" },
        "20245429": { "nama": "SD TIARA HARAPAN JAYA", "kec": "Babelan" },
        "60724878": { "nama": "TK AL - BINA", "kec": "Babelan" },
        "69755594": { "nama": "TK AL HIDAYAH", "kec": "Babelan" },
        "70037941": { "nama": "TK AL IHSAN", "kec": "Babelan" },
        "70056650": { "nama": "TK AL LUKMANIYYAH", "kec": "Babelan" },
        "69826389": { "nama": "TK AL-FALAH MUARA BAKTI", "kec": "Babelan" },
        "69826242": { "nama": "TK AL-KAUTSAR", "kec": "Babelan" },
        "69826228": { "nama": "TK AL-MISHBAH", "kec": "Babelan" },
        "70048269": { "nama": "TK ALFALIK", "kec": "Babelan" },
        "70038381": { "nama": "TK AMAL SHOLIH PUTRA", "kec": "Babelan" },
        "69825662": { "nama": "TK AMANAH", "kec": "Babelan" },
        "69757896": { "nama": "TK AN NAJAH", "kec": "Babelan" },
        "70046231": { "nama": "TK AN NUR", "kec": "Babelan" },
        "70052227": { "nama": "TK ANAK BANGSA", "kec": "Babelan" },
        "60724890": { "nama": "TK ASSADIYAH", "kec": "Babelan" },
        "70048472": { "nama": "TK ASSYAHMI", "kec": "Babelan" },
        "69862568": { "nama": "TK ATTAQWA ISLAMIC PRE-SCHOOL", "kec": "Babelan" },
        "69825917": { "nama": "TK AZ ZAINI", "kec": "Babelan" },
        "70013601": { "nama": "TK AZ-ZAHRA", "kec": "Babelan" },
        "70047215": { "nama": "TK AZZAHRO", "kec": "Babelan" },
        "69956916": { "nama": "TK BINA INSANI", "kec": "Babelan" },
        "69826082": { "nama": "TK BINA INSANI", "kec": "Babelan" },
        "69826225": { "nama": "TK BUDI KARYA ANUGERAH", "kec": "Babelan" },
        "69826394": { "nama": "TK BUNDA DEBORA", "kec": "Babelan" },
        "69954720": { "nama": "TK BUTTERFLY", "kec": "Babelan" },
        "69911413": { "nama": "TK CALVARY III", "kec": "Babelan" },
        "70027149": { "nama": "TK CENDEKIA", "kec": "Babelan" },
        "70043736": { "nama": "TK CIPTA MUTIARA", "kec": "Babelan" },
        "70052139": { "nama": "TK DEVI AULIA", "kec": "Babelan" },
        "70035857": { "nama": "TK ISLAM AL-FAYADH", "kec": "Babelan" },
        "69895502": { "nama": "TK ISLAM AL-IKHWAN", "kec": "Babelan" },
        "70014813": { "nama": "TK ISLAM AL-KAUTSAR", "kec": "Babelan" },
        "69826223": { "nama": "TK ISLAM AR-RIDHO", "kec": "Babelan" },
        "70047217": { "nama": "TK ISLAM AS SAIDAH", "kec": "Babelan" },
        "69826045": { "nama": "TK ISLAM AZ ZAHRA", "kec": "Babelan" },
        "70035978": { "nama": "TK ISLAM BAITUN NUR", "kec": "Babelan" },
        "69826400": { "nama": "TK ISLAM DARUL AMAL", "kec": "Babelan" },
        "69826424": { "nama": "TK ISLAM DARUTTAQWA", "kec": "Babelan" },
        "69826234": { "nama": "TK ISLAM MUTIARA INSANI", "kec": "Babelan" },
        "69826073": { "nama": "TK ISLAM NABILAH", "kec": "Babelan" },
        "69826137": { "nama": "TK ISLAM NUR ALIF", "kec": "Babelan" },
        "69826432": { "nama": "TK ISLAM PLUS AL-FATH", "kec": "Babelan" },
        "69826384": { "nama": "TK ISLAM PLUS AR-RIZKI", "kec": "Babelan" },
        "69826279": { "nama": "TK ISLAM PLUS SAKINAH", "kec": "Babelan" },
        "69826404": { "nama": "TK ISLAM TAMAN RAHARJA", "kec": "Babelan" },
        "70010504": { "nama": "TK ISLAM TERPADU ADAMS SCHOOL", "kec": "Babelan" },
        "69826131": { "nama": "TK ISLAM TERPADU AULIA", "kec": "Babelan" },
        "69825989": { "nama": "TK ISLAM TERPADU SALSABILA", "kec": "Babelan" },
        "69967554": { "nama": "TK IT AR-RACHMAN", "kec": "Babelan" },
        "69825930": { "nama": "TK IT GHOZALAH", "kec": "Babelan" },
        "69825661": { "nama": "TK KHAIRUNNISA", "kec": "Babelan" },
        "69826367": { "nama": "TK MUTIARA PERTIWI", "kec": "Babelan" },
        "69966715": { "nama": "TK MUTIARA PERTIWI 2", "kec": "Babelan" },
        "70052673": { "nama": "TK NASYRUL KHOIR AL ISLAMI", "kec": "Babelan" },
        "69826415": { "nama": "TK NUR ADNNISA", "kec": "Babelan" },
        "70012065": { "nama": "TK NURUL HAKIM", "kec": "Babelan" },
        "70002606": { "nama": "TK NURUL HIDAYAH", "kec": "Babelan" },
        "69826430": { "nama": "TK PARAMITA 1", "kec": "Babelan" },
        "69944825": { "nama": "TK SANTO YUSUF MUTIARA GADING CITY", "kec": "Babelan" },
        "69825663": { "nama": "TK SEKAR MELATI", "kec": "Babelan" },
        "70036679": { "nama": "TK TAHFIDZ IBNUL JAZARI", "kec": "Babelan" },
        "70034997": { "nama": "TK TAHFIZH DAN RUMAH QURAN AQSHA", "kec": "Babelan" },
        "69826023": { "nama": "TK TERPADU HARAPAN BAHAGIA", "kec": "Babelan" },
        "69825658": { "nama": "TK TIARA HARAPAN JAYA", "kec": "Babelan" },
        "69893623": { "nama": "TK TUNAS BERSINAR", "kec": "Babelan" },
        "69826403": { "nama": "TK UKHUWAH", "kec": "Babelan" },
        "69826126": { "nama": "TK. AR-RAHIM", "kec": "Babelan" },
        "69826143": { "nama": "TK. INSAN AULIA MADANI", "kec": "Babelan" },
        "69826406": { "nama": "TK. IQRO ISLAMIC PRESCHOOL", "kec": "Babelan" },
        "69825923": { "nama": "TK. ISLAM PUTRI KEMBAR", "kec": "Babelan" },
        "69826282": { "nama": "TK. KASIH IBU", "kec": "Babelan" },
        "69825653": { "nama": "TK. KINASIH", "kec": "Babelan" },
        "69825654": { "nama": "TK. TUNAS HARAPAN", "kec": "Babelan" },
        "70001954": { "nama": "TKIB CENDIKIA MADANI", "kec": "Babelan" },
        "69960316": { "nama": "TKIT AL - FATTAH", "kec": "Babelan" },
        "70050861": { "nama": "TKIT AL HIKMAH", "kec": "Babelan" },
        "70051026": { "nama": "TKIT AL MUMTAZ", "kec": "Babelan" },
        "70004201": { "nama": "TKIT AL-WAFIA SAKINATUL ISLAM", "kec": "Babelan" },
        "70056283": { "nama": "TKIT ATTAQWA 01", "kec": "Babelan" },
        "69954710": { "nama": "TKIT FIKRUL AKBAR", "kec": "Babelan" },
        "70051434": { "nama": "TKIT FIKRUL AKBAR II", "kec": "Babelan" },
        "69938609": { "nama": "TKIT GEMA NURANI 03", "kec": "Babelan" },
        "70013625": { "nama": "TKIT GENERASI EMAS", "kec": "Babelan" },
        "70027609": { "nama": "TKIT MUHAMMAD AL-FATIH", "kec": "Babelan" },
        "70045650": { "nama": "TKIT SALSABILA", "kec": "Babelan" },
        "69825880": { "nama": "TKIT. AL-MUHAJIRIN", "kec": "Babelan" },
        "69825869": { "nama": "BAITUSSALAM", "kec": "Babelan" },
        "69826014": { "nama": "KALIMUSADA", "kec": "Babelan" },
        "69826303": { "nama": "KB AL-HIDAYAH", "kec": "Babelan" },
        "70010849": { "nama": "KB Al-Husna", "kec": "Babelan" },
        "69826162": { "nama": "KB AL-KAUSAR", "kec": "Babelan" },
        "69808884": { "nama": "KB ALFARISI", "kec": "Babelan" },
        "69808684": { "nama": "KB AN-NUR", "kec": "Babelan" },
        "69826344": { "nama": "KB ATTAUFIQ", "kec": "Babelan" },
        "69826216": { "nama": "KB AZ - ZAHRA", "kec": "Babelan" },
        "69808788": { "nama": "KB BAITUL HUSNA", "kec": "Babelan" },
        "69825901": { "nama": "KB BERLIAN HARAPAN", "kec": "Babelan" },
        "69826196": { "nama": "KB BINA MANDIRI", "kec": "Babelan" },
        "69825942": { "nama": "KB BINTANG", "kec": "Babelan" },
        "69808699": { "nama": "KB BINTANG II", "kec": "Babelan" },
        "69808680": { "nama": "KB DAAR EL HIDAYAH", "kec": "Babelan" },
        "69825897": { "nama": "KB DAARUL HUDA", "kec": "Babelan" },
        "69916031": { "nama": "KB DAARUL ILMI", "kec": "Babelan" },
        "69825958": { "nama": "KB DEVI AULIA", "kec": "Babelan" },
        "69826380": { "nama": "KB EL-HIKAM", "kec": "Babelan" },
        "70000737": { "nama": "KB FATHONAH SMART", "kec": "Babelan" },
        "69918272": { "nama": "KB FATIMIYAH", "kec": "Babelan" },
        "69825906": { "nama": "KB HANIFAH", "kec": "Babelan" },
        "69825532": { "nama": "KB HIDAYATULLAH", "kec": "Babelan" },
        "69808979": { "nama": "KB IMAM ASY-SYAFI I", "kec": "Babelan" },
        "69966039": { "nama": "KB INSAN CENDEKIA MADANI", "kec": "Babelan" },
        "69915194": { "nama": "KB KARIMAH", "kec": "Babelan" },
        "69826243": { "nama": "KB KASIH IBU", "kec": "Babelan" },
        "69825937": { "nama": "KB MELATI PUTIH", "kec": "Babelan" },
        "70048471": { "nama": "KB MENTARI", "kec": "Babelan" },
        "69826191": { "nama": "KB MUTIARA HATI", "kec": "Babelan" },
        "70047803": { "nama": "KB MUTIARA PERTIWI", "kec": "Babelan" },
        "69981873": { "nama": "KB NUR HIDAYAH", "kec": "Babelan" },
        "69808967": { "nama": "KB NURAINIYAH", "kec": "Babelan" },
        "69826324": { "nama": "KB NURUL FALAH", "kec": "Babelan" },
        "69825996": { "nama": "KB PELANGI", "kec": "Babelan" },
        "70024056": { "nama": "KB Permata", "kec": "Babelan" },
        "69916020": { "nama": "KB PERMATA KIDS", "kec": "Babelan" },
        "69825853": { "nama": "KB QURROTA A YUN", "kec": "Babelan" },
        "69916030": { "nama": "KB SEKAR MELATI SANUR", "kec": "Babelan" },
        "69756767": { "nama": "KB TUNAS BANGSA", "kec": "Babelan" },
        "69825890": { "nama": "KB WIJAYA KUSUMA", "kec": "Babelan" },
        "69981900": { "nama": "KBIT A INUN", "kec": "Babelan" },
        "69825953": { "nama": "NURSA ADAH", "kec": "Babelan" },
        "69826003": { "nama": "SARI MADU", "kec": "Babelan" },
        "69825995": { "nama": "SARTIKA", "kec": "Babelan" },
        "69825918": { "nama": "MEKAR JAYA", "kec": "Babelan" },
        "69826087": { "nama": "SPS ROSE", "kec": "Babelan" },
        "69826326": { "nama": "TELADAN", "kec": "Babelan" }
    };
/* ===== CEK BKU (terintegrasi) ===== */
const BKU_M=['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGU','SEP','OKT','NOV','DES'],BKU_LS='bku_monitoring_2026',BKU_OK='SESUAI (OK)';
let bkuData={},bkuInited=false,bkuSrv=false;
const bkuGS=()=>false;
const bkuCall=(fn,...a)=>API_URL?remoteCall(fn,a):Promise.reject(new Error('no-gs'));
const BKU_LO='bku_local_v2';let bkuLO={},bkuSv={},bkuMig=false;
const bkuLoc=()=>{try{localStorage.setItem(BKU_LO,JSON.stringify(bkuLO))}catch(e){}};
function bkuMerge(){const out=JSON.parse(JSON.stringify(bkuSv||{}));Object.keys(bkuLO).forEach(n=>{const o=bkuLO[n],d=out[n]=out[n]||{nama:o.nama||n,kec:o.kec||'',months:{}};
 Object.keys(o.months||{}).forEach(m=>{const v=o.months[m];if(v)d.months[m]=v;else delete d.months[m]});if(!Object.keys(d.months).length)delete out[n]});bkuData=out}
const bkuI=n=>BKU_DB[n]||(bkuData[n]?{nama:bkuData[n].nama||n,kec:bkuData[n].kec||''}:null);
/* Daftar induk lembaga dari spreadsheet (sheet master_lembaga / bku_monitoring / data honor) -> melengkapi BKU_DB bawaan */
const BKU_MK='bku_master_v1';
function bkuApply(m){Object.keys(m||{}).forEach(k=>{const o=BKU_DB[k],x=m[k]||{};if(!x.nama)return;BKU_DB[k]={nama:String(x.nama),kec:x.kec||(o&&o.kec)||''}})}
function bkuDl(){$('bkDl').innerHTML=Object.keys(BKU_DB).map(k=>`<option value="${esc(BKU_DB[k].nama)}"></option>`).join('')}
function bkuMasterLoad(){
 try{bkuApply(JSON.parse(localStorage.getItem(BKU_MK)||'null'))}catch(e){}
 bkuCall('getBkuMaster').then(m=>{if(!m)return;bkuApply(m);try{localStorage.setItem(BKU_MK,JSON.stringify(m))}catch(e){}bkuDl();bkuRender()}).catch(()=>{})
}
const bkuNum=s=>parseFloat(String(s||'').replace(/[^0-9]/g,''))||0;
function bkuGrp(n){n=n.toUpperCase();return(/(^|[\s.])SD(N|S|IT)?(?=[\s.\d]|$)/.test(n)||n.includes('SD ')||n.includes('SDIT')||n.includes('SDS '))?'sd':n.includes('TK')?'tk':'kb'}
function bkuInit(){
 if(!bkuInited){bkuInited=true;
  $('bk_bulan').innerHTML=BKU_M.map((m,i)=>`<option value="${m}">${BLN[i]}</option>`).join('');$('bk_bulan').value=BKU_M[new Date().getMonth()];
  $('bkDl').innerHTML=Object.keys(BKU_DB).map(k=>`<option value="${esc(BKU_DB[k].nama)}"></option>`).join('');
  try{const t=localStorage.getItem(BKU_LO);bkuMig=t===null;bkuLO=JSON.parse(t||'{}')||{}}catch(e){bkuLO={}}
  bkuMasterLoad();bkuDl();bkuMerge();bkuRender();
  bkuCall('getBku').then(sv=>{bkuSrv=true;bkuSv=sv||{};
   if(bkuMig){bkuMig=false;try{const old=JSON.parse(localStorage.getItem(BKU_LS)||'null');if(old){Object.keys(old).forEach(n=>{const om=(old[n]||{}).months||{};Object.keys(om).forEach(m=>{if(!(bkuSv[n]&&bkuSv[n].months[m]===om[m])){const o=bkuLO[n]=bkuLO[n]||{nama:old[n].nama,kec:old[n].kec||'',months:{}};o.months[m]=om[m]}})});bkuLoc()}}catch(e){}}
   bkuMerge();bkuRender()}).catch(()=>{bkuSrv=false;try{bkuSv=JSON.parse(localStorage.getItem(BKU_LS)||'{}')||{}}catch(e){bkuSv={}}bkuMerge();bkuRender();if(API_URL)toast('Server BKU tidak terjangkau — menampilkan data di perangkat ini')})
 }else bkuRender();
}
function bkuRp(t){const v=t.value.replace(/\D/g,'');t.value=(!v||+v===0)?'Rp 0':'Rp '+parseInt(v).toLocaleString('id-ID');bkuHit()}
function bkuCari(){let n=$('bk_npsn').value.trim();if(n&&!BKU_DB[n]){const kk=Object.keys(BKU_DB).find(x=>npk(x)===npk(n));if(kk){n=kk;$('bk_npsn').value=kk}}const i=BKU_DB[n],f=$('bk_nama');if(i){f.value=i.nama;f.readOnly=true;bkuHit()}else{if(f.readOnly)f.value='';f.readOnly=false}}
function bkuHit(){
 const si=bkuNum($('bk_silpa').value),aw=bkuNum($('bk_awal').value),ak=bkuNum($('bk_akhir').value),bk=bkuNum($('bk_bku').value);
 const sel=(ak-bk)-(si>0?aw-si:0),S=$('bk_sv'),T=$('bk_stt');
 S.textContent='Rp '+Math.abs(sel).toLocaleString('id-ID');T.classList.remove('bk-blink');
 if(Math.abs(sel)<1&&(ak!==0||bk!==0)){T.textContent=BKU_OK;T.style.color=S.style.color='green'}
 else if(ak===0&&bk===0){T.textContent='-';T.style.color='#555';S.style.color='#000'}
 else{T.textContent='MEMBUTUHKAN PERBAIKAN';T.style.color=S.style.color='red';T.classList.add('bk-blink')}
}
function bkuFest(){
 try{const a=$('bk_audio');a.currentTime=0;a.play().catch(()=>{})}catch(e){}
 if(!window.confetti)return;const end=Date.now()+2500,c=['#ff69b4','#ff1493','#66bb6a','#ffc107'];
 (function f(){confetti({particleCount:3,angle:60,spread:55,origin:{x:0},colors:c});confetti({particleCount:3,angle:120,spread:55,origin:{x:1},colors:c});if(Date.now()<end)requestAnimationFrame(f)})()}
function bkuSave(){
 const n=$('bk_npsn').value.trim(),m=$('bk_bulan').value,st=$('bk_stt').textContent.trim();
 let i=BKU_DB[n];if(!i){const nm=($('bk_nama').value||'').trim().toUpperCase();if(!/^\d{6,10}$/.test(n))return ask('NPSN tidak valid. Isi NPSN 8 digit.');if(!nm)return ask('NPSN belum terdaftar. Isi <b>Nama Lembaga</b> secara manual.');i={nama:nm,kec:''}}
 if(st==='-'||!st)return ask('Mohon lengkapi nominal saldo.');
 const o=bkuLO[n]=bkuLO[n]||{nama:i.nama,kec:i.kec,months:{}};o.months[m]=st;bkuLoc();bkuMerge();
 if(st===BKU_OK)bkuFest();
 bkuRender();toast('Data '+i.nama+' ('+m+') berhasil disimpan');bkuReset();
}
function bkuReset(){$('bk_npsn').value=$('bk_nama').value='';['bk_silpa','bk_awal','bk_akhir','bk_bku'].forEach(k=>$(k).value='Rp 0');bkuHit();$('bk_npsn').focus()}
function bkuCell(n,m){const d=bkuData[n];if(!d||!d.months[m])return;
 ask('<b>'+esc(d.nama)+'</b><br>Status '+m+': <b>'+esc(d.months[m])+'</b><br>Hapus status bulan ini?',1).then(y=>{if(!y)return;
  const o=bkuLO[n]=bkuLO[n]||{nama:d.nama,kec:d.kec,months:{}};if(bkuSv[n]&&bkuSv[n].months[m])o.months[m]='';else delete o.months[m];
  if(!Object.keys(o.months).length)delete bkuLO[n];bkuLoc();bkuMerge();bkuRender()})}
function bkuClear(){ask('Hapus <b>semua</b> data monitoring BKU yang tersimpan? Tindakan ini tidak bisa dibatalkan.',1).then(y=>{if(!y)return;
 Object.keys(bkuData).forEach(n=>{const d=bkuData[n],o=bkuLO[n]=bkuLO[n]||{nama:d.nama,kec:d.kec,months:{}};Object.keys(d.months).forEach(m=>{o.months[m]=''})});
 Object.keys(bkuLO).forEach(n=>{const o=bkuLO[n];Object.keys(o.months).forEach(m=>{if(!o.months[m]&&!(bkuSv[n]&&bkuSv[n].months[m]))delete o.months[m]});if(!Object.keys(o.months).length)delete bkuLO[n]});
 bkuLoc();bkuMerge();bkuRender();toast('Semua data BKU dihapus dari tampilan perangkat ini (data di spreadsheet tidak berubah)')})}
function bkuRender(){
 const cm=$('bk_bulan').value,q=$('bk_q').value.trim().toLowerCase();
 $('bk_head').innerHTML='<tr><th>NAMA LEMBAGA</th><th>KECAMATAN</th>'+BKU_M.map(m=>`<th class="${m===cm?'bk-cur':''}">${m}</th>`).join('')+'</tr>';
 const G=[['tk','👶','JENJANG: TAMAN KANAK-KANAK (TK)'],['sd','🎓','JENJANG: SEKOLAH DASAR (SD)'],['kb','👥','JENJANG: KB / SPS']],by={tk:[],sd:[],kb:[]};
 let ok=0,cek=0,tot=0;
 Object.keys(bkuData).forEach(n=>{const i=bkuI(n);if(!i)return;tot++;const s=bkuData[n].months[cm];if(s)s===BKU_OK?ok++:cek++;
  if(q&&i.nama.toLowerCase().indexOf(q)<0&&!(NPU[n]&&n.indexOf(q)>-1))return;by[bkuGrp(i.nama)].push(n)});
 $('bk_body').innerHTML=G.map(g=>{const L=by[g[0]].sort((a,b)=>bkuI(a).nama.localeCompare(bkuI(b).nama,'id',{numeric:true}));
  return `<tr><td class="bk-g" colspan="14">${g[1]} ${g[2]} <small>(${L.length})</small></td></tr>`+L.map(n=>{const i=bkuI(n),ms=bkuData[n].months;
   return `<tr><td>${esc(i.nama)}<br><small>${npsM(n)}</small></td><td>${esc(i.kec.toUpperCase())}</td>`+BKU_M.map(m=>{const s=ms[m];
    return `<td class="${m===cm?'bk-cur':''}">`+(s?(s===BKU_OK?`<button class="bk-ok" data-n="${esc(n)}" data-m="${m}" onclick="bkuCell(this.dataset.n,this.dataset.m)">✓ OK</button>`:`<button class="bk-cek" data-n="${esc(n)}" data-m="${m}" onclick="bkuCell(this.dataset.n,this.dataset.m)">⚠ CEK</button>`):'<span class="bk-mt">-</span>')+'</td>'}).join('')+'</tr>'}).join('')}).join('');
 if(!tot)$('bk_body').innerHTML+='<tr><td colspan="14" class="bk-em" style="position:static">Belum ada data monitoring. Isi form di samping lalu klik <b>Simpan Data Monitoring</b>.</td></tr>';
 $('bk_stats').innerHTML=st([['Lembaga Tercatat',tot],['Sesuai (OK) — '+cm,ok],['Perlu Perbaikan — '+cm,cek],['Belum Diisi — '+cm,Object.keys(BKU_DB).filter(k=>!(bkuData[k]&&bkuData[k].months[cm])).length]]);
}
function csvParse(t){const ln=t.replace(/\r/g,'').split('\n').filter(x=>x.trim());const d=(ln[0].match(/;/g)||[]).length>(ln[0].match(/,/g)||[]).length?';':',';
 return ln.map(l=>{const o=[];let c='',q=false;for(const ch of l){if(ch==='"')q=!q;else if(ch===d&&!q){o.push(c.trim());c=''}else c+=ch}o.push(c.trim());return o})}
const tidy=v=>String(v==null?'':v).replace(/\s+/g,' ').replace(/\s*,\s*/g,', ').replace(/S\.\s*PD/gi,'S.PD').trim();
const mode=a=>{const c={};a.filter(Boolean).forEach(x=>c[x]=(c[x]||0)+1);return Object.keys(c).sort((p,q)=>c[q]-c[p])[0]||''};
const nk=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const COL={npsn:['npsn'],lembaga:['namasekolah','sekolah','lembaga','namalembaga'],kepala:['namakepala','kepala','kepalasekolah'],bend:['namabendahara','bendahara'],nama:['namaguru','nama','guru','namalengkap'],jabatan:['jabatan'],honor:['honor','satuan','jumlahhonor'],bank:['bank','namabank'],norek:['rekening','norek','norekening','nomorrekening']};
const num=v=>parseInt(String(v||'').trim().replace(/[.,]00$/,'').replace(/\D/g,''))||0;
function imp(inp){const f=inp.files[0];if(!f)return;if(!window.XLSX){inp.value='';return toast('Library Excel belum termuat, periksa koneksi internet')}
 const r=new FileReader();r.onload=()=>{try{const wb=XLSX.read(new Uint8Array(r.result),{type:'array'}),a=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
  const T=v=>String(v==null?'':v).trim();
  const hd=(a[0]||[]).map(nk),hasH=hd.indexOf('npsn')>-1,ix={};
  Object.keys(COL).forEach(k=>{ix[k]=hasH?hd.findIndex(h=>COL[k].indexOf(h)>-1):-1});
  if(!hasH){['npsn','lembaga','kepala','bend','nama','jabatan','honor','bank','norek'].forEach((k,i)=>ix[k]=i)}
  if(ix.nama<0){inp.value='';return toast('Kolom nama_guru tidak ditemukan. Gunakan Template Excel')}
  const v=(x,k)=>ix[k]>-1?T(x[ix[k]]):'';
  const rows=a.slice(hasH?1:0).filter(x=>v(x,'npsn')&&v(x,'nama'));
  if(!rows.length){inp.value='';return toast('Tidak ada data valid. Gunakan Template Excel')}
  const skey=x=>[v(x,'lembaga'),v(x,'kepala'),v(x,'bend')].map(z=>tidy(z).toUpperCase()).join('|'),firstN={},mergedN=new Set();
  rows.forEach(x=>{if(!tidy(v(x,'lembaga')))return;const k=skey(x),n=v(x,'npsn');if(!firstN[k])firstN[k]=n;else if(firstN[k]!==n){mergedN.add(n);x[ix.npsn]=firstN[k]}});
  const meta={},by={};rows.forEach(x=>{(by[v(x,'npsn')]=by[v(x,'npsn')]||[]).push(x)});
  Object.keys(by).forEach(n=>{meta[n]={kepsek:mode(by[n].map(x=>tidy(v(x,'kepala')))),bend:mode(by[n].map(x=>tidy(v(x,'bend'))))}});
  const list=rows.map(x=>({npsn:v(x,'npsn'),lembaga:mode(by[v(x,'npsn')].map(y=>tidy(v(y,'lembaga')))),nama:tidy(v(x,'nama')),jabatan:tidy(v(x,'jabatan'))||'Guru',satuan:num(v(x,'honor')),bank:v(x,'bank').toUpperCase(),norek:v(x,'norek').replace(/\s/g,'')}));
  g('importRows',list,meta).then(n=>{toast(n+' lembaga, '+list.length+' pegawai berhasil diimpor'+(mergedN.size?' (NPSN berbeda dengan nama sekolah sama digabung ke NPSN '+list[0].npsn+')':''));summary();$('npsn').value=list[0].npsn;load()})}catch(e){toast('File tidak bisa dibaca: '+e.message)}inp.value=''};r.readAsArrayBuffer(f)}
function load(){const n=$('npsn').value.replace(/[\s\u00a0'`]/g,'');if(!n)return toast('Isi NPSN dahulu');
 return g('getLembaga',n).then(r=>{if(!r.rows.length){const nm=(r.lembaga||$('nsek').value||'').trim().toUpperCase(),s0=r.set||{};if(r.lembaga)$('nsek').value=nm;cur={npsn:n,lembaga:nm,rows:[],libur:{},abs:{},lain:{}};$('kepsek').value=s0.kepsek||'';$('bend').value=s0.bend||'';const er=window.__lemErr,tb=LO.data[n]&&LO.data[n].del,sv=CC.lem[n];if(tb&&sv&&(sv.rows||[]).length){ask('Data <b>'+esc(sv.lembaga||'lembaga ini')+'</b> pernah dihapus di perangkat ini, tetapi masih ada di server. Pulihkan sekarang?',1).then(y=>{if(y){delete LO.data[n];loSave();load()}})}toast(r.lembaga&&!er&&!tb?'Lembaga ditemukan: '+r.lembaga+' — belum ada nama penerima di spreadsheet, tambahkan lewat kolom Tambah Penerima':er?'Server data tidak dapat dihubungi ('+er+'). NPSN '+'*'.repeat(n.length)+' belum bisa dimuat — periksa koneksi lalu klik Muat Lembaga lagi':'NPSN '+'*'.repeat(n.length)+' belum ada di database — mode manual: isi Nama Sekolah, Kepala Sekolah & Bendahara, lalu tambah penerima');return draw()}
  cur={npsn:n,lembaga:r.lembaga,rows:r.rows,libur:Array.isArray(r.set.libur)?{}:(r.set.libur||{}),abs:{},lain:{}};const s=r.set;
  $('kepsek').value=s.kepsek||'';$('bend').value=s.bend||'';if(s.tw)$('tw').value=s.tw;if(s.thn)$('thn').value=s.thn;if(s.bln!=null)$('bln').value=s.bln;if(s.kota)$('kota').value=s.kota;$('pjk').value=s.pjk||0;$('jb').value=s.jb||3;
  $('nsek').value=r.lembaga||'';toast('Dimuat: '+r.lembaga);try{siGuruSync()}catch(e){}loadAbs().then(draw,draw)})}
function akey(){return 'M'+$('thn').value+'_'+$('bln').value}
function loadAbs(){if(!cur.npsn)return Promise.resolve();const p=[g('getAbsen',cur.npsn,akey()).then(a=>{cur.abs=a||{}})];if(view==='lain')p.push(g('getAbsen',cur.npsn,htKey()).then(a=>{cur.ht=htNorm(a)}));if(view==='lain')p.push(g('getAbsen',cur.npsn,lkey()).then(a=>{cur.lain=a||{}}));return Promise.all(p)}
function lkey(){return 'L_'+$('jenis').value.replace(/\s+/g,'')+'_'+$('thn').value+'_'+$('bln').value}
let pend=null;
function flushL(){if(pend){const p=pend;pend=null;g('saveAbsen',p.n,p.k,p.o)}}
function saveLain(){pend={n:cur.npsn,k:lkey(),o:cur.lain};clearTimeout(window._tl);window._tl=setTimeout(flushL,600)}
function chg(){flushL();loadAbs().then(draw,draw)}
function lnv(i,v){cur.lain=cur.lain||{};cur.lain[cur.rows[i].nama]=parseInt(String(v).replace(/\D/g,''))||0;saveLain();draw()}
function lall(){if(!cur.rows.length)return toast('Muat data lembaga dahulu');const v=parseInt(String($('lsame').value).replace(/\D/g,''))||0;if(!v)return toast('Isi nominal dahulu');cur.lain=cur.lain||{};cur.rows.forEach(r=>cur.lain[r.nama]=v);saveLain();draw();toast('Nominal diterapkan ke semua penerima')}
function sv(r){if(cur.npsn)g('saveSet',cur.npsn,{kepsek:$('kepsek').value,bend:$('bend').value,tw:$('tw').value,thn:$('thn').value,bln:$('bln').value,kota:$('kota').value,pjk:$('pjk').value,jb:$('jb').value,libur:cur.libur});(r&&(view==='absen'||view==='lain'))?loadAbs().then(draw,draw):draw()}
function auto(e){if(/^\d{8}$/.test(e.value.trim()))load()}
function persist(){g('saveLembaga',cur.npsn,cur.lembaga,cur.rows)}
function setSek(){const v=($('nsek').value||'').trim().toUpperCase();$('nsek').value=v;if(!cur.npsn)return;cur.lembaga=v;if(cur.rows.length)persist();draw()}
function add(){const n=$('addn').value.trim().toUpperCase();if(!cur.npsn||!n)return toast('Isi NPSN (8 digit) & nama penerima');if(!cur.lembaga&&$('nsek').value)cur.lembaga=$('nsek').value.trim().toUpperCase();cur.rows.push({nama:n,jabatan:'Guru',satuan:0,bank:'',norek:''});$('addn').value='';persist();draw()}

/* ===== Tambah Data Pegawai (SPJ, Absen, Kwitansi, Transport & Tunjangan) ===== */
function pgOpen(){const n=($('npsn').value||'').trim();if(!cur.npsn&&n){cur.npsn=n;cur.lembaga=cur.lembaga||($('nsek').value||'').trim().toUpperCase();cur.rows=cur.rows||[];cur.libur=cur.libur||{};cur.abs=cur.abs||{};cur.lain=cur.lain||{}}
 if(!cur.npsn)return toast('Isi NPSN (8 digit) dan muat lembaga dahulu');
 ['pg_nama','pg_jab','pg_sat','pg_bank','pg_rek'].forEach(k=>{$(k).value='';$(k).classList.remove('bad')});$('pg_jab').value='Guru';
 $('pgs').innerHTML='NPSN '+npsM(cur.npsn)+(cur.lembaga?' — '+esc(cur.lembaga):'');$('pgd').style.display='flex';setTimeout(()=>$('pg_nama').focus(),50)}
function pgClose(){$('pgd').style.display='none'}
function pgSave(again){const nama=$('pg_nama').value.trim().replace(/\s+/g,' ').toUpperCase(),jab=$('pg_jab').value.trim()||'Guru',sat=parseInt(String($('pg_sat').value).replace(/\D/g,''))||0,bank=$('pg_bank').value.trim().toUpperCase(),rek=$('pg_rek').value.replace(/\s/g,'');
 ['pg_nama','pg_rek'].forEach(k=>$(k).classList.remove('bad'));
 if(!nama){$('pg_nama').classList.add('bad');$('pg_nama').focus();return toast('Nama pegawai wajib diisi')}
 if(rek&&!/^\d+$/.test(rek)){$('pg_rek').classList.add('bad');$('pg_rek').focus();return toast('No. rekening hanya boleh berisi angka')}
 if(cur.rows.some(r=>String(r.nama).toUpperCase()===nama)){$('pg_nama').classList.add('bad');$('pg_nama').focus();return toast('Nama '+nama+' sudah ada di daftar')}
 if(!cur.lembaga&&$('nsek').value)cur.lembaga=$('nsek').value.trim().toUpperCase();
 cur.rows.push({nama:nama,jabatan:jab,satuan:sat,bank:bank,norek:rek});persist();try{siGuruSync(true)}catch(e){}draw();summary();
 toast('✅ Data pegawai '+nama+' berhasil disimpan');
 if(again){['pg_nama','pg_sat','pg_bank','pg_rek'].forEach(k=>$(k).value='');$('pg_nama').focus()}else pgClose()}
document.addEventListener('keydown',e=>{if($('pgd').style.display==='flex'){if(e.key==='Escape')pgClose();else if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();pgSave()}}});
function del(i){ask('Hapus baris ini?',1).then(y=>{if(y){cur.rows.splice(i,1);persist();draw()}})}
function sat(i,v){cur.rows[i].satuan=parseInt(v)||0;persist();draw()}
function tgl(x){const k=akey(),L=cur.libur[k]=cur.libur[k]||[],i=L.indexOf(x);i>-1?L.splice(i,1):L.push(x);sv()}
function isOff(x){const w=new Date(+$('thn').value,+$('bln').value,x).getDay();return w===0||w===6||(cur.libur[akey()]||[]).indexOf(x)>-1}
function saveAbs(){clearTimeout(window._t);window._t=setTimeout(()=>g('saveAbsen',cur.npsn,akey(),cur.abs),600)}
function cel(i,x){const n=cur.rows[i].nama,a=cur.abs[n]=cur.abs[n]||{},o=['','H','S','I','A'];a[x]=o[(o.indexOf(a[x]||'')+1)%5];if(!a[x])delete a[x];saveAbs();draw()}
function fillH(){const n=new Date(+$('thn').value,+$('bln').value+1,0).getDate();cur.rows.forEach(r=>{const a=cur.abs[r.nama]=cur.abs[r.nama]||{};for(let x=1;x<=n;x++)if(!isOff(x)&&!a[x])a[x]='H'});saveAbs();draw();toast('Semua hari kerja terisi Hadir')}
function cek(){if(!cur.rows.length)return toast('Muat data lembaga dahulu');const e=[];cur.rows.forEach(r=>{if(!r.satuan)e.push(r.nama+': satuan masih 0');if(!r.norek||r.norek.length<6)e.push(r.nama+': rekening kosong/tidak valid')});
 cur.rows.map(r=>r.nama).filter((n,i,a)=>a.indexOf(n)!==i).forEach(n=>e.push(n+': nama ganda'));if(!$('kepsek').value)e.push('Nama Kepala Sekolah belum diisi');if(!$('bend').value)e.push('Nama Bendahara belum diisi');
 ask(e.length?'<b>Ditemukan '+e.length+' masalah:</b><br>• '+e.map(esc).join('<br>• '):'✅ Data lengkap dan valid')}
function tmpl(){{if(!window.XLSX)return toast('Library Excel belum termuat, periksa koneksi internet');
 const ws=XLSX.utils.aoa_to_sheet([['npsn','nama_sekolah','nama_kepala','nama_bendahara','nama_guru','jabatan','honor','bank','rekening'],['69825880','TKIT. AL-MUHAJIRIN','ELYA ERMIYATI, S.PD','AISYAH, S.PD','ROUDHOTUL JANAH','Guru','250000','BJB','0141691376100']]),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'DATA');XLSX.writeFile(wb,'TEMPLATE_IMPOR_HONOR.xlsx');return}}
function hapusL(){if(!cur.npsn)return toast('Muat lembaga dahulu');ask('Hapus seluruh data lembaga <b>'+esc(cur.lembaga)+'</b>?',1).then(y=>{if(!y)return;g('saveLembaga',cur.npsn,'',[]).then(()=>{cur.rows=[];summary();draw();toast('Lembaga dihapus')})})}
function head(t){return `<h4>${t}</h4><h2>${esc(cur.lembaga)}</h2>`}
function sign(){return `<div class="sig"><div>Setuju dibayar,<br><b>Kepala Sekolah</b><br><br><br><br><u>${esc($('kepsek').value||'................')}</u></div><div><i>Lunas dibayar, Tanggal: ...</i><br><b><i>Bendahara</i></b><br><br><br><br><u>${esc($('bend').value||'................')}</u></div></div>`}
const st=a=>a.map(x=>`<div class="st"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('');
const cap=n=>{const t=tb(n).replace(/\s+/g,' ').trim();return t?t[0].toUpperCase()+t.slice(1):'Nol'};
function draw(){const d=$('doc');if(view==='home'||view==='bku'||view==='sp3b'||view==='rkas'||view==='si'||view==='adm')return;
 if(!cur.rows.length){d.innerHTML='<div style="text-align:center;padding:40px 10px;color:#5a6f99"><div style="font-size:56px">📂</div><b style="font-size:16px">Belum ada data lembaga dimuat</b><br>'+(cur.npsn?'NPSN <b>'+npsM(cur.npsn)+'</b> — mode manual: isi Nama Sekolah, lalu tambahkan penerima lewat kolom <b>TAMBAH PENERIMA</b>.':'Upload file Excel, lalu ketik NPSN (8 digit) atau klik <b>Muat Lembaga</b>. Bila NPSN belum ada di database, isi NPSN &amp; Nama Sekolah secara manual.')+'</div>';$('stats').innerHTML='';return}
 const tw=+$('tw').value,thn=$('thn').value,jb=+$('jb').value||3,pj=+$('pjk').value||0,b0=(tw-1)*3;
 $('btnH').classList.toggle('hide',view!=='absen');
 const calc=r=>{const j=r.satuan*jb,p=Math.round(j*pj/100);return{j,p,t:j-p}};
 if(view==='spj'){let J=0,P=0,T=0;
  const tr=cur.rows.map((r,i)=>{const c=calc(r);J+=c.j;P+=c.p;T+=c.t;return `<tr><td class="c">${i+1}</td><td><b>${esc(r.nama)}</b><br><i style="font-size:11px">${esc(r.jabatan)}</i></td><td class="c">1 Org x ${jb} Bln x Rp <input class="sat np" value="${r.satuan}" onchange="sat(${i},this.value)"><span class="po">${rp(r.satuan)}</span></td><td class="r">${rp(c.j)}</td><td class="r">${rp(c.p)}</td><td class="r"><b>${rp(c.t)}</b></td><td class="c">${esc(r.bank)}<br>${esc(r.norek)}</td><td>${i+1}. ............</td><td class="c np"><button class="del" onclick="del(${i})">🗑</button></td></tr>`}).join('');
  d.innerHTML=`${head('TANDA TERIMA HONORARIUM PENDIDIK DAN TENAGA KEPENDIDIKAN')}<div class="sub">TRIWULAN ${tw} ( ${BLN[b0].toUpperCase()} - ${BLN[b0+2].toUpperCase()} )</div><div class="ul">TAHUN ANGGARAN ${thn}</div>
  <table class="t"><tr><th>NO</th><th>NAMA PENERIMA / JABATAN</th><th>JUMLAH SATUAN (RP)</th><th>JUMLAH (RP)</th><th>PAJAK</th><th>DITERIMA</th><th>KETERANGAN</th><th>TTD</th><th class="np"></th></tr>${tr}
  <tr><td colspan="3" class="c"><b>TOTAL KESELURUHAN</b></td><td class="r"><b>${rp(J)}</b></td><td class="r"><b>${rp(P)}</b></td><td class="r"><b>${rp(T)}</b></td><td colspan="2"></td><td class="np"></td></tr></table>
  <p style="margin-top:8px;font-size:13px"><b>Terbilang:</b> <i>${cap(T)} rupiah</i></p>${sign()}`;$('stats').innerHTML=st([['Penerima',cur.rows.length],['Total Jumlah','Rp '+rp(J)],['Pajak','Rp '+rp(P)],['Total Diterima','Rp '+rp(T)]])}
 if(view==='absen'){const m=+$('bln').value,y=+thn,n=new Date(y,m+1,0).getDate(),L=cur.libur[akey()]||[];
  const off=x=>{const w=new Date(y,m,x).getDay();return w===0||L.indexOf(x)>-1?'lib':w===6?'sat6':''};
  let wd=0,h2='';for(let x=1;x<=n;x++){if(!isOff(x))wd++;h2+=`<th class="${off(x)}" onclick="tgl(${x})" title="Klik untuk libur">${x}</th>`}
  const tr=cur.rows.map((r,i)=>{const a=cur.abs[r.nama]||{},c={H:0,S:0,I:0,A:0};Object.values(a).forEach(v=>{if(c[v]!==undefined)c[v]++});
   const cells=Array.from({length:n},(_,q)=>{const x=q+1,o=off(x),v=a[x]||'';return `<td class="${o} c" ${o?'':`onclick="cel(${i},${x})" style="cursor:pointer"`}>${v==='H'?'✓':v}</td>`}).join('');
   return `<tr><td class="c"><b>${i+1}</b></td><td style="padding:4px 6px;white-space:nowrap"><b>${esc(r.nama)}</b><br><i style="font-size:10px">${esc(r.jabatan)}</i></td>${cells}<td class="c">${c.H}</td><td class="c">${c.S}</td><td class="c">${c.I}</td><td class="c">${c.A}</td><td class="c"><b>${wd?Math.round(c.H/wd*100):0}%</b></td><td class="np"><button class="del" onclick="del(${i})">🗑</button></td></tr>`}).join('');
  d.innerHTML=`${head('DAFTAR HADIR HARIAN PENDIDIK DAN TENAGA KEPENDIDIKAN')}<div class="c" style="font-size:13px">NPSN: ${npsM(cur.npsn)}</div><div class="ul">BULAN ${BLN[m].toUpperCase()} ${y}</div>
  <table class="t abs"><tr><th rowspan="2">NO</th><th rowspan="2">NAMA LENGKAP</th><th colspan="${n}">TANGGAL</th><th colspan="5">REKAP</th><th rowspan="2" class="np"></th></tr><tr>${h2}<th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr>${tr}</table>
  <p class="np" style="font-size:12px;margin-top:6px">Klik sel: ✓ Hadir → S Sakit → I Izin → A Alpa. Klik tanggal: tandai libur. Hari kerja efektif: <b>${wd}</b> hari.</p>
  <div style="margin:24px 80px 0 auto;width:260px;text-align:center;font-size:14px">${esc($('kota').value)}, ${n} ${BLN[m]} ${y}<br>Mengetahui,<br><b>Kepala Sekolah</b><br><br><br><br><u><b>${esc($('kepsek').value||'................')}</b></u></div>`;const tH=cur.rows.reduce((a,r)=>a+Object.values(cur.abs[r.nama]||{}).filter(v=>v==='H').length,0);$('stats').innerHTML=st([['Penerima',cur.rows.length],['Hari Kerja Efektif',wd],['Total Hadir',tH],['Rata-rata Hadir',(wd&&cur.rows.length?Math.round(tH/(wd*cur.rows.length)*100):0)+'%']])}
 if(view==='lain'&&!window.LAIN_LEGACY){htDraw(d);return}
 if(view==='lain'){const jn=$('jenis').value,m=+$('bln').value,y=+thn,L=cur.lain=cur.lain||{};let T=0;
  const tr=cur.rows.map((r,i)=>{const v=+L[r.nama]||0;T+=v;return `<tr><td class="c">${i+1}</td><td><b>${esc(r.nama)}</b><br><i style="font-size:11px">${esc(r.jabatan)}</i></td><td class="r">Rp <input class="sat np" value="${v}" inputmode="numeric" onchange="lnv(${i},this.value)"><span class="po">${v?rp(v):'-'}</span></td><td class="c">${esc(r.bank)}<br>${esc(r.norek)}</td><td>${i+1}. ............</td></tr>`}).join('');
  d.innerHTML=`${head('TANDA TERIMA '+jn.toUpperCase())}<div class="sub">BULAN ${BLN[m].toUpperCase()} ${y}</div><div class="ul">TAHUN ANGGARAN ${y}</div>
  <table class="t"><tr><th>NO</th><th>NAMA PENERIMA / JABATAN</th><th>JUMLAH (RP)</th><th>KETERANGAN</th><th>TTD</th></tr>${tr}
  <tr><td colspan="2" class="c"><b>TOTAL KESELURUHAN</b></td><td class="r"><b>${rp(T)}</b></td><td colspan="2"></td></tr></table>
  <p style="margin-top:8px;font-size:13px"><b>Terbilang:</b> <i>${cap(T)} rupiah</i></p>${sign()}`;
  $('stats').innerHTML=st([['Jenis',jn],['Penerima',cur.rows.length],['Total','Rp '+rp(T)]])}
 if(view==='kw'){const kota=esc($('kota').value),ks=esc($('kepsek').value||'................'),bd=esc($('bend').value||'................'),per=`${tw} (${BLN[b0]} - ${BLN[b0+2]})`;
  d.innerHTML='<div class="kwp">'+cur.rows.map((r,i)=>{const c=calc(r),mat=c.t>5000000;
  return `<div class="kwi"><div class="kh"><div class="kl"><b>${esc(cur.lembaga)}</b><br>Kepala Sekolah : ${ks}<br>Bendahara : ${bd}</div><div class="kt">KWITANSI</div><div class="kr"><table><tr><td>Triwulan</td><td>: ${per}</td></tr><tr><td>No Kwitansi</td><td>: ${String(i+1).padStart(3,'0')}/KW/HONOR/TW${tw}/${thn}</td></tr><tr><td>NPSN</td><td>: ${npsM(cur.npsn)}</td></tr></table></div></div>
  <div class="kline"></div>
  <div class="ks"><table class="ksl"><tr><td>Telah terima dari</td><td>: Bendahara ${esc(cur.lembaga)}</td></tr><tr><td>Sejumlah uang</td><td>: Rp ${rp(c.t)}</td></tr></table><div class="ksb"><i>${cap(c.t)} rupiah</i></div></div>
  <div class="kdw"><table class="kd"><tr><th class="w1">NO</th><th>K E T E R A N G A N</th><th class="w3">JUMLAH</th></tr>
  <tr><td>1</td><td>Honorarium ${esc(r.jabatan)} a.n. ${esc(r.nama)} (${jb} bulan x Rp ${rp(r.satuan)})</td><td class="ra">${rp(c.j)}</td></tr>
  <tr><td>2</td><td>Triwulan ${per} Tahun Anggaran ${esc(thn)}</td><td></td></tr>
  ${c.p?`<tr><td>3</td><td>Potongan pajak (${pj}%)</td><td class="ra">-${rp(c.p)}</td></tr>`:''}</table></div>
  <div class="ktot"><span>T O T A L :</span><b>${rp(c.t)}</b></div>
  <div class="kb"><div class="kbl"><table><tr><td>Nama Penerima</td><td>: ${esc(r.nama)}</td></tr><tr><td>Jabatan</td><td>: ${esc(r.jabatan)}</td></tr><tr><td>Jumlah Honor</td><td>: Rp ${rp(c.j)}</td></tr><tr><td>Potongan Pajak</td><td>: Rp ${rp(c.p)}</td></tr><tr><td>Bank / Rekening</td><td>: ${esc(r.bank)} ${esc(r.norek)}</td></tr></table></div>
  <div class="kbr"><div>${kota}, ........................ ${esc(thn)}<br>Penerima,</div>${mat?'<div class="mt">MATERAI<br>Rp10.000</div>':'<div></div>'}<div><b><u>${esc(r.nama)}</u></b></div></div></div></div>`}).join('')+'</div>';
  const K=cur.rows.map(calc);$('stats').innerHTML=st([['Kwitansi',K.length],['Total Dibayar','Rp '+rp(K.reduce((a,c)=>a+c.t,0))],['Perlu Materai',K.filter(c=>c.t>5000000).length]])}
}
function tb(n){const s=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];n=Math.floor(n);
 if(n<12)return s[n];if(n<20)return tb(n-10)+' belas';if(n<100)return tb(Math.floor(n/10))+' puluh '+tb(n%10);if(n<200)return 'seratus '+tb(n-100);
 if(n<1000)return tb(Math.floor(n/100))+' ratus '+tb(n%100);if(n<2000)return 'seribu '+tb(n-1000);if(n<1e6)return tb(Math.floor(n/1000))+' ribu '+tb(n%1000);return tb(Math.floor(n/1e6))+' juta '+tb(n%1e6)}

/* ===== PERSIAPAN SP3B ===== */
const SP_LS='sp3b_bku_data',SP_W='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',SP_C=['#e3f2fd','#fff3e0','#e8f5e9','#f3e5f5','#fff9c4','#fce4ec','#e0f7fa','#efebe9'];
let spRows=[],spMeta={},spSel=new Set(),spCodes=[],spIn=false,spDate=null,spSort=null,spTmp=new Set(),spOpen=new Set(),spPQ='';
const spSave=()=>{try{localStorage.setItem(SP_LS,JSON.stringify({rows:spRows,meta:spMeta}))}catch(e){}};
function spInit(){if(!spIn){spIn=true;try{const d=JSON.parse(localStorage.getItem(SP_LS)||'null');if(d){spRows=d.rows||[];spMeta=d.meta||{}}}catch(e){}
 spRows.forEach(r=>{if(!r.iso)r.iso=r.y+'-'+r.b+'-'+r.h});
 document.addEventListener('click',e=>{const p=$('sp_pop');if(!p.classList.contains('hide')&&!p.contains(e.target))spPClose()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')spPClose()});addEventListener('resize',spPClose)}spRender()}
const SP_DT=/^(\d{2})-(\d{2})-(\d{4})$/,SP_MN=/^-?\d{1,3}(\.\d{3})*(,\d+)?$/,SP_KG=/^\d{2}\.\d{2}\.\d{2}\.?$/,SP_KR=/^\d(\.\d{1,2}){3,}\.?\d*$/,SP_NB=/^[A-Z]{2,}\d+$/;
const spNm=s=>parseFloat(s.replace(/\./g,'').replace(',','.'))||0,spRe=i=>i.x+i.w;
function spLines(it){const L=[];it.slice().sort((a,b)=>b.y-a.y||a.x-b.x).forEach(i=>{const l=L.find(z=>Math.abs(z.y-i.y)<3);l?l.a.push(i):L.push({y:i.y,a:[i]})});return L.map(l=>l.a.sort((a,b)=>a.x-b.x).map(i=>i.s).join(' '))}
function spMetaOf(it){const T=spLines(it).join('\n'),m=r=>((T.match(r)||[])[1]||'').trim();return{npsn:m(/NPSN\s*:?\s*(\d{6,10})/i),nama:m(/Nama Sekolah\s*:?\s*(.+)/i),dana:m(/Sumber Dana\s*:?\s*(.+)/i),thn:m(/TAHUN\s*:?\s*(\d{4})/i)}}
function spRec(r){const a=r.a.slice().sort((p,q)=>q.y-p.y||p.x-q.x),mo=a.filter(i=>SP_MN.test(i.s)).sort((p,q)=>spRe(q)-spRe(p)).slice(0,3);if(mo.length<3)return null;
 mo.sort((p,q)=>spRe(p)-spRe(q));const v=mo.map(i=>spNm(i.s)),used=new Set(mo);let kk='',kr='',nb='',ki=null;
 a.forEach(i=>{if(used.has(i))return;if(!kk&&SP_KG.test(i.s)){kk=i.s;used.add(i)}else if(!ki&&SP_KR.test(i.s)){ki=i;kr=i.s;used.add(i)}else if(!nb&&SP_NB.test(i.s)){nb=i.s;used.add(i)}});
 if(ki)a.forEach(i=>{if(!used.has(i)&&/^\d{1,4}$/.test(i.s)&&Math.abs((i.x+i.w/2)-(ki.x+ki.w/2))<Math.max(ki.w*.6,15)){kr+=i.s;used.add(i)}});
 const m=r.d.s.match(SP_DT);
 return{tg:r.d.s,h:m[1],b:m[2],y:m[3],iso:m[3]+'-'+m[2]+'-'+m[1],kk:kk.replace(/\.$/,''),kr:kr.replace(/\.$/,'')||'(tanpa kode)',nb,ur:a.filter(i=>!used.has(i)&&i!==r.d).map(i=>i.s).join(' '),pm:v[0],pl:v[1],sd:v[2]}}
function spPage(it){let cut=-1e9;it.forEach(i=>{if(i.s==='Jumlah'||/^BKU Tahun/.test(i.s)||/^Halaman\s*\d/.test(i.s))cut=Math.max(cut,i.y)});it=it.filter(i=>i.y>cut+4&&!(i.w>0&&i.w/i.s.length>14));
 const nu=it.filter(i=>/^[1-8]$/.test(i.s)),nr=nu.filter(i=>nu.filter(j=>Math.abs(j.y-i.y)<2).length>=6);it=it.filter(i=>nr.indexOf(i)<0);
 const ds=it.filter(i=>SP_DT.test(i.s));if(!ds.length)return[];const x0=Math.min(...ds.map(i=>i.x)),D=ds.filter(i=>i.x-x0<25).sort((a,b)=>b.y-a.y);
 const gp=D.slice(1).map((d,i)=>D[i].y-d.y).filter(g=>g>1).sort((a,b)=>a-b),gm=gp.length?gp[0]:14,lim=Math.min(gm*1.7,30),R=D.map(d=>({d,a:[]}));
 it.forEach(i=>{if(D.indexOf(i)>-1)return;let b=null,bd=1e9;R.forEach(r=>{const dd=Math.abs(r.d.y-i.y);if(dd<bd){bd=dd;b=r}});if(b&&bd<=lim)b.a.push(i)});
 return R.map(spRec).filter(Boolean)}
async function spParse(f){const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;let rows=[],meta={};
 for(let p=1;p<=pdf.numPages;p++){const tc=await(await pdf.getPage(p)).getTextContent(),it=tc.items.filter(i=>Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01).map(i=>({s:String(i.str).trim(),x:i.transform[4],y:i.transform[5],w:i.width})).filter(i=>i.s);if(p===1)meta=spMetaOf(it);rows=rows.concat(spPage(it))}
 return{rows,meta}}
async function spImport(inp){const fs=[...inp.files];inp.value='';if(!fs.length)return;if(!window.pdfjsLib)return toast('Library PDF belum termuat, periksa koneksi internet');
 pdfjsLib.GlobalWorkerOptions.workerSrc=SP_W;$('ld').style.display='block';
 try{let rows=[],meta={};for(const f of fs){const r=await spParse(f);rows=rows.concat(r.rows);if(!meta.npsn)meta=r.meta}
  if(!rows.length){toast('Tidak ada transaksi terbaca. Pastikan file BKU Tahunan berupa PDF teks (bukan hasil scan)');return}
  let bad=0;rows.forEach((r,i)=>{r.ok=true;if(i&&Math.abs(rows[i-1].sd+r.pm-r.pl-r.sd)>.5){r.ok=false;bad++}});
  spRows=rows;spMeta=meta;spSel=new Set();spDate=null;spSort=null;['sp_kk','sp_nb'].forEach(i=>$(i).value='');$('sp_q').value='';spSave();spRender();
  toast(rows.filter(spNz).length+' transaksi (belanja tanpa pajak & kode kosong), '+new Set(rows.filter(spNz).map(r=>r.kr)).size+' kode rekening dibaca'+(bad?' — '+bad+' baris saldo tidak cocok, mohon periksa':' — saldo cocok semua'))}
 catch(e){toast('Gagal membaca PDF: '+(e.message||e))}finally{$('ld').style.display='none'}}
function spOpt(id,vals,all){const cv=$(id).value,u=[...new Set(vals.filter(Boolean))].sort();$(id).innerHTML='<option value="">'+all+'</option>'+u.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');$(id).value=u.indexOf(cv)>-1?cv:''}
function spStages(){const V=id=>$(id).value,d=spRows.filter(r=>spNz(r)&&(!spDate||spDate.has(r.iso))),k=d.filter(r=>!V('sp_kk')||r.kk===V('sp_kk'));
 [...spSel].forEach(c=>{if(!k.some(r=>r.kr===c))spSel.delete(c)});const c=spSel.size?k.filter(r=>spSel.has(r.kr)):k,n=c.filter(r=>!V('sp_nb')||r.nb===V('sp_nb')),q=V('sp_q').trim().toLowerCase();
 let f=q?n.filter(r=>(r.ur+' '+r.kr+' '+r.nb).toLowerCase().indexOf(q)>-1):n;
 if(spSort)f=f.slice().sort((a,b)=>(a.iso<b.iso?-1:a.iso>b.iso?1:0)*(spSort==='asc'?1:-1));
 return{d,k,c,n,f}}
function spRender(){let S=spStages();spOpt('sp_kk',S.d.map(r=>r.kk),'Semua');S=spStages();spOpt('sp_nb',S.c.map(r=>r.nb),'Semua');S=spStages();
 const R=spRows,M=spMeta,info=$('sp_info'),db=$('sp_db');db.textContent=spDate?'📅 '+spDate.size+' tanggal dipilih ▾':'📅 Semua Tanggal ▾';db.classList.toggle('y',!!spDate);
 if(!R.length){info.innerHTML='';$('sp_stats').innerHTML='';$('sp_code').innerHTML='';$('sp_doc').innerHTML='<div class="sp-em"><div style="font-size:56px">📑</div><b style="font-size:16px">Belum ada data BKU</b><br>Klik <b>Import File PDF</b> lalu pilih file Buku Kas Umum Tahunan (PDF).</div>';return}
 const hb=R.filter(spBlank).length,ht=spTaxOn?0:R.filter(r=>!spBlank(r)&&spTax(r)).length;
 info.innerHTML=`<b>${esc(M.nama||'-')}</b> &nbsp;•&nbsp; NPSN ${npsM(M.npsn)} &nbsp;•&nbsp; ${esc(M.dana||'-')} &nbsp;•&nbsp; Tahun ${esc(M.thn||'-')}`+(hb||ht?`<br><small style="color:#64748b">Disembunyikan otomatis: ${hb} baris kode rekening kosong${ht?', '+ht+' baris pajak (PPN/PPh Siplah)':''}</small>`:'');
 const sum=(a,k)=>a.reduce((t,r)=>t+r[k],0),G={};S.k.forEach(r=>{const g=G[r.kr]=G[r.kr]||{kr:r.kr,n:0,pm:0,pl:0};g.n++;g.pm+=r.pm;g.pl+=r.pl});
 spCodes=Object.values(G).sort((a,b)=>a.kr.localeCompare(b.kr));const ci={};spCodes.forEach((g,i)=>ci[g.kr]=SP_C[i%SP_C.length]);
 $('sp_stats').innerHTML=st([['Total Transaksi',R.filter(spNz).length],['Hasil Filter',S.f.length],['Penerimaan','Rp '+rp(sum(S.f,'pm'))],['Pengeluaran','Rp '+rp(sum(S.f,'pl'))]]);
 $('sp_code').innerHTML=`<div class="sp-h"><span>🔢 Kode Rekening <small>(${spCodes.length} kode sesuai filter tanggal/kegiatan — klik baris untuk memilih)</small></span><span class="sp-np"><button class="btn g" onclick="spAll()">Pilih Semua</button> <button class="btn" onclick="spNone()">Kosongkan</button></span></div>
 <div class="sp-tw" style="max-height:34vh"><table class="sp-t" style="min-width:560px"><thead><tr><th></th><th>KODE REKENING</th><th>JML TRANSAKSI</th><th>PENERIMAAN</th><th>PENGELUARAN</th></tr></thead><tbody>`+(spCodes.map((g,i)=>`<tr class="${spSel.has(g.kr)?'sel':''}" style="cursor:pointer" onclick="spTog(${i})"><td class="c"><input type="checkbox" style="pointer-events:none" ${spSel.has(g.kr)?'checked':''}></td><td style="background:${ci[g.kr]}"><b>${esc(g.kr)}</b></td><td class="c">${g.n}</td><td class="n">${rp(g.pm)}</td><td class="n">${rp(g.pl)}</td></tr>`).join('')||'<tr><td colspan="5" class="sp-em">Tidak ada data pada filter ini</td></tr>')+`</tbody><tfoot><tr><td colspan="2">${spSel.size?'TOTAL '+spSel.size+' KODE TERPILIH':'TOTAL SEMUA KODE'}</td><td class="c">${S.c.length}</td><td class="n">${rp(sum(S.c,'pm'))}</td><td class="n">${rp(sum(S.c,'pl'))}</td></tr></tfoot></table></div>`;
 $('sp_doc').innerHTML=`<div class="sp-h"><span>📋 Rincian Transaksi <small>(${S.f.length} baris)</small></span></div><div class="sp-tw"><table class="sp-t"><thead><tr><th>NO</th><th style="white-space:nowrap">TANGGAL<button class="sp-fb ${spDate?'on':''}" onclick="spPop(event)" title="Filter tanggal">${spSort==='asc'?'↑':spSort==='desc'?'↓':'▾'}</button></th><th>KODE KEGIATAN</th><th>KODE REKENING</th><th>NO. BUKTI</th><th>URAIAN</th><th>PENERIMAAN</th><th>PENGELUARAN</th><th>SALDO</th></tr><tr class=\"sp-nr\"><th></th>${[1,2,3,4,5,6,7,8].map(n=>'<th>'+n+'</th>').join('')}</tr></thead><tbody>`+
 (S.f.map((r,i)=>`<tr><td class="c">${i+1}</td><td class="c">${r.tg}</td><td class="c">${esc(r.kk)}</td><td class="c" style="background:${ci[r.kr]||'#fff'}">${esc(r.kr)}</td><td class="c">${esc(r.nb)}</td><td>${esc(r.ur)}</td><td class="n">${rp(r.pm)}</td><td class="n">${rp(r.pl)}</td><td class="n">${rp(r.sd)}${r.ok===false?' <span class="sp-bad" title="Saldo tidak cocok dengan baris sebelumnya">⚠</span>':''}</td></tr>`).join('')||'<tr><td colspan="9" class="sp-em">Tidak ada data pada filter ini</td></tr>')+
 `</tbody><tfoot><tr><td colspan="6">TOTAL (${S.f.length} baris)</td><td class="n">${rp(sum(S.f,'pm'))}</td><td class="n">${rp(sum(S.f,'pl'))}</td><td></td></tr></tfoot></table></div>`}
/* --- Filter tanggal gaya Excel --- */
var spZero=false;const spBlank=r=>!r.kr||r.kr==='(tanpa kode)'||!/\d/.test(r.kr),spTaxRe=/\b(ppn|pph|pph\s*2[123]|pajak|pjk|ntpn|e-?billing|pb\s*1|pasal\s*2[123]|ppn\s*siplah)\b/i,spTaxEx=/kendaraan|stnk|bumi|bangunan|pbb|bermotor/i,
/* Baris "Terima/Setor ..." berisi PPN/PPh/pajak/SIPLah = baris pajak, apa pun kata lain di uraiannya (mis. "...Bangunan dan Ruang"); pengecualian spTaxEx (PBB, STNK, dll.) hanya untuk pembayaran pajak biasa */
spTaxTS=/^\s*(terima|setor)\b/i,spTaxTS2=/\b(ppn|pph|pajak|pjk)\b|siplah/i,
spTax=r=>{const u=r.ur||'';return(spTaxTS.test(u)&&spTaxTS2.test(u))||(spTaxRe.test(u)&&!spTaxEx.test(u))},spTaxOn=false,
spNz=r=>!spBlank(r)&&(spTaxOn||!spTax(r))&&(spZero||r.pm||r.pl),spAD=()=>[...new Set(spRows.filter(spNz).map(r=>r.iso))].sort(),spLab=d=>d.slice(8)+'-'+d.slice(5,7)+'-'+d.slice(0,4),spMn=d=>BLN[+d.slice(5,7)-1];
function spVis(){const q=spPQ.toLowerCase(),A=spAD();return q?A.filter(d=>(spLab(d)+' '+spMn(d)+' '+d.slice(0,4)).toLowerCase().indexOf(q)>-1):A}
function spPT(){const V=spVis(),q=!!spPQ,t=$('sp_pt'),sc=t.scrollTop,S=a=>{const n=a.filter(d=>spTmp.has(d)).length;return n?(n===a.length?1:2):0};
 const row=(k,l,lab,lv,ex)=>`<div class="pp-r" style="padding-left:${lv*18}px"><span class="pp-x" ${ex===undefined?'':`onclick="spPX('${k}')"`}>${ex===undefined?'':ex?'−':'+'}</span><label><input type="checkbox" data-s="${S(l)}" ${S(l)===1?'checked':''} onchange="spPC('${k}',this.checked)"> ${lab}</label></div>`;
 let h=V.length?row('all',V,q?'(Pilih Semua Hasil Pencarian)':'(Pilih Semua)',0):'<div class="pp-r">Tidak ada hasil</div>';
 [...new Set(V.map(d=>d.slice(0,4)))].forEach(y=>{const ly=V.filter(d=>d.startsWith(y)),oy=q||spOpen.has(y);h+=row(y,ly,y,1,oy);
  if(oy)[...new Set(ly.map(d=>d.slice(0,7)))].forEach(m=>{const lm=ly.filter(d=>d.startsWith(m)),om=q||spOpen.has(m);h+=row(m,lm,spMn(m),2,om);
   if(om)lm.forEach(d=>{h+=row(d,[d],d.slice(8),3)})})});
 t.innerHTML=h;t.querySelectorAll('input[data-s="2"]').forEach(i=>i.indeterminate=true);t.scrollTop=sc}
function spPC(k,on){const L=k==='all'?spVis():spVis().filter(d=>d.startsWith(k));L.forEach(d=>on?spTmp.add(d):spTmp.delete(d));spPT()}
function spPX(k){spOpen.has(k)?spOpen.delete(k):spOpen.add(k);spPT()}
function spPS(){spPQ=$('sp_ps').value.trim();spTmp=new Set(spPQ?spVis():spAD());spPT()}
function spPop(ev){ev.stopPropagation();if(!spRows.length)return;spTmp=new Set(spDate||spAD());spPQ='';$('sp_ps').value='';spOpen=new Set(spAD().map(d=>d.slice(0,4)));
 $('sp_clr').style.opacity=spDate?1:.4;const p=$('sp_pop');p.classList.remove('hide');spPT();const r=ev.currentTarget.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
 let l=Math.min(r.left,innerWidth-w-8),t=r.bottom+4;if(innerWidth<600)l=(innerWidth-w)/2;if(t+h>innerHeight)t=Math.max(8,innerHeight-h-8);p.style.left=Math.max(8,l)+'px';p.style.top=t+'px'}
function spPClose(){const p=$('sp_pop');if(p)p.classList.add('hide')}
function spPOk(){if(!spTmp.size)return toast('Pilih minimal satu tanggal');spDate=spTmp.size===spAD().length?null:new Set(spTmp);spPClose();spRender()}
function spPSort(d){spSort=d;spPClose();spRender()}
function spPClr(){if(!spDate)return;spDate=null;spPClose();spRender()}
function spTog(i){const c=spCodes[i].kr;spSel.has(c)?spSel.delete(c):spSel.add(c);spRender()}
function spAll(){spCodes.forEach(g=>spSel.add(g.kr));spRender()}
function spNone(){spSel=new Set();spRender()}
function spReset(){spDate=null;spSort=null;['sp_kk','sp_nb'].forEach(i=>$(i).value='');$('sp_q').value='';spSel=new Set();spRender()}
function spDel(){if(!spRows.length)return toast('Belum ada data');ask('Hapus data BKU yang sudah diimpor?',1).then(y=>{if(!y)return;spRows=[];spMeta={};spSel=new Set();spDate=null;spSort=null;try{localStorage.removeItem(SP_LS)}catch(e){}spRender();toast('Data SP3B dihapus')})}
function xl(){if(!window.XLSX)return toast('Library Excel belum termuat, periksa koneksi internet');
 g('getSummary').then(sm=>{const ls=sm.lembaga||[];if(!ls.length)return toast('Belum ada data untuk diexport');toast('Menyiapkan Excel...');
  const rows=[['npsn','nama_sekolah','nama_kepala','nama_bendahara','nama_guru','jabatan','honor','bank','rekening']];
  const ch=i=>i>=ls.length?Promise.resolve():Promise.all(ls.slice(i,i+6).map(l=>g('getLembaga',l.npsn))).then(rs=>{rs.forEach((r,j)=>{(r.rows||[]).forEach(x=>rows.push([ls[i+j].npsn,r.lembaga,(r.set||{}).kepsek||'',(r.set||{}).bend||'',x.nama,x.jabatan,x.satuan,x.bank,x.norek]))});return ch(i+6)});
  ch(0).then(()=>{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'DATA');XLSX.writeFile(wb,'DATA_BOSP.xlsx')})})}
function bk(){g('backupData').then(()=>toast('Backup diunduh sebagai file .json (berisi data yang Anda ubah di perangkat ini)'))}
function rs(i){const f=i.files[0];if(!f)return;ask('Data saat ini akan diganti. Lanjutkan?',1).then(y=>{if(!y){i.value='';return}const r=new FileReader();r.onload=()=>g('restoreData',r.result).then(n=>{toast(n+' baris dipulihkan');summary()});r.readAsText(f);i.value=''})}

/* ===== Import RKAS Triwulan ===== */
const RK_LS='rkas_triwulan_data',RK_NUM=/^-?\d[\d.]*(,\d+)?$/;
let rkRows=[],rkMeta={},rkEx={},rkIn=false,rkTot=null;
const rkN=s=>{s=String(s).trim();const ng=s[0]==='-';s=s.replace(/^-/,'');let v;if(s.indexOf(',')>-1)v=parseFloat(s.replace(/\./g,'').replace(',','.'));else v=/^\d{1,3}(\.\d{3})+$/.test(s)?parseInt(s.replace(/\./g,''),10):parseFloat(s);return(ng?-1:1)*(v||0)};
const rkSave=()=>{try{localStorage.setItem(RK_LS,JSON.stringify({rows:rkRows,meta:rkMeta,ex:rkEx,tot:rkTot}))}catch(e){}};
const rkFmt=n=>Number(n||0).toLocaleString('id-ID');
function rkInit(){if(!rkIn){rkIn=true;try{const d=JSON.parse(localStorage.getItem(RK_LS)||'null');if(d){rkRows=d.rows||[];rkMeta=d.meta||{};rkEx=d.ex||{};rkTot=d.tot||null}}catch(e){}}rkRender()}

/* ---------- Parser PDF ---------- */
function rkJoin(a){a=a.slice().sort((p,q)=>p.x-q.x);let o='';a.forEach((i,k)=>{if(k){const g=i.x-(a[k-1].x+a[k-1].w);o+=g>1.5?' ':''}o+=i.s});return o.trim()}
function rkBounds(it){const d=it.filter(i=>/^[1-4]$/.test(i.s)&&i.x>600);let best=null;d.forEach(a=>{const g=d.filter(b=>Math.abs(b.y-a.y)<1.5);if(g.length>=4&&(!best||g.length>best.length))best=g});
 let R=[724.6,784,843.4,903.2],hy=1e9;if(best){const g=best.slice().sort((p,q)=>p.x-q.x).slice(0,4);R=g.map(i=>i.x+i.w/2+28.2);hy=g[0].y}
 return{R,hy,hb:R[0]-30,b:[(R[0]+R[1])/2,(R[1]+R[2])/2,(R[2]+R[3])/2]}}
function rkCol(r,B){if(r<=B.hb)return'h';return r<=B.b[0]?0:r<=B.b[1]?1:r<=B.b[2]?2:3}
function rkRow(a,B){const o={no:'',base:'',suf:[],kp:[],ur:[],sat:[],vol:0,tarif:0,harga:0,tw:[0,0,0,0],volSeen:false};
 a.sort((p,q)=>q.y-p.y||p.x-q.x).forEach(i=>{const s=i.s,r=i.x+i.w;
  if(i.x<60){if(/^\d+\.$/.test(s)&&!o.no)o.no=s.replace('.','');return}
  if(i.x<100){if(/^\d\.\d/.test(s))o.base=s;else if(/^\d{2,6}$/.test(s))o.suf.push(s);return}
  if(i.x<168){if(/^\d{2,3}\.?$/.test(s))o.kp.push(i);return}
  if(i.x<470){o.ur.push(s);return}
  const m=s.match(/^(-?\d[\d.,]*)\s+(\S.*)$/);
  if(m&&i.x<560){o.vol=rkN(m[1]);o.volSeen=true;o.sat.push(m[2]);return}
  if(RK_NUM.test(s)){const v=rkN(s);if(r<=545){o.vol=v;o.volSeen=true}else if(r<=630)o.tarif=v;else{const c=rkCol(r,B);if(c==='h')o.harga=v;else o.tw[c]=v}return}
  o.sat.push(s)});
 return o}
function rkSatJoin(p){let o='';p.forEach((s,k)=>{if(!k){o=s;return}const prev=p[k-1];o+=(/\s|\/|-/.test(prev)||prev.length<6)?' '+s:s});return o.trim()}
function rkFinal(o){const kp=o.kp.sort((p,q)=>p.x-q.x).map(i=>i.s).join('');const kpc=kp.replace(/\.$/,'');
 const r={no:o.no,kp:kpc,ur:o.ur.join(' ').replace(/\s+/g,' ').trim(),harga:o.harga,tw:o.tw};
 if(o.base){r.t='i';r.rek=o.base+kp+(/\.$/.test(kp)?'':'.')+o.suf.join('');r.vol=o.vol;r.sat=rkSatJoin(o.sat);r.tarif=o.tarif}
 else{r.t='h';r.lvl=kpc?kpc.split('.').length:1;r.rek=''}
 return r}
function rkMetaOf(it){const val=lab=>{const l=it.find(i=>i.s===lab&&i.x<80);if(!l)return'';return rkJoin(it.filter(i=>Math.abs(i.y-l.y)<2.5&&i.x>130&&i.s!==':'))};
 const m={npsn:val('NPSN'),nama:val('Nama Sekolah'),alamat:val('Alamat'),kab:val('Kabupaten'),prov:val('Provinsi'),tw:val('Triwulan'),thn:'',dana:'',pen:[],penTotal:0};
 it.forEach(i=>{const t=i.s.match(/TAHUN ANGGARAN\s*:?\s*(\d{4})/i);if(t)m.thn=t[1]});
 const sd=it.find(i=>/^Sumber Dana/i.test(i.s));if(sd)m.dana=(sd.s.replace(/Sumber Dana\s*:?/i,'')+' '+rkJoin(it.filter(i=>Math.abs(i.y-sd.y)<2.5&&i.x>sd.x+sd.w+2))).trim();
 const tp=it.find(i=>/^Total Penerimaan/i.test(i.s)),hd=it.find(i=>i.s==='Penerimaan'&&i.x>150&&i.x<400);
 if(tp){m.penTotal=rkN((it.filter(i=>Math.abs(i.y-tp.y)<2.5&&RK_NUM.test(i.s)&&i.x>400).pop()||{s:'0'}).s);
  if(hd){const ys=[...new Set(it.filter(i=>i.y<hd.y-4&&i.y>tp.y+3).map(i=>Math.round(i.y)))].sort((a,b)=>b-a);
   const ln=[];ys.forEach(y=>{const g=it.filter(i=>Math.abs(i.y-y)<=2.5&&i.y<hd.y-4&&i.y>tp.y+3);if(!ln.some(l=>Math.abs(l.y-y)<=2.5))ln.push({y,g})});
   ln.forEach(l=>{const kode=l.g.filter(i=>i.x<100&&/^\d\.\d/.test(i.s)).map(i=>i.s).join(''),nm=rkJoin(l.g.filter(i=>i.x>=100&&i.x<490)),am=l.g.filter(i=>i.x>=490&&RK_NUM.test(i.s)).pop();
    if(kode||nm)m.pen.push({kode,nama:nm,jml:am?rkN(am.s):0})})}}
 return m}
function rkSign(it,m){const find=re=>it.find(i=>re.test(i.s));
 const who=lab=>{const l=find(lab);if(!l)return{nama:'',nip:''};const nm=it.filter(i=>i.y<l.y-40&&i.y>l.y-110&&i.x>l.x-120&&i.x<l.x+200&&!/^NIP/.test(i.s));
  const nipL=it.filter(i=>/^NIP/.test(i.s)&&Math.abs(i.x-l.x)<150)[0];let nip='';if(nipL){nip=(nipL.s.replace(/^NIP\s*:?/,'')+' '+rkJoin(it.filter(i=>Math.abs(i.y-nipL.y)<2.5&&i.x>nipL.x+nipL.w&&i.x<nipL.x+nipL.w+250&&!/^NIP/.test(i.s)))).trim()}
  return{nama:rkJoin(nm),nip}};
 const k=who(/^(Plt\.?\s*)?Kepala Sekolah/i),b=who(/^Bendahara/);{const jl=find(/^(Plt\.?\s*)?Kepala Sekolah/i);m.jabKs=jl?(/^Plt/i.test(jl.s)?'Plt. Kepala Sekolah':'Kepala Sekolah'):''}m.kepsek=k.nama;m.nipKs=k.nip;m.bend=b.nama;m.nipBd=b.nip;
 const dl=find(/^Kec\.\s/);if(dl){m.ttd=rkJoin(it.filter(i=>Math.abs(i.y-dl.y)<2.5&&i.x>=dl.x-2))}}
async function rkParse(f){const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
 const out=[];let meta={},tot=null,done=false;
 for(let p=1;p<=pdf.numPages;p++){const tc=await(await pdf.getPage(p)).getTextContent();
  const it=tc.items.filter(i=>Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01).map(i=>({s:String(i.str).trim(),x:i.transform[4],y:i.transform[5],w:i.width})).filter(i=>i.s);
  if(p===1)meta=rkMetaOf(it);if(p===pdf.numPages)rkSign(it,meta);
  if(done)continue;
  const B=rkBounds(it),ft=it.filter(i=>/^Halaman\s*\d/.test(i.s)||/^Kertas Kerja per/i.test(i.s)),fy=ft.length?Math.max(...ft.map(i=>i.y)):-1e9;
  let body=it.filter(i=>i.y<B.hy-3&&i.y>fy+6);
  const jl=body.find(i=>i.s==='Jumlah'&&i.x>250&&i.x<420);
  if(jl){tot={harga:0,tw:[0,0,0,0]};body.filter(i=>Math.abs(i.y-jl.y)<2.5&&i.x>600&&RK_NUM.test(i.s)).forEach(i=>{const c=rkCol(i.x+i.w,B);if(c==='h')tot.harga=rkN(i.s);else tot.tw[c]=rkN(i.s)});body=body.filter(i=>i.y>jl.y+3);done=true}
  const st=body.filter(i=>i.x<60&&/^\d+\.$/.test(i.s)).sort((a,b)=>b.y-a.y),G=st.map(()=>[]),orph=[];
  body.forEach(i=>{let k=-1;st.forEach((s,j)=>{if(s.y>=i.y-3)k=j});k<0?orph.push(i):G[k].push(i)});
  if(orph.length&&out.length){const o=rkRow(orph,B),last=out[out.length-1];if(o.ur.length)last.ur=(last.ur+' '+o.ur.join(' ')).trim();if(last.t==='i'&&o.suf.length)last.rek+=o.suf.join('');if(o.sat.length)last.sat=rkSatJoin([last.sat].concat(o.sat))}
  G.forEach(g=>{const r=rkFinal(rkRow(g,B));out.push(r)})}
 /* hierarki */
 const stk=[];out.forEach((r,i)=>{if(r.t==='h'){while(stk.length&&out[stk[stk.length-1]].lvl>=r.lvl){out[stk.pop()].end=i}stk.push(i)}});stk.forEach(k=>out[k].end=out.length);
 return{rows:out,meta,tot}}
function rkCheck(rows,tot){let bad=0;const it=rows.filter(r=>r.t==='i');
 it.forEach(r=>{const s=r.tw.reduce((a,b)=>a+b,0);if(Math.abs(s-r.harga)>.5)bad++});
 rows.forEach((h,i)=>{if(h.t!=='h')return;for(let c=0;c<4;c++){let s=0;for(let j=i+1;j<h.end;j++)if(rows[j].t==='i')s+=rows[j].tw[c];if(Math.abs(s-h.tw[c])>.5){bad++;break}}});
 let tm=true;if(tot)for(let c=0;c<4;c++){const s=it.reduce((a,r)=>a+r.tw[c],0);if(Math.abs(s-tot.tw[c])>.5)tm=false}
 return{bad,tm}}
async function rkImport(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!window.pdfjsLib)return toast('Library PDF belum termuat, periksa koneksi internet');
 pdfjsLib.GlobalWorkerOptions.workerSrc=SP_W;$('ld').style.display='block';
 try{const r=await rkParse(f);if(!r.rows.some(x=>x.t==='i')){toast('Tidak ada uraian belanja terbaca. Pastikan file berupa PDF Kertas Kerja RKAS per Triwulan (bukan hasil scan)');return}
  rkRows=r.rows;rkMeta=r.meta;rkTot=r.tot;rkEx={};rkSave();rkRender();const c=rkCheck(r.rows,r.tot),n=r.rows.filter(x=>x.t==='i').length;
  const sn=siOnRkasSafe();toast(n+' uraian belanja dibaca'+(c.bad?' — '+c.bad+' baris/jumlah tidak cocok, mohon periksa':(r.tot&&c.tm?' — total cocok dengan PDF':''))+sn);setTimeout(()=>{rkPenerimaSync(true)},60)}
 catch(e){toast('Gagal membaca PDF: '+(e.message||e))}finally{$('ld').style.display='none'}}

/* ===== Penerima honor otomatis dari RKAS: nama pada baris Honor -> data lembaga (dipakai Absen, SPJ Honor & Kwitansi) ===== */
const rkNK=s=>String(s||'').toLowerCase().replace(/\b(s|m|dr|drs|dra|h|hj|st|se|sh|sag|spd|mpd|spdi|skom|ssi|sos|sip|amd|kom|pd|i|ag|ip)\b/g,' ').replace(/[^a-z]+/g,'');
const rkSame=(a,b)=>{a=rkNK(a);b=rkNK(b);return !!a&&!!b&&(a===b||(Math.min(a.length,b.length)>=8&&(a.indexOf(b)===0||b.indexOf(a)===0)))};
function rkPenerima(){const tw=+($('tw')&&$('tw').value)||1,out=[];let hon=0;
 rkRows.forEach((r,i)=>{if(r.t!=='i')return;const code=siGk(siCode(r.rek));
  let hd='';for(let k=i-1;k>=0;k--)if(rkRows[k].t==='h'){hd=rkRows[k].ur||'';break}
  const byCode=code===SI_HON||Object.keys(siS.grp||{}).some(k=>siGk(k)===code&&(siS.grp[k]||{}).per==='guru');
  const byHdr=/honor/i.test(hd)&&/bulan/i.test(r.sat||'');
  if(!byCode&&!byHdr)return;hon++;
  if(SI_LOMBA.test(r.ur+' '+hd)||siEks(i)||/\bTKA\b|tes kemampuan akademik/i.test(r.ur+' '+hd))return;const nm=siGuruNm(r.ur);if(!/[A-Z]{3,}/.test(nm)||/\b(HONOR|HONORARIUM|BELANJA|GAJI|UPAH|PEMBAYARAN|JUMLAH|TOTAL|JASA|PELATIH|INSTRUKTUR|NARASUMBER|PENGAWAS)\b/.test(nm))return;
  const v=r.tw[tw-1]||0;if(!v)return;
  const mo=r.tarif>0?r.tarif:Math.round(v/3),bln=r.tarif>0?Math.round(v/r.tarif*10)/10:3;
  const tx=hd+' '+r.ur,jab=/tenaga\s*kependidikan|tendik|operator|tata\s*usaha|\btu\b|penjaga|satpam|petugas|pustakawan|kebersihan|cleaning|staf|staff/i.test(tx)?'Tenaga Kependidikan':'Guru';
  const ex=out.find(o=>rkSame(o.nama,nm));if(ex){if(mo>ex.satuan)ex.satuan=mo;return}out.push({nama:nm,jabatan:jab,satuan:mo,bln})});
 out.hon=hon;out.tw=tw;return out}
async function rkPenerimaSync(auto){try{
 if(!rkRows.length)return auto?0:toast('Import file RKAS dulu');
 const L=rkPenerima();
 if(!L.length){if(!auto||L.hon)toast(L.hon?'Tidak ada penerima honor bernama pada Triwulan '+L.tw+' di RKAS ini (uraian honor tanpa nama atau jumlahnya 0) — isi nama lewat Tambah Penerima / Excel':'Tidak ada baris Honor per orang/bulan pada RKAS ini');return 0}
 const m=rkMeta||{},n=siGk(m.npsn)||(typeof cur!=='undefined'&&cur&&cur.npsn)||'';
 if(!n)return toast('NPSN tidak terbaca dari RKAS — isi NPSN di menu SPJ lalu klik Ambil Penerima dari RKAS');
 if(!cur||cur.npsn!==n){$('npsn').value=n;if(m.nama&&!$('nsek').value)$('nsek').value=m.nama;await load()}
 if(!cur||cur.npsn!==n)return 0;
 let add=0,upd=0,have=0,dif=0;const par=L.filter(p=>p.bln&&Math.abs(p.bln-3)>.05).map(p=>p.nama.split(',')[0]+' ('+p.bln+' bln)');
 L.forEach(p=>{const f=cur.rows.find(r=>rkSame(r.nama,p.nama));
  if(f){have++;if(!(+f.satuan)&&p.satuan){f.satuan=p.satuan;upd++}else if(+f.satuan&&p.satuan&&+f.satuan!==p.satuan)dif++;if(!f.jabatan)f.jabatan=p.jabatan}
  else{cur.rows.push({nama:p.nama,jabatan:p.jabatan,satuan:p.satuan,bank:siS.bankDef||'',norek:''});add++}});
 if(!cur.lembaga&&m.nama){cur.lembaga=String(m.nama).toUpperCase();$('nsek').value=cur.lembaga}
 if(m.kepsek&&!$('kepsek').value)$('kepsek').value=m.kepsek;if(m.bend&&!$('bend').value)$('bend').value=m.bend;
 if(add||upd||m.kepsek||m.bend){persist();if(typeof sv==='function')try{sv()}catch(e){}try{siGuruSync(true)}catch(e){}draw()}
 toast('Penerima honor dari RKAS (Triwulan '+L.tw+'): '+L.length+' orang — '+add+' ditambahkan, '+upd+' honor dilengkapi, '+have+' sudah ada'+(dif?'. '+dif+' honor berbeda dari RKAS, mohon periksa':'')+(par.length?'. Hanya sebagian bulan: '+par.join(', '):'')+(add?'. Lengkapi bank & rekening di menu SPJ.':''));return L.length}
 catch(e){toast('Gagal mengambil penerima dari RKAS: '+(e.message||e))}}

/* ---------- Pemilihan & tampilan ---------- */
const rkTw=()=>$('rk_tw').value;
const rkVal=(r,tw)=>tw==='all'?r.tw.reduce((a,b)=>a+b,0):r.tw[+tw-1];
function rkKeep(tw){const q=($('rk_q').value||'').trim().toLowerCase(),nz=$('rk_nz').value==='1',R=rkRows,keep=new Array(R.length).fill(false),stk=[];
 R.forEach((r,i)=>{if(r.t==='h'){while(stk.length&&R[stk[stk.length-1]].lvl>=r.lvl)stk.pop();stk.push(i);return}
  if(!nz&&!rkVal(r,tw))return;
  if(q&&(r.ur+' '+r.rek+' '+stk.map(k=>R[k].ur+' '+R[k].kp).join(' ')).toLowerCase().indexOf(q)<0)return;
  keep[i]=true;stk.forEach(k=>keep[k]=true)});return keep}
const rkExs=tw=>new Set(rkEx[tw]||[]);
function rkSelected(tw){const keep=rkKeep(tw),ex=rkExs(tw),R=rkRows,sel=new Array(R.length).fill(false);
 R.forEach((r,i)=>{if(r.t==='i'&&keep[i]&&!ex.has(i))sel[i]=true});
 R.forEach((r,i)=>{if(r.t==='h'){for(let j=i+1;j<r.end;j++)if(sel[j]){sel[i]=true;break}}});return sel}
function rkTog(i){const tw=rkTw(),ex=rkExs(tw);ex.has(i)?ex.delete(i):ex.add(i);rkEx[tw]=[...ex];rkSave();rkRender()}
function rkTogH(i){const tw=rkTw(),keep=rkKeep(tw),ex=rkExs(tw),h=rkRows[i],ids=[];for(let j=i+1;j<h.end;j++)if(rkRows[j].t==='i'&&keep[j])ids.push(j);
 const all=ids.every(j=>!ex.has(j));ids.forEach(j=>all?ex.add(j):ex.delete(j));rkEx[tw]=[...ex];rkSave();rkRender()}
function rkAll(on){if(!rkRows.length)return toast('Import file RKAS dahulu');const tw=rkTw(),keep=rkKeep(tw),ex=rkExs(tw);rkRows.forEach((r,i)=>{if(r.t==='i'&&keep[i])on?ex.delete(i):ex.add(i)});rkEx[tw]=[...ex];rkSave();rkRender()}
function rkDel(){if(!rkRows.length)return toast('Belum ada data');ask('Hapus data RKAS yang sudah diimpor?',1).then(y=>{if(!y)return;rkRows=[];rkMeta={};rkEx={};rkTot=null;try{localStorage.removeItem(RK_LS)}catch(e){}rkRender()})}
function rkRender(){const d=$('rk_doc'),tw=rkTw();
 if(!rkRows.length){$('rk_info').innerHTML='';$('rk_stats').innerHTML='';d.innerHTML='<div class="sp-em">Belum ada data. Klik <b>Import File PDF</b> lalu pilih file <b>Kertas Kerja RKAS per Triwulan</b> (PDF) dari ARKAS.</div>';return}
 const m=rkMeta,keep=rkKeep(tw),sel=rkSelected(tw),ex=rkExs(tw),R=rkRows,cols=tw==='all'?[0,1,2,3]:[+tw-1];
 $('rk_info').innerHTML='🏫 <b>'+esc(m.nama||'-')+'</b> &nbsp;•&nbsp; NPSN '+npsM(m.npsn)+' &nbsp;•&nbsp; Tahun Anggaran '+esc(m.thn||'-')+(m.dana?' &nbsp;•&nbsp; '+esc(m.dana):'');
 const nSel=R.filter((r,i)=>r.t==='i'&&sel[i]).length,nVis=R.filter((r,i)=>r.t==='i'&&keep[i]).length;
 const sum=c=>R.reduce((a,r,i)=>a+(r.t==='i'&&sel[i]?r.tw[c]:0),0),tot=cols.reduce((a,c)=>a+sum(c),0),yr=R.reduce((a,r,i)=>a+(r.t==='i'&&sel[i]?r.harga:0),0);
 $('rk_stats').innerHTML=st([['Uraian Terpilih',nSel+' / '+nVis],['Anggaran Setahun (terpilih)','Rp '+rkFmt(yr)],[tw==='all'?'Total Semua Triwulan':'Total Triwulan '+tw,'Rp '+rkFmt(tot)],['Penerimaan','Rp '+rkFmt(m.penTotal)]]);
 let h='<div class="sp-h"><span>📑 Kertas Kerja RKAS — '+(tw==='all'?'Semua Triwulan':'Triwulan '+tw)+'<br><small>Centang uraian belanja/kegiatan yang akan disertakan ke Excel</small></span></div><div class="sp-tw"><table class="sp-t"><thead><tr><th class="rk-np" style="width:34px">✔</th><th>Kode Rekening</th><th>Uraian</th><th>Volume</th><th>Tarif</th><th>Harga</th>'+[0,1,2,3].map(c=>'<th'+(cols.indexOf(c)>-1?' style="background:#ffe9a8"':'')+'>Tw '+(c+1)+'</th>').join('')+'</tr></thead><tbody>';
 R.forEach((r,i)=>{if(!keep[i])return;const off=r.t==='i'&&ex.has(i)?' rk-off':'';
  if(r.t==='h'){const ids=[];for(let j=i+1;j<r.end;j++)if(R[j].t==='i'&&keep[j])ids.push(j);const n=ids.filter(j=>!ex.has(j)).length;
   h+='<tr style="background:'+['','#dbe8ff','#eaf1ff','#f4f8ff'][Math.min(r.lvl,3)]+';font-weight:'+(r.lvl<3?800:700)+'"><td class="rk-np"><input type="checkbox" '+(n===ids.length?'checked':'')+' onchange="rkTogH('+i+')"'+(n&&n<ids.length?' data-ind="1"':'')+'></td><td>'+esc(r.kp)+'</td><td style="padding-left:'+(8+(r.lvl-1)*12)+'px">'+esc(r.ur)+'</td><td></td><td></td><td class="n">'+rkFmt(r.harga)+'</td>'+[0,1,2,3].map(c=>'<td class="n">'+rkFmt(r.tw[c])+'</td>').join('')+'</tr>'}
  else h+='<tr class="'+(sel[i]?'sel':'')+off+'"><td class="rk-np"><input type="checkbox" '+(ex.has(i)?'':'checked')+' onchange="rkTog('+i+')"></td><td style="font-size:11px">'+esc(r.rek)+'</td><td style="padding-left:34px">'+esc(r.ur)+'</td><td class="n">'+rkFmt(r.vol)+' '+esc(r.sat)+'</td><td class="n">'+rkFmt(r.tarif)+'</td><td class="n">'+rkFmt(r.harga)+'</td>'+[0,1,2,3].map(c=>'<td class="n"'+(cols.indexOf(c)>-1?' style="background:#fff8dc"':'')+'>'+rkFmt(r.tw[c])+'</td>').join('')+'</tr>'});
 h+='</tbody><tfoot><tr><td class="rk-np"></td><td colspan="4" class="n">JUMLAH TERPILIH</td><td class="n">'+rkFmt(yr)+'</td>'+[0,1,2,3].map(c=>'<td class="n">'+(cols.indexOf(c)>-1?rkFmt(sum(c)):'')+'</td>').join('')+'</tr></tfoot></table></div>';
 d.innerHTML=h;d.querySelectorAll('input[data-ind]').forEach(e=>{e.indeterminate=true})}

/* ---------- Pembuat lembar Excel (F4, berumus) ---------- */
const RK_L=n=>{let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
function rkBuild(tw,orient){const R=rkRows,m=rkMeta,sel=rkSelected(tw),cols=tw==='all'?[0,1,2,3]:[+tw-1],nT=cols.length,LC=9+nT,L=RK_L;
 const cells=[],merges=[],heights={},put=(r,c,o)=>{cells.push(Object.assign({r,c},o))};
 const rng=(r1,c1,r2,c2,st,v,extra)=>{for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)put(r,c,{st,v:(r===r1&&c===c1)?v:null});if(r1!==r2||c1!==c2)merges.push(L(c1)+r1+':'+L(c2)+r2)};
 const widths=[5,27,11,46,8,14,12,14,15].concat(cols.map(()=>15));
 let r=1;rng(r,1,r,LC,'title','KERTAS KERJA RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS) PER TRIWULAN');heights[r]=24;r++;
 rng(r,1,r,LC,'sub','TAHUN ANGGARAN : '+(m.thn||''));r+=2;
 const twLabel=tw==='all'?'I, II, III dan IV':['','I','II','III','IV'][+tw];
 [['NPSN',m.npsn],['Nama Sekolah',m.nama],['Alamat',m.alamat],['Kabupaten',m.kab],['Provinsi',m.prov],['Triwulan',twLabel]].forEach(x=>{rng(r,1,r,3,'lbl',x[0]);put(r,4,{st:'lbl',v:': '+(x[1]||'')});merges.push('D'+r+':'+L(LC)+r);r++});
 r++;rng(r,1,r,LC,'sec','A. PENERIMAAN');r++;
 rng(r,1,r,LC,'lbl','Sumber Dana : '+(m.dana||''));r++;
 rng(r,1,r+0,1,'th','No.');rng(r,2,r,3,'th','Kode');rng(r,4,r,LC-1,'th','Penerimaan');put(r,LC,{st:'th',v:'Jumlah'});r++;
 const pen=(m.pen&&m.pen.length)?m.pen:[],p1=r;
 pen.forEach((p,k)=>{put(r,1,{st:'tdc',v:k+1});rng(r,2,r,3,'tdc',p.kode);rng(r,4,r,LC-1,'tdl',p.nama);put(r,LC,{st:'tdn',v:p.jml});r++});
 if(!pen.length){put(r,1,{st:'tdc',v:null});rng(r,2,r,3,'tdc','');rng(r,4,r,LC-1,'tdl','');put(r,LC,{st:'tdn',v:0});r++}
 rng(r,1,r,LC-1,'totl','Total Penerimaan');const penSum=pen.reduce((a,p)=>a+p.jml,0);put(r,LC,{st:'totn',f:'SUM('+L(LC)+p1+':'+L(LC)+(r-1)+')',res:penSum});r+=2;
 rng(r,1,r,LC,'sec','B. BELANJA');r++;
 const h1=r,h2=r+1;
 rng(h1,1,h2,1,'th','No. Urut');rng(h1,2,h2,2,'th','Kode Rekening');rng(h1,3,h2,3,'th','Kode Program');rng(h1,4,h2,4,'th','Uraian');rng(h1,5,h1,8,'th','Rincian Perhitungan');
 ['Volume','Satuan','Tarif','Harga'].forEach((t,k)=>put(h2,5+k,{st:'th',v:t}));rng(h1,9,h2,9,'th','Jumlah');
 if(nT>1){rng(h1,10,h1,9+nT,'th','Triwulan');cols.forEach((c,k)=>put(h2,10+k,{st:'th',v:c+1}))}else{put(h1,10,{st:'th',v:'Triwulan'});put(h2,10,{st:'th',v:cols[0]+1})}
 heights[h1]=20;heights[h2]=18;r=h2+1;
 const first=r,rowOf={},res={},hdrs=[];let no=0;
 R.forEach((x,i)=>{if(!sel[i])return;no++;rowOf[i]=r;
  if(x.t==='h'){const st='h'+Math.min(x.lvl,3),sn=st+'n';put(r,1,{st:st+'c',v:no});put(r,2,{st:st+'c',v:''});put(r,3,{st:st+'c',v:x.kp});put(r,4,{st:st+'l',v:x.ur});for(let c=5;c<=8;c++)put(r,c,{st,v:null});
   heights[r]=Math.max(15,Math.ceil(x.ur.length/48)*13);hdrs.push({i,r,st:sn});for(let c=9;c<=LC;c++)put(r,c,{st:sn,f:null,res:0,hc:c})}
  else{const ok=Math.abs(x.vol*x.tarif-x.harga)<.5&&x.tarif>0;
   put(r,1,{st:'tdc',v:no});put(r,2,{st:'tdl',v:x.rek});put(r,3,{st:'tdc',v:x.kp});put(r,4,{st:'tdl',v:x.ur});put(r,5,{st:'tdv',v:x.vol});put(r,6,{st:'tdc',v:x.sat});put(r,7,{st:'tdn',v:x.tarif});
   put(r,8,ok?{st:'tdn',f:'E'+r+'*G'+r,res:x.harga}:{st:'tdn',v:x.harga,flag:1});
   put(r,9,{st:'tdn',f:'H'+r,res:x.harga});
   cols.forEach((c,k)=>{const v=x.tw[c];put(r,10+k,(ok&&v===x.harga&&v!==0)?{st:'tdn',f:'H'+r,res:v}:{st:'tdn',v})});
   const lines=Math.max(1,Math.ceil(x.ur.length/50),Math.ceil((x.rek||'').length/29),Math.ceil((x.sat||'').length/14));heights[r]=Math.max(15,lines*13)}
  r++});
 const last=r-1;
 hdrs.forEach(H=>{const x=R[H.i];let e=H.r;for(let j=H.i+1;j<x.end;j++)if(rowOf[j])e=rowOf[j];
  cells.filter(c=>c.r===H.r&&c.hc).forEach(c=>{const col=L(c.c);c.f='SUBTOTAL(9,'+col+(H.r+1)+':'+col+e+')';
   let s=0;for(let j=H.i+1;j<x.end;j++)if(rowOf[j]&&R[j].t==='i')s+=(c.c===9?R[j].harga:R[j].tw[cols[c.c-10]]);c.res=s;delete c.hc})});
 rng(r,1,r,8,'totl','JUMLAH');
 let gtRes=[];for(let c=9;c<=LC;c++){const col=L(c);let s=0;R.forEach((x,i)=>{if(x.t==='i'&&sel[i])s+=(c===9?x.harga:x.tw[cols[c-10]])});put(r,c,{st:'totn',f:last>=first?'SUBTOTAL(9,'+col+first+':'+col+last+')':'0',res:s})}
 const tr=r;r+=2;
 /* tanda tangan */
 const rs=Math.max(5,LC-4);const ttd=m.ttd||('Kec. '+(m.kab||'').replace(/^Kab\.\s*/i,'')+', ');
 rng(r,rs,r,LC,'sig',ttd);r+=1;
 rng(r,1,r,4,'sig','Kepala Sekolah');rng(r,rs,r,LC,'sig','Bendahara Sekolah');r+=1;
 for(let k=0;k<3;k++){rng(r,1,r,4,'sig','');rng(r,rs,r,LC,'sig','');heights[r]=20;r++}
 rng(r,1,r,4,'sigb',m.kepsek||'................');rng(r,rs,r,LC,'sigb',m.bend||'................');r++;
 rng(r,1,r,4,'sig','NIP: '+(m.nipKs||''));rng(r,rs,r,LC,'sig','NIP: '+(m.nipBd||''));
 return{name:tw==='all'?'RKAS TW 1-4':'RKAS TW '+tw,cells,merges,widths,heights,h1,h2,first,last,tr,LC,orient,
  foot:'&LKertas Kerja per Triwulan - NPSN : '+(m.npsn||'')+', Nama Sekolah : '+(m.nama||'')+'&RHalaman &P dari &N'}}

/* ---------- Penulis ExcelJS ---------- */
const RK_B={style:'thin',color:{argb:'FF000000'}},RK_BD={top:RK_B,left:RK_B,bottom:RK_B,right:RK_B};
function rkStyle(k){const f=c=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+c}}),F='Arial',NF='#,##0';
 const S={title:{font:{name:F,bold:true,size:13},al:{horizontal:'center',vertical:'middle'}},sub:{font:{name:F,bold:true,size:11},al:{horizontal:'center'}},
  lbl:{font:{name:F,size:10},al:{vertical:'middle'}},sec:{font:{name:F,bold:true,size:10.5}},
  th:{font:{name:F,bold:true,size:9.5},fill:f('DCE6F1'),bd:1,al:{horizontal:'center',vertical:'middle',wrapText:true}},
  tdc:{font:{name:F,size:9.5},bd:1,al:{horizontal:'center',vertical:'top',wrapText:true}},tdl:{font:{name:F,size:9.5},bd:1,al:{horizontal:'left',vertical:'top',wrapText:true}},
  tdn:{font:{name:F,size:9.5},bd:1,nf:NF,al:{horizontal:'right',vertical:'top'}},tdv:{font:{name:F,size:9.5},bd:1,nf:'#,##0.##',al:{horizontal:'center',vertical:'top'}},
  totl:{font:{name:F,bold:true,size:10},fill:f('FFF2CC'),bd:1,al:{horizontal:'right',vertical:'middle'}},totn:{font:{name:F,bold:true,size:10},fill:f('FFF2CC'),bd:1,nf:NF,al:{horizontal:'right',vertical:'middle'}},
  sig:{font:{name:F,size:10},al:{horizontal:'center',vertical:'middle'}},sigb:{font:{name:F,bold:true,size:10,underline:true},al:{horizontal:'center',vertical:'middle'}}};
 [['h1','BDD7EE'],['h2','DDEBF7'],['h3','F2F7FC']].forEach(a=>{const base={font:{name:F,bold:true,size:9.5},fill:f(a[1]),bd:1};S[a[0]]=Object.assign({},base);
  S[a[0]+'c']=Object.assign({},base,{al:{horizontal:'center',vertical:'top',wrapText:true}});S[a[0]+'l']=Object.assign({},base,{al:{horizontal:'left',vertical:'top',wrapText:true}});
  S[a[0]+'n']=Object.assign({},base,{nf:NF,al:{horizontal:'right',vertical:'top'}})});return S[k]||{}}
async function rkWrite(M,fname){const wb=new ExcelJS.Workbook();wb.creator='Aplikasi BOSP';wb.created=new Date();wb.calcProperties={fullCalcOnLoad:true};
 const ws=wb.addWorksheet(M.name,{views:[{state:'frozen',ySplit:M.h2,showGridLines:false}],properties:{defaultRowHeight:15},
  pageSetup:{paperSize:14,orientation:M.orient,fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.4,right:.4,top:.5,bottom:.6,header:.3,footer:.3},printTitlesRow:M.h1+':'+M.h2}});
 ws.headerFooter.oddFooter=M.foot;
 M.widths.forEach((w,i)=>{ws.getColumn(i+1).width=w});
 M.cells.forEach(c=>{const x=ws.getCell(c.r,c.c),s=rkStyle(c.st);
  if(c.f)x.value={formula:c.f,result:c.res};else if(c.v!==null&&c.v!==undefined&&c.v!=='')x.value=c.v;
  if(s.font)x.font=s.font;if(s.fill)x.fill=s.fill;if(s.bd)x.border=RK_BD;if(s.al)x.alignment=s.al;if(s.nf)x.numFmt=s.nf;
  if(c.flag){x.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFDE9D9'}}}});
 M.merges.forEach(g=>ws.mergeCells(g));
 Object.keys(M.heights).forEach(k=>{ws.getRow(+k).height=M.heights[k]});
 const buf=await wb.xlsx.writeBuffer(),blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
async function rkExport(){if(!rkRows.length)return toast('Import file RKAS dahulu');if(!window.ExcelJS)return toast('Library Excel belum termuat, periksa koneksi internet');
 const tw=rkTw(),sel=rkSelected(tw);if(!rkRows.some((r,i)=>r.t==='i'&&sel[i]))return toast('Pilih minimal satu uraian belanja');
 try{const M=rkBuild(tw,$('rk_or').value),nm=(rkMeta.nama||'sekolah').replace(/[^\w]+/g,'_');
  await rkWrite(M,'RKAS_'+(tw==='all'?'TW1-4':'TW'+tw)+'_'+nm+'_'+(rkMeta.thn||'')+'.xlsx');toast('File Excel (F4) berhasil dibuat')}
 catch(e){toast('Gagal membuat Excel: '+(e.message||e))}}

/* ===== Cetak SI (Standing Instruction) — terintegrasi RKAS ===== */
const SI_LS='si_data_v1';
const SI_LOGO_DEF=ASSET('assets/logo-si.png');const SI_DEF={tipe:'negeri',k:['PEMERINTAH KABUPATEN BEKASI','DINAS PENDIDIKAN','','','',''],logo:'',kop:'',kopW:0,kopH:0,ksN:'Rohiman Supriyadi',ksNip:'',ksNik:'',bdN:'Rafidan Athari Supriyadi',bdNip:'',bdNik:'',rekAn:'',rekNo:'',bankTujuan:'Bank bjb Cabang Babelan',bankDef:'BJB',sd:'',kota:'Bekasi',tgl:'',tglTxt:'',nomor:'',nomA:'',nomB:'',nomRT:'',sifat:'Biasa',lamp:'1 Berkas',dana:'BOSP Reguler',thn:'',npsn:'',eks:{'03.03.06':'Pelatih/Instruktur Pramuka','03.03.07':'Pelatih/Instruktur Paskibra'},ppn:11,p22:1.5,p23:2,p21:5,batas:2000000,ver:6,grp:{'5.1.02.02.01.0013':{brg:'Honor Guru Bulan {bulan}',pay:'',bank:'',rek:'',on:true,per:'guru'},'5.1.02.01.01.0024':{brg:'Belanja Bahan Habis Pakai ATK',pay:'Bahan Habis Pakai',bank:'',rek:'',on:true},'5.2.05.01.01.0001':{brg:'Pengadaan Buku Teks Utama/Pendamping Peserta Didik',pay:'',bank:'',rek:'',on:true}}};
let siS=JSON.parse(JSON.stringify(SI_DEF)),siD={},siTw='1',siIn=false,siMig=false;
const SI_HON='510202010013';
/* Nama uraian kegiatan GLOBAL per kode rekening (dipakai di SI Non Tunai, Tunai & Pajak). Bisa diubah di panel "Pengelompokan per Kode Rekening". */
const SI_NAMA={'510202010013':'Honor Guru Bulan {bulan}','520501010001':'Pengadaan Buku Teks Utama/Pendamping Peserta Didik','510201010024':'Belanja Bahan Habis Pakai ATK','510201010025':'Belanja Kertas dan Cover','510201010026':'Belanja Bahan Cetak','510201010031':'Belanja Alat Listrik','510201010037':'Belanja Obat-obatan','510201010005':'Pengadaan Alat Permainan Edukatif (APE)'};
function siCode(r){const p=String(r||'').split('.').map(x=>x.trim()).filter(Boolean);if(p.length>6&&/^\d{4}$/.test(p[p.length-1]))return p.slice(0,5).join('.')+'.'+p[p.length-1];return p.join('.')}
const siGk=s=>String(s||'').replace(/\D/g,'');
const siTbR=r=>r.tbO!=null?r.tbO:siTb(r.nom);
const SI_PJK={none:'Tanpa pajak',ppn:'PPN',ppn22:'PPN + PPh 22',ppn23:'PPN + PPh 23',pph22:'PPh 22',pph23:'PPh 23',pph21:'PPh 21'};
const SI_JN={nt:'SI Non Tunai',t:'SI Tunai',pj:'SI Pajak'};
const SI_HAL={nt:'Permohonan Transfer / Pemindahbukuan Belanja Non Tunai',t:'Permohonan Penarikan Belanja Tunai',pj:'Permohonan pembayaran potongan pajak kegiatan'};
const siSave=()=>{try{localStorage.setItem(SI_LS,JSON.stringify({s:siS,d:siD,tw:siTw}))}catch(e){toast('Penyimpanan penuh — gambar kop terlalu besar, gunakan gambar yang lebih kecil')}};
const siNum=s=>{s=String(s==null?'':s).split(',')[0].replace(/[^\d-]/g,'');return parseInt(s,10)||0};
const siGet=k=>/^k\d$/.test(k)?siS.k[+k[1]]:siS[k];
const siSetV=(k,v)=>{if(/^k\d$/.test(k))siS.k[+k[1]]=v;else siS[k]=v};
function siTb(n){n=Math.round(Math.abs(n));if(!n)return 'Nol Rupiah';
 const s=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
 const f=n=>{if(n<12)return s[n];if(n<20)return s[n-10]+' belas';if(n<100)return s[Math.floor(n/10)]+' puluh'+(n%10?' '+s[n%10]:'');
  if(n<200)return 'seratus'+(n>100?' '+f(n-100):'');if(n<1000)return s[Math.floor(n/100)]+' ratus'+(n%100?' '+f(n%100):'');
  if(n<2000)return 'seribu'+(n>1000?' '+f(n-1000):'');if(n<1e6)return f(Math.floor(n/1000))+' ribu'+(n%1000?' '+f(n%1000):'');
  if(n<1e9)return f(Math.floor(n/1e6))+' juta'+(n%1e6?' '+f(n%1e6):'');if(n<1e12)return f(Math.floor(n/1e9))+' miliar'+(n%1e9?' '+f(n%1e9):'');
  return f(Math.floor(n/1e12))+' triliun'+(n%1e12?' '+f(n%1e12):'')};
 return f(n).replace(/\b\w/g,c=>c.toUpperCase())+' Rupiah'}
function siToday(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function siTglTxt(){const m=(siS.tgl||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return siS.kota||'';return (siS.kota?siS.kota+',  ':'')+m[3]+' '+BLN[+m[2]-1]+' '+m[1]}
const siRomawi=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function siNomRT(){const m=(siS.tgl||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);let b,y;if(m){b=+m[2];y=m[1]}else{const d=new Date();b=d.getMonth()+1;y=String(d.getFullYear())}return siRomawi[b-1]+'/'+y}
function siNomSync(){siS.nomRT=siNomRT();siS.nomor='400.3.5.5/'+(siS.nomA||'......')+'/'+(siS.nomB||'...........')+'/'+siS.nomRT}
function siNomMig(){const m=String(siS.nomor||'').match(/^\s*400\.3\.5\.5\/([^\/]*)\/([^\/]*)\/\s*[IVX]+\s*\/\s*\d{4}\s*$/);const cl=v=>{v=String(v||'').replace(/\s+/g,'');return /\.{2,}/.test(v)?'':v};siS.nomA=m?cl(m[1]):'';siS.nomB=m?cl(m[2]):''}
function siNomPart(k,ph){return '<span class="si-ce si-blk" contenteditable="true" data-k="'+k+'" data-ph="'+ph+'" oninput="siBind(this)">'+esc(siGet(k)||'')+'</span>'}
function siNomHtml(){return '<span class="si-nm">400.3.5.5/'+siNomPart('nomA','......')+'/'+siNomPart('nomB','...........')+'/<span data-k="nomRT">'+esc(siS.nomRT||siNomRT())+'</span></span>'}

/* ---------- Muat / panel ---------- */
function siInit(){if(!siIn){siIn=true;try{const d=JSON.parse(localStorage.getItem(SI_LS)||'null');if(d){siMig=!(d.s&&d.s.ver===6);siS=Object.assign(JSON.parse(JSON.stringify(SI_DEF)),d.s||{});if(!d.s||(d.s.nomA===undefined&&d.s.nomB===undefined))siNomMig();if(!Array.isArray(siS.k)||siS.k.length<6)siS.k=SI_DEF.k.slice();if(!siS.grp)siS.grp=JSON.parse(JSON.stringify(SI_DEF.grp));if(siMig)Object.keys(siS.grp).forEach(k=>{const c=siGk(k);if(c==='520501010024'||c==='520501010025'){delete siS.grp[k];return}const nk=siCode(k);if(nk!==k){if(!siS.grp[nk]&&!siS.grp[k].auto)siS.grp[nk]=siS.grp[k];delete siS.grp[k];return}if(siS.grp[k].auto)siS.grp[k].brg=''});Object.keys(SI_DEF.grp).forEach(k=>{let g=siS.grp[k];const df=SI_DEF.grp[k];if(!g&&siMig)g=siS.grp[k]=JSON.parse(JSON.stringify(df));if(g&&(siMig||!g.brg)&&df.brg)g.brg=df.brg;if(g&&siMig&&!g.pay&&df.pay)g.pay=df.pay});Object.keys(siS.grp).forEach(k=>{if(siGk(k)===SI_HON){const g=siS.grp[k];g.per='guru';g.on=true;if(siMig||!g.brg||g.auto)g.brg='Honor Guru Bulan {bulan}'}});if(siMig)Object.keys(siS.grp).forEach(k=>{siS.grp[k].on=true});siS.ver=6;siD=d.d||{};siTw=d.tw||'1'}}catch(e){}}
 if(!rkIn)rkInit();
 if(siMig){siMig=false;[1,2,3,4].forEach(t=>{const D=siD[t];if(!D)return;if(rkRows.length&&siItems(t).length)siBuild(t,true);else (D.nt||[]).forEach(r=>{if(r.brg==null)r.brg=r.ur||''})});siSave()}
 if(!siS.tgl){siS.tgl=siToday();siS.tglTxt=siTglTxt()}
 siNomSync();
 if(!siS.thn&&rkMeta&&rkMeta.thn)siS.thn=rkMeta.thn;
 try{siGuruSync(true)}catch(e){}
 $('si_tw').value=siTw;siPanel();siRender()}
const siNipC=v=>String(v==null?'':v).replace(/^\s*NIP\s*:?/i,'').replace(/\D/g,'');
function siPanel(){siS.ksNip=siNipC(siS.ksNip);siS.bdNip=siNipC(siS.bdNip);siNomSync();document.querySelectorAll('#si_sch [data-k]').forEach(e=>{const v=siGet(e.dataset.k);if(e.matches('input,select'))e.value=v==null?'':v;else e.textContent=v==null?'':v});
 siKopUi()}
function siKopUi(){const sw=siS.tipe==='swasta';$('si_kn').classList.toggle('hide',sw);$('si_ks').classList.toggle('hide',!sw);
 $('si_kp').innerHTML=siS.kop?'<img src="'+siS.kop+'" style="max-width:100%;max-height:120px;border:1px solid #c9d8f2;border-radius:8px"> <button class="btn r" style="padding:4px 10px;font-size:12px" onclick="siDelKop()">✖ Hapus</button>':'<small style="color:#5a6f99">Belum ada gambar kop</small>';
 $('si_lp').innerHTML=siS.logo?'<img src="'+siS.logo+'" style="max-height:60px;vertical-align:middle"> <button class="btn r" style="padding:4px 10px;font-size:12px" onclick="siDelLogo()">✖ Hapus</button>':'<small style="color:#5a6f99">Opsional</small>'}
function siBind(el){const k=el.dataset.k;let v;
 if(el.matches('input,select')){v=el.type==='number'?(parseFloat(el.value)||0):el.value}else v=el.innerText.replace(/\n+/g,' ');
 if(k==='ksNip'||k==='bdNip'){v=siNipC(v);if(el.matches('input')&&el.value!==v)el.value=v}
 if(k==='nomA'||k==='nomB'){v=String(v).replace(/\s+/g,'');if(el.matches('input')){if(el.value!==v)el.value=v}else if(!v&&el.innerHTML!=='')el.innerHTML=''}
 siSetV(k,v);
 if(k==='tgl'||k==='kota'){siS.tglTxt=siTglTxt()}
 const nk=(k==='tgl'||k==='nomA'||k==='nomB');if(nk)siNomSync();
 document.querySelectorAll('[data-k="'+k+'"],[data-k="tglTxt"]'+(nk?',[data-k="nomA"],[data-k="nomB"],[data-k="nomRT"],[data-k="nomor"]':'')).forEach(e=>{if(e===el)return;const kk=e.dataset.k,vv=siGet(kk);if(e.matches('input,select'))e.value=vv==null?'':vv;else e.textContent=vv==null?'':vv});
 if(k==='tipe'){siKopUi();siRender()}
 siSave()}
function siSaveBtn(){siSave();toast('Data sekolah, kop & pejabat tersimpan')}
/* ===== Hapus latar belakang logo otomatis: latar rata (putih / hitam / gelap / satu warna) yang tersambung ke tepi gambar dihapus;
   bagian putih/hitam DI DALAM logo tetap dipertahankan. Logo yang sudah transparan atau berlatar foto dibiarkan apa adanya. ===== */
function logoCutout(c){try{
 const w=c.width,h=c.height,x=c.getContext('2d'),im=x.getImageData(0,0,w,h),d=im.data,N=w*h,E=[];
 for(let i=0;i<w;i++){E.push(i,(h-1)*w+i)}for(let j=1;j<h-1;j++){E.push(j*w,j*w+w-1)}
 let tp=0;E.forEach(p=>{if(d[p*4+3]<200)tp++});if(tp>E.length*.5)return 'transparan';
 /* warna latar = warna dominan di tepi gambar + warna lain yang berdekatan dengannya (mis. kotak-kotak putih/abu bekas pratinjau PNG) */
 const key=p=>(d[p*4]>>4)+','+(d[p*4+1]>>4)+','+(d[p*4+2]>>4),G={};
 E.forEach(p=>{const k=key(p),o=G[k]=G[k]||{n:0,r:0,g:0,b:0};o.n++;o.r+=d[p*4];o.g+=d[p*4+1];o.b+=d[p*4+2]});
 const L=Object.values(G).sort((a,b)=>b.n-a.n).map(o=>({n:o.n,c:[o.r/o.n,o.g/o.n,o.b/o.n]})),f=L[0],BG=[f],dc=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]);
 let share=f.n;for(let i=1;i<L.length&&BG.length<4;i++){if(L[i].n>=E.length*.05&&dc(L[i].c,f.c)<=110){BG.push(L[i]);share+=L[i].n}}
 const cs=Math.max(2,Math.min(8,Math.floor(Math.min(w,h)/20))),cn=[[0,0],[w-cs,0],[0,h-cs],[w-cs,h-cs]].filter(([cx,cy])=>{let r=0,g=0,b=0;for(let yy=0;yy<cs;yy++)for(let xx=0;xx<cs;xx++){const i=((cy+yy)*w+cx+xx)*4;r+=d[i];g+=d[i+1];b+=d[i+2]}const m=cs*cs,v=[r/m,g/m,b/m];return BG.some(q=>dc(v,q.c)<40)}).length;
 if(!(share>=E.length*.6||(cn>=3&&share>=E.length*.2)))return 'latar-tidak-seragam';
 const near=p=>{let bd=1e9,bi=0;for(let i=0;i<BG.length;i++){const v=Math.hypot(d[p*4]-BG[i].c[0],d[p*4+1]-BG[i].c[1],d[p*4+2]-BG[i].c[2]);if(v<bd){bd=v;bi=i}}return[bd,bi]},T1=48,T2=120;
 const rem=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;
 const push=p=>{if(!rem[p]&&near(p)[0]<T1){rem[p]=1;q[qt++]=p}};
 E.forEach(push);
 while(qh<qt){const p=q[qh++],px=p%w,py=(p-px)/w;if(px>0)push(p-1);if(px<w-1)push(p+1);if(py>0)push(p-w);if(py<h-1)push(p+w)}
 if(qt<N*.02||qt>N*.97)return 'tidak-berubah';
 /* tepi halus: 2 lapis piksel di sebelah area yang dihapus dibuat setengah transparan & dibersihkan dari sisa warna latar */
 let ring=[];for(let p=0;p<N;p++){if(rem[p])continue;const px=p%w,py=(p-px)/w;
  if((px>0&&rem[p-1])||(px<w-1&&rem[p+1])||(py>0&&rem[p-w])||(py<h-1&&rem[p+w]))ring.push(p)}
 for(let pass=0;pass<2;pass++){const nx=[];ring.forEach(p=>{if(rem[p])return;const [dd,bi]=near(p);if(dd>=T2)return;const a=dd<=T1?0:Math.pow((dd-T1)/(T2-T1),1.5),i=p*4,bc=BG[bi].c;
   if(a<=0.15){rem[p]=1;return}
   for(let k=0;k<3;k++)d[i+k]=Math.max(0,Math.min(255,(d[i+k]-bc[k]*(1-a))/a));d[i+3]=Math.round(a*255)});
  if(pass===0){const seen=new Uint8Array(N);ring.forEach(p=>seen[p]=1);ring.forEach(p=>{if(rem[p])return;const px=p%w,py=(p-px)/w;[px>0?p-1:-1,px<w-1?p+1:-1,py>0?p-w:-1,py<h-1?p+w:-1].forEach(m=>{if(m>=0&&!rem[m]&&!seen[m]){seen[m]=1;nx.push(m)}})});ring=nx}}
 for(let p=0;p<N;p++)if(rem[p]){const i=p*4;d[i]=d[i+1]=d[i+2]=d[i+3]=0}
 x.putImageData(im,0,0);return 'ok'}catch(e){return 'gagal'}}
const logoMsg=r=>{if(r==='ok')toast('Latar belakang logo dihapus otomatis ✓');else if(r==='latar-tidak-seragam')toast('Latar logo tidak seragam (foto/gradasi) — logo dipakai apa adanya. Gunakan logo berlatar polos atau PNG transparan.')};
function siImg(file,max,type,cb){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{let w=im.width,h=im.height;if(w>max){h=Math.round(h*max/w);w=max}
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(type==='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,w,h)}x.drawImage(im,0,0,w,h);if(type==='image/png')logoMsg(logoCutout(c));cb(c.toDataURL(type,.88),w,h)};im.onerror=()=>toast('File gambar tidak dapat dibaca');im.src=fr.result};fr.readAsDataURL(file)}
function siUpKop(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');
 siImg(f,1400,'image/jpeg',(d,w,h)=>{siS.kop=d;siS.kopW=w;siS.kopH=h;siSave();siKopUi();siRender();toast('Kop sekolah/lembaga berhasil diunggah')})}
function siUpLogo(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');
 siImg(f,300,'image/png',d=>{siS.logo=d;siSave();siKopUi();siRender();toast('Logo berhasil diunggah')})}
function siDelKop(){siS.kop='';siS.kopW=siS.kopH=0;siSave();siKopUi();siRender()}
function siDelLogo(){siS.logo='';siSave();siKopUi();siRender()}

/* ---------- Pajak & klasifikasi ---------- */
function siTax(g,p){const o=[];if(!p||p==='none')return o;let dpp=g;
 if(p.indexOf('ppn')===0){dpp=Math.round(g/(1+siS.ppn/100));o.push({j:'PPN',a:g-dpp})}
 if(p==='ppn22'||p==='pph22')o.push({j:'PPh Pasal 22',a:Math.round(dpp*siS.p22/100)});
 if(p==='ppn23'||p==='pph23')o.push({j:'PPh Pasal 23',a:Math.round(dpp*siS.p23/100)});
 if(p==='pph21')o.push({j:'PPh Pasal 21',a:Math.round(g*siS.p21/100)});
 return o.filter(x=>x.a>0)}
/* Label kegiatan ekstrakurikuler: 03.03.06 = Pelatih/Instruktur Pramuka, 03.03.07 = Pelatih/Instruktur Paskibra (atau ekskul lain bila disebut di uraian).
   Hanya baris HONOR pelatih/instruktur yang diberi label. Kegiatan LOMBA / kejuaraan = kegiatan, BUKAN honor, jadi tidak diberi label & tidak masuk tanda terima honor. */
const SI_EKS_LB={'03.03.06':'Pelatih/Instruktur Pramuka','03.03.07':'Pelatih/Instruktur Paskibra'};
const SI_LOMBA=/lomba|perlombaan|kejuaraan|festival|turnamen|kompetisi|pertandingan|olimpiade|o2sn|fls2n|\bfls\b|porseni|jambore|perkemahan|pensi/i;
const SI_EKS_KW=[['paskibra','Paskibra'],['drum ?band','Drumband'],['futsal','Futsal'],['sepak ?bola','Sepak Bola'],['bola voli|voli','Bola Voli'],['basket','Basket'],['bulu tangkis|badminton','Bulu Tangkis'],['pencak silat|silat','Pencak Silat'],['karate','Karate'],['taekwondo','Taekwondo'],['tari','Tari'],['marawis|hadroh|rebana','Marawis/Hadroh'],['qiraah|tilawah|tahfidz|tahfiz|hafidz','Tahfidz/Qiraah'],['paduan suara|vokal|musik|band|angklung','Seni Musik'],['robotik','Robotik'],['pmr','PMR'],['renang','Renang'],['atletik','Atletik'],['catur','Catur'],['kaligrafi','Kaligrafi'],['melukis|menggambar|lukis','Seni Lukis'],['english|bahasa inggris','Bahasa Inggris'],['panahan|memanah','Panahan'],['coding|komputer','Komputer']].map(x=>[new RegExp('\\b('+x[0]+')\\b','i'),x[1]]);
function siEks(i){const r=rkRows[i];if(!r||r.t!=='i')return '';const u=String(r.ur||''),rk=siGk(siCode(r.rek));let kps=[String(r.kp||'')],hn='',lv=1e9;
 for(let k=i-1;k>=0;k--){const h=rkRows[k];if(h.t==='h'){if(!hn)hn=h.ur||'';if((h.lvl||1)<lv){lv=h.lvl||1;kps.push(String(h.kp||''))}}}
 /* kode program pada judul bagian sering tidak terbaca dari PDF, jadi judul bagian dipakai juga: "... Kepramukaan" = Pramuka, "... (diluar Kepramukaan)" = ekskul lain (mis. Paskibra) */
 const dl=/di\s*luar\s*kepramukaan/i.test(hn),hnPr=!dl&&/kepramukaan|pramuka/i.test(hn),all=kps.join(' '),pr=all.indexOf('03.03.06')>-1||/pramuka|kepramukaan/i.test(u)||hnPr,ek=all.indexOf('03.03.07')>-1||dl||/paskibra|ekstrakurikuler|ekskul/i.test(u+' '+hn);
 if(!pr&&!ek)return '';
 if(SI_LOMBA.test(u+' '+hn))return '';
 if(!(rk==='510202010011'||rk===SI_HON||/honor|honorarium|pelatih|instruktur|pembina|tutor/i.test(u)))return '';
 if(pr&&!/paskibra/i.test(u))return SI_EKS_LB['03.03.06'];
 const m=SI_EKS_KW.find(q=>q[0].test(u));return m&&m[1]!=='Paskibra'?'Pelatih/Instruktur '+m[1]:SI_EKS_LB['03.03.07']}
function siItems(tw){const o=[];rkRows.forEach((r,i)=>{if(r.t==='i'){const v=r.tw[tw-1]||0;if(v>0){let hd='';for(let k=i-1;k>=0;k--)if(rkRows[k].t==='h'){hd=rkRows[k].ur||'';break}o.push({i,ur:r.ur,rek:siCode(r.rek),g:Math.round(v),hdr:hd,eks:siEks(i)})}}});return o}
function siGuess(it){const u=it.ur.toLowerCase();let m='nt',p='none';if(siGk(it.rek)===SI_HON)return{m:'nt',p:'none'};
 if(/listrik|daya\b|internet|telepon|telpon|langganan|pdam|air minum|honor|transport|tunjangan|upah|konsumsi|makan|snack|administrasi bank|materai/.test(u))m='t';
 if(m==='nt'&&it.g>siS.batas)p=/jasa|servis|service|pemeliharaan|perbaikan|sewa|cetak|penggandaan|pelatihan|bimtek|asesmen/.test(u)?'ppn23':'ppn22';
 return{m,p}}
function siBlnTw(tw){const a=[];for(let n=0;n<3;n++)a.push(BLN[(tw-1)*3+n]);return a.join(', ')}
const siNorm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function siGuruNm(u){return String(u||'').replace(/^\s*\d{1,3}\.\s+/,'').replace(/\s*[\(\[].*$/,'').replace(/\s+\d{10,}\s*$/,'').replace(/\s+/g,' ').trim().toUpperCase()}
function siGuruFind(n){const k=siNorm(n),R=(typeof cur!=='undefined'&&cur&&cur.rows)?cur.rows:[];if(!k)return null;const ex=R.find(r=>siNorm(r.nama)===k);if(ex)return ex;const a=k.split(' ').filter(x=>x.length>1);let best=null,bs=0;R.forEach(r=>{const b=siNorm(r.nama).split(' ').filter(x=>x.length>1);if(!a.length||!b.length)return;const c=a.filter(x=>b.indexOf(x)>-1).length,sc=c/Math.max(a.length,b.length);if(sc>bs){bs=sc;best=r}});return bs>=0.6?best:null}
function siBuild(tw,reset){const D=siD[tw]=siD[tw]||{};if(reset||!D.cls)D.cls={};D.ov=D.ov||{};const its=siItems(tw);if(!siS.grp)siS.grp={};const GR=siS.grp,gm={};Object.keys(GR).forEach(k=>{gm[siGk(k)]=GR[k]});
 D.nt=[];D.t=[];D.pj=[];D.man=false;const G={},T={},P={},H={},bln=siBlnTw(tw);
 const hs=g=>g.hs.length<=1?(g.hs[0]||''):g.hs.slice(0,2).join(' / ')+(g.hs.length>2?' dst.':'');
 const nm=(g,fb)=>(g.d.brg||SI_NAMA[g.row.kode]||hs(g)||fb||'').replace('{bulan}',bln)+(g.lb?' ('+g.lb+')':'');
 const add=(g,it)=>{if(g.u.indexOf(it.ur)<0)g.u.push(it.ur);if(it.hdr&&g.hs.indexOf(it.hdr)<0)g.hs.push(it.hdr)};
 its.forEach(it=>{let c=D.cls[it.i];if(!c)c=D.cls[it.i]=siGuess(it);if(c.m==='x')return;
  const tx=siTax(it.g,c.p),ts=tx.reduce((a,x)=>a+x.a,0),net=it.g-ts,k=siGk(it.rek),lb=it.eks||'',kl=k+(lb?'|'+lb:'');let gd=k?gm[k]:null;
  if(k&&!gd){gd=gm[k]=GR[it.rek]={brg:'',pay:'',bank:'',rek:'',on:true,auto:1}}
  if(gd&&(k===SI_HON||(/^51020201/.test(k)&&/honor/i.test(it.hdr||'')))){gd.per='guru';gd.on=true}
  const on=!!gd&&gd.on!==false;
  if(c.m==='t'){
   if(on){let g=T[kl];if(!g){g=T[kl]={d:gd,lb,u:[],hs:[],row:{ur:'',nom:0,srcs:[],kode:k}};D.t.push(g.row)}
    g.row.nom+=net;g.row.srcs.push(it.i);add(g,it)}
   else D.t.push({ur:it.ur,nom:net,src:it.i})}
  else{
   if(on&&gd.per==='guru'){const pn=siGuruNm(it.ur),hk=kl+'|'+siNorm(pn);let g=H[hk];
    if(!g){const f=siGuruFind(pn);g=H[hk]={d:gd,lb,u:[],hs:[],row:{brg:'',pay:pn,bank:(f&&f.bank)||siS.bankDef,rek:(f&&f.norek)||'',nom:0,srcs:[],kode:k,guru:1}};D.nt.push(g.row)}
    g.row.nom+=net;g.row.srcs.push(it.i);add(g,it)}
   else if(on){let g=G[kl];if(!g){g=G[kl]={d:gd,lb,u:[],hs:[],row:{brg:'',pay:gd.pay||'',bank:gd.bank||siS.bankDef,rek:gd.rek||'',nom:0,srcs:[],kode:k}};D.nt.push(g.row)}
    g.row.nom+=net;g.row.srcs.push(it.i);add(g,it)}
   else D.nt.push({brg:it.ur,pay:'',bank:siS.bankDef,rek:'',nom:net,src:it.i})}
  tx.forEach(x=>{if(on){const pk=kl+'|'+x.j;let g=P[pk];if(!g){g=P[pk]={d:gd,lb,u:[],hs:[],row:{wp:'',jenis:x.j,npwp:'',jml:0,ur:'',srcs:[],kode:k}};D.pj.push(g.row)}
    g.row.jml+=x.a;g.row.srcs.push(it.i);add(g,it)}
   else D.pj.push({wp:'',jenis:x.j,npwp:'',jml:x.a,ur:it.ur,src:it.i})})});
 Object.keys(T).forEach(k=>{const g=T[k];g.row.ur=nm(g,g.u.join(', '))});
 Object.keys(P).forEach(k=>{const g=P[k];g.row.ur=nm(g,g.u.join(', '))});
 Object.keys(G).forEach(k=>{const g=G[k];g.row.brg=nm(g,g.u.join(', '))});
 Object.keys(H).forEach(k=>{const g=H[k];g.row.brg=nm(g,'Honor Guru Bulan '+bln)});
 siSave();return its.length}
/* Honor guru: nama diambil dari baris RKAS; rekening/bank dicocokkan dari data lembaga (menu SPJ Honor) */
function siGuruSync(quiet){if(!rkRows.length)return 0;let n=0;[1,2,3,4].forEach(t=>{const D=siD[t];if(!D||D.man)return;
  const has=siItems(t).some(it=>{const g=siS.grp[Object.keys(siS.grp).find(k=>siGk(k)===siGk(it.rek))||''];return g&&g.per==='guru'});
  if(has){siBuild(t,false);n++}});
 if(n)siSave();if(n&&!quiet&&typeof view!=='undefined'&&view==='si'&&siIn)siRender();return n}
function siGuruApply(){const D=siDt();if(!(typeof cur!=='undefined'&&cur&&cur.rows&&cur.rows.length))return toast('Data guru belum dimuat — buka menu SPJ, isi NPSN lalu Muat Lembaga');
 let m=0,n=0;D.nt.forEach(r=>{if(!r.guru)return;m++;const f=siGuruFind(r.pay);if(f){if(f.norek&&r.rek!==f.norek){r.rek=f.norek;n++}if(f.bank)r.bank=f.bank}});
 if(!m)return toast('Tidak ada baris guru honorer pada Triwulan '+siTw);siSave();siRender();toast(n?n+' rekening guru terisi dari data lembaga':'Rekening guru sudah sesuai / nama tidak ditemukan di data lembaga')}
function siDt(){const D=siD[siTw]=siD[siTw]||{nt:[],t:[],pj:[],cls:{},ov:{}};D.ov=D.ov||{};D.cls=D.cls||{};['nt','t','pj'].forEach(j=>D[j]=D[j]||[]);return D}
function siSum(D,j){return(D[j]||[]).reduce((a,r)=>a+(j==='pj'?(r.jml||0):(r.nom||0)),0)}

/* ---------- Otomatis dari RKAS ---------- */
function siOnRkas(){const m=rkMeta||{};if(!rkRows.length)return '';
 const force=!siS.npsn||(m.npsn&&siS.npsn!==m.npsn),fill=(k,v)=>{if(v&&(force||!siGet(k)))siSetV(k,v)};
 const kab=(m.kab||'').trim(),ins=kab?('PEMERINTAH '+(/^(kab|kota)/i.test(kab)?kab.replace(/^kab\.?\s*/i,'KABUPATEN ').replace(/^kota\s+/i,'KOTA '):'KABUPATEN '+kab)).toUpperCase():'';
 const km=((m.ttd||'')+' | '+(m.alamat||'')).match(/Kec(?:amatan|\.)?\s*([A-Za-z' ]+?)(?:,|\s+Kab|\s+Kota|\s+\d|\s*\||$)/i),kec=km?('KECAMATAN '+km[1].trim()).toUpperCase():'';
 fill('k0',ins);fill('k2',(m.nama||'').toUpperCase());fill('k3',kec);fill('k4',m.alamat);
 fill('sd',m.nama);fill('ksN',m.kepsek);fill('ksNip',m.nipKs);fill('bdN',m.bend);fill('bdNip',m.nipBd);
 fill('rekAn',((m.npsn||'')+' '+(m.nama||'').toUpperCase()).trim());fill('thn',m.thn);if(m.dana&&force)siS.dana=m.dana.replace(/^BOSP\s*/i,'BOSP ').trim();
 if(m.npsn)siS.npsn=m.npsn;
 const have=[1,2,3,4].filter(t=>siItems(t).length);siD={};have.forEach(t=>siBuild(t,true));
 const tw=((m.tw||'').match(/[1-4]/)||[''])[0];siTw=have.indexOf(+tw)>-1?tw:(have[0]?String(have[0]):'1');
 siSave();siIn=true;if(view==='si'){siPanel();$('si_tw').value=siTw;siRender()}
 return have.length?' • SI Non Tunai, Tunai & Pajak Tw '+have.join(', ')+' tersusun otomatis (menu Cetak SI)':''}
function siOnRkasSafe(){try{return siOnRkas()}catch(e){console.error(e);return ''}}
function siRebuild(){if(!rkRows.length)return toast('Import file RKAS dahulu di menu Import RKAS Triwulan');const D=siDt(),tw=+siTw;
 const go=()=>{const n=siBuild(tw,true);siRender();toast(n?'SI Triwulan '+tw+' disusun ulang dari RKAS ('+n+' uraian)':'Tidak ada belanja bernilai di Triwulan '+tw)};
 if(D.man)ask('SI Triwulan '+tw+' akan disusun ulang dari RKAS. <b>Perubahan manual pada tabel SI akan hilang.</b> Lanjutkan?',1).then(y=>{if(y)go()});else go()}
function siApply(){if(!rkRows.length)return toast('Import file RKAS dahulu');const D=siDt(),tw=+siTw;
 const go=()=>{siBuild(tw,false);siRender();toast('Klasifikasi diterapkan ke SI Triwulan '+tw)};
 if(D.man)ask('Menerapkan klasifikasi akan menyusun ulang tabel SI Triwulan '+tw+'. <b>Perubahan manual pada tabel SI akan hilang.</b> Lanjutkan?',1).then(y=>{if(y)go()});else go()}
function siTwChg(){siTw=$('si_tw').value;const D=siD[siTw];if(!D&&rkRows.length&&siItems(+siTw).length)siBuild(+siTw,true);siSave();siRender()}
function siClsSet(i,f,v){const D=siDt();const c=D.cls[i]||(D.cls[i]={m:'nt',p:'none'});c[f]=v;if(c.m!=='nt'&&f==='m'&&c.p&&c.p.indexOf('ppn')===0&&c.m==='x')c.p='none';siSave();siClsRows();$('si_cn').style.display='block'}

/* ---------- Tampilan dokumen ---------- */
function siOv(D,k,def){return D.ov[k]!=null?D.ov[k]:def}
function siCe(k,extra){return '<span class="si-ce" contenteditable="true" data-k="'+k+'" oninput="siBind(this)" '+(extra||'')+'>'+esc(siGet(k))+'</span>'}
function siKop(){if(siS.tipe==='swasta')return siS.kop?'<div class="si-kop"><img src="'+siS.kop+'" alt="Kop"></div>':'<div class="si-kop si-np" style="border:2px dashed #c33;padding:12px;text-align:center;color:#c33;font-size:12px">Unggah gambar Kop sekolah/lembaga (PNG/JPG) pada panel “Data Sekolah, Kop &amp; Pejabat”</div>';
 return '<div class="si-kop si-kn"><div class="si-kw"><img class="si-logo" src="'+(siS.logo||SI_LOGO_DEF)+'" alt="Logo"><div class="si-kt">'+[0,1,2,3,4,5].map(i=>'<div class="si-k si-k'+i+'">'+siCe('k'+i)+'</div>').join('')+'</div></div></div>'}
function siTa(key,def){const D=siDt();return '<span class="si-ce si-blk" contenteditable="true" data-ov="'+key+'" oninput="siOvSet(this)">'+esc(siOv(D,key,def))+'</span>'}
function siOvSet(el){const D=siDt();D.ov[el.dataset.ov]=el.innerText.replace(/\n+/g,' ');D.man=true;siSave()}
function siDana(){return 'Sumber Dana '+siS.dana+' Triwulan '+siTw+' Tahun Anggaran '+siS.thn}
function siHead(j){const D=siDt();return siKop()+'<div class="si-ttl">STANDING INSTRUCTION</div><div class="si-ttl2">TAHUN ANGGARAN '+siCe('thn')+'</div>'+
 '<table class="si-h"><tr><td style="width:84px">No. Surat</td><td style="width:10px">:</td><td>'+siNomHtml()+'</td><td class="r">'+siCe('tglTxt')+'</td></tr>'+
 '<tr><td>Lampiran</td><td>:</td><td colspan="2">'+siCe('lamp')+'</td></tr>'+
 '<tr><td>Hal</td><td>:</td><td colspan="2"><b>'+siTa('hal_'+j,SI_HAL[j])+'</b></td></tr>'+
 '<tr><td></td><td></td><td colspan="2"><b>'+siTa('dana_'+j,siDana())+'</b></td></tr></table>'+
 '<div class="si-p" style="margin-top:10px">Kepada Yth.<br><b>'+siCe('bankTujuan')+'</b><br>Di Tempat</div>'+
 '<div class="si-p" style="margin-top:10px">Yang bertandatangan dibawah ini,</div>'+
 '<table class="si-o"><tr><td class="l">Nama</td><td>: '+siCe('ksN')+'</td></tr><tr><td class="l">NIK</td><td>: '+siCe('ksNik')+'</td></tr><tr><td class="l">Nama</td><td>: '+siCe('bdN')+'</td></tr><tr><td class="l">NIK</td><td>: '+siCe('bdNik')+'</td></tr>'+
 '<tr><td class="l">Atas Nama Rekening</td><td>: '+siCe('rekAn')+'</td></tr><tr><td class="l">No. Rekening</td><td>: '+siCe('rekNo')+'</td></tr></table>'}
function siFoot(j){return '<div class="si-p" style="margin-top:12px">'+(j==='t'?'Demikian Standing Instruction kami buat untuk dipergunakan sebagaimana mestinya dan akibat apapun yang mungkin timbul dari pelaksanaan penarikan tunai berdasarkan Standing Instruction ini menjadi tanggung jawab kami.':'Demikian Standing Instruction kami buat untuk dipergunakan sebagaimana mestinya dan akibat apapun yang mungkin timbul dari pelaksanaan pemindahbukuan dan transfer berdasarkan Standing Instruction ini menjadi tanggung jawab kami.')+'</div>'+
 '<div class="si-sg2"><div class="si-sd">'+siCe('sd')+'</div>'+
 '<div class="si-s2"><div class="si-sc">Kepala Sekolah/<br>Ketua Penyelenggara</div><div class="si-sc">Bendahara</div></div>'+
 '<div class="si-mt">Materai 10.000</div>'+
 '<div class="si-s2 si-s2n"><div class="si-sc"><b><u data-k="ksN">'+esc(siS.ksN)+'</u></b><div class="si-nip">NIP <span data-k="ksNip">'+esc(siNipC(siS.ksNip))+'</span></div></div><div class="si-sc"><b><u data-k="bdN">'+esc(siS.bdN)+'</u></b><div class="si-nip">NIP <span data-k="bdNip">'+esc(siNipC(siS.bdNip))+'</span></div></div></div></div>'}

const siNI=(j,i,f,v)=>'<input class="si-n" inputmode="numeric" data-j="'+j+'" data-i="'+i+'" data-f="'+f+'" value="'+(v?rp(v):'')+'" oninput="siCell(this)" onchange="this.value=this.value?rp(siNum(this.value)):\'\'">';
const siTI=(j,i,f,v,id)=>'<span class="si-ce" contenteditable="true" '+(id?'id="'+id+'" ':'')+'data-j="'+j+'" data-i="'+i+'" data-f="'+f+'" oninput="siCell(this)">'+esc(v)+'</span>';
const siDel=(j,i)=>'<td class="si-np" style="width:28px;border:0"><button class="si-x" title="Hapus baris" onclick="siRowDel(\''+j+'\','+i+')">✖</button></td>';
function siPage(j){const D=siDt(),R=D[j],emp=n=>'<tr class="si-np"><td colspan="'+n+'" style="text-align:center;color:#999;padding:10px">Belum ada baris. Import RKAS di menu Import RKAS Triwulan atau klik ＋ Tambah Baris.</td></tr>';let h='<div class="si-pg" data-j="'+j+'">'+siHead(j),tot=siSum(D,j);
 const hd=(t,w)=>'<th'+(w?' style="width:'+w+'"':'')+'>'+t+'</th>',xh='<th class="si-np" style="border:0;background:none"></th>';
 if(j==='nt'){h+='<div class="si-p" style="margin-top:10px">Maka dengan ini kami mohon kepada saudara untuk dapat melakukan pemindahbukuan dan mentransfer sejumlah dana sesuai dengan rincian sebagai berikut :</div>'+
  '<table class="si-t"><thead><tr>'+hd('No','4%')+hd('Nama Barang','22%')+hd('Atas Nama Rekening','17%')+hd('Nama Bank','7%')+hd('No. Rekening','14%')+hd('Nominal','13%')+hd('Terbilang','23%')+xh+'</tr></thead><tbody>'+
  (R.length?R.map((r,i)=>'<tr><td class="c">'+(i+1)+'</td><td>'+siTI(j,i,'brg',r.brg!=null?r.brg:(r.ur||''))+'</td><td>'+siTI(j,i,'pay',r.pay)+'</td><td class="c">'+siTI(j,i,'bank',r.bank)+'</td><td style="white-space:nowrap">'+siTI(j,i,'rek',r.rek)+'</td><td class="r">'+siNI(j,i,'nom',r.nom)+'</td><td class="tb">'+siTI(j,i,'tb',siTbR(r),'si_tb_'+j+'_'+i)+'</td>'+siDel(j,i)+'</tr>').join(''):emp(8))+
  '</tbody><tfoot><tr><td colspan="5" class="r"><b>TOTAL</b></td><td class="r"><b id="si_tot_'+j+'">'+rp(tot)+'</b></td><td></td></tr></tfoot></table>'}
 else if(j==='t'){h+='<div class="si-p" style="margin-top:10px">Maka dengan ini kami mohon kepada saudara untuk dapat melakukan penarikan tunai sejumlah <b id="si_tp">Rp. '+rp(tot)+',- ('+siTb(tot)+')</b> untuk pembayaran belanja :</div>'+
  '<table class="si-t"><thead><tr>'+hd('No','5%')+hd('Uraian','45%')+hd('Nominal','18%')+hd('Terbilang','32%')+xh+'</tr></thead><tbody>'+
  (R.length?R.map((r,i)=>'<tr><td class="c">'+(i+1)+'</td><td>'+siTI(j,i,'ur',r.ur)+'</td><td class="r">'+siNI(j,i,'nom',r.nom)+'</td><td class="tb">'+siTI(j,i,'tb',siTbR(r),'si_tb_'+j+'_'+i)+'</td>'+siDel(j,i)+'</tr>').join(''):emp(5))+
  '</tbody><tfoot><tr><td colspan="2" class="r"><b>TOTAL</b></td><td class="r"><b id="si_tot_'+j+'">'+rp(tot)+'</b></td><td></td></tr></tfoot></table>'}
 else{h+='<div class="si-p" style="margin-top:10px">Maka dengan ini kami mohon kepada saudara untuk dapat melakukan pembayaran pajak kegiatan sumber Dana '+esc(siS.dana)+' sesuai dengan rincian sebagai berikut :</div>'+
  '<table class="si-t"><thead><tr>'+hd('No','4%')+hd('Nama Wajib Pajak','22%')+hd('Jenis Pajak','14%')+hd('NPWP','17%')+hd('Jumlah','13%')+hd('Uraian Kegiatan','30%')+xh+'</tr></thead><tbody>'+
  (R.length?R.map((r,i)=>'<tr><td class="c">'+(i+1)+'</td><td>'+siTI(j,i,'wp',r.wp,'si_pj_wp_'+i)+'</td><td>'+siTI(j,i,'jenis',r.jenis)+'</td><td>'+siTI(j,i,'npwp',r.npwp)+'</td><td class="r">'+siNI(j,i,'jml',r.jml)+'</td><td>'+siTI(j,i,'ur',r.ur)+'</td>'+siDel(j,i)+'</tr>').join(''):emp(7))+
  '</tbody><tfoot><tr><td colspan="4" class="r"><b>TOTAL</b></td><td class="r"><b id="si_tot_'+j+'">'+rp(tot)+'</b></td><td></td></tr></tfoot></table>'}
 h+='<div class="si-p" style="margin-top:8px"><b>Terbilang :</b> <i id="si_tbt_'+j+'">'+siTb(tot)+'</i></div>';
 h+='<div class="si-np" style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" style="padding:6px 12px;font-size:12px" onclick="siRowAdd(\''+j+'\')">＋ Tambah Baris</button>'+(j==='nt'?'<button class="btn" style="padding:6px 12px;font-size:12px" onclick="siMerge()">⇲ Gabungkan baris dengan rekening sama</button>':'')+'</div>';
 return h+siFoot(j)+'</div>'}
function siFname(j){const nm=String(siS.sd||siS.k[2]||'Sekolah').replace(/[\\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim();return (j==='all'?'SI Semua':(SI_JN[j]||'SI'))+'_'+nm}
let siOldT=null;
function siJenisChg(){const v=$('si_jenis').value;if(v!=='all'&&$('si_pdf'))$('si_pdf').value=v;siRender()}
function siPrint(){const j=$('si_jenis').value,t=siFname(j);siOldT=document.title;document.title=t;try{if(window.top!==window)window.top.document.title=t}catch(e){}
 setTimeout(()=>window.print(),150)}
function siPdf(){const j=$('si_pdf').value;$('si_jenis').value=j;siRender();toast('Menyimpan '+SI_JN[j]+' — pada jendela cetak pilih "Simpan sebagai PDF". Nama file: '+siFname(j)+'.pdf');siPrint()}
window.addEventListener('afterprint',()=>{if(siOldT!==null){document.title=siOldT;try{if(window.top!==window)window.top.document.title=siOldT}catch(e){}siOldT=null}});
function siDoc(){const jn=$('si_jenis').value,L=jn==='all'?['nt','t','pj']:[jn];$('si_doc').innerHTML=L.map(siPage).join('')}
function siRender(){siDoc();
 $('si_info').innerHTML='🏦 <b>'+esc(siS.sd||'Sekolah')+'</b> &nbsp;•&nbsp; Triwulan '+siTw+' Tahun Anggaran '+esc(siS.thn||'-')+' &nbsp;•&nbsp; '+(rkRows.length?'Sumber: RKAS terimpor':'<span class="sp-bad">RKAS belum diimpor — menu Import RKAS Triwulan</span>');
 siClsRows();siGrBuild();siEdBuild();siStats()}

function siStats(){const D=siDt(),its=rkRows.length?siItems(+siTw):[],exp=its.reduce((a,it)=>{const c=D.cls[it.i];return a+(c&&c.m==='x'?0:it.g)},0),nt=siSum(D,'nt'),t=siSum(D,'t'),pj=siSum(D,'pj'),all=nt+t+pj,sel=exp-all;
 const all_=its.reduce((a,it)=>a+it.g,0);
 $('si_stats').innerHTML=st([['Belanja RKAS Tw '+siTw,'Rp '+rp(all_)],['SI Non Tunai','Rp '+rp(nt)],['SI Tunai','Rp '+rp(t)],['SI Pajak','Rp '+rp(pj)],['Cek (Non Tunai + Tunai + Pajak)',rkRows.length?(sel===0?'<span style="color:#17a34a">✔ Cocok dengan RKAS</span>':'<span class="sp-bad">⚠ Selisih Rp '+rp(sel)+'</span>'):'-']])}
function siUpd(j){const D=siDt(),t=siSum(D,j),a=$('si_tot_'+j),b=$('si_tbt_'+j),c=$('si_tp');if(a)a.textContent=rp(t);if(b)b.textContent=siTb(t);if(c)c.textContent='Rp. '+rp(t)+',- ('+siTb(t)+')';siStats()}
function siLinkPay(D,r){if(r.guru)return;const ss=r.srcs||(r.src!=null?[r.src]:[]);if(!ss.length)return;D.pj.forEach((p,k)=>{const ps=p.srcs||(p.src!=null?[p.src]:[]);if(ps.some(x=>ss.indexOf(x)>-1)&&(!p.wp||p.wpA)){p.wp=r.pay;p.wpA=1;const e=$('si_pj_wp_'+k);if(e)e.textContent=r.pay}})}
function siCell(el){const D=siDt(),j=el.dataset.j,i=+el.dataset.i,f=el.dataset.f,r=D[j][i];if(!r)return;
 const num=f==='nom'||f==='jml';let v=el.matches('input')?el.value:el.innerText.replace(/\n+/g,' ');if(num)v=siNum(v);
 D.man=true;
 if(f==='tb'){if(String(v).trim()==='')delete r.tbO;else r.tbO=v;siSave();return}
 r[f]=v;
 if(j==='nt'&&f==='pay')siLinkPay(D,r);
 if(num){if(f==='nom')delete r.tbO;const e=$('si_tb_'+j+'_'+i);if(e&&f==='nom')e.textContent=siTb(v);siUpd(j)}
 siSave();if($('si_ed').open&&!$('si_ed').contains(document.activeElement))siEdBuild()}
function siRowAdd(j){const D=siDt();D[j].push(j==='nt'?{brg:'',pay:'',bank:siS.bankDef,rek:'',nom:0}:j==='t'?{ur:'',nom:0}:{wp:'',jenis:'PPN',npwp:'',jml:0,ur:''});D.man=true;siSave();siRender()}
function siRowDel(j,i){const D=siDt();D[j].splice(i,1);D.man=true;siSave();siRender()}
function siMerge(){const D=siDt(),o=[],mp={};D.nt.forEach(r=>{const k=(r.rek||'').replace(/\s+/g,'')&&(r.pay||'').trim().toLowerCase()?(r.pay.trim().toLowerCase()+'|'+r.rek.replace(/\s+/g,'')):'';
 if(k&&mp[k]!=null){const t=o[mp[k]];t.nom+=r.nom;t.srcs=(t.srcs||(t.src!=null?[t.src]:[])).concat(r.srcs||(r.src!=null?[r.src]:[]));t.src=null;delete t.tbO;const b=r.brg!=null?r.brg:(r.ur||'');if(b&&(t.brg||'').indexOf(b)<0)t.brg=(t.brg?t.brg+', ':'')+b}else{if(k)mp[k]=o.length;o.push(Object.assign({},r))}});
 if(o.length===D.nt.length)return toast('Tidak ada baris dengan nama & rekening yang sama');D.nt=o;D.man=true;siSave();siRender();toast('Baris dengan penyedia yang sama digabung, nominal dijumlahkan')}

/* ---------- Panel edit data SI ---------- */
function siOpenEd(){const d=$('si_ed');d.open=true;siEdBuild();d.scrollIntoView({behavior:'smooth',block:'start'})}
function siEdBuild(){const d=$('si_edb');if(!d)return;const D=siDt();
 const inp=(j,i,f,v,num,ph)=>'<input class="si-ei" data-j="'+j+'" data-i="'+i+'" data-f="'+f+'" value="'+esc(num?(v?rp(v):''):v)+'"'+(ph?' placeholder="'+ph+'"':'')+(num?' inputmode="numeric" onchange="this.value=this.value?rp(siNum(this.value)):\'\'"':'')+' oninput="siEdSet(this)">';
 const tbc=(j,i,r)=>'<input class="si-ei" id="ed_tb_'+j+'_'+i+'" data-j="'+j+'" data-i="'+i+'" data-f="tb" value="'+esc(siTbR(r))+'" oninput="siEdSet(this)"><div style="margin-top:2px"><span class="si-bd'+(r.tbO!=null?' m':'')+'" id="ed_bd_'+j+'_'+i+'">'+(r.tbO!=null?'manual':'otomatis')+'</span> <button class="si-x" title="Hitung ulang otomatis dari Nominal" onclick="siEdAuto(\''+j+'\','+i+')">↺</button></div>';
 const bt=(j)=>'<div style="padding:6px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn g" style="padding:6px 12px;font-size:12px" onclick="siRowAdd(\''+j+'\')">＋ Tambah Baris</button>'+(j==='nt'?'<button class="btn" style="padding:6px 12px;font-size:12px" onclick="siMerge()">⇲ Gabungkan rekening sama</button>':'')+'<b style="margin-left:auto;font-size:12px">Total: Rp <span id="ed_tot_'+j+'">'+rp(siSum(D,j))+'</span></b></div>';
 let h='<div style="padding:0 16px 14px"><b style="color:#0b3d91">SI Non Tunai — Triwulan '+siTw+'</b><div class="sp-tw"><table class="sp-t si-edt" style="min-width:980px"><thead><tr><th>No</th><th>Nama Barang</th><th>Atas Nama Rekening</th><th>Nama Bank</th><th>No. Rekening</th><th>Nominal</th><th>Terbilang</th><th></th></tr></thead><tbody>'+
  (D.nt.length?D.nt.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+inp('nt',i,'brg',r.brg!=null?r.brg:(r.ur||''))+'</td><td>'+inp('nt',i,'pay',r.pay)+'</td><td style="width:80px">'+inp('nt',i,'bank',r.bank)+'</td><td>'+inp('nt',i,'rek',r.rek)+'</td><td style="width:120px">'+inp('nt',i,'nom',r.nom,1)+'</td><td>'+tbc('nt',i,r)+'</td><td><button class="si-x" onclick="siRowDel(\'nt\','+i+')">✖</button></td></tr>').join(''):'<tr><td colspan="8" style="text-align:center;color:#999">Belum ada baris</td></tr>')+'</tbody></table></div>'+bt('nt')+
  '<b style="color:#0b3d91">SI Tunai — Triwulan '+siTw+'</b><div class="sp-tw"><table class="sp-t si-edt" style="min-width:700px"><thead><tr><th>No</th><th>Uraian</th><th>Nominal</th><th>Terbilang</th><th></th></tr></thead><tbody>'+
  (D.t.length?D.t.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+inp('t',i,'ur',r.ur)+'</td><td style="width:130px">'+inp('t',i,'nom',r.nom,1)+'</td><td>'+tbc('t',i,r)+'</td><td><button class="si-x" onclick="siRowDel(\'t\','+i+')">✖</button></td></tr>').join(''):'<tr><td colspan="5" style="text-align:center;color:#999">Belum ada baris</td></tr>')+'</tbody></table></div>'+bt('t')+'</div>';
 d.innerHTML=h}
function siEdSet(el){const D=siDt(),j=el.dataset.j,i=+el.dataset.i,f=el.dataset.f,r=D[j][i];if(!r)return;let v=el.value;D.man=true;
 if(f==='tb'){if(v.trim()==='')delete r.tbO;else r.tbO=v;const b=$('ed_bd_'+j+'_'+i);if(b){b.textContent=r.tbO!=null?'manual':'otomatis';b.className='si-bd'+(r.tbO!=null?' m':'')}}
 else{if(f==='nom'){v=siNum(v);delete r.tbO;const t=$('ed_tb_'+j+'_'+i);if(t)t.value=siTb(v);const b=$('ed_bd_'+j+'_'+i);if(b){b.textContent='otomatis';b.className='si-bd'}}
  r[f]=v;if(j==='nt'&&f==='pay')siLinkPay(D,r)}
 const t=$('ed_tot_'+j);if(t)t.textContent=rp(siSum(D,j));siSave();siDoc();siStats()}
function siEdAuto(j,i){const D=siDt(),r=D[j][i];if(!r)return;delete r.tbO;D.man=true;siSave();siDoc();siEdBuild()}

/* ---------- Pengelompokan kode rekening ---------- */
function siGrBuild(){const d=$('si_grb');if(!d)return;const GR=siS.grp||(siS.grp={}),its=rkRows.length?siItems(+siTw):[],info={},keys={};
 its.forEach(it=>{const k=siGk(it.rek);if(!k)return;const o=info[k]=info[k]||{n:0,t:0,u:[],hd:it.hdr,rek:it.rek};o.n++;o.t+=it.g;o.u.push(it.ur)});
 Object.keys(GR).forEach(k=>keys[siGk(k)]=k);Object.keys(info).forEach(k=>{if(!keys[k])keys[k]=info[k].rek});
 const ks=Object.keys(keys).sort();if(!ks.length){d.innerHTML='<div class="sp-em">Belum ada data. Import RKAS atau tambahkan kode rekening di atas.</div>';return}
 const ip=(k,f,v,ph)=>'<input class="si-ei" value="'+esc(v||'')+'" placeholder="'+esc(ph)+'" onchange="siGrSet(\''+k+'\',\''+f+'\',this.value)">';
 d.innerHTML='<div class="sp-tw"><table class="sp-t si-edt" style="min-width:980px"><thead><tr><th>Gabung</th><th>Rinci Nama Guru</th><th>Kode Rekening</th><th>Nama Uraian Kegiatan (di SI)</th><th>Atas Nama Rekening</th><th>Nama Bank</th><th>No. Rekening</th><th>Isi RKAS Tw '+siTw+'</th></tr></thead><tbody>'+
 ks.map(kk=>{const k=keys[kk],g=GR[k]||{on:true},f=info[kk];return '<tr><td><input type="checkbox"'+(g.on!==false?' checked':'')+' onchange="siGrSet(\''+k+'\',\'on\',this.checked)"></td><td><input type="checkbox"'+(g.per==='guru'?' checked':'')+' onchange="siGrSet(\''+k+'\',\'per\',this.checked?\'guru\':\'\')"></td><td style="font-size:11px;white-space:nowrap">'+esc(k)+(GR[k]&&!f?' <button class="si-x" onclick="siGrDel(\''+k+'\')">✖</button>':'')+'</td><td>'+ip(k,'brg',g.brg,SI_NAMA[kk]||(f&&f.hd?f.hd:'nama uraian kegiatan'))+'</td><td>'+ip(k,'pay',g.pay,'Atas nama rekening')+'</td><td style="width:80px">'+ip(k,'bank',g.bank,siS.bankDef||'BJB')+'</td><td>'+ip(k,'rek',g.rek,'No. rekening')+'</td><td style="font-size:11px">'+(f?'<b>'+f.n+' uraian • Rp '+rp(f.t)+'</b><br>'+esc(f.u.join('; ')):'<span style="color:#999">tidak ada di Tw '+siTw+'</span>')+'</td></tr>'}).join('')+'</tbody></table></div><div style="padding:6px 16px 12px;font-size:11px;color:#5a6f99">Nama kosong = otomatis memakai nama kegiatan dari RKAS. Hilangkan centang "Gabung" bila kode tertentu ingin dirinci per barang. Centang "Rinci Nama Guru" agar setiap baris RKAS pada kode tersebut (mis. 5.1.02.02.01.0013 Honor Guru Honorer) tampil sebagai baris tersendiri berdasarkan nama di RKAS, tidak digabung. Nomor rekening &amp; bank terisi otomatis bila nama guru cocok dengan data lembaga (menu SPJ Honor), atau klik <b>Ambil Rekening Guru</b>.</div>'}
function siGrSet(k,f,v){if(!siS.grp)siS.grp={};const g=siS.grp[k]||(siS.grp[k]={brg:'',pay:'',bank:'',rek:'',on:true});g[f]=v;siSave();$('si_cn').style.display='block'}
function siGrDel(k){delete siS.grp[k];siSave();siGrBuild();$('si_cn').style.display='block'}
function siGrAdd(){const el=$('si_gnew'),k=(el.value||'').trim();if(siGk(k).length<6)return toast('Isi kode rekening yang valid, mis. 5.2.05.01.01.0002');if(Object.keys(siS.grp).some(x=>siGk(x)===siGk(k)))return toast('Kode rekening sudah ada');
 siS.grp[k]={brg:'',pay:'',bank:'',rek:'',on:true};el.value='';siSave();siGrBuild();$('si_cn').style.display='block'}


/* ---------- Panel klasifikasi ---------- */
function siClsRows(){const D=siDt(),its=rkRows.length?siItems(+siTw):[],d=$('si_cls');
 if(!its.length){d.innerHTML='<div class="sp-em">Tidak ada belanja bernilai pada Triwulan '+siTw+'. Import file RKAS di menu <b>Import RKAS Triwulan</b>.</div>';return}
 let h='<div class="sp-tw"><table class="sp-t" style="min-width:860px"><thead><tr><th>Kode Rekening</th><th>Uraian Belanja (RKAS Tw '+siTw+')</th><th>Jumlah</th><th>Dibayar Lewat</th><th>Pajak</th><th>Potongan</th><th>Netto</th></tr></thead><tbody>',tg=0,tp=0;
 its.forEach(it=>{let c=D.cls[it.i];if(!c)c=D.cls[it.i]=siGuess(it);const tx=c.m==='x'?[]:siTax(it.g,c.p),ts=tx.reduce((a,x)=>a+x.a,0);tg+=c.m==='x'?0:it.g;tp+=ts;
  h+='<tr><td style="font-size:11px">'+esc(it.rek)+'</td><td>'+esc(it.ur)+'</td><td class="n">'+rp(it.g)+'</td><td><select onchange="siClsSet('+it.i+',\'m\',this.value)"><option value="nt"'+(c.m==='nt'?' selected':'')+'>Non Tunai</option><option value="t"'+(c.m==='t'?' selected':'')+'>Tunai</option><option value="x"'+(c.m==='x'?' selected':'')+'>Tidak dimasukkan</option></select></td><td><select onchange="siClsSet('+it.i+',\'p\',this.value)">'+Object.keys(SI_PJK).map(k=>'<option value="'+k+'"'+(c.p===k?' selected':'')+'>'+SI_PJK[k]+'</option>').join('')+'</select></td><td class="n">'+(ts?rp(ts):'-')+'</td><td class="n">'+(c.m==='x'?'-':rp(it.g-ts))+'</td></tr>'});
 d.innerHTML=h+'</tbody><tfoot><tr><td colspan="2" class="n">JUMLAH DIMASUKKAN KE SI</td><td class="n">'+rp(tg)+'</td><td></td><td></td><td class="n">'+rp(tp)+'</td><td class="n">'+rp(tg-tp)+'</td></tr></tfoot></table></div>'}

/* ---------- Pencarian pada panel Klasifikasi & Pengelompokan ---------- */
function siSearchApply(w){const inp=$('si_q_'+w);if(!inp)return;const q=(inp.value||'').toLowerCase().trim(),box=$(w==='cl'?'si_cls':'si_grb');if(!box)return;
 const rows=box.querySelectorAll('tbody tr');let n=0;
 rows.forEach(tr=>{let h=tr.textContent;tr.querySelectorAll('input:not([type=checkbox])').forEach(i=>{h+=' '+i.value});tr.querySelectorAll('select').forEach(x=>{if(x.selectedOptions&&x.selectedOptions[0])h+=' '+x.selectedOptions[0].text});
  const ok=!q||h.toLowerCase().indexOf(q)>-1;tr.style.display=ok?'':'none';if(ok)n++});
 const c=$('si_qc_'+w);if(c)c.textContent=q?(n+' dari '+rows.length+' baris cocok'):''}
(function(){const a=siClsRows,b=siGrBuild;siClsRows=function(){a.apply(this,arguments);siSearchApply('cl')};siGrBuild=function(){b.apply(this,arguments);siSearchApply('gr')}})();

/* ---------- Export Excel ---------- */
async function siExport(){if(!window.ExcelJS)return toast('Library Excel belum termuat, periksa koneksi internet');
 const D=siDt(),jn=$('si_jenis').value,L=jn==='all'?['nt','t','pj']:[jn];
 try{const wb=new ExcelJS.Workbook();wb.creator='Aplikasi BOSP';wb.calcProperties={fullCalcOnLoad:true};const F='Tahoma',B={style:'thin'},BD={top:B,left:B,bottom:B,right:B},NF='#,##0';
 const dw=wb.addWorksheet('Data');dw.getColumn(1).width=26;dw.getColumn(2).width=46;
 const dv=[['Tanggal SI',siS.tglTxt],['Nomor Surat',siS.nomor],['Nama Kepala Sekolah',siS.ksN],['NIK Kepala Sekolah',siS.ksNik],['Nama Bendahara',siS.bdN],['NIK Bendahara',siS.bdNik],['Atas Nama Rekening',siS.rekAn],['No Rekening',siS.rekNo],['Nama Sekolah',siS.sd],['Bank Tujuan',siS.bankTujuan],['NIP Kepala Sekolah',siNipC(siS.ksNip)],['NIP Bendahara',siNipC(siS.bdNip)]];
 dv.forEach((r,i)=>{dw.getCell(i+1,1).value=r[0];dw.getCell(i+1,1).font={name:F,bold:true,size:10};const c=dw.getCell(i+1,2);c.value=String(r[1]==null?'':r[1]);c.numFmt='@';c.font={name:F,size:10}});
 let img=null;if(siS.tipe==='swasta'&&siS.kop)img=wb.addImage({base64:siS.kop,extension:'jpeg'});
 const W=[5,28,22,8,16,13,28],NC=7;
 L.forEach(j=>{const ws=wb.addWorksheet(SI_JN[j]);W.forEach((w,i)=>ws.getColumn(i+1).width=w);
  ws.pageSetup={paperSize:14,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.5,right:.5,top:.5,bottom:.6,header:.3,footer:.3}};
  let r=1;const mg=(a,b,c,d)=>ws.mergeCells(a,b,c,d),cell=(rr,cc,v,o)=>{const x=ws.getCell(rr,cc);if(v!==null&&v!==undefined)x.value=v;x.font=Object.assign({name:F,size:11},o&&o.font||{});if(o&&o.al)x.alignment=o.al;if(o&&o.bd)x.border=BD;if(o&&o.nf)x.numFmt=o.nf;return x};
  if(img!==null){const w=720,h=Math.round(w*(siS.kopH||200)/(siS.kopW||1000)),n=Math.ceil(h/20);ws.addImage(img,{tl:{col:0,row:0},ext:{width:w,height:h}});r=n+1}
  else{[0,1,2,3,4,5].forEach(i=>{if(!siS.k[i])return;mg(r,1,r,NC);cell(r,1,siS.k[i],{font:Object.assign({name:'Times New Roman',bold:true,size:[12,14,16,11,10,10][i]},i===5?{color:{argb:'FF0000FF'}}:{}),al:{horizontal:'center'}});r++});
   for(let c=1;c<=NC;c++)ws.getCell(r-1,c).border={bottom:{style:'medium'}};r++}
  mg(r,1,r,NC);cell(r,1,'STANDING INSTRUCTION',{font:{bold:true,size:12},al:{horizontal:'center'}});r++;
  mg(r,1,r,NC);cell(r,1,'TAHUN ANGGARAN '+(siS.thn||''),{font:{bold:true,size:11},al:{horizontal:'center'}});r+=2;
  cell(r,1,'No. Surat');cell(r,3,{formula:'Data!B2',result:siS.nomor});cell(r,NC,{formula:'Data!B1',result:siS.tglTxt},{al:{horizontal:'right'}});r++;
  cell(r,1,'Lampiran');cell(r,3,siS.lamp);r++;cell(r,1,'Hal');cell(r,3,siOv(D,'hal_'+j,SI_HAL[j]),{font:{bold:true}});r++;cell(r,3,siOv(D,'dana_'+j,siDana()),{font:{bold:true}});r+=2;
  cell(r,1,'Kepada Yth.');r++;cell(r,1,{formula:'Data!B10',result:siS.bankTujuan},{font:{bold:true}});r++;cell(r,1,'Di Tempat');r+=2;cell(r,1,'Yang bertandatangan dibawah ini,');r++;
  [['Nama','Data!B3',siS.ksN],['NIK','Data!B4',siS.ksNik],['Nama','Data!B5',siS.bdN],['NIK','Data!B6',siS.bdNik],['Atas Nama Rekening','Data!B7',siS.rekAn],['No. Rekening','Data!B8',siS.rekNo]].forEach(a=>{cell(r,1,a[0]);cell(r,3,{formula:a[1],result:String(a[2]==null?'':a[2])},{al:{horizontal:'left'}});r++});
  r++;
  const R=D[j],tot=siSum(D,j),H={font:{bold:true},al:{horizontal:'center',vertical:'middle',wrapText:true},bd:1},T={al:{vertical:'top',wrapText:true},bd:1};
  const sp=j==='nt'?[[1,1,'no'],[2,2,'brg'],[3,3,'pay'],[4,4,'bank'],[5,5,'rek'],[6,6,'nom'],[7,7,'tb']]:j==='t'?[[1,1,'no'],[2,5,'ur'],[6,6,'nom'],[7,7,'tb']]:[[1,1,'no'],[2,3,'wp'],[4,4,'jenis'],[5,5,'npwp'],[6,6,'jml'],[7,7,'ur']];
  const hd={no:'No',brg:'Nama Barang',pay:'Atas Nama Rekening',bank:'Nama Bank',rek:'No. Rekening',nom:'Nominal',tb:'Terbilang',ur:j==='t'?'Uraian':'Uraian Kegiatan',wp:'Nama Wajib Pajak',jenis:'Jenis Pajak',npwp:'NPWP',jml:'Jumlah'};
  const intro=j==='nt'?'Maka dengan ini kami mohon kepada saudara untuk dapat melakukan pemindahbukuan dan mentransfer sejumlah dana sesuai dengan rincian sebagai berikut :':j==='t'?'Maka dengan ini kami mohon kepada saudara untuk dapat melakukan penarikan tunai sejumlah Rp. '+rp(tot)+',- ('+siTb(tot)+') untuk pembayaran belanja :':'Maka dengan ini kami mohon kepada saudara untuk dapat melakukan pembayaran pajak kegiatan sumber Dana '+siS.dana+' sesuai dengan rincian sebagai berikut :';
  mg(r,1,r+1,NC);cell(r,1,intro,{al:{wrapText:true,vertical:'top'}});r+=3;
  sp.forEach(s=>{if(s[0]!==s[1])mg(r,s[0],r,s[1]);cell(r,s[0],hd[s[2]],H);for(let c=s[0];c<=s[1];c++)ws.getCell(r,c).border=BD});ws.getRow(r).height=24;r++;
  const a=r;
  R.forEach((x,i)=>{let lines=1;sp.forEach(s=>{if(s[0]!==s[1])mg(r,s[0],r,s[1]);const k=s[2];let v=k==='no'?i+1:k==='tb'?siTbR(x):k==='brg'?(x.brg!=null?x.brg:(x.ur||'')):x[k];
    const c=cell(r,s[0],v,Object.assign({},T,{al:{vertical:'top',wrapText:true,horizontal:k==='no'||k==='bank'?'center':(k==='nom'||k==='jml')?'right':'left'},nf:(k==='nom'||k==='jml')?NF:undefined}));
    for(let cc=s[0];cc<=s[1];cc++)ws.getCell(r,cc).border=BD;let w=0;for(let cc=s[0];cc<=s[1];cc++)w+=W[cc-1];if(k!=='no'&&k!=='nom'&&k!=='jml')lines=Math.max(lines,Math.ceil(String(v==null?'':v).length/Math.max(4,w-2)))});
   ws.getRow(r).height=Math.max(20,lines*15);r++});
  const b=r-1;r++;cell(r,1,'TOTAL',{font:{bold:true}});const L1=RK_L(6);cell(r,6,R.length?{formula:'SUM('+L1+a+':'+L1+b+')',result:tot}:0,{font:{bold:true},nf:NF,al:{horizontal:'right'}});r+=2;
  cell(r,1,'Terbilang',{font:{bold:true}});mg(r,3,r,NC);cell(r,3,siTb(tot),{font:{italic:true}});r+=2;
  mg(r,1,r+1,NC);cell(r,1,j==='t'?'Demikian Standing Instruction kami buat untuk dipergunakan sebagaimana mestinya dan akibat apapun yang mungkin timbul dari pelaksanaan penarikan tunai berdasarkan Standing Instruction ini menjadi tanggung jawab kami.':'Demikian Standing Instruction kami buat untuk dipergunakan sebagaimana mestinya dan akibat apapun yang mungkin timbul dari pelaksanaan pemindahbukuan dan transfer berdasarkan Standing Instruction ini menjadi tanggung jawab kami.',{al:{wrapText:true,vertical:'top'}});ws.getRow(r).height=24;ws.getRow(r+1).height=24;r+=3;
  mg(r,1,r,NC);cell(r,1,{formula:'Data!B9',result:siS.sd},{font:{bold:true},al:{horizontal:'center'}});r++;
  mg(r,2,r+1,3);mg(r,5,r+1,7);cell(r,2,'Kepala Sekolah/\nKetua Penyelenggara',{al:{horizontal:'center',vertical:'top',wrapText:true}});cell(r,5,'Bendahara',{al:{horizontal:'center',vertical:'top'}});r+=2;
  mg(r,1,r+1,NC);cell(r,1,'Materai 10.000',{font:{italic:true,size:8},al:{horizontal:'center',vertical:'middle'}});r+=3;
  mg(r,2,r,3);mg(r,5,r,7);cell(r,2,{formula:'Data!B3',result:siS.ksN},{font:{bold:true,underline:true},al:{horizontal:'center'}});cell(r,5,{formula:'Data!B5',result:siS.bdN},{font:{bold:true,underline:true},al:{horizontal:'center'}});r++;
  mg(r,2,r,3);mg(r,5,r,7);cell(r,2,{formula:'"NIP "&Data!B11',result:'NIP '+siNipC(siS.ksNip)},{al:{horizontal:'center'}});cell(r,5,{formula:'"NIP "&Data!B12',result:'NIP '+siNipC(siS.bdNip)},{al:{horizontal:'center'}})});
 const buf=await wb.xlsx.writeBuffer(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 a.download='SI_TW'+siTw+'_'+(siS.sd||'sekolah').replace(/[^\w]+/g,'_')+'_'+(siS.thn||'')+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast('File Excel SI berhasil dibuat')}
 catch(e){toast('Gagal membuat Excel: '+(e.message||e))}}
document.addEventListener('paste',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('si-ce')){e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text').replace(/\n+/g,' '))}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.classList&&e.target.classList.contains('si-ce'))e.preventDefault()});

(function(){const p=n=>String(n).padStart(2,'0');function t2(){const w=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Jakarta'})),a=$('hd_d'),b=$('hd_t');if(a)a.textContent=HARI[w.getDay()]+', '+p(w.getDate())+' '+BLN[w.getMonth()]+' '+w.getFullYear();if(b)b.textContent=p(w.getHours())+':'+p(w.getMinutes())+':'+p(w.getSeconds())+' WIB'}t2();setInterval(t2,1000)})();

function siKopFit(){document.querySelectorAll('.si-kop.si-kn').forEach(k=>{const cw=k.clientWidth;if(!cw)return;const ls=[...k.querySelectorAll('.si-k')];ls.forEach(l=>l.classList.remove('si-last'));const lv=ls.filter(l=>l.textContent.trim());if(lv.length)lv[lv.length-1].classList.add('si-last');ls.forEach(l=>{const s=l.firstElementChild;if(!s)return;s.style.fontSize='';const w=s.offsetWidth,mx=cw*.8;if(w>mx){const base=parseFloat(getComputedStyle(l).fontSize);s.style.fontSize=(base*mx/w/cw*100)+'cqw'}})})}
(function(){const r=siRender,b=siBind;siRender=function(){const v=r.apply(this,arguments);siKopFit();return v};siBind=function(){const v=b.apply(this,arguments);siKopFit();return v};
addEventListener('beforeprint',siKopFit);addEventListener('resize',siKopFit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(siKopFit)})();

function spBl(){const v=$('sp_bl').value;spDate=v?new Set(spAD().filter(d=>d.slice(0,7)===v)):null;spSel=new Set();spRender()}
(function(){const r=spRender;spRender=function(){const v=r.apply(this,arguments);const s=$('sp_bl');if(s){const ms=[...new Set(spAD().map(d=>d.slice(0,7)))],cur=spDate?[...new Set([...spDate].map(d=>d.slice(0,7)))]:[];
 s.innerHTML='<option value="">Semua Bulan</option>'+ms.map(m=>'<option value="'+m+'">'+BLN[+m.slice(5)-1]+' '+m.slice(0,4)+'</option>').join('');s.value=cur.length===1&&spDate&&spAD().filter(d=>d.slice(0,7)===cur[0]).every(d=>spDate.has(d))?cur[0]:''}return v}})();

function spTx(){spTaxOn=$('sp_tx').checked;spDate=null;spSel=new Set();spRender()}
function spZ(){spZero=$('sp_z').checked;spDate=null;spSel=new Set();spRender()}
function spTg(){const v=$('sp_tg').value,m=$('sp_bl').value;spDate=v?new Set([v]):(m?new Set(spAD().filter(d=>d.slice(0,7)===m)):null);spSel=new Set();spRender()}
(function(){const r=spRender;spRender=function(){const v=r.apply(this,arguments);const s=$('sp_tg');if(s){const A=spAD();s.innerHTML='<option value="">Semua Tanggal</option>'+A.map(d=>'<option value="'+d+'">'+spLab(d)+'</option>').join('');s.value=spDate&&spDate.size===1&&A.indexOf([...spDate][0])>-1?[...spDate][0]:''}return v}})();

/* ===== SP3B: Realisasi vs Pagu RKAS + Export Excel/PDF ===== */
var rvTw='all';
const rvKey=c=>String(c||'').replace(/\D/g,''),rvTwOf=r=>Math.ceil(+String(r.iso||'').slice(5,7)/3)||0,
rvPass=r=>spTax(r)||(!r.nb&&/\b(Terima|Setor)\b/i.test(r.ur||'')),rvSum=a=>a.reduce((x,y)=>x+(Number(y)||0),0);
function rvData(){if(!rkRows.length){try{const d=JSON.parse(localStorage.getItem(RK_LS)||'null');if(d&&d.rows)rkRows=d.rows}catch(e){}}
 const M={};rkRows.forEach(r=>{if(r.t!=='i'||!r.rek)return;const k=rvKey(r.rek);if(!k)return;const o=M[k]=M[k]||{rek:String(r.rek).replace(/\.$/,''),ur:r.ur||'',pg:[0,0,0,0],rl:[0,0,0,0]};(r.tw||[]).forEach((v,i)=>{if(i<4)o.pg[i]+=Number(v)||0})});
 const had=Object.keys(M).length;
 spRows.forEach(r=>{if(spBlank(r)||rvPass(r))return;const k=rvKey(r.kr),t=rvTwOf(r);if(!k||t<1||t>4)return;const o=M[k]=M[k]||{rek:r.kr,ur:'(belum ada di RKAS)',pg:[0,0,0,0],rl:[0,0,0,0]};o.rl[t-1]+=r.pl||0});
 return{list:Object.values(M).sort((a,b)=>a.rek.localeCompare(b.rek)),had}}
function rvModel(){const t=rvTw,per=t==='det'?[0,1,2,3]:t==='all'?[-1]:[+t-1],D=rvData(),v=(o,p)=>p<0?[rvSum(o.pg),rvSum(o.rl)]:[o.pg[p],o.rl[p]];
 const rows=D.list.map(o=>({o,c:per.map(p=>v(o,p))})).filter(x=>x.c.some(a=>a[0]||a[1]));
 const tot=per.map((p,i)=>[rvSum(rows.map(x=>x.c[i][0])),rvSum(rows.map(x=>x.c[i][1]))]);
 return{per,rows,tot,had:D.had,lab:p=>p<0?'Tahun 2026':'Triwulan '+(p+1)}}
const rvSisa=(pg,rl)=>`<td class="n ${pg-rl<0?'rv-neg':''}">${rp(pg-rl)}</td>`;
function rvSet(v){rvTw=v;rvRender()}
function rvRender(){const el=$('sp_rv');if(!el)return;if(!spRows.length){el.innerHTML='';return}
 const m=rvModel(),one=m.per.length===1,opt=[['all','Semua Triwulan (total)'],['1','Triwulan 1'],['2','Triwulan 2'],['3','Triwulan 3'],['4','Triwulan 4'],['det','Rinci per Triwulan']];
 let th1='<tr><th rowspan="2">KODE REKENING</th><th rowspan="2">URAIAN RKAS</th>'+m.per.map(p=>`<th colspan="${one?4:3}">${m.lab(p)}</th>`).join('')+'</tr><tr>'+m.per.map(()=>'<th>PAGU</th><th>REALISASI</th><th>SISA</th>'+(one?'<th>%</th>':'')).join('')+'</tr>';
 const pc=(pg,rl)=>pg?(rl/pg*100).toFixed(1).replace('.',',')+'%':'-';
 const body=m.rows.map(x=>`<tr><td><b>${esc(x.o.rek)}</b></td><td title="${esc(x.o.ur)}">${esc(x.o.ur.length>60?x.o.ur.slice(0,60)+'…':x.o.ur)}</td>`+x.c.map(a=>`<td class="n">${rp(a[0])}</td><td class="n">${rp(a[1])}</td>${rvSisa(a[0],a[1])}`+(one?`<td class="c">${pc(a[0],a[1])}</td>`:'')).join('')+'</tr>').join('');
 const foot='<tr><td colspan="2">TOTAL</td>'+m.tot.map(a=>`<td class="n">${rp(a[0])}</td><td class="n">${rp(a[1])}</td>${rvSisa(a[0],a[1])}`+(one?`<td class="c">${pc(a[0],a[1])}</td>`:'')).join('')+'</tr>';
 el.innerHTML=`<div class="sp-h"><span>📊 Realisasi vs Pagu RKAS <small>(realisasi = pengeluaran BKU tanpa Terima/Setor PPN)</small></span><span class="sp-np"><select id="rv_tw" onchange="rvSet(this.value)">${opt.map(o=>`<option value="${o[0]}" ${o[0]===rvTw?'selected':''}>${o[1]}</option>`).join('')}</select></span></div>`
 +(m.had?'':'<div class="sp-em" style="padding:10px">Data RKAS belum diimpor — menu <b>Import RKAS Triwulan</b>. Pagu akan terisi setelah RKAS diimpor.</div>')
 +`<div class="sp-tw" style="max-height:44vh"><table class="sp-t" style="min-width:${one?720:1500}px"><thead>${th1}</thead><tbody>${body||'<tr><td colspan="9" class="sp-em">Belum ada data</td></tr>'}</tbody><tfoot>${foot}</tfoot></table></div>`}
(function(){const r=spRender;spRender=function(){const v=r.apply(this,arguments);rvRender();return v}})();
function spFn(ext){const M=spMeta||{};return 'SP3B_'+(M.npsn||'BKU')+'_'+(M.nama||'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'')+(ext?'.'+ext:'')}
function spPdf(){if(!spRows.length)return toast('Import file BKU dahulu');const t=document.title,n=spFn();toast('Pada jendela cetak pilih "Simpan sebagai PDF". Nama file: '+n+'.pdf');document.title=n;setTimeout(()=>{window.print();setTimeout(()=>{document.title=t},1500)},300)}
async function spXl(){if(!spRows.length)return toast('Import file BKU dahulu');if(!window.ExcelJS)return toast('Library Excel belum termuat, periksa koneksi internet');
 const S=spStages(),F=S.f;if(!F.length)return toast('Tidak ada baris pada filter ini');
 const M=spMeta||{},wb=new ExcelJS.Workbook();wb.creator='Aplikasi BOSP';wb.created=new Date();
 const T={style:'thin',color:{argb:'FF000000'}},BD={top:T,left:T,bottom:T,right:T},NF='#,##0',FN='Arial';
 const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
 const put=(ws,r,c,v,o)=>{const x=ws.getCell(r,c);x.value=v;x.font=Object.assign({name:FN,size:10},o&&o.f||{});if(o&&o.b)x.border=BD;if(o&&o.fill)x.fill=fill(o.fill);if(o&&o.nf)x.numFmt=o.nf;x.alignment=Object.assign({vertical:'middle',wrapText:!!(o&&o.w)},o&&o.al?{horizontal:o.al}:{});return x};
 const head=(ws,ttl,n)=>{put(ws,1,1,ttl,{f:{bold:true,size:13}});put(ws,2,1,M.nama||'-',{f:{bold:true}});put(ws,3,1,'NPSN '+(M.npsn||'-')+'  •  '+(M.dana||'-')+'  •  Tahun '+(M.thn||'-'));
  const fl=[];if(spDate)fl.push('Tanggal: '+[...spDate].sort().map(spLab).join(', ').slice(0,200));if($('sp_kk').value)fl.push('Kode kegiatan: '+$('sp_kk').value);if($('sp_nb').value)fl.push('No. bukti: '+$('sp_nb').value);if(spSel.size)fl.push('Kode rekening dipilih: '+spSel.size);
  put(ws,4,1,'Filter: '+(fl.join(' | ')||'Semua data (tanpa filter)'),{f:{italic:true,size:9}});return 6};
 const th=(ws,r,arr)=>arr.forEach((t,i)=>put(ws,r,i+1,t,{f:{bold:true},b:1,fill:'FFD9D9D9',al:'center',w:1}));
 /* Sheet 1: rincian */
 let ws=wb.addWorksheet('SP3B',{views:[{state:'frozen',ySplit:7}]});let r=head(ws,'PERSIAPAN SP3B — RINCIAN TRANSAKSI');
 th(ws,r,['NO','TANGGAL','KODE KEGIATAN','KODE REKENING','NO. BUKTI','URAIAN','PENERIMAAN','PENGELUARAN','SALDO']);
 for(let i=0;i<9;i++)put(ws,r+1,i+1,i?i:'',{f:{italic:true,size:9},b:1,fill:'FFEDEDED',al:'center'});
 const r0=r+2;F.forEach((x,i)=>{const q=r0+i;put(ws,q,1,i+1,{b:1,al:'center'});put(ws,q,2,x.tg,{b:1,al:'center'});put(ws,q,3,x.kk,{b:1,al:'center'});put(ws,q,4,x.kr,{b:1,al:'center'});put(ws,q,5,x.nb,{b:1,al:'center'});put(ws,q,6,x.ur,{b:1,w:1});put(ws,q,7,x.pm,{b:1,nf:NF});put(ws,q,8,x.pl,{b:1,nf:NF});put(ws,q,9,x.sd,{b:1,nf:NF})});
 const re=r0+F.length-1,rt=re+1;put(ws,rt,1,'TOTAL ('+F.length+' baris)',{f:{bold:true},b:1,fill:'FFFFF2CC'});ws.mergeCells(rt,1,rt,6);
 [7,8].forEach(c=>{const L=c===7?'G':'H';put(ws,rt,c,{formula:`SUM(${L}${r0}:${L}${re})`,result:rvSum(F.map(x=>x[c===7?'pm':'pl']))},{f:{bold:true},b:1,fill:'FFFFF2CC',nf:NF})});put(ws,rt,9,'',{b:1,fill:'FFFFF2CC'});
 [6,12,14,18,16,60,16,16,16].forEach((w,i)=>ws.getColumn(i+1).width=w);
 /* Sheet 2: rekap kode rekening */
 const G={};F.forEach(x=>{const g=G[x.kr]=G[x.kr]||{n:0,pm:0,pl:0};g.n++;g.pm+=x.pm;g.pl+=x.pl});
 ws=wb.addWorksheet('Rekap Kode Rekening');r=head(ws,'REKAP PER KODE REKENING');th(ws,r,['KODE REKENING','JML TRANSAKSI','PENERIMAAN','PENGELUARAN']);
 const ks=Object.keys(G).sort();ks.forEach((k,i)=>{const q=r+1+i;put(ws,q,1,k,{b:1});put(ws,q,2,G[k].n,{b:1,al:'center'});put(ws,q,3,G[k].pm,{b:1,nf:NF});put(ws,q,4,G[k].pl,{b:1,nf:NF})});
 const e2=r+ks.length,t2=e2+1;put(ws,t2,1,'TOTAL',{f:{bold:true},b:1,fill:'FFFFF2CC'});put(ws,t2,2,{formula:`SUM(B${r+1}:B${e2})`,result:F.length},{f:{bold:true},b:1,fill:'FFFFF2CC',al:'center'});
 ['C','D'].forEach((L,i)=>put(ws,t2,3+i,{formula:`SUM(${L}${r+1}:${L}${e2})`,result:rvSum(ks.map(k=>G[k][i?'pl':'pm']))},{f:{bold:true},b:1,fill:'FFFFF2CC',nf:NF}));
 [22,16,18,18].forEach((w,i)=>ws.getColumn(i+1).width=w);
 /* Sheet 3: realisasi vs pagu (rinci per triwulan) */
 const sv=rvTw;rvTw='det';const m=rvModel();rvTw=sv;
 ws=wb.addWorksheet('Realisasi vs Pagu RKAS');r=head(ws,'REALISASI vs PAGU RKAS (belanja BKU tanpa Terima/Setor PPN)');
 put(ws,r,1,'KODE REKENING',{f:{bold:true},b:1,fill:'FFD9D9D9',al:'center',w:1});put(ws,r,2,'URAIAN RKAS',{f:{bold:true},b:1,fill:'FFD9D9D9',al:'center'});ws.mergeCells(r,1,r+1,1);ws.mergeCells(r,2,r+1,2);
 m.per.forEach((p,i)=>{const c=3+i*3;put(ws,r,c,m.lab(p),{f:{bold:true},b:1,fill:'FFD9D9D9',al:'center'});ws.mergeCells(r,c,r,c+2);['PAGU','REALISASI','SISA'].forEach((t,j)=>put(ws,r+1,c+j,t,{f:{bold:true},b:1,fill:'FFD9D9D9',al:'center'}))});
 const q0=r+2;m.rows.forEach((x,i)=>{const q=q0+i;put(ws,q,1,x.o.rek,{b:1});put(ws,q,2,x.o.ur,{b:1,w:1});x.c.forEach((a,k)=>{const c=3+k*3,A=ws.getColumn(c).letter,B=ws.getColumn(c+1).letter;put(ws,q,c,a[0],{b:1,nf:NF});put(ws,q,c+1,a[1],{b:1,nf:NF});put(ws,q,c+2,{formula:`${A}${q}-${B}${q}`,result:a[0]-a[1]},{b:1,nf:NF})})});
 const qe=q0+m.rows.length-1,qt=qe+1;put(ws,qt,1,'TOTAL',{f:{bold:true},b:1,fill:'FFFFF2CC'});put(ws,qt,2,'',{b:1,fill:'FFFFF2CC'});
 m.per.forEach((p,k)=>{const c=3+k*3;[0,1].forEach(j=>{const L=ws.getColumn(c+j).letter;put(ws,qt,c+j,{formula:`SUM(${L}${q0}:${L}${qe})`,result:m.tot[k][j]},{f:{bold:true},b:1,fill:'FFFFF2CC',nf:NF})});const A=ws.getColumn(c).letter,B=ws.getColumn(c+1).letter;put(ws,qt,c+2,{formula:`${A}${qt}-${B}${qt}`,result:m.tot[k][0]-m.tot[k][1]},{f:{bold:true},b:1,fill:'FFFFF2CC',nf:NF})});
 ws.getColumn(1).width=22;ws.getColumn(2).width=46;for(let c=3;c<15;c++)ws.getColumn(c).width=15;
 const buf=await wb.xlsx.writeBuffer(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=spFn('xlsx');document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);toast('Excel SP3B diunduh: '+F.length+' baris')}

/* ===== SP3B: Rekap Belanja per Triwulan (Barang & Jasa / KIB-B / KIB-E) — tab tambahan ===== */
const RK3_LS='sp3b_rekap_belanja',RK3_TW=['Jan–Mar','Apr–Jun','Jul–Sep','Okt–Des'],
RK3_J=[{k:'5102',n:'BARANG DAN JASA',s:'Barang & Jasa',p:'5.1.02'},{k:'5202',n:'BELANJA MODAL KIB-B',s:'KIB-B',p:'5.2.02'},{k:'5205',n:'BELANJA MODAL KIB-E',s:'KIB-E',p:'5.2.05'}];
let rk3={sel:{},tm:{},dana:'BOSP/BOP REGULER',bl:'',yr:'',id:undefined},rk3In=false,rk3L=[];
const rk3Save=()=>{try{localStorage.setItem(RK3_LS,JSON.stringify(rk3))}catch(e){}};
function rk3Load(){if(rk3In)return;rk3In=true;try{const d=JSON.parse(localStorage.getItem(RK3_LS)||'null');if(d&&typeof d==='object')rk3=Object.assign(rk3,d);if(!rk3.sel||typeof rk3.sel!=='object')rk3.sel={};if(!rk3.tm||typeof rk3.tm!=='object')rk3.tm={}}catch(e){}}
/* kode rekening → jenis belanja (5.1.02 = Barjas, 5.2.02 = KIB-B, 5.2.05 = KIB-E); selain itu -1 */
const rk3J=kr=>{const d=String(kr||'').replace(/\D/g,'');for(let i=0;i<RK3_J.length;i++)if(d.indexOf(RK3_J[i].k)===0)return i;return -1};
const rk3Rows=()=>spRows.filter(r=>r.iso&&!spBlank(r)&&(spTaxOn||!spTax(r))&&(+r.pl||0)>0);
const rk3Yrs=()=>[...new Set(rk3Rows().map(r=>r.iso.slice(0,4)))].sort();
function rk3Yr(){const Y=rk3Yrs();if(rk3.yr&&Y.indexOf(rk3.yr)>-1)return rk3.yr;const t=String((spMeta||{}).thn||'');return Y.indexOf(t)>-1?t:(Y[Y.length-1]||'')}
const rk3Ms=()=>{const y=rk3Yr();return [...new Set(rk3Rows().filter(r=>r.iso.slice(0,4)===y).map(r=>r.iso.slice(0,7)))].sort()};
function rk3Bln(){const M=rk3Ms();if(M.indexOf(rk3.bl)<0)rk3.bl=M[0]||'';return rk3.bl}
const rk3Tw=ym=>Math.ceil(+ym.slice(5,7)/3),rk3R=x=>Math.round(x*100)/100,rk3D=iso=>iso?(+iso.slice(8,10))+' '+BLN[+iso.slice(5,7)-1]+' '+iso.slice(0,4):'',rk3ML=ym=>BLN[+ym.slice(5,7)-1]+' '+ym.slice(0,4);
function rk3Codes(ym){const G={};rk3Rows().filter(r=>r.iso.slice(0,7)===ym).forEach(r=>{const g=G[r.kr]=G[r.kr]||{kr:r.kr,n:0,pl:0,j:rk3J(r.kr)};g.n++;g.pl+=r.pl});return Object.values(G).map(g=>(g.pl=rk3R(g.pl),g)).sort((a,b)=>a.kr.localeCompare(b.kr))}
/* Hitung rekap: bulan terpilih → triwulan otomatis, kode rekening terpilih → jenis belanja otomatis */
function rk3Calc(){const yr=rk3Yr(),A=[0,1,2,3].map(()=>[0,0,0]),act=[0,0,0,0],last=['','','',''],G={};
 rk3Rows().forEach(r=>{if(r.iso.slice(0,4)!==yr)return;const ym=r.iso.slice(0,7),S=rk3.sel[ym];if(!S||S.indexOf(r.kr)<0)return;const j=rk3J(r.kr);if(j<0)return;
  const t=rk3Tw(ym)-1;A[t][j]+=r.pl;act[t]=1;if(r.iso>last[t])last[t]=r.iso;const k=ym+'|'+r.kr,g=G[k]=G[k]||{ym:ym,t:t+1,kr:r.kr,j:j,n:0,pl:0};g.n++;g.pl+=r.pl});
 A.forEach(a=>a.forEach((v,i)=>a[i]=rk3R(v)));const det=Object.values(G).map(g=>(g.pl=rk3R(g.pl),g)).sort((a,b)=>a.ym<b.ym?-1:a.ym>b.ym?1:a.kr.localeCompare(b.kr));
 return{yr:yr,A:A,act:act,last:last,det:det,tot:A.map(a=>rk3R(a[0]+a[1]+a[2]))}}
const rk3TmOf=(C,t)=>{const ov=rk3.tm[C.yr+'-'+(t+1)]||'';return{ov:ov,d:ov||(C.act[t]?C.last[t]:'')}};
function rk3Tab(n){const s=$('v-sp3b');s.classList.toggle('rk3on',!!n);$('sp3_t1').classList.toggle('on',!n);$('sp3_t2').classList.toggle('on',!!n);if(typeof spPClose==='function')spPClose();if(n)rk3Render();else spRender()}
function rk3Render(){const el=$('sp_rk');if(!el)return;rk3Load();
 if(!spRows.length){el.innerHTML='<div class="bk-card sp-card"><div class="sp-em"><div style="font-size:56px">🧾</div><b style="font-size:16px">Belum ada data BKU</b><br>Buka tab <b>Rincian Transaksi</b> → <b>Import File PDF</b> (Buku Kas Umum Tahunan), lalu kembali ke tab ini.</div></div>';return}
 const id=(spMeta.npsn||'')+'|'+(spMeta.thn||'');if(rk3.id!==undefined&&rk3.id!==id){rk3.sel={};rk3.tm={};rk3.bl='';rk3.yr=''}if(rk3.id!==id){rk3.id=id;rk3Save()}
 const Y=rk3Yrs(),yr=rk3Yr(),M=rk3Ms(),cur=rk3Bln(),tw=cur?rk3Tw(cur):0,C=rk3Calc();rk3L=cur?rk3Codes(cur):[];const SS=new Set(rk3.sel[cur]||[]);
 const info=`<div class="sp-info rk3-np"><b>${esc(spMeta.nama||'-')}</b> &nbsp;•&nbsp; NPSN ${npsM(spMeta.npsn)} &nbsp;•&nbsp; ${esc(spMeta.dana||'-')} &nbsp;•&nbsp; Tahun ${esc(yr)}<br><small style="color:#64748b">Baris pajak (PPN/PPh Siplah) &amp; kode rekening kosong tidak dihitung. Nominal yang dijumlahkan = kolom <b>Pengeluaran</b> BKU.</small></div>`;
 const opM=M.map(m=>{const n=(rk3.sel[m]||[]).length;return `<option value="${m}" ${m===cur?'selected':''}>${rk3ML(m)} — Triwulan ${rk3Tw(m)}${n?' ('+n+' kode ✓)':''}</option>`}).join('');
 const ctl=`<div class="tools rk3-np" style="margin-top:12px">`+(Y.length>1?`<div><label>TAHUN</label><select onchange="rk3SetYr(this.value)">${Y.map(y=>`<option value="${y}" ${y===yr?'selected':''}>${y}</option>`).join('')}</select></div>`:'')+
 `<div><label>BULAN BELANJA</label><select onchange="rk3SetBl(this.value)">${opM||'<option value="">(tidak ada data belanja)</option>'}</select></div>
 <div><label>TRIWULAN (OTOMATIS)</label><div class="rk3-b">${tw?'Triwulan '+tw+' · '+RK3_TW[tw-1]:'-'}</div></div>
 <div><label>JUDUL SUMBER DANA</label><input value="${esc(rk3.dana)}" oninput="rk3Dana(this.value)" placeholder="BOSP/BOP REGULER"></div>
 <div class="bg"><button class="btn g" onclick="rk3Xl()">📗 Export Excel</button><button class="btn r" onclick="rk3Pdf()">📄 SAVE PDF</button><button class="btn y" onclick="window.print()">🖨 CETAK</button><button class="btn r" onclick="rk3Reset()">↺ Reset Pilihan</button></div></div>
 <div class="rk3-leg rk3-np"><b>Aturan otomatis:</b> <span class="rk3-j j0">5.1.02 → Barang dan Jasa</span> <span class="rk3-j j1">5.2.02 → KIB-B (peralatan &amp; mesin)</span> <span class="rk3-j j2">5.2.05 → KIB-E (aset tetap lainnya, mis. buku)</span></div>`;
 const okL=rk3L.filter(g=>g.j>=0&&SS.has(g.kr)),selSum=rk3R(okL.reduce((a,g)=>a+g.pl,0)),allSum=rk3R(rk3L.reduce((a,g)=>a+g.pl,0));
 const chips=[1,2,3,4].map(t=>`<div class="rk3-g"><b>T${t}</b>`+[0,1,2].map(i=>{const m=(t-1)*3+i+1,ym=yr+'-'+String(m).padStart(2,'0'),has=M.indexOf(ym)>-1,n=(rk3.sel[ym]||[]).length;return `<button class="rk3-ch ${ym===cur?'on':''} ${n?'dn':''}" ${has?`onclick="rk3SetBl('${ym}')"`:'disabled'}>${BLN[m-1].slice(0,3)}${n?' ✓'+n:''}</button>`}).join('')+'</div>').join('');
 const trs=rk3L.map((g,i)=>{const ok=g.j>=0,on=ok&&SS.has(g.kr);return `<tr class="${on?'sel':''}" style="${ok?'cursor:pointer':'opacity:.55;cursor:not-allowed'}" ${ok?`onclick="rk3Tog(${i})"`:''}><td class="c"><input type="checkbox" style="pointer-events:none" ${on?'checked':''} ${ok?'':'disabled'}></td><td><b>${esc(g.kr)}</b></td><td>${ok?`<span class="rk3-j j${g.j}">${RK3_J[g.j].n}</span>`:'<span class="rk3-j jx">Di luar 5.1.02 / 5.2.02 / 5.2.05 (tidak dihitung)</span>'}</td><td class="c">${g.n}</td><td class="n">${rp(g.pl)}</td></tr>`}).join('')||'<tr><td colspan="5" class="sp-em">Tidak ada belanja pada bulan ini</td></tr>';
 const cd=`<div class="bk-card sp-card rk3-np"><div class="sp-h"><span>🔢 Pilih Kode Rekening — ${cur?rk3ML(cur):'-'} <small>(Triwulan ${tw||'-'} · klik baris untuk memilih)</small></span><span><button class="btn g" onclick="rk3All()">Pilih Semua</button> <button class="btn" onclick="rk3None()">Kosongkan Bulan Ini</button></span></div><div class="rk3-chs">${chips}</div>
 <div class="sp-tw" style="max-height:38vh"><table class="sp-t" style="min-width:640px"><thead><tr><th></th><th>KODE REKENING</th><th>JENIS BELANJA (OTOMATIS)</th><th>JML TRANSAKSI</th><th>PENGELUARAN</th></tr></thead><tbody>${trs}</tbody><tfoot><tr><td colspan="3">${okL.length} KODE TERPILIH (dari ${rk3L.length} kode bulan ini)</td><td class="c">${okL.reduce((a,g)=>a+g.n,0)}</td><td class="n">${rp(selSum)} <small style="font-weight:600;color:#64748b">/ ${rp(allSum)}</small></td></tr></tfoot></table></div></div>`;
 const row=j=>`<tr><td class="lb">${RK3_J[j].n}</td>`+[0,1,2,3].map(t=>`<td class="v">${C.act[t]?rp(C.A[t][j]):''}</td>`).join('')+'</tr>';
 const tmr='<tr class="tm"><th>TANGGAL TITI MANGSA</th>'+[0,1,2,3].map(t=>{const o=rk3TmOf(C,t);return `<td><span>${rk3D(o.d)}</span><div class="rk3-np rk3-di"><input type="date" value="${o.d}" onchange="rk3Tm(${t+1},this.value)" title="Ubah tanggal titi mangsa">${o.ov?`<button class="rk3-rs" onclick="rk3Tm(${t+1},'')" title="Kembali ke tanggal otomatis">↺</button>`:''}</div></td>`}).join('')+'</tr>';
 const rc=`<div class="bk-card sp-card"><div class="sp-h rk3-np"><span>🧾 Rekap Belanja <small>(otomatis dari bulan &amp; kode rekening terpilih — Tahun ${esc(yr)}; tanggal titi mangsa default = tanggal transaksi terakhir pada triwulan itu, bisa diubah)</small></span></div>
 <div class="rk3-wrap"><table class="rk3-t"><tr><td class="g">INFORMASI REKAP BELANJA</td><td class="g" colspan="4" style="text-align:center" id="rk3_dnh">${esc(rk3.dana||'BOSP/BOP REGULER')}</td></tr><tr><th class="h">JENIS BELANJA</th>`+[1,2,3,4].map(t=>`<th class="h">TRIWULAN ${t}</th>`).join('')+`</tr>${row(0)}${row(1)}${row(2)}<tr class="jm"><td>JUMLAH</td>`+C.tot.map(v=>`<td>${rp(v)}</td>`).join('')+`</tr>${tmr}</table></div></div>`;
 const dsum=rk3R(C.det.reduce((a,g)=>a+g.pl,0)),dn=C.det.reduce((a,g)=>a+g.n,0);
 const dt=C.det.map(g=>`<tr><td class="c">${g.t}</td><td>${rk3ML(g.ym)}</td><td><b>${esc(g.kr)}</b></td><td><span class="rk3-j j${g.j}">${RK3_J[g.j].n}</span></td><td class="c">${g.n}</td><td class="n">${rp(g.pl)}</td></tr>`).join('')||'<tr><td colspan="6" class="sp-em">Belum ada kode rekening yang dipilih. Pilih bulan, lalu centang kode rekening di atas.</td></tr>';
 const dc=`<div class="bk-card sp-card rk3-np"><div class="sp-h"><span>📑 Rincian Sumber Angka Rekap <small>(${C.det.length} kode terpilih)</small></span></div><div class="sp-tw" style="max-height:40vh"><table class="sp-t" style="min-width:700px"><thead><tr><th>TRIWULAN</th><th>BULAN</th><th>KODE REKENING</th><th>JENIS BELANJA</th><th>JML TRANSAKSI</th><th>PENGELUARAN</th></tr></thead><tbody>${dt}</tbody><tfoot><tr><td colspan="4">TOTAL</td><td class="c">${dn}</td><td class="n">${rp(dsum)}</td></tr></tfoot></table></div></div>`;
 el.innerHTML=info+ctl+cd+rc+dc}
function rk3Tog(i){const g=rk3L[i];if(!g||g.j<0)return;const ym=rk3Bln(),S=new Set(rk3.sel[ym]||[]);S.has(g.kr)?S.delete(g.kr):S.add(g.kr);if(S.size)rk3.sel[ym]=[...S];else delete rk3.sel[ym];rk3Save();rk3Render()}
function rk3All(){const ym=rk3Bln(),v=rk3L.filter(g=>g.j>=0).map(g=>g.kr);if(!v.length)return toast('Tidak ada kode 5.1.02 / 5.2.02 / 5.2.05 pada bulan ini');rk3.sel[ym]=v;rk3Save();rk3Render()}
function rk3None(){delete rk3.sel[rk3Bln()];rk3Save();rk3Render()}
function rk3Reset(){ask('Hapus semua pilihan kode rekening &amp; tanggal titi mangsa pada Rekap Belanja?',1).then(y=>{if(!y)return;rk3.sel={};rk3.tm={};rk3Save();rk3Render();toast('Pilihan Rekap Belanja direset')})}
function rk3SetBl(v){rk3.bl=v;rk3Save();rk3Render()}
function rk3SetYr(v){rk3.yr=v;rk3.bl='';rk3Save();rk3Render()}
function rk3Dana(v){rk3.dana=v;rk3Save();const e=$('rk3_dnh');if(e)e.textContent=v||'BOSP/BOP REGULER'}
function rk3Tm(t,v){const k=rk3Yr()+'-'+t;if(v)rk3.tm[k]=v;else delete rk3.tm[k];rk3Save();rk3Render()}
function rk3Pdf(){if(!spRows.length)return toast('Import file BKU dahulu');const t=document.title,n='REKAP_BELANJA_'+spFn();toast('Pada jendela cetak pilih "Simpan sebagai PDF". Nama file: '+n+'.pdf');document.title=n;setTimeout(()=>{window.print();setTimeout(()=>{document.title=t},1500)},300)}
async function rk3Xl(){if(!spRows.length)return toast('Import file BKU dahulu');if(!window.ExcelJS)return toast('Library Excel belum termuat, periksa koneksi internet');
 const C=rk3Calc();if(!C.det.length)return toast('Pilih bulan dan kode rekening terlebih dahulu');
 const M=spMeta||{},wb=new ExcelJS.Workbook();wb.creator='Aplikasi BOSP';wb.created=new Date();
 const T={style:'thin',color:{argb:'FF000000'}},BD={top:T,left:T,bottom:T,right:T},NF='#,##0',FN='Calibri',GR='FF70AD47',YL='FFFFF2CC',fl=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
 const put=(ws,r,c,v,o)=>{o=o||{};const x=ws.getCell(r,c);x.value=v;x.font={name:FN,size:o.sz||12,bold:!!o.b,italic:!!o.i,color:{argb:o.fc||'FF000000'}};if(!o.nb)x.border=BD;if(o.fill)x.fill=fl(o.fill);if(o.nf)x.numFmt=o.nf;x.alignment={vertical:'middle',horizontal:o.al||'left',wrapText:!!o.w};return x};
 const n=C.det.length,r0=6,re=r0+n-1,rt=re+1,dsum=rk3R(C.det.reduce((a,g)=>a+g.pl,0)),dn=C.det.reduce((a,g)=>a+g.n,0);
 const ws=wb.addWorksheet('Rekap Belanja'),wd=wb.addWorksheet('Rincian');
 /* Sheet Rincian: sumber angka */
 put(wd,1,1,'RINCIAN PILIHAN KODE REKENING — SUMBER REKAP BELANJA',{b:1,sz:13,nb:1});put(wd,2,1,M.nama||'-',{b:1,nb:1});put(wd,3,1,'NPSN '+(M.npsn||'-')+'  •  Tahun '+C.yr,{nb:1,sz:10});
 ['TRIWULAN','BULAN','KODE REKENING','JENIS BELANJA','JML TRANSAKSI','PENGELUARAN'].forEach((t,i)=>put(wd,5,i+1,t,{b:1,fill:'FFD9D9D9',al:'center',w:1,sz:11}));
 C.det.forEach((g,i)=>{const q=r0+i;put(wd,q,1,g.t,{al:'center',sz:11});put(wd,q,2,rk3ML(g.ym),{sz:11});put(wd,q,3,g.kr,{sz:11});put(wd,q,4,RK3_J[g.j].n,{sz:11});put(wd,q,5,g.n,{al:'center',sz:11});put(wd,q,6,g.pl,{nf:NF,sz:11})});
 put(wd,rt,1,'TOTAL',{b:1,fill:YL,sz:11});for(let c=2;c<=4;c++)put(wd,rt,c,null,{fill:YL});wd.mergeCells(rt,1,rt,4);
 put(wd,rt,5,{formula:`SUM(E${r0}:E${re})`,result:dn},{b:1,al:'center',fill:YL,sz:11});put(wd,rt,6,{formula:`SUM(F${r0}:F${re})`,result:dsum},{b:1,nf:NF,fill:YL,sz:11});
 [11,18,26,28,16,18].forEach((w,i)=>wd.getColumn(i+1).width=w);wd.views=[{state:'frozen',ySplit:5}];
 /* Sheet Rekap Belanja: format sesuai tabel, nilai = rumus SUMIFS dari sheet Rincian */
 put(ws,1,1,'INFORMASI REKAP BELANJA',{b:1,sz:14,fill:GR});put(ws,1,2,rk3.dana||'BOSP/BOP REGULER',{b:1,sz:14,fill:GR,al:'center'});for(let c=3;c<=5;c++)put(ws,1,c,null,{fill:GR});ws.mergeCells(1,2,1,5);
 put(ws,2,1,'JENIS BELANJA',{b:1,sz:13,fill:'FF000000',fc:'FFF4B183',al:'center'});[1,2,3,4].forEach(t=>put(ws,2,t+1,'TRIWULAN '+t,{b:1,sz:13,fill:'FF000000',fc:'FFF4B183',al:'center'}));
 const L=['B','C','D','E'];
 RK3_J.forEach((J,j)=>{const q=3+j;put(ws,q,1,J.n,{sz:13,fill:GR});[0,1,2,3].forEach(t=>{if(C.act[t])put(ws,q,t+2,{formula:`SUMIFS(Rincian!$F$${r0}:$F$${re},Rincian!$A$${r0}:$A$${re},${t+1},Rincian!$D$${r0}:$D$${re},$A${q})`,result:C.A[t][j]},{sz:13,nf:NF,al:'right'});else put(ws,q,t+2,null,{sz:13,nf:NF})})});
 put(ws,6,1,'JUMLAH',{b:1,sz:13,fill:GR});[0,1,2,3].forEach(t=>put(ws,6,t+2,{formula:`SUM(${L[t]}3:${L[t]}5)`,result:C.tot[t]},{b:1,sz:13,fill:GR,nf:NF,al:'right'}));
 put(ws,7,1,'TANGGAL TITI MANGSA',{b:1,sz:13,al:'center'});[0,1,2,3].forEach(t=>{const o=rk3TmOf(C,t);put(ws,7,t+2,o.d?rk3D(o.d):'',{sz:13,al:'center'})});
 put(ws,9,1,'Catatan: angka dihitung otomatis dengan rumus SUMIFS dari sheet "Rincian" (Barang dan Jasa = kode 5.1.02, KIB-B = 5.2.02, KIB-E = 5.2.05; triwulan menurut bulan transaksi).',{i:1,sz:9,nb:1});
 for(let r=1;r<=7;r++)ws.getRow(r).height=26;[36,22,22,22,22].forEach((w,i)=>ws.getColumn(i+1).width=w);
 ws.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
 const buf=await wb.xlsx.writeBuffer(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download='REKAP_BELANJA_'+spFn('xlsx');document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);toast('Excel Rekap Belanja diunduh: '+n+' kode rekening')}
(function(){const r=spRender;spRender=function(){const v=r.apply(this,arguments);if($('v-sp3b').classList.contains('rk3on'))rk3Render();return v}})();
/* ===== SP3B: Dokumen otomatis — SP3B, SPTJM, Realisasi, Buku Kas (bersumber dari Rekap Belanja Triwulan + BKU + RKAS) ===== */
const DK_LS='sp3b_dokumen',DK_DOC=['SP3B','SPTJM','Realisasi','Buku_Kas'];
let dk={tab:0,tw:0,id:undefined,f:{},all:false},dkIn=false;
const dkSave=()=>{try{localStorage.setItem(DK_LS,JSON.stringify({tw:dk.tw,id:dk.id,f:dk.f}))}catch(e){}};
function dkLoad(){if(dkIn)return;dkIn=true;try{const d=JSON.parse(localStorage.getItem(DK_LS)||'null');if(d&&typeof d==='object'){dk.tw=+d.tw||0;dk.id=d.id;dk.f=d.f&&typeof d.f==='object'?d.f:{}}}catch(e){}}
const dkT=v=>String(v==null?'':v).trim(),dkR=x=>Math.round((+x||0)*100)/100;
const dkDt=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?(+m[3])+' '+BLN[+m[2]-1]+' '+m[1]:'…………'};
const dkToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dkFmt=(n,d)=>Math.abs(n).toLocaleString('id-ID',{minimumFractionDigits:d?2:0,maximumFractionDigits:d?2:0});
const dkF=(n,d)=>{n=dkR(n);return n?(n<0?'-':'')+dkFmt(n,d):'-'};
const dkZ=n=>dkFmt(dkR(n),0);
const dkC=(n,d)=>{n=dkR(n);return n?'<div class="dk-w"><span>'+(n<0?'-':'')+'</span><span>'+dkFmt(n,d)+'</span></div>':'<div class="dk-w"><span></span><span>-</span></div>'};
const dkNum=s=>{s=dkT(s);if(!s)return null;s=s.replace(/[^\d,.-]/g,'');if(!s)return null;if(s.indexOf(',')>-1)s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s);return isFinite(v)?v:null};
const dkOv=(k,auto)=>{const v=dkNum(dk.f[k]);return v==null?auto:v};
const dkAdm=()=>{if(!admIn){try{admLoad()}catch(e){}}};
/* Saldo tahun sebelumnya: uraian berawalan "Saldo ..." (mis. Saldo Bank/Tunai Bulan Desember 2025) → bukan pendapatan, menjadi saldo awal */
const dkIsSaldo=r=>/^\s*saldo\b/i.test(r.ur||'')||/saldo\s*(awal|tahun|lalu|sebelum|periode|kas|bank|tunai)/i.test(r.ur||'');
/* Baris yang TIDAK ikut SP3B: bunga bank, administrasi bank, pajak (termasuk pajak Siplah) */
const dkExcl=r=>spTax(r)||/\b(pajak|ppn|pph|pjk)\b/i.test(r.ur||'')||/bunga|jasa\s*giro/i.test(r.ur||'')||/(adm|administrasi|admin)\.?\s*(bank|rek)|biaya\s*(adm|admin|administrasi|bank|rekening)|potongan\s*bank|pajak\s*bunga|pph\s*bunga/i.test(r.ur||'');
/* Pendapatan SP3B = HANYA dana BOSP/BOP yang diterima (Tahap I/II, Reguler/Kinerja). Baris penerimaan lain (tarik tunai, pemindahbukuan, pengembalian, koreksi, dll.) tidak dihitung. Dapat dikoreksi per baris lewat centang di panel "Sumber Angka Otomatis". */
const DK_DANA=/\b(bosp|bos|bop)\b|bantuan\s*operasional|tahap\s*(iii|ii|i|[1-3])\b|dana\s*(reguler|kinerja)|reguler|kinerja|rkud|kas\s*daerah|bendahara\s*umum|transfer\s*dana/i,
DK_BUKAN=/tarik|ambil|pindah|mutasi|setor|pengembalian|koreksi|retur|restitusi|tunai|antar\s*rekening|kas\s*ke\s*bank|bank\s*ke\s*kas/i;
const dkPxKey=r=>'px:'+r.iso+'|'+(+r.pm||0)+'|'+String(r.ur||'').replace(/\s+/g,' ').trim().slice(0,50);
const dkIsPend=r=>{if((+r.pm||0)<=0)return false;const ov=(dk.f||{})[dkPxKey(r)];if(ov==='1')return true;if(ov==='0')return false;
 return !dkIsSaldo(r)&&!dkExcl(r)&&!/^5/.test(String(r.kr||'').replace(/\D/g,''))&&DK_DANA.test(r.ur||'')&&!DK_BUKAN.test(r.ur||'')};
function dkPx(k,on){dkLoad();dk.f[decodeURIComponent(k)]=on?'1':'0';dkSave();dkRender()}
/* Belanja per triwulan dari pilihan Rekap, tanpa baris bunga/adm bank/pajak */
function dkBel(){const yr=rk3Yr(),A=[0,1,2,3].map(()=>[0,0,0]),act=[0,0,0,0];let n=0;
 rk3Rows().forEach(r=>{if(dkExcl(r)||r.iso.slice(0,4)!==yr)return;const ym=r.iso.slice(0,7),S=rk3.sel[ym];if(!S||S.indexOf(r.kr)<0)return;const j=rk3J(r.kr);if(j<0)return;const t=rk3Tw(ym)-1;A[t][j]+=r.pl;act[t]=1;n++});
 A.forEach(a=>a.forEach((v,i)=>a[i]=rk3R(v)));return{yr:yr,A:A,act:act,det:new Array(n),tot:A.map(a=>rk3R(a[0]+a[1]+a[2]))}}
const dkCls=r=>{const k=/kinerja/i.test(r.ur||'');let th=0;if(!k){const m=(r.ur||'').match(/tahap\s*(iii|ii|i|[1-3])\b/i);if(m){const s=m[1].toLowerCase();th=(s==='i'||s==='1')?1:2}else th=+r.iso.slice(5,7)<=6?1:2}return{k:k,th:th}};

/* Anggaran (pagu) dari RKAS yang sudah diimpor */
function dkRk(){if(!rkRows.length){try{const d=JSON.parse(localStorage.getItem(RK_LS)||'null');if(d&&d.rows){rkRows=d.rows;if(d.meta)rkMeta=d.meta}}catch(e){}}
 const o={has:false,j:[0,0,0],pr:0,pk:0};
 /* RKAS harus milik sekolah yang sama dengan BKU (NPSN, atau nama bila NPSN tak terbaca); jika beda, anggaran tidak dipakai */
 {const mm=rkMeta||{},sm=spMeta||{},dg=x=>(String(x||'').match(/\d{8}/)||[''])[0],nn=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9]/g,''),a=nn(mm.nama),b=nn(sm.nama),
   sameN=dg(mm.npsn)&&dg(sm.npsn)&&dg(mm.npsn)===dg(sm.npsn),sameNm=a&&b&&(a.indexOf(b)>-1||b.indexOf(a)>-1),diffN=dg(mm.npsn)&&dg(sm.npsn)&&!sameN,diffNm=a&&b&&!sameNm;
  /* dianggap sekolah sama bila NPSN sama ATAU nama sama; dianggap beda bila yang terbaca tidak ada yang cocok */
  if((rkRows||[]).length&&!sameN&&!sameNm&&(diffN||diffNm)){o.mis=mm.nama||'sekolah lain';o.misN=dg(mm.npsn);return o}}
 (rkRows||[]).forEach(r=>{if(r.t!=='i'||!r.rek)return;o.has=true;const j=rk3J(r.rek);if(j<0)return;o.j[j]+=((r.tw||[]).reduce((a,b)=>a+(+b||0),0))||(+r.harga||0)});
 const m=rkMeta||{};
 if(Array.isArray(m.pen)&&m.pen.length)m.pen.forEach(p=>{if(/saldo|sisa/i.test(p.nama||''))return;const v=+p.jml||0;/kinerja/i.test(p.nama||'')?o.pk+=v:o.pr+=v});
 else if(m.penTotal)o.pr=+m.penTotal||0;
 o.j=o.j.map(dkR);o.pr=dkR(o.pr);o.pk=dkR(o.pk);return o}

/* Model perhitungan: satu sumber untuk keempat dokumen */
function dkCalc(){rk3Load();const C=dkBel(),yr=C.yr,Rk=dkRk();
 let T=+dk.tw;if(!T){for(let t=3;t>=0;t--)if(C.act[t]){T=t+1;break}if(!T){const ms=rk3Ms();T=ms.length?rk3Tw(ms[ms.length-1]):1}}
 const p2=n=>String(n).padStart(2,'0'),qs=yr+'-'+p2((T-1)*3+1)+'-01',qe=yr+'-'+p2(T*3)+'-31';
 const R=spRows.map((r,i)=>({r:r,i:i})).filter(x=>x.r.iso&&x.r.iso.slice(0,4)===yr).sort((a,b)=>a.r.iso<b.r.iso?-1:a.r.iso>b.r.iso?1:a.i-b.i).map(x=>x.r);
 const Rn=R.filter(r=>!dkExcl(r)),cum=lim=>Rn.filter(r=>r.iso<lim).reduce((a,r)=>a+(+r.pm||0)-(+r.pl||0),0),op=R.length?(R[0].sd-R[0].pm+R[0].pl):0,inQ=R.filter(r=>r.iso>=qs&&r.iso<=qe);
 const sa=dkR(op+cum(qs)+inQ.filter(dkIsSaldo).reduce((a,r)=>a+(+r.pm||0)-(+r.pl||0),0));
 /* Rincian & pemeriksaan saldo awal (hanya penjelas; tidak mengubah angka): saldo awal = saldo akhir tahun lalu (baris "Saldo ..." di BKU) + penerimaan − belanja SEBELUM triwulan ini */
 const sdRows=R.filter(r=>dkIsSaldo(r)&&r.iso<=qe&&(r.iso>=qs||!dkExcl(r))),pre=Rn.filter(r=>r.iso<qs&&!dkIsSaldo(r)),
  sb={saldoThn:dkR(op+sdRows.reduce((a,r)=>a+(+r.pm||0)-(+r.pl||0),0)),preIn:dkR(pre.reduce((a,r)=>a+(+r.pm||0),0)),preOut:dkR(pre.reduce((a,r)=>a+(+r.pl||0),0)),sdRows:sdRows.map(r=>({tg:r.tg,ur:r.ur,v:(+r.pm||0)-(+r.pl||0)}))};
 /* saldo awal menurut kolom SALDO di BKU pada baris terakhir sebelum triwulan (dikurangi bunga/adm bank/pajak yang tidak ikut SP3B) */
 {let ip=-1;R.forEach((r,i)=>{if(r.iso<qs||(r.iso<=qe&&dkIsSaldo(r)))ip=i});sb.bku=dkR(ip<0?op:R[ip].sd-R.slice(0,ip+1).filter(dkExcl).reduce((a,r)=>a+(+r.pm||0)-(+r.pl||0),0))}
 const pall=inQ.filter(r=>(+r.pm||0)>0&&!dkIsSaldo(r)&&!dkExcl(r)).map(r=>{const c=dkCls(r);return{key:dkPxKey(r),tg:r.tg,ur:r.ur,v:+r.pm||0,on:dkIsPend(r),k:c.k,th:c.th}});
 const exq=inQ.filter(dkExcl).map(r=>({tg:r.tg,ur:r.ur,pm:+r.pm||0,pl:+r.pl||0}));
 const pq={t1:0,t2:0,k:0},pp={r:0,k:0,t1:0,t2:0},plist=[];
 R.filter(dkIsPend).forEach(r=>{const c=dkCls(r),v=+r.pm||0;if(r.iso>=qs&&r.iso<=qe){c.k?pq.k+=v:(c.th===1?pq.t1+=v:pq.t2+=v);plist.push({tg:r.tg,ur:r.ur,v:v,k:c.k,th:c.th})}else if(r.iso<qs){if(c.k)pp.k+=v;else{pp.r+=v;c.th===1?pp.t1+=v:pp.t2+=v}}});
 let t1=dkR(pq.t1),t2=dkR(pq.t2),pk=dkR(pq.k);
 const ovR=dkNum(dk.f.pr),ovK=dkNum(dk.f.pk);
 if(ovR!=null){t1=T<=2?ovR:0;t2=T>2?ovR:0}if(ovK!=null)pk=ovK;
 /* SiLPA kuncian: input manual, DITAMBAHKAN ke saldo awal (saldo tahun lalu dari BKU) pada semua triwulan & semua dasar SP3B */
 const silpa=dkR(dkNum(dk.f.silpa)||0);
 const auto={sa:dkR((dk.f.mode!=='k'?sa:sb.saldoThn)+silpa),pr:dkR(pq.t1+pq.t2),pk:dkR(pq.k)};
 const PR=dkR(t1+t2),PK=pk,SA=dkOv('sa',dkR(sa+silpa));
 /* Realisasi penerimaan (menu Realisasi) = pendapatan BOSP/BOP + saldo tahun sebelumnya yang dicatat di BKU (contoh TK: 325.000 + 11.050.000 = 11.375.000). SP3B tetap memisahkan saldo awal dari pendapatan. */
 const sdIn=dkR(inQ.filter(dkIsSaldo).reduce((a,r)=>a+(+r.pm||0),0)),sdPre=dkR(R.filter(r=>r.iso<qs&&dkIsSaldo(r)).reduce((a,r)=>a+(+r.pm||0),0));
 const rl={rPre:dkR(pp.r+sdPre+(T>1?silpa:0)),rCur:dkR(PR+sdIn+(T===1?silpa:0)),sdIn:dkR(sdIn+(T===1?silpa:0))};
 const fk=/kinerja/i.test(rk3.dana||''),Aq=C.A[T-1].slice(),Ap=[0,1,2].map(j=>dkR([0,1,2,3].filter(t=>t<T-1).reduce((a,t)=>a+C.A[t][j],0)));
 const Z=[0,0,0],bR=fk?Z.slice():Aq.slice(),bK=fk?Aq.slice():Z.slice(),pR=fk?Z.slice():Ap.slice(),pK=fk?Ap.slice():Z.slice();
 const sum=a=>dkR(a.reduce((x,y)=>x+y,0)),belTot=sum(Aq),SK=dkR(SA+PR+PK-belTot);
 /* DASAR SP3B (default = PER TRIWULAN sesuai format Dinas; mode 'k' = kumulatif): Saldo Awal = saldo akhir tahun lalu di BKU (baris "Saldo Bank/Tunai Bulan Desember ..."), pendapatan & belanja dihitung kumulatif 1 Januari s/d akhir triwulan terpilih. Mode "q" = per triwulan (saldo awal = saldo akhir triwulan sebelumnya). Menu Realisasi tetap memakai kolom s/d triwulan sebelumnya + triwulan ini. */
 const qm=dk.f.mode!=='k',cA=Aq.map((v,j)=>dkR(v+Ap[j])),cSA=dkOv('sa',dkR(sb.saldoThn+silpa)),cT1=dkR(pp.t1+t1),cT2=dkR(pp.t2+t2),cPK=dkR(pp.k+pk),cPR=dkR(cT1+cT2),cbR=fk?Z.slice():cA.slice(),cbK=fk?cA.slice():Z.slice(),cbel=sum(cA),
  cumM={SA:cSA,t1:cT1,t2:cT2,PR:cPR,PK:cPK,bR:cbR,bK:cbK,belTot:cbel,belR:sum(cbR),belK:sum(cbK),SK:dkR(cSA+cPR+cPK-cbel)};
 const aj=[0,1,2].map(j=>dkOv('abj'+j,Rk.j[j])),apr=dkOv('apr',Rk.pr||(Rk.has?dkR(Rk.j[0]+Rk.j[1]+Rk.j[2]):0)),apk=dkOv('apk',Rk.pk);
 const bkuEnd=dkR(op+Rn.filter(r=>r.iso<=qe).reduce((a,r)=>a+(+r.pm||0)-(+r.pl||0),0)+silpa);
 /* cek kelengkapan rekap: belanja BKU (5.1.02/5.2.02/5.2.05) vs yang dipilih di Rekap */
 const gap=[];for(let t=0;t<T;t++){const b=dkR(rk3Rows().filter(r=>!dkExcl(r)&&r.iso.slice(0,4)===yr&&rk3Tw(r.iso.slice(0,7))===t+1&&rk3J(r.kr)>=0).reduce((a,r)=>a+r.pl,0));if(Math.abs(b-C.tot[t])>.5)gap.push({t:t+1,bku:b,rekap:C.tot[t]})}
 return{T:T,yr:yr,qs:qs,qe:qe,C:C,fk:fk,sa:sa,SA:SA,t1:t1,t2:t2,PR:PR,PK:PK,bR:bR,bK:bK,pR:pR,pK:pK,belTot:belTot,belR:sum(bR),belK:sum(bK),SK:SK,
  ang:{pr:apr,pk:apk,j:aj,auto:Rk},pp:pp,plist:plist,bkuEnd:bkuEnd,diff:dkR(SK-bkuEnd),gap:gap,exq:exq,rl:rl,pall:pall,has:C.det.length>0,hasQ:C.act[T-1]===1,sel:{sa:sa},sb:sb,auto:auto,cumM:cumM,qm:qm,silpa:silpa}}

/* Identitas, pejabat & kop — mengikuti menu Cetak Adm. BOSP */
function dkCtx(){dkAdm();const f=dk.f,Mt=spMeta||{};
 const sek=dkT(f.sek)||dkT(Mt.nama)||dkT(A.sek)||'………………',SEK=sek.toUpperCase();
 const kec=dkT(f.kec)||dkT(admKec()),tmp=dkT(f.tmp)||kec||'………………';
 const jn=(f.jenis==='BOP'||f.jenis==='BOS')?f.jenis:(/(^|\s)(TK|TKIT|KB|RA|PAUD|TPA|SPS|PG|PKBM)(\s|$|-)|PAUD|PRE-?SCHOOL|KELOMPOK BERMAIN|TAMAN KANAK/.test(SEK)?'BOP':'BOS');
 const kep=dkT(f.kep)||dkT(A.kN),kn=dkT(f.kepNip)||dkT(A.kNip)||dkT(A.kNik),bd=dkT(f.bend)||dkT(A.bN),bn=dkT(f.bendNip)||dkT(A.bNip)||dkT(A.bNik),kab=dkT(A.kab)||'Kabupaten Bekasi';
 return{sek:sek,SEK:SEK,kec:kec,tmp:tmp,jn:jn,jp:jn==='BOP'?'BOP PAUD':'BOS',kep:kep.toUpperCase()||'………………',kepNip:kn||'-',bend:bd.toUpperCase()||'………………',bendNip:bn||'-',
  jab:(dkT(f.jab)||'KEPALA').toUpperCase(),skpd:(dkT(f.skpd)||'DINAS PENDIDIKAN').toUpperCase(),opd:dkT(f.opd)||'DISDIK',klas:dkT(f.klas)||dkT(A.nSpKl)||'400.3.5.5',urut:dkT(f.urut),
  tgl:dkT(f.tgl)||dkToday(),KAB:kab.toUpperCase(),lg:admLogoSrc(),keg:dkT(f.keg)||('Pengelolaan Dana '+(jn==='BOP'?'BOP PAUD':'BOS'))}}
const dkView=M=>M.qm?M:Object.assign({},M,M.cumM,{diff:dkR(M.cumM.SK-M.bkuEnd)});
const dkNomor=(X,M)=>X.klas+'/'+(X.urut||'…')+'/SP3B-TW'+M.T+'/'+X.opd+'/'+M.yr;
const dkPer=M=>BLN[M.qm?(M.T-1)*3:0].toUpperCase()+' s/d '+BLN[M.T*3-1].toUpperCase()+' '+M.yr;

/* ---------- 1. SP3B ---------- */
function dkSP3B(X,M){
 const r=(pf,lab,v,b)=>'<tr class="'+(b?'b':'')+'"><td class="pf">'+pf+'</td><td>'+lab+'</td><td class="rp">Rp</td><td class="a">'+dkF(v)+'</td><td></td></tr>';
 const jn=['Belanja Barang dan Jasa','Belanja Modal Peralatan dan Mesin','Belanja Modal Aset Tetap Lainnya'];
 let rows=r('a.','Saldo Awal',M.SA,1)+r('b.','Pendapatan',M.PR+M.PK,1)+r('','BOSP REGULER',M.PR)+r('','BOSP KINERJA',M.PK)+r('c.','Belanja',M.belTot,1)+r('','BOSP REGULER',M.belR);
 jn.forEach((n,i)=>rows+=r('',(i+1)+'. '+n,M.bR[i]));rows+=r('','BOSP KINERJA',M.belK);jn.forEach((n,i)=>rows+=r('',(i+1)+'. '+n,M.bK[i]));rows+=r('d.','Saldo Akhir',M.SK,1);
 return'<div class="dk-pg" data-doc="sp3b"><div class="dk-box"><div class="dk-hd"><div class="dk-lg">'+(X.lg?'<img src="'+X.lg+'" alt="">':'')+'</div><div class="dk-ht"><div class="k1 dk-fit">PEMERINTAH '+esc(X.KAB)+'</div><div class="k2 dk-fit">SURAT PERMINTAAN PENGESAHAN PENDAPATAN DAN BELANJA (SP3B)</div>'+
 '<table class="dk-mt"><tr><td>Nama Sub Unit</td><td>: '+esc(X.SEK)+'</td></tr><tr><td>Tanggal</td><td>: '+esc(dkDt(X.tgl))+'</td></tr><tr><td>Nomor</td><td>: '+esc(dkNomor(X,M))+'</td></tr><tr><td>Tahun Anggaran</td><td>: '+esc(M.yr)+'</td></tr></table></div></div>'+
 '<div class="dk-bd"><p>Kepala SKPD '+esc(admTitle(X.skpd))+' memohon kepada Bendahara Umum Daerah selaku PPKD agar mengesahkan dan membukukan pendapatan dan belanja sejumlah:</p><table class="dk-sr"><colgroup><col style="width:16mm"><col style="width:78mm"><col style="width:11mm"><col style="width:30mm"><col></colgroup>'+rows+'</table></div>'+
 '<div class="dk-sg"><div class="dk-sgc"><div>'+esc(X.tmp)+', '+esc(dkDt(X.tgl))+'</div><div>'+esc(X.jab)+' '+esc(X.SEK)+'</div><div class="dk-gap"></div><div>'+esc(X.kep)+'</div><div>NIP. '+esc(X.kepNip)+'</div></div></div></div></div>'}

/* ---------- 2. SPTJM ---------- */
function dkSPTJM(X,M){
 const r=(lab,v,o)=>{o=o||{};return'<tr class="'+(o.b?'b':'')+'"><td class="l1 '+(o.i?'i':'')+'">'+lab+'</td><td class="rp">'+(o.nr?'':'Rp')+'</td><td class="a">'+(o.nr?'':dkF(v,1))+'</td><td></td></tr>'};
 const jn=['Jenis Belanja Barang dan Jasa','Jenis Belanja Modal Peralatan dan Mesin','Jenis Belanja Modal Alat Kantor Lainnya'],j=X.jn;
 let rows=r('A. Saldo Awal Dana '+j,M.SA,{b:1})+r('B. Penerimaan Dana '+j,M.PR+M.PK,{b:1})+r('1. '+j+' REGULER Tahap I',M.t1,{i:1})+r('2. '+j+' REGULER Tahap II',M.t2,{i:1})+r('3. KINERJA',M.PK,{i:1})+
  r('C. Pengeluaran Dana '+j,M.belTot,{b:1})+r('Dana '+j+' REGULER',M.belR,{i:1});
 jn.forEach((n,i)=>rows+=r((i+1)+'. '+n,M.bR[i],{i:1}));rows+=r('Dana '+j+' KINERJA',M.belK,{i:1});jn.forEach((n,i)=>rows+=r((i+1)+'. '+n,M.bK[i],{i:1}));rows+=r('D. Sisa Dana '+j,M.SK,{b:1});
 const ie=(a,b)=>'<tr><td>'+a+'</td><td>:</td><td>'+b+'</td></tr>';
 return'<div class="dk-pg" data-doc="sptjm">'+admKop()+'<div class="dk-ttl"><u>SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK</u><div class="s">'+esc(dkNomor(X,M))+'</div></div>'+
 '<table class="dk-if">'+ie('1. Nama SKPD',esc(X.skpd))+ie('2. Unit Organisasi',esc(X.SEK))+ie('3. Kecamatan',esc(X.kec||'………………'))+ie('4. Tanggal',esc(dkDt(X.tgl)))+ie('5. Kegiatan',esc(X.keg))+'</table>'+
 '<p class="dk-ps">Saya yang bertanda tangan dibawah ini menyatakan bahwa bertanggung jawab secara formal dan materiil atas kebenaran realisasi penerimaan dan pengeluaran Dana '+esc(X.jp)+' serta kebenaran perhitungan dan setoran pajak yang telah dipungut atas penggunaan Dana '+esc(X.jp)+' pada triwulan '+M.T+' tahun anggaran '+esc(M.yr)+' dengan rincian sebagai berikut:</p>'+
 '<table class="dk-am">'+rows+'</table>'+
 '<p class="dk-ps">Bukti-bukti atas belanja tersebut pada huruf C disimpan pada Satdik '+esc(X.SEK)+' untuk kelengkapan Administrasi dan keperluan pemeriksaan sesuai peraturan perundang-undangan. Apabila bukti-bukti tersebut tidak benar yang mengakibatkan kerugian daerah, saya bertanggungjawab sepenuhnya atas kerugian daerah dimaksud sesuai kewenangan saya berdasarkan ketentuan peraturan perundang-undangan.</p>'+
 '<p class="dk-ps">Demikian Surat Pernyataan ini dibuat dengan sebenarnya.</p>'+
 '<div class="dk-sgl"><div>'+esc(X.tmp)+', '+esc(dkDt(X.tgl))+'</div><div>'+esc(X.jab)+' '+esc(X.SEK)+'</div><div class="dk-gap"></div><div>'+esc(X.kep)+'</div><div>NIP. '+esc(X.kepNip)+'</div></div></div>'}

/* ---------- 3. Realisasi ---------- */
function dkReal(X,M){
 const j=X.jn,a=M.ang,rw=(no,lab,ag,s,t,o)=>{o=o||{};const jm=dkR(s+t);return'<tr class="'+(o.b?'b':'')+'"><td class="c">'+no+'</td><td class="'+(o.sp?'sp':'')+'" style="'+(o.r?'text-align:right':'')+'">'+lab+'</td><td class="n">'+dkC(ag,1)+'</td><td class="n">'+dkC(s,1)+'</td><td class="n">'+dkC(t,1)+'</td><td class="n">'+dkC(jm,1)+'</td><td class="n"'+(o.nb?' style="font-weight:400"':'')+'>'+dkC(ag-jm,1)+'</td></tr>'};
 const lb=(no,lab,o)=>'<tr class="'+((o&&o.b)?'b':'')+'"><td class="c">'+no+'</td><td>'+lab+'</td><td class="n">'+((o&&o.ag!=null)?dkC(o.ag,1):'')+'</td><td></td><td></td><td></td><td></td></tr>';
 const empty='<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
 let h=empty+lb('','Penerimaan',{b:1,ag:a.pr+a.pk})+rw('',j+' Reguler',a.pr,M.rl.rPre,M.rl.rCur,{sp:1})+rw('',j+' Kinerja',a.pk,M.pp.k,M.PK,{sp:1})+
  rw('','Jumlah',a.pr+a.pk,M.rl.rPre+M.pp.k,M.rl.rCur+M.PK,{b:1,r:1,nb:1})+empty+lb('','Pengeluaran',{b:1});
 const grp=[['a. Belanja Barang dan Jasa',[0]],['b. Belanja Modal:',null],['1) Belanja Modal Peralatan dan Mesin',[1]],['2) Belanja Modal Aset Tetap Lainnya',[2]]];
 const blk=(i)=>rw('',j+' REGULER',a.j[i],M.pR[i],M.bR[i],{sp:1})+rw('',j+' KINERJA',0,M.pK[i],M.bK[i],{sp:1});
 h+=lb('',grp[0][0])+blk(0)+lb('',grp[1][0])+lb('',grp[2][0])+blk(1)+lb('',grp[3][0])+blk(2);
 const sm=x=>x.reduce((p,q)=>p+q,0),agT=dkR(sm(a.j)),sT=dkR(sm(M.pR)+sm(M.pK)),tT=dkR(M.belTot);
 h+=rw('','Jumlah',agT,sT,tT,{b:1,r:1});
 return'<div class="dk-pg" data-doc="real">'+admKop()+'<div class="dk-ttl">LAPORAN PENGGUNAAN HIBAH DANA BOSP<br>TRIWULAN '+M.T+'<br>'+esc(X.SEK)+'</div>'+
 '<p style="margin:0 0 3pt;font-size:10.5pt">Bersama ini kami laporkan realisasi atas penggunaan Dana '+esc(j)+' Reguler untuk triwulan '+M.T+' tahun anggaran '+esc(M.yr)+' sebagai berikut:</p>'+
 '<table class="dk-rt"><colgroup><col style="width:5%"><col style="width:23%"><col style="width:14.4%"><col style="width:14.4%"><col style="width:14.4%"><col style="width:14.4%"><col style="width:14.4%"></colgroup><thead><tr><th>No.</th><th>Uraian</th><th>Jumlah Anggaran (Rp)</th><th>Realisasi s/d Triwulan sebelumnya (Rp)</th><th>Realisasi Triwulan ini (Rp)</th><th>Jumlah Realisasi s/d Triwulan Ini (Rp)</th><th>Selisih/ Kurang (Rp)</th></tr></thead><tbody>'+h+'</tbody></table>'+
 '<p class="dk-ps" style="margin-top:10pt;font-size:10.5pt">Laporan realisasi yang disampaikan telah sesuai dengan sasaran penggunaan yang ditetapkan dengan peraturan perundang-undangan dan telah didukung oleh kelengkapan dokumen yang sah sesuai ketentuan yang berlaku dan bertanggungjawab atas kebenarannya. Demikian laporan realisasi ini dibuat untuk digunakan sebagaimana mestinya.</p>'+
 '<div class="dk-sgc" style="margin-top:8pt"><div>'+esc(X.tmp)+', '+esc(dkDt(X.tgl))+'</div><div>'+esc(X.jab)+' '+esc(X.SEK)+'</div><div class="dk-gap"></div><div>'+esc(X.kep)+'</div><div>NIP. '+esc(X.kepNip)+'</div></div></div>'}

/* ---------- 4. Buku Kas ---------- */
function dkBuku(X,M){
 const j=X.jn;let s=M.SA;
 const rw=(no,ur,pd,bl,sd,o)=>{o=o||{};return'<tr class="'+(o.g?'g':'')+'"><td class="c">'+no+'</td><td></td><td></td><td class="'+(o.i?'i':'')+'">'+ur+'</td><td class="n">'+(pd==null?'':dkZ(pd))+'</td><td class="n">'+(bl==null?'':dkZ(bl))+'</td><td class="n">'+(sd==null?'':dkZ(sd))+'</td></tr>'};
 const em='<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
 let h=rw(1,'SALDO PERIODE SEBELUMNYA',M.SA,null,s)+em;
 s=dkR(s+M.PR);h+=rw(2,'PENDAPATAN DANA '+j+' - reguler',M.PR,null,s);s=dkR(s+M.PK);h+=rw('','PENDAPATAN DANA '+j+' - kinerja',M.PK,null,s)+em;
 const nm=['Belanja Barang dan Jasa','Belanja Modal KIB-B','Belanja Modal KIB-E'];
 h+=rw(3,'BELANJA DANA '+j+' REGULER :',null,null,null);M.bR.forEach((v,i)=>{s=dkR(s-v);h+=rw('',nm[i],null,v,s,{i:1})});
 h+=rw('','BELANJA DANA '+j+' KINERJA :',null,null,null);M.bK.forEach((v,i)=>{s=dkR(s-v);h+=rw('',nm[i],null,v,s,{i:1})});
 h+=rw(4,'SALDO AKHIR',dkR(M.SA+M.PR+M.PK),M.belTot,s,{g:1});
 const ie=(a,b)=>'<tr><td>'+a+'</td><td>:</td><td>'+b+'</td></tr>';
 return'<div class="dk-pg" data-doc="buku">'+admKop()+'<div class="dk-ttl">BUKU KAS BENDAHARA PENERIMAAN DANA '+esc(j)+' '+esc(X.SEK)+'<br>DALAM RANGKA PENCATATAN PENDAPATAN DAN BELANJA</div>'+
 '<table class="dk-if" style="margin-bottom:4pt">'+ie('1. Nama SKPD',esc(X.skpd))+ie('2. Unit Organisasi',esc(X.SEK))+ie('3. Bendahara BOS',esc(X.bend))+ie('4. Periode',esc(dkPer(M)))+'</table>'+
 '<table class="dk-bk"><colgroup><col style="width:6%"><col style="width:12%"><col style="width:11%"><col style="width:33%"><col style="width:13%"><col style="width:13%"><col style="width:12%"></colgroup><thead><tr><th>NO</th><th>TANGGAL</th><th>NO BUKTI</th><th>URAIAN</th><th>PENDAPATAN</th><th>BELANJA</th><th>SALDO</th></tr></thead><tbody>'+h+'</tbody></table>'+
 '<div class="dk-bs"><div><div>&nbsp;</div><div>Mengesahkan,</div><div>'+esc(X.jab)+' '+esc(X.SEK)+'</div><div>Selaku Kuasa Pengguna Anggaran</div><div class="nm">'+esc(X.kep)+'</div><div>NIP. '+esc(X.kepNip)+'</div></div>'+
 '<div><div>'+esc(X.tmp)+', '+esc(dkDt(X.tgl))+'</div><div>&nbsp;</div><div>Bendahara Pengeluaran Pembantu</div><div>&nbsp;</div><div class="nm">'+esc(X.bend)+'</div><div>NIP. '+esc(X.bendNip)+'</div></div></div></div>'}

/* ---------- Kop Surat Sekolah (Negeri / Swasta) di menu Persiapan SP3B — memakai data kop yang sama dengan Cetak Adm. BOSP ---------- */
function dkKopSave(){admSave();try{if(admIn)admPanel()}catch(e){}dkRender()}
function dkKopTipe(v){dkAdm();A.mode=v==='swasta'?'upload':'manual';dkKopSave()}
function dkKopSet(i,v){dkAdm();v=String(v==null?'':v).trim();A.k[i]=v;
 if(i===0){const m=v.match(/^PEMERINTAH\s+(.+)$/i);if(m){A.kab=admTitle(m[1]);A.auto.k0=1}else A.auto.k0=0}
 if(i===2){if(v)A.sek=admTitle(v);A.auto.k2=(v&&A.sek&&A.sek.toUpperCase()===v.toUpperCase())?1:0}
 if(i===3&&v&&String(A.spKec||'').trim())A.spKec=admTitle(v.replace(/^kecamatan\s+/i,''));
 dkKopSave()}
function dkKopLogo(m){dkAdm();A.logo=m==='def'?'def':'';dkKopSave()}
function dkKopLogoUp(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');dkAdm();
 siImg(f,400,'image/png',d=>{A.logo=d;dkKopSave();toast('Logo berhasil diunggah')})}
function dkKopImgUp(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');dkAdm();
 siImg(f,1600,'image/jpeg',d=>{A.kopImg=d;A.mode='upload';dkKopSave();toast('Gambar kop berhasil diunggah')})}
function dkKopImgDel(){dkAdm();A.kopImg='';dkKopSave()}
function dkKopPanel(){dkAdm();const sw=A.mode==='upload',k=i=>esc(String((A.k&&A.k[i])||'')),lg=admLogoSrc();
 const f=(i,l,p)=>'<div><label>'+l+'</label><input value="'+k(i)+'" placeholder="'+esc(p)+'" onchange="dkKopSet('+i+',this.value)"></div>';
 return '<details class="bk-card sp-card rk3-np" style="margin-top:12px"><summary style="cursor:pointer;padding:12px 16px;font-weight:700;color:#0b3d91">🏫 Kop Surat Sekolah — Negeri / Swasta <small style="font-weight:400;color:#5a6f99">(dipakai SPTJM, Realisasi &amp; Buku Kas)</small></summary><div class="tools" style="margin:0 0 12px">'+
  '<div><label>JENIS SEKOLAH</label><select onchange="dkKopTipe(this.value)"><option value="negeri" '+(sw?'':'selected')+'>Negeri (kop otomatis dari isian)</option><option value="swasta" '+(sw?'selected':'')+'>Swasta (unggah gambar kop)</option></select></div>'+
  (sw?'<div style="grid-column:1/-1"><label>GAMBAR KOP SEKOLAH (PNG/JPG, lebar penuh)</label><div class="adm-lg"><button class="btn y" onclick="$(\'dk_kf\').click()">⬆ Unggah Gambar Kop</button><button class="btn r" onclick="dkKopImgDel()">✖ Hapus</button></div><input type="file" id="dk_kf" class="hide" accept="image/png,image/jpeg" onchange="dkKopImgUp(this)"><div style="margin-top:6px">'+(A.kopImg?'<img src="'+A.kopImg+'" alt="Kop" style="max-width:100%;max-height:130px;border:1px solid #c9d8f2;border-radius:8px">':'<small style="color:#a61b1b">Belum ada gambar kop — unggah agar SPTJM, Realisasi &amp; Buku Kas memiliki kop.</small>')+'</div></div>':
   f(0,'INSTANSI (KOP BARIS 1)','PEMERINTAH KABUPATEN BEKASI')+f(1,'DINAS PENDIDIKAN (KOP BARIS 2)','DINAS PENDIDIKAN')+f(2,'NAMA SEKOLAH (KOP BARIS 3)','SD NEGERI MUARA BAKTI 01')+f(3,'KECAMATAN (KOP BARIS 4)','KECAMATAN BABELAN')+f(4,'ALAMAT &amp; KONTAK (KOP BARIS 5)','Jl. Bayangkara RT. 12/07 Ds. Muara Bakti, Telp. ...')+f(5,'EMAIL (KOP BARIS 6)','Email : sekolah@gmail.com')+
   '<div style="grid-column:1/-1"><label>LOGO KIRI KOP</label><div class="adm-lg"><button class="btn y" onclick="$(\'dk_lf\').click()">⬆ Unggah Logo</button><button class="btn" onclick="dkKopLogo(\'def\')">↺ Logo Kab. Bekasi</button><button class="btn r" onclick="dkKopLogo(\'none\')">✖ Tanpa Logo</button>'+(lg?'<img src="'+lg+'" alt="Logo" style="height:46px;margin-left:8px;vertical-align:middle">':'<small style="color:#5a6f99;margin-left:8px">Tanpa logo</small>')+'</div><input type="file" id="dk_lf" class="hide" accept="image/png,image/jpeg" onchange="dkKopLogoUp(this)"></div>')+
  '<div style="grid-column:1/-1;font-size:12px;color:#5a6f99">Isian berlaku untuk menu <b>Cetak Adm. BOSP</b> juga (satu data kop). Baris yang dikosongkan tidak dicetak. Hasil kop terlihat pada dokumen SPTJM, Realisasi &amp; Buku Kas di bawah; lembar SP3B memakai format baku Pemerintah Kabupaten.</div></div></details>'}

/* ---------- Render & kontrol ---------- */
const dkFns=[dkSP3B,dkSPTJM,dkReal,dkBuku];
function dkFit(){document.querySelectorAll('#dk_doc .ak-l').forEach(l=>{const s=l.firstElementChild;if(!s)return;s.style.transform='';const av=l.clientWidth,w=s.getBoundingClientRect().width;if(av>0&&w>av)s.style.transform='scaleX('+(av/w).toFixed(4)+')'});
 document.querySelectorAll('#dk_doc .dk-fit').forEach(e=>{e.style.transform='';e.style.transformOrigin='center';const av=e.clientWidth,w=e.scrollWidth;if(av>0&&w>av)e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*av/w*.98)+'px'})}
function dkDocHtml(){const X=dkCtx(),M=dkCalc(),V=dkView(M);return(dk.all?[0,1,2,3]:[dk.tab]).map(i=>dkFns[i](X,i===2?M:V)).join('')}
function dkSet(k,v){dkLoad();dk.f[k]=v;dkSave();dkRender()}
function dkTw(v){dkLoad();dk.tw=+v||0;dkSave();dkRender()}
function dkClr(k){dkLoad();delete dk.f[k];dkSave();dkRender();toast('Koreksi manual dihapus, angka kembali otomatis dari BKU')}
function dkReset(){ask('Hapus semua isian &amp; koreksi pada menu dokumen (SP3B, SPTJM, Realisasi, Buku Kas)? Data BKU, Rekap Belanja dan RKAS tidak terhapus.',1).then(y=>{if(!y)return;dk.f={};dk.tw=0;dkSave();dkRender();toast('Isian dokumen direset')})}
function dkOff(){const s=$('v-sp3b');if(!s)return;s.classList.remove('dkon');[0,1,2,3].forEach(i=>{const b=$('sp3_d'+i);if(b)b.classList.remove('on')});try{pgSet('sp3b')}catch(e){}}
function dkTab(k){dkLoad();dk.tab=k;dk.all=false;const s=$('v-sp3b');s.classList.add('dkon');s.classList.remove('rk3on');$('sp3_t1').classList.remove('on');$('sp3_t2').classList.remove('on');
 [0,1,2,3].forEach(i=>$('sp3_d'+i).classList.toggle('on',i===k));if(typeof spPClose==='function')spPClose();dkRender()}
function dkPrint(all){if(!spRows.length)return toast('Import file BKU dahulu');dk.all=!!all;dkRenderDoc();
 const t0=document.title,M=dkCalc(),nm=all?'SP3B_SPTJM_Realisasi_BukuKas':DK_DOC[dk.tab],sek=String((spMeta||{}).nama||'Sekolah').replace(/[^\w]+/g,'_');
 $('pg').textContent='@page{size:215mm 330mm;margin:12mm 15mm}';document.title=nm+'_TW'+M.T+'_'+sek+'_'+M.yr;
 const done=()=>{removeEventListener('afterprint',done);document.title=t0;dk.all=false;try{pgSet('sp3b')}catch(e){}dkRenderDoc()};
 addEventListener('afterprint',done);toast('Pada jendela cetak pilih printer atau "Simpan sebagai PDF" (kertas F4 215 × 330 mm)');setTimeout(()=>{dkFit();window.print()},200)}
function dkRenderDoc(){const el=$('dk_doc');if(!el)return;el.innerHTML=dkDocHtml();dkFit()}
function dkRender(){const el=$('sp_dk');if(!el)return;dkLoad();
 if(!spRows.length){el.innerHTML='<div class="bk-card sp-card"><div class="sp-em"><div style="font-size:56px">📄</div><b style="font-size:16px">Belum ada data BKU</b><br>Buka tab <b>Rincian Transaksi</b> → <b>Import File PDF</b> (Buku Kas Umum Tahunan), lalu pilih kode rekening di tab <b>Rekap Belanja (Triwulan)</b>. Keempat dokumen terisi otomatis.</div></div>';return}
 const id=(spMeta.npsn||'')+'|'+(spMeta.thn||'');if(dk.id!==undefined&&dk.id!==id){dk.f={};dk.tw=0}if(dk.id!==id){dk.id=id;dkSave()}
 const X=dkCtx(),M=dkView(dkCalc()),f=dk.f,ph=n=>esc(dkFmt(dkR(n),0)),v=k=>esc(f[k]||'');
 const inp=(k,l,p,t)=>'<div><label>'+l+'</label><input '+(t?'type="'+t+'" ':'')+'value="'+v(k)+'" placeholder="'+esc(p||'')+'" onchange="dkSet(\''+k+'\',this.value)"></div>';
 const num=(k,l,a)=>'<div><label>'+l+'</label><input inputmode="numeric" value="'+v(k)+'" placeholder="Otomatis: '+ph(a)+'" onchange="dkSet(\''+k+'\',this.value)"></div>';
 const twOpt='<option value="0" '+(!dk.tw?'selected':'')+'>Otomatis (Triwulan '+M.T+')</option>'+[1,2,3,4].map(t=>'<option value="'+t+'" '+(dk.tw===t?'selected':'')+'>Triwulan '+t+' ('+RK3_TW[t-1]+')</option>').join('');
 const btn=(i,l)=>'';
 let warn='';
 if(!M.has)warn+='<div class="dk-wn">Belum ada kode rekening yang dipilih di tab <b>Rekap Belanja (Triwulan)</b>, jadi seluruh belanja bernilai 0. Buka tab tersebut, pilih bulan lalu centang kode rekening.</div>';
 else if(!M.hasQ)warn+='<div class="dk-wn">Triwulan '+M.T+' belum memiliki kode rekening terpilih di Rekap Belanja, jadi belanja triwulan ini bernilai 0.</div>';
 M.gap.forEach(g=>{warn+='<div class="dk-wn">Triwulan '+g.t+': belanja di BKU (5.1.02 / 5.2.02 / 5.2.05) = <b>Rp '+dkFmt(g.bku,0)+'</b>, sedangkan yang terpilih di Rekap = <b>Rp '+dkFmt(g.rekap,0)+'</b>. Lengkapi pilihan kode rekening agar realisasi akurat.</div>'});
 [['sa','Saldo Awal',M.auto.sa],['pr','Pendapatan Reguler',M.auto.pr],['pk','Pendapatan Kinerja',M.auto.pk]].forEach(a=>{const o=dkNum(f[a[0]]);if(o!=null)warn+='<div class="dk-wn">⚠ <b>Koreksi manual aktif</b> untuk '+a[1]+': dokumen memakai <b>Rp '+dkFmt(o,0)+'</b>, sedangkan hitungan otomatis dari BKU = <b>Rp '+dkFmt(a[2],0)+'</b>. Angka koreksi tersimpan di browser dan tetap dipakai di semua triwulan sampai dikosongkan. <button class="btn y" style="padding:2px 10px;margin-left:6px" onclick="dkClr(\''+a[0]+'\')">Hapus koreksi</button></div>'});
 if(dkNum(f.sa)==null&&Math.abs(M.sb.bku-M.sa)>.5)warn+='<div class="dk-wn">Saldo awal hitungan (<b>Rp '+dkFmt(M.sa,0)+'</b>) berbeda dari kolom SALDO pada BKU sebelum triwulan ini (<b>Rp '+dkFmt(M.sb.bku,0)+'</b>, setelah bunga/adm bank/pajak dikeluarkan). Periksa baris penerimaan/pengeluaran yang salah terbaca saat impor PDF.</div>';
 if(Math.abs(M.diff)>.5&&dkNum(f.sa)==null&&dkNum(f.pr)==null&&dkNum(f.pk)==null)warn+='<div class="dk-wn">Saldo akhir hitungan (<b>Rp '+dkFmt(M.SK,0)+'</b>) berbeda <b>Rp '+dkFmt(Math.abs(M.diff),0)+'</b> dari saldo BKU tanpa bunga/adm bank/pajak (<b>Rp '+dkFmt(M.bkuEnd,0)+'</b>). Periksa kode rekening di luar 5.1.02/5.2.02/5.2.05 atau pajak yang belum disetor.</div>';
 else if(!warn)warn='<div class="dk-wn dk-ok">✔ Saldo akhir hitungan sama dengan saldo BKU (tanpa bunga/adm bank/pajak) akhir triwulan '+M.T+' (Rp '+dkFmt(M.SK,0)+').</div>';
 const pl=M.pall.map(p=>'<tr><td><input type="checkbox" '+(p.on?'checked ':'')+'onchange="dkPx(\''+encodeURIComponent(p.key).replace(/'/g,'%27')+'\',this.checked)" title="Centang = dihitung sebagai pendapatan BOSP/BOP"></td><td>'+esc(p.tg)+'</td><td>'+esc(p.ur)+'</td><td>'+(p.on?(p.k?'Kinerja':'Reguler'+(p.th?' Tahap '+(p.th===1?'I':'II'):'')):'<span style="color:#a61b1b">Tidak dihitung</span>')+'</td><td class="n">'+dkFmt(p.v,0)+'</td></tr>').join('')||'<tr><td colspan="5" style="color:#64748b">Tidak ada penerimaan dana pada triwulan ini (pendapatan Rp 0).</td></tr>';
 if(M.pall.some(p=>!p.on))warn+='<div class="dk-wn dk-in">Ada penerimaan di BKU yang <b>tidak dihitung sebagai pendapatan</b> (bukan dana BOSP/BOP, mis. tarik tunai, pemindahbukuan, pengembalian). Jika salah satunya sebenarnya dana BOSP/BOP, centang barisnya pada tabel penerimaan di bawah.</div>';
 const sr=[[M.qm?'Saldo awal triwulan (saldo BKU akhir triwulan sebelumnya)':'Saldo awal SP3B = saldo akhir tahun lalu di BKU (kumulatif 1 Januari s/d akhir triwulan '+M.T+')',M.SA],['&nbsp;&nbsp;↳ saldo akhir tahun lalu (baris “Saldo …” di BKU'+(M.sb.sdRows.length?': '+M.sb.sdRows.map(x=>esc(x.ur)+' '+dkFmt(x.v,0)).join(' + '):'')+')',M.sb.saldoThn],].concat(M.qm?[['&nbsp;&nbsp;↳ + penerimaan sebelum triwulan ini (di luar bunga/adm bank/pajak)',M.sb.preIn],['&nbsp;&nbsp;↳ − belanja sebelum triwulan ini',M.sb.preOut]]:[]).concat(M.silpa?[['&nbsp;&nbsp;↳ + SiLPA kuncian (input manual)',M.silpa]]:[]).concat([['Pendapatan BOSP/BOP Reguler (SP3B, tanpa saldo tahun lalu)',M.PR],['Penerimaan triwulan ini pada Realisasi (pendapatan + saldo tahun lalu Rp '+dkFmt(M.rl.sdIn,0)+')',M.rl.rCur],['Pendapatan Kinerja',M.PK],['Belanja Barang dan Jasa (5.1.02)',M.bR[0]+M.bK[0]],['Belanja Modal KIB-B (5.2.02)',M.bR[1]+M.bK[1]],['Belanja Modal KIB-E (5.2.05)',M.bR[2]+M.bK[2]]]).map(a=>'<tr><td>'+a[0]+'</td><td class="n">'+dkFmt(a[1],0)+'</td></tr>').join('')+'<tr class="t"><td>Saldo akhir (saldo awal + pendapatan − belanja)</td><td class="n">'+dkFmt(M.SK,0)+'</td></tr>';
 el.innerHTML='<div class="sp-info rk3-np"><b>'+esc(X.sek)+'</b> &nbsp;•&nbsp; Triwulan '+M.T+' ('+RK3_TW[M.T-1]+' '+esc(M.yr)+') &nbsp;•&nbsp; Dokumen: <b>'+DK_DOC[dk.tab]+'</b><br><small style="color:#64748b">Angka belanja diambil dari tab <b>Rekap Belanja (Triwulan)</b>; saldo &amp; pendapatan dari BKU; anggaran dari RKAS. Kop surat, kepala sekolah &amp; bendahara mengikuti menu <b>Cetak Adm. BOSP</b> (kop saat ini: '+esc(String((A.k&&A.k[2])||'-'))+').</small></div>'+
 '<div class="tools rk3-np"><div><label>TRIWULAN</label><select onchange="dkTw(this.value)">'+twOpt+'</select></div>'+inp('klas','NOMOR KLASIFIKASI',X.klas)+inp('urut','NOMOR URUT SURAT','mis. 3739')+inp('opd','KODE OPD',X.opd)+inp('tgl','TANGGAL DOKUMEN',dkToday(),'date')+inp('tmp','TEMPAT PENANDATANGANAN',X.tmp)+
 '<div><label>JENIS DANA</label><select onchange="dkSet(\'jenis\',this.value)"><option value="" '+(!f.jenis?'selected':'')+'>Otomatis ('+X.jn+')</option><option value="BOP" '+(f.jenis==='BOP'?'selected':'')+'>BOP (PAUD/TK/KB)</option><option value="BOS" '+(f.jenis==='BOS'?'selected':'')+'>BOS (SD/SMP)</option></select></div>'+
 '<div><label>DASAR SP3B</label><select onchange="dkSet(\'mode\',this.value)"><option value="q" '+(f.mode!=='k'?'selected':'')+'>Per triwulan — format Dinas (saldo awal = saldo akhir triwulan sebelumnya)</option><option value="k" '+(f.mode==='k'?'selected':'')+'>Kumulatif s/d triwulan (saldo awal = saldo tahun lalu)</option></select></div>'+inp('silpa','SILPA KUNCIAN (RP) — masuk ke saldo awal','0')+
 '<div class="bg"><button class="btn y" onclick="dkPrint(0)">🖨 CETAK '+DK_DOC[dk.tab].toUpperCase().replace('_',' ')+'</button><button class="btn r" onclick="dkPrint(0)">📄 SAVE PDF</button><button class="btn g" onclick="dkPrint(1)">🖨 CETAK SEMUA (4)</button><button class="btn r" onclick="dkReset()">↺ Reset Isian</button></div></div>'+
 '<details class="bk-card sp-card rk3-np" style="margin-top:12px"><summary style="cursor:pointer;padding:12px 16px;font-weight:700;color:#0b3d91">👤 Identitas &amp; Penandatangan <small style="font-weight:400;color:#5a6f99">(kosong = otomatis dari BKU / Cetak Adm. BOSP)</small></summary><div class="tools" style="margin:0 0 12px">'+
 inp('sek','NAMA SEKOLAH / SUB UNIT',X.sek)+inp('kec','KECAMATAN',X.kec)+inp('skpd','NAMA SKPD',X.skpd)+inp('keg','KEGIATAN (SPTJM)',X.keg)+inp('kep','NAMA KEPALA SEKOLAH',X.kep)+inp('kepNip','NIP KEPALA SEKOLAH',X.kepNip)+inp('jab','JABATAN PENANDATANGAN',X.jab)+inp('bend','NAMA BENDAHARA',X.bend)+inp('bendNip','NIP BENDAHARA',X.bendNip)+'</div></details>'+
 dkKopPanel()+'<details class="bk-card sp-card rk3-np" style="margin-top:12px"><summary style="cursor:pointer;padding:12px 16px;font-weight:700;color:#0b3d91">🔢 Angka Anggaran &amp; Koreksi Manual <small style="font-weight:400;color:#5a6f99">(kosong = otomatis; isi hanya bila perlu dikoreksi)</small></summary><div class="tools" style="margin:0 0 12px">'+
 num('sa',M.qm?'SALDO AWAL TRIWULAN (RP)':'SALDO AWAL = SALDO TAHUN LALU (RP)',M.auto.sa)+num('pr','PENDAPATAN REGULER TRIWULAN INI (RP)',M.auto.pr)+num('pk','PENDAPATAN KINERJA TRIWULAN INI (RP)',M.auto.pk)+num('apr','ANGGARAN PENERIMAAN REGULER (RP)',M.ang.auto.pr)+num('apk','ANGGARAN PENERIMAAN KINERJA (RP)',M.ang.auto.pk)+
 num('abj0','ANGGARAN BELANJA BARANG &amp; JASA (RP)',M.ang.auto.j[0])+num('abj1','ANGGARAN BELANJA MODAL KIB-B (RP)',M.ang.auto.j[1])+num('abj2','ANGGARAN BELANJA MODAL KIB-E (RP)',M.ang.auto.j[2])+'</div>'+
 (M.ang.auto.mis?'<div class="dk-wn" style="margin:0 16px 12px">RKAS yang terimpor milik <b>'+esc(M.ang.auto.mis)+'</b>'+(M.ang.auto.misN?' (NPSN '+esc(M.ang.auto.misN)+')':'')+', bukan <b>'+esc((spMeta||{}).nama||'sekolah pada BKU')+'</b>'+((spMeta||{}).npsn?' (NPSN '+esc(spMeta.npsn)+')':'')+', sehingga anggarannya <b>tidak dipakai</b>. Impor RKAS yang sesuai di menu <b>Import RKAS Triwulan</b> atau isi manual di atas.</div>':M.ang.auto.has?'':'<div class="dk-wn dk-in" style="margin:0 16px 12px">RKAS belum diimpor, kolom <b>Jumlah Anggaran</b> pada Realisasi akan kosong. Impor di menu <b>Import RKAS Triwulan</b> atau isi manual di atas.</div>')+'</details>'+
 '<div class="bk-card sp-card rk3-np" style="margin-top:12px"><div class="sp-h"><span>📑 Sumber Angka Otomatis <small>(Triwulan '+M.T+')</small></span></div><div style="padding:0 16px 14px"><table class="dk-tb"><tbody>'+sr+'</tbody></table>'+warn+
 '<div class="dk-sec">Dikecualikan dari SP3B (bunga bank, adm bank, pajak/Siplah) — triwulan ini</div><table class="dk-tb"><tbody>'+(M.exq.map(p=>'<tr><td>'+esc(p.tg)+'</td><td>'+esc(p.ur)+'</td><td class="n">'+(p.pm?'+'+dkFmt(p.pm,0):'-'+dkFmt(p.pl,0))+'</td></tr>').join('')||'<tr><td style="color:#64748b">Tidak ada baris bunga/adm bank/pajak pada triwulan ini.</td></tr>')+'</tbody></table><div class="dk-sec">Penerimaan dana pada triwulan ini (dari BKU)</div><table class="dk-tb"><thead><tr><th>Hitung</th><th>Tanggal</th><th>Uraian</th><th>Klasifikasi</th><th style="text-align:right">Jumlah</th></tr></thead><tbody>'+pl+'</tbody></table></div></div>'+
 ((dk.tab===2&&!dk.all&&(!M.ang.auto.has||M.ang.auto.mis))?'<div class="bk-card sp-card rk3-np" style="margin-top:12px"><div style="padding:12px 16px"><div class="dk-wn" style="margin:0 0 10px">'+(M.ang.auto.mis?'RKAS yang terimpor milik <b>'+esc(M.ang.auto.mis)+'</b>'+(M.ang.auto.misN?' (NPSN '+esc(M.ang.auto.misN)+')':'')+', bukan <b>'+esc((spMeta||{}).nama||'sekolah pada BKU')+'</b>'+((spMeta||{}).npsn?' (NPSN '+esc(spMeta.npsn)+')':''):'RKAS belum diimpor')+', sehingga kolom <b>Jumlah Anggaran (Rp)</b> kosong. Anggaran tidak tersedia di file BKU. Impor PDF RKAS Triwulan sekolah ini di menu <b>Import RKAS Triwulan</b>, atau ketik angkanya di bawah ini (tabel langsung terisi).</div><div class="tools" style="margin:0">'+num('apr','ANGGARAN PENERIMAAN REGULER (RP)',M.ang.auto.pr)+num('apk','ANGGARAN PENERIMAAN KINERJA (RP)',M.ang.auto.pk)+num('abj0','ANGGARAN BELANJA BARANG &amp; JASA (RP)',M.ang.auto.j[0])+num('abj1','ANGGARAN BELANJA MODAL KIB-B (RP)',M.ang.auto.j[1])+num('abj2','ANGGARAN BELANJA MODAL KIB-E (RP)',M.ang.auto.j[2])+'</div></div></div>':'')+
 '<div class="rk3-np" style="margin:10px 0 0;padding:9px 14px;border-radius:10px;background:#eef4ff;border:1px solid #b8c9ea;color:#0b3d91;font-size:13px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">Dokumen di bawah ini untuk <b>Triwulan '+M.T+' ('+RK3_TW[M.T-1]+' '+esc(M.yr)+')</b>. Ganti triwulan: <select onchange="dkTw(this.value)" style="padding:4px 8px;border-radius:8px">'+twOpt+'</select></div>'+
 '<div id="dk_doc"></div>';
 dkRenderDoc()}
(function(){const o=rk3Tab;rk3Tab=function(n){dkOff();return o.apply(this,arguments)}})();
(function(){const r=spRender;spRender=function(){const v=r.apply(this,arguments);if($('v-sp3b').classList.contains('dkon'))dkRender();return v}})();


/* ===== SI: peringatan selisih terhadap pagu RKAS triwulan ===== */
var siWarnLast=null,siWarnT=null;
function siSel(){if(!rkRows.length)return null;const D=siDt(),its=siItems(+siTw),exp=its.reduce((a,it)=>{const c=D.cls[it.i];return a+(c&&c.m==='x'?0:it.g)},0),all=siSum(D,'nt')+siSum(D,'t')+siSum(D,'pj');return{exp:exp,all:all,sel:exp-all}}
function siWarn(){const el=$('si_warn');if(!el)return null;const s=siSel();if(!s){el.style.display='none';el.innerHTML='';return null}
 el.style.display='';
 if(s.sel===0){el.className='si-np si-wn ok';el.innerHTML='✔ <b>Sesuai pagu.</b> Total SI Triwulan '+siTw+' (Rp '+rp(s.all)+') sama dengan pagu RKAS.'}
 else{el.className='si-np si-wn bad';el.innerHTML='⚠ <b>'+(s.sel<0?'KELEBIHAN':'KEKURANGAN')+' Rp '+rp(Math.abs(s.sel))+'</b> — Total SI Triwulan '+siTw+' = Rp '+rp(s.all)+', pagu RKAS = Rp '+rp(s.exp)+'. '+(s.sel<0?'SI melebihi pagu, kurangi nominal atau baris.':'SI belum mencapai pagu, tambah atau lengkapi baris.')}
 return s}
function siNotify(){clearTimeout(siWarnT);siWarnT=setTimeout(()=>{const s=siWarn();if(!s)return;
 if(s.sel===0){if(siWarnLast!==null&&siWarnLast!==0)toast('✔ Total SI Triwulan '+siTw+' sudah sesuai pagu RKAS')}
 else toast('⚠ '+(s.sel<0?'Kelebihan':'Kekurangan')+' Rp '+rp(Math.abs(s.sel))+' dari pagu RKAS Triwulan '+siTw);
 siWarnLast=s.sel},700)}
(function(){const st0=window.siStats;window.siStats=function(){const v=st0.apply(this,arguments);siWarn();return v};
 ['siRowAdd','siRowDel','siEdSet','siUpd'].forEach(n=>{const o=window[n];if(typeof o!=='function')return;window[n]=function(){const v=o.apply(this,arguments);siNotify();return v}})})();

/* ===== Menu Backup di sidebar: cadangkan / pulihkan seluruh data aplikasi di perangkat ini ===== */
const BK_APP='SIP-BOSP',BK_LAST='bosp_last_backup';
function bkInfo(){let n=0,sz=0,last='';try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n++;sz+=k.length+(localStorage.getItem(k)||'').length}last=localStorage.getItem(BK_LAST)||''}catch(e){}return{n:n,kb:Math.round(sz/1024),last:last}}
function bkFmt(iso){if(!iso)return '<b style="color:#c62828">belum pernah</b>';const d=new Date(iso),dy=Math.floor((Date.now()-d)/864e5);return '<b>'+d.toLocaleString('id-ID')+'</b> ('+(dy<=0?'hari ini':dy+' hari lalu')+')'+(dy>=7?' <b style="color:#c62828">— disarankan backup ulang</b>':'')}
function bkRefresh(){const e=$('bkm_i');if(!e)return;const s=bkInfo();e.innerHTML='🗂 Data tersimpan di perangkat: <b>'+s.n+'</b> item (±'+s.kb+' KB)<br>🕒 Backup terakhir: '+bkFmt(s.last)}
function bkClose(){const m=$('bkm');if(m)m.style.display='none'}
function bkOpen(){let m=$('bkm');if(!m){m=document.createElement('div');m.id='bkm';m.style.cssText='position:fixed;inset:0;background:#0b1b3acc;z-index:9999;display:none;align-items:center;justify-content:center;padding:16px';m.onclick=e=>{if(e.target===m)bkClose()};
 m.innerHTML='<div class="bkm-c"><h3>💾 Backup &amp; Restore Data</h3><p>Seluruh data aplikasi (RKAS, BKU/SP3B, SI, kop &amp; pengaturan, data honor, absensi) disimpan di browser perangkat ini. Simpan cadangan secara berkala agar data tidak hilang. Tombol <b>Uji Akurasi</b> menguji rumus SP3B dengan data contoh TK &amp; SD tanpa mengubah data Anda.</p><div class="bkm-i" id="bkm_i"></div><button class="btn g" onclick="bkAll()">⬇ Backup Semua Data (.json)</button><button class="btn y" onclick="$(\'bk_f\').click()">⬆ Pulihkan dari File Backup</button><button class="btn" onclick="bkClose();bk()">📄 Backup Data SPJ/Absen/Kwitansi (format lama)</button><button class="btn g" onclick="bkClose();ujiOpen()">✅ Uji Akurasi (data contoh TK &amp; SD)</button><button class="btn" onclick="bkClose();uiResetOpen()">🧹 Reset Data…</button><button class="btn r" onclick="bkClose()">Tutup</button><input type="file" id="bk_f" accept=".json,application/json" style="display:none" onchange="bkRestore(this)"></div>';document.body.appendChild(m)}
 bkRefresh();m.style.display='flex'}
function bkAll(){try{const keys={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);keys[k]=localStorage.getItem(k)}
 const now=new Date(),iso=now.toISOString();keys[BK_LAST]=iso;const p=n=>String(n).padStart(2,'0'),nm='BACKUP_BOSP_'+now.getFullYear()+p(now.getMonth()+1)+p(now.getDate())+'_'+p(now.getHours())+p(now.getMinutes())+p(now.getSeconds())+'.json';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:BK_APP,ver:1,time:iso,keys:keys})],{type:'application/json'}));a.download=nm;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
 try{localStorage.setItem(BK_LAST,iso)}catch(e){}bkRefresh();toast('Backup diunduh: '+nm+' ('+Object.keys(keys).length+' item)')}catch(e){toast('Backup gagal: '+(e.message||e))}}
function bkRestore(inp){const f=inp.files[0];inp.value='';if(!f)return;const r=new FileReader();r.onerror=()=>toast('File tidak bisa dibaca');
 r.onload=()=>{let j=null;try{j=JSON.parse(r.result)}catch(e){}
  if(j&&j.app===BK_APP&&j.keys&&typeof j.keys==='object'){bkClose();ask('Data aplikasi di perangkat ini akan <b>diganti</b> dengan isi file backup'+(j.time?' (dibuat '+new Date(j.time).toLocaleString('id-ID')+')':'')+'. Lanjutkan?',1).then(y=>{if(!y)return;try{Object.keys(j.keys).forEach(k=>localStorage.setItem(k,j.keys[k]));toast('Data dipulihkan, memuat ulang…');setTimeout(()=>location.reload(),900)}catch(e){toast('Gagal memulihkan: '+(e.message||e))}})}
  else{try{const dt=new DataTransfer();dt.items.add(f);$('rf').files=dt.files;bkClose();rs($('rf'))}catch(e){toast('Format file backup tidak dikenali')}}};
 r.readAsText(f)}

/* ===== Uji Akurasi: data contoh TK & SD dijalankan lewat rumus SP3B (data asli tidak diubah) ===== */
function ujiData(sc){const rows=[],sel={};let sd=0;const K={bj:'5.1.02.02.01.0026',b:'5.2.02.05.01.0003',e:'5.2.05.01.01.0001'};
 const add=(iso,ur,kr,pm,pl)=>{sd+=pm-pl;rows.push({iso:iso,tg:iso,ur:ur,kr:kr,pm:pm,pl:pl,sd:sd,y:iso.slice(0,4),b:iso.slice(5,7),h:iso.slice(8,10)})};
 const bel=(iso,kr,v)=>{add(iso,'Belanja kegiatan',kr,0,v);const ym=iso.slice(0,7);(sel[ym]=sel[ym]||[]);if(sel[ym].indexOf(kr)<0)sel[ym].push(kr)};
 if(sc==='SD'){add('2026-01-02','Saldo Bank/Tunai Bulan Desember 2025','',840000,0);add('2026-01-20','Terima Dana BOSP Reguler Tahap 1','4.1.4',112210000,0);add('2026-02-28','Bunga Bank','',5000,0);add('2026-03-31','Biaya Adm Bank','',0,2500);
  bel('2026-02-10',K.bj,8598500);add('2026-02-10','Terima PPN SIPLah','',1000,0);add('2026-02-12','Setor PPN SIPLah','',0,1000);
  bel('2026-04-10',K.bj,60454500);bel('2026-05-10',K.b,10000000);bel('2026-06-10',K.e,31930600);add('2026-06-30','Bunga Bank','',6000,0);
  add('2026-07-05','Terima Dana BOSP Reguler Tahap 2','4.1.4',111370000,0);bel('2026-07-20',K.bj,72962500);bel('2026-08-20',K.b,19000000)}
 else{add('2026-01-02','Saldo Bank/Tunai Bulan Desember 2025','',325000,0);add('2026-01-25','Terima Dana BOP Reguler Tahap 1','4.1.4',11050000,0);add('2026-01-31','Bunga Bank','',3000,0);
  bel('2026-02-10',K.bj,3000000);bel('2026-05-10',K.bj,4000000);bel('2026-08-10',K.bj,2000000)}
 return{rows:rows,sel:sel,meta:{nama:sc==='SD'?'SD NEGERI MUARA BAKTI 01':'TK CONTOH',npsn:sc==='SD'?'20218290':'69826389',thn:'2026'}}}
function ujiRun(){const res=[],S={r:spRows,m:spMeta,rk:rk3,rki:rk3In,d:dk,di:dkIn};
 /* [sekolah, dasar, triwulan, SA, PR, belanja, SK] — angka acuan dari data uji */
 const E=[['SD','k',3,840000,223580000,202946100,21473900],['SD','q',1,840000,112210000,8598500,104451500],['SD','q',2,104451500,0,102385100,2066400],['SD','q',3,2066400,111370000,91962500,21473900],
  ['SD','k',2,840000,112210000,110983600,2066400],['TK','k',1,325000,11050000,3000000,8375000],['TK','q',2,8375000,0,4000000,4375000],['TK','k',3,325000,11050000,9000000,2375000]];
 try{E.forEach(e=>{const d=ujiData(e[0]);spRows=d.rows;spMeta=d.meta;rk3=Object.assign({},S.rk,{sel:d.sel,tm:{},yr:'2026'});rk3In=true;dk={tab:0,tw:e[2],id:undefined,f:{mode:e[1]},all:false};dkIn=true;
   const M=dkCalc(),V=dkView(M),got=[V.SA,V.PR,V.belTot,V.SK],ok=got.every((v,i)=>Math.abs(v-e[3+i])<.5)&&Math.abs(V.SK-(V.SA+V.PR+V.PK-V.belTot))<.5&&Math.abs(V.diff)<.5;
   res.push({n:e[0]+' · '+(e[1]==='k'?'Kumulatif':'Per triwulan')+' · TW'+e[2],ok:ok,exp:e.slice(3),got:got,diff:V.diff})})}
 catch(x){res.push({n:'Kesalahan saat uji: '+(x.message||x),ok:false,exp:[],got:[],diff:0})}
 finally{spRows=S.r;spMeta=S.m;rk3=S.rk;rk3In=S.rki;dk=S.d;dkIn=S.di}
 return res}
function ujiOpen(){const R=ujiRun(),all=R.every(r=>r.ok),f=n=>dkFmt(n,0);let m=$('ujm');if(!m){m=document.createElement('div');m.id='ujm';m.style.cssText='position:fixed;inset:0;background:#0b1b3acc;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';m.onclick=e=>{if(e.target===m)m.remove()};document.body.appendChild(m)}
 m.innerHTML='<div class="bkm-c" style="max-width:760px;max-height:90vh;overflow:auto"><h3>✅ Uji Akurasi SP3B (data contoh TK &amp; SD)</h3><p style="margin:0 0 8px">'+(all?'<b style="color:#1b7a2e">SEMUA LULUS</b> — rumus SP3B cocok dengan angka acuan dan saldo BKU (selisih 0).':'<b style="color:#c62828">ADA YANG GAGAL</b> — periksa baris merah.')+' Data asli Anda tidak diubah.</p><table class="dk-tb" style="width:100%"><thead><tr><th>Kasus</th><th>Hasil (Saldo Awal / Pendapatan / Belanja / Saldo Akhir)</th><th>Status</th></tr></thead><tbody>'+
  R.map(r=>'<tr style="'+(r.ok?'':'color:#c62828')+'"><td>'+esc(r.n)+'</td><td class="n">'+(r.got.length?r.got.map(f).join(' / '):'-')+(r.ok||!r.exp.length?'':'<br><small>acuan: '+r.exp.map(f).join(' / ')+'</small>')+'</td><td>'+(r.ok?'✔ Lulus':'✖ Gagal')+'</td></tr>').join('')+'</tbody></table><div style="margin-top:12px"><button class="btn r" onclick="$(\'ujm\').remove()">Tutup</button></div></div>'}
/* ===== Honorarium Kegiatan: Honorarium Guru & Staff (format Excel FAZAR, cetak F4, ekspor berumus) ===== */
const HT_MN=['JAN','FEB','MAR','APR','MEI','JUNI','JULI','AGUST','SEPT','OKT','NOV','DES'];
const HT_RE=/[,&\/+]|\bDAN\b/i;
let htFB=-1,htFT=-1,htEd=null;
function htTaDef(){const d=new Date(),y=d.getFullYear();return d.getMonth()>=6?y+'/'+(y+1):(y-1)+'/'+y}
function htTodayISO(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function htInit(){$('hta').value=htTaDef();$('htt').value=htTodayISO()}
function htKey(){return 'HT_'+String($('hta').value||htTaDef()).replace(/[^0-9A-Za-z]+/g,'_')}
function htNum(v){return parseInt(String(v==null?'':v).replace(/\D/g,''))||0}
function htNew(r,prev){const tw=+$('tw').value||1,jb=Math.min(12,Math.max(1,+$('jb').value||3)),b0=(tw-1)*3;
 if(prev)return{mapel:'',bf:prev.bf,bt:prev.bt,jtm:0,hadir:0,tunj:0,kor:0};
 const jab=r&&r.jabatan&&!/^guru$/i.test(String(r.jabatan).trim())?String(r.jabatan).toUpperCase():'';
 return{mapel:jab,bf:b0,bt:Math.min(11,b0+jb-1),jtm:0,hadir:0,tunj:0,kor:0}}
function htNorm(a){const H=(a&&typeof a==='object'&&a.rows&&typeof a.rows==='object')?a:{rows:{}};H.tj=htNum(H.tj)||5000;H.th=htNum(H.th)||10000;H.tgl=H.tgl||htTodayISO();
 $('htj').value=H.tj;$('hth').value=H.th;$('htt').value=H.tgl;return H}
function htRows(){const H=cur.ht=cur.ht||htNorm(null);H.rows=H.rows||{};
 cur.rows.forEach(r=>{const e=H.rows[r.nama];if(!e||!Array.isArray(e.items)||!e.items.length)H.rows[r.nama]={multi:false,items:[htNew(r)]}});return H}
function htBln(it){const f=+it.bf,t=+it.bt;return f===t?HT_MN[f]:HT_MN[f]+'-'+HT_MN[t]}
function htN(it){let f=+it.bf,t=+it.bt;if(t<f)t+=12;return t-f+1}
function htC(H,it){const n=htN(it),F=htNum(it.jtm)*H.tj*n,Hd=htNum(it.hadir)*H.th,J=htNum(it.tunj)*n,K=htNum(it.kor);return{n:n,F:F,H:Hd,J:J,K:K,L:F+Hd+J+K}}
function htCk(e){return !!(e.multi||e.items.length>1||e.items.some(i=>HT_RE.test(String(i.mapel||''))))}
function htTgl(){const m=String($('htt').value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/),k=($('kota').value||'Bekasi').trim();if(!m)return k;return k+', '+(+m[3])+' '+BLN[+m[2]-1]+' '+m[1]}
function htSave(){if(!cur.npsn||!cur.ht)return;const n=cur.npsn,k=htKey(),o=cur.ht;window._thk=k;clearTimeout(window._th);window._th=setTimeout(()=>{window._th=null;g('saveAbsen',n,k,o)},350)}
function htFlush(){if(window._th){clearTimeout(window._th);window._th=null;if(cur.npsn&&cur.ht&&window._thk)g('saveAbsen',cur.npsn,window._thk,cur.ht)}}
function htChg(){htFlush();cur.ht=null;loadAbs().then(draw,draw)}
/* Filter periode bulan */
function htInter(f,t,a,b){return !(t<a||f>b)}
function htVis(it){if(htFB<0&&htFT<0)return true;const a=htFB<0?0:htFB,b=htFT<0?11:htFT;let f=+it.bf,t=+it.bt;if(t<f)t+=12;return htInter(f,t,a,b)||htInter(f,t,a+12,b+12)}
function htFilt(){htFB=+$('htfb').value;htFT=+$('htft').value;if(htFB>=0&&htFT>=0&&htFT<htFB){const x=htFB;htFB=htFT;htFT=x;$('htfb').value=htFB;$('htft').value=htFT}draw();toast(htFB<0&&htFT<0?'Filter bulan: semua':'Filter bulan: '+(htFB<0?'JAN':HT_MN[htFB])+' s/d '+(htFT<0?'DES':HT_MN[htFT]))}
function htFReset(){$('htfb').value='-1';$('htft').value='-1';htFB=htFT=-1;draw()}
function htList(){const H=htRows(),out=[];cur.rows.forEach((r,i)=>{const e=H.rows[r.nama];if(e.hide)return;const ks=[];e.items.forEach((it,k)=>{if(htVis(it))ks.push(k)});if(ks.length)out.push({i:i,r:r,e:e,ks:ks})});return out}
/* Form tambah / edit */
function htFillMo(){['htd_bf','htd_bt'].forEach(id=>{const el=$(id);if(!el.options.length)el.innerHTML=HT_MN.map((m,x)=>'<option value="'+x+'">'+m+'</option>').join('')})}
function htdPv(){const H=htRows(),it={bf:+$('htd_bf').value,bt:+$('htd_bt').value,jtm:$('htd_jtm').value,hadir:$('htd_hadir').value,tunj:$('htd_tunj').value,kor:$('htd_kor').value},c=htC(H,it);
 $('htd_pv').innerHTML='Volume JTM <b>Rp '+rp(c.F)+'</b> • Volume Hadir <b>Rp '+rp(c.H)+'</b> • Volume Tunjangan <b>Rp '+rp(c.J)+'</b> • Koreksi <b>Rp '+rp(c.K)+'</b><br>TOTAL baris ini: <b style="color:#0a7a35">Rp '+rp(c.L)+'</b> ('+c.n+' bulan, tarif JTM Rp '+rp(H.tj)+', hadir Rp '+rp(H.th)+')'}
function htdNama(){if(htEd)return;const n=($('htd_nama').value||'').trim().toUpperCase(),H=htRows(),e=H.rows[cur.rows.find(r=>String(r.nama).toUpperCase()===n)?.nama];
 if(e&&!e.hide&&!(e.items.length===1&&!htNum(e.items[0].jtm)&&!htNum(e.items[0].hadir)&&!htNum(e.items[0].tunj)&&!htNum(e.items[0].kor)))$('htd_sub').checked=true}
function htdShow(){$('htd_nama').classList.remove('bad');$('htd').style.display='flex';htdPv()}
function htOpen(){if(!cur.npsn)return toast('Isi NPSN (8 digit) dan muat lembaga dahulu');htRows();htFillMo();htEd=null;
 $('htd_t').textContent='＋ Tambah Data Honor';$('htd_s').textContent='Isi rincian honor guru/staff. Volume & total dihitung otomatis.';
 $('htd_nl').innerHTML=cur.rows.map(r=>'<option value="'+esc(r.nama)+'"></option>').join('');
 const d=htNew(null);$('htd_nama').value='';$('htd_nama').readOnly=false;$('htd_mapel').value='';$('htd_bf').value=d.bf;$('htd_bt').value=d.bt;['htd_jtm','htd_hadir','htd_tunj','htd_kor'].forEach(k=>$(k).value='');
 $('htd_sub').checked=false;$('htd_subw').style.display='';$('htd_b2').style.display='';htdShow();setTimeout(()=>$('htd_nama').focus(),50)}
function htEdit(i,k){const H=htRows(),r=cur.rows[i];if(!r)return;const it=H.rows[r.nama].items[k];if(!it)return;htFillMo();htEd={i:i,k:k};
 $('htd_t').textContent='✏ Edit Data Honor';$('htd_s').textContent='Perbarui rincian honor '+r.nama+'.';
 $('htd_nama').value=r.nama;$('htd_nama').readOnly=true;$('htd_mapel').value=it.mapel||'';$('htd_bf').value=it.bf;$('htd_bt').value=it.bt;
 $('htd_jtm').value=it.jtm||'';$('htd_hadir').value=it.hadir||'';$('htd_tunj').value=it.tunj||'';$('htd_kor').value=it.kor||'';
 $('htd_subw').style.display='none';$('htd_b2').style.display='none';htdShow()}
function htdClose(){$('htd').style.display='none';htEd=null;$('htd_nama').readOnly=false}
function htdSave(again){const H=htRows(),nama=$('htd_nama').value.trim().replace(/\s+/g,' ').toUpperCase(),
 it={mapel:$('htd_mapel').value.trim().replace(/\s+/g,' ').toUpperCase(),bf:+$('htd_bf').value,bt:+$('htd_bt').value,jtm:htNum($('htd_jtm').value),hadir:htNum($('htd_hadir').value),tunj:htNum($('htd_tunj').value),kor:htNum($('htd_kor').value)};
 if(htEd){const r=cur.rows[htEd.i];if(!r){htdClose();return}const e=H.rows[r.nama];e.items[htEd.k]=it;e.hide=false;htSave();htdClose();draw();return toast('✅ Data honor '+r.nama+' diperbarui')}
 if(!nama){$('htd_nama').classList.add('bad');$('htd_nama').focus();return toast('Nama guru/staff wajib diisi')}
 let r=cur.rows.find(x=>String(x.nama).toUpperCase()===nama);
 if(!r){r={nama:nama,jabatan:'Guru',satuan:0,bank:'',norek:''};if(!cur.lembaga&&$('nsek').value)cur.lembaga=$('nsek').value.trim().toUpperCase();cur.rows.push(r);persist();try{siGuruSync(true)}catch(e){}summary()}
 htRows();const e=H.rows[r.nama],sub=$('htd_sub').checked,blank=e.items.length===1&&!htNum(e.items[0].jtm)&&!htNum(e.items[0].hadir)&&!htNum(e.items[0].tunj)&&!htNum(e.items[0].kor);
 if(e.hide){e.items=[it];e.hide=false;e.multi=false}
 else if(blank){e.items[0]=it;if(sub)e.multi=true}
 else{e.items.push(it);e.multi=true}
 htSave();draw();toast('✅ Data honor '+r.nama+' disimpan'+(e.items.length>1?' (sub-baris mapel ke-'+e.items.length+')':''));
 if(again){$('htd_nama').value='';['htd_mapel','htd_jtm','htd_hadir','htd_tunj','htd_kor'].forEach(k=>$(k).value='');$('htd_sub').checked=false;htdPv();$('htd_nama').focus()}else htdClose()}
function htDel(i,k){const H=htRows(),r=cur.rows[i];if(!r)return;const e=H.rows[r.nama],it=e.items[k];if(!it)return;
 ask('Hapus data honor <b>'+esc(r.nama)+'</b>'+(it.mapel?' ('+esc(it.mapel)+')':'')+'?<br><small>Nama pegawai tetap ada di daftar SPJ.</small>',1).then(y=>{if(!y)return;
  if(e.items.length>1){e.items.splice(k,1);if(e.items.length<2)e.multi=false}else{e.items=[htNew(r)];e.hide=true;e.multi=false}htSave();draw()})}
/* Pengaturan tarif & dokumen */
function htTarif(){const H=htRows();$('htj').value=H.tj;$('hth').value=H.th;$('htt').value=H.tgl||htTodayISO();$('htk').value=($('kota').value||'Bekasi');$('htbn').value=$('bend').value||'';$('htr').style.display='flex'}
function htrClose(){$('htr').style.display='none'}
function htrSave(){const H=htRows(),tj=htNum($('htj').value),th=htNum($('hth').value);if(!tj||!th)return toast('Tarif JTM dan tarif kehadiran harus lebih dari 0');
 H.tj=tj;H.th=th;H.tgl=$('htt').value||htTodayISO();if($('htk').value.trim())$('kota').value=$('htk').value.trim();$('bend').value=$('htbn').value.trim();
 htSave();htrClose();sv();toast('✅ Pengaturan tarif & dokumen disimpan')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('htd')&&$('htd').style.display==='flex')htdClose();if($('htr')&&$('htr').style.display==='flex')htrClose()}});
function htStats(L,T){let sj=0,sh=0,nb=0;L.forEach(x=>x.ks.forEach(k=>{sj+=htNum(x.e.items[k].jtm);sh+=htNum(x.e.items[k].hadir);nb++}));
 $('stats').innerHTML=st([['Pegawai',L.length],['Baris Rincian',nb],['Total JTM',sj],['Total Hadir',sh],['Total Honorarium','Rp '+rp(T)]])}
function htRefresh(){if(view==='lain'&&cur.rows.length)draw()}
function htDraw(d){const H=htRows(),ta=$('hta').value||htTaDef(),W=[5.5,22,19,15,7,12,12,12,14,12,12,13,16],S=W.reduce((a,b)=>a+b,0),L=htList();
 const hdr=['NO','NAMA GURU','MAPEL','BULAN','JTM','VOLUME','JUMLAH HADIR','VOLUME','TUNJANGAN','VOLUME','KOREKSI SOAL','TOTAL','PARAF'];
 let body='',no=0,T=0;
 L.forEach(x=>{const e=x.e,n=x.ks.length;no++;
  x.ks.forEach((k,q)=>{const it=e.items[k],c=htC(H,it);T+=c.L;let t='<tr>';
   if(q===0)t+='<td rowspan="'+n+'">'+no+'</td><td class="htn'+(n>1?' m':'')+'" rowspan="'+n+'">'+esc(x.r.nama)+(htCk(e)?' <span class="htck">✔</span>':'')+'</td>';
   t+='<td>'+esc(it.mapel||'')+'<div class="np htact"><button type="button" class="btn htb" title="Edit data ini" onclick="htEdit('+x.i+','+k+')">✏ Edit</button><button type="button" class="btn r htb" title="Hapus data ini" onclick="htDel('+x.i+','+k+')">🗑 Hapus</button></div></td>'
    +'<td>'+htBln(it)+'</td>'
    +'<td class="b htg">'+(htNum(it.jtm)||'')+'</td><td class="b">'+(c.F?rp(c.F):'-')+'</td>'
    +'<td class="b htg">'+(htNum(it.hadir)||'')+'</td><td class="b">'+(c.H?rp(c.H):'-')+'</td>'
    +'<td class="b">'+(htNum(it.tunj)?rp(it.tunj):'')+'</td><td class="b">'+(c.J?rp(c.J):'-')+'</td>'
    +'<td class="b">'+(c.K?rp(c.K):'')+'</td><td class="b htg">'+(c.L?rp(c.L):'-')+'</td>'
    +(q===0?'<td class="htp '+(no%2?'zl':'zc')+'">'+no+'.</td>':'<td class="htp"></td>')+'</tr>';
   body+=t})});
 if(!L.length)body='<tr><td colspan="13" style="padding:18px;color:#5a6f99">Belum ada data pada periode ini. Klik <b>＋ Tambah Data Honor</b> atau ubah filter bulan.</td></tr>';
 d.innerHTML='<div class="htw"><div class="htt1">HONORARIUM GURU DAN STAFF '+esc(String(cur.lembaga||'').toUpperCase())+'</div><div class="htt1">TAHUN AJARAN '+esc(ta)+'</div>'
  +'<table class="t ht"><colgroup>'+W.map(w=>'<col style="width:'+(w/S*100).toFixed(2)+'%">').join('')+'</colgroup><thead><tr>'+hdr.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body
  +'<tr class="httot"><td colspan="11">Total</td><td class="htl">'+rp(T)+'</td><td></td></tr></tbody></table>'
  +'<p class="np" style="font-size:12px;margin-top:6px">Rumus: VOLUME JTM = JTM × tarif JTM (Rp '+rp(H.tj)+') × jumlah bulan • VOLUME hadir = jumlah hadir × tarif (Rp '+rp(H.th)+') • VOLUME tunjangan = tunjangan × jumlah bulan • TOTAL = volume JTM + volume hadir + volume tunjangan + koreksi soal. Tanda <b>✔</b> = mengajar lebih dari 1 mapel.</p>'
  +'<div class="htsg"><div>'+esc(htTgl())+'</div><div>Bendahara,</div><div class="htsp"></div><b>'+esc($('bend').value||'................')+'</b></div></div>';
 htStats(L,T)}
/* Model sel Excel (murni data) + penulis ExcelJS */
function htModel(){const H=htRows(),ta=$('hta').value||htTaDef(),rows=[],merges=[],L=htList();let r=5,no=0,T=0;
 L.forEach(x=>{const e=x.e,r1=r;no++;
  x.ks.forEach((k,q)=>{const it=e.items[k],c=htC(H,it);T+=c.L;
   rows.push({r:r,a:q===0?no:null,b:q===0?String(x.r.nama)+(htCk(e)?' ✔':''):null,mg:x.ks.length>1,c:it.mapel||null,d:htBln(it),e:htNum(it.jtm)||null,
    f:'E'+r+'*'+H.tj+'*'+c.n,fr:c.F,g:htNum(it.hadir)||null,h:'G'+r+'*'+H.th,hr:c.H,i:htNum(it.tunj)||null,j:'I'+r+'*'+c.n,jr:c.J,k:c.K||null,l:'F'+r+'+H'+r+'+J'+r+'+K'+r,lr:c.L,m:q===0?no+'.':null,odd:no%2===1});r++});
  if(r-1>r1){merges.push('A'+r1+':A'+(r-1));merges.push('B'+r1+':B'+(r-1))}});
 return{rows:rows,merges:merges,last:r-1,total:T,totRow:r,ta:ta,tgl:htTgl(),bend:$('bend').value||'',lembaga:String(cur.lembaga||'').toUpperCase()}}
async function htWrite(M,fname){const wb=new ExcelJS.Workbook();wb.creator='Aplikasi BOSP';wb.created=new Date();wb.calcProperties={fullCalcOnLoad:true};
 const ws=wb.addWorksheet('Honorarium',{pageSetup:{paperSize:14,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.4,right:.4,top:.5,bottom:.6,header:.3,footer:.3},printTitlesRow:'4:4'}});
 const NF='_-* #,##0_-;\\-* #,##0_-;_-* "-"??_-;_-@_-',th={style:'thin',color:{argb:'FF000000'}},BD={top:th,left:th,bottom:th,right:th},FN=(b,z,i)=>({name:'Calibri',size:z||11,bold:!!b,italic:!!i}),fl=c=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+c}});
 [4.73,23,21.73,21.27,6.6,9.86,16,13,13,13.13,13.6,14.4,29.6].forEach((w,i)=>{ws.getColumn(i+1).width=w});
 ws.mergeCells('A1:M1');ws.mergeCells('A2:M2');
 const t1=ws.getCell('A1');t1.value='HONORARIUM GURU DAN STAFF '+M.lembaga;t1.font=FN(1,12);t1.alignment={horizontal:'center'};
 const t2=ws.getCell('A2');t2.value='TAHUN AJARAN '+M.ta;t2.font=FN(1,12);t2.alignment={horizontal:'center'};
 ws.getRow(1).height=15.75;ws.getRow(2).height=15.75;ws.getRow(3).height=15.75;
 ['NO','NAMA GURU','MAPEL','BULAN','JTM','VOLUME','JUMLAH HADIR','VOLUME','TUNJANGAN','VOLUME','KOREKSI SOAL','TOTAL','PARAF'].forEach((h,i)=>{const c=ws.getCell(4,i+1);c.value=h;c.font=FN(1);c.fill=fl('00B050');c.border=BD;c.alignment={horizontal:'center',vertical:'middle',wrapText:true}});
 ws.getRow(4).height=43.15;
 M.rows.forEach(x=>{const set=(col,v,al,nf,b,bg)=>{const c=ws.getCell(col+x.r);if(v!==null&&v!==undefined&&v!=='')c.value=v;c.font=FN(b);c.border=BD;c.alignment={horizontal:al,vertical:'middle',wrapText:col==='B'||col==='C'};if(nf)c.numFmt=nf;if(bg)c.fill=fl(bg)};
  set('A',x.a,'center');set('B',x.b,x.mg?'center':'left');set('C',x.c,'center');set('D',x.d,'center');set('E',x.e,'center',null,1,'C6E0B4');
  set('F',{formula:x.f,result:x.fr},'center',NF,1);set('G',x.g,'center',null,1,'C6E0B4');set('H',{formula:x.h,result:x.hr},'center',NF,1);
  set('I',x.i,'center',NF,1);set('J',{formula:x.j,result:x.jr},'center',NF,1);set('K',x.k,'center',NF,1);set('L',{formula:x.l,result:x.lr},'center',NF,1,'C6E0B4');set('M',x.m,x.odd?'left':'center');
  ws.getRow(x.r).height=26.45});
 M.merges.forEach(g=>ws.mergeCells(g));
 const tr=M.totRow;for(let c=1;c<=13;c++){const x=ws.getCell(tr,c);x.border=BD;x.font=FN(1,12,1);if(c<=11)x.fill=fl('D0CECE')}
 ws.getCell(tr,1).value='Total';ws.getCell(tr,1).alignment={horizontal:'center',vertical:'middle'};ws.mergeCells('A'+tr+':K'+tr);
 const L=ws.getCell('L'+tr);L.value={formula:'SUM(L5:L'+Math.max(5,M.last)+')',result:M.total};L.numFmt=NF;L.fill=fl('00B0F0');L.alignment={horizontal:'center',vertical:'middle',wrapText:true};
 ws.getRow(tr).height=33;
 ws.getCell('K'+(tr+2)).value=M.tgl;ws.getCell('K'+(tr+3)).value='Bendahara,';const nm=ws.getCell('K'+(tr+7));nm.value=M.bend;nm.font=FN(1);
 ['K'+(tr+2),'K'+(tr+3)].forEach(a=>{ws.getCell(a).font=FN(0)});
 const buf=await wb.xlsx.writeBuffer(),blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
async function htExport(){if(!cur.rows.length)return toast('Muat data lembaga terlebih dahulu');if(!window.ExcelJS)return toast('Library Excel belum termuat, periksa koneksi internet');
 try{htFlush();const M=htModel();if(!M.rows.length)return toast('Tidak ada data pada periode ini untuk diekspor');const nm=String(cur.lembaga||'sekolah').replace(/[^\w]+/g,'_');await htWrite(M,'HONORARIUM_'+nm+'_'+String(M.ta).replace(/[^\w]+/g,'-')+'.xlsx');toast('File Excel (F4, berumus) berhasil dibuat')}catch(e){toast('Gagal membuat Excel: '+(e.message||e))}}
htInit();

/* ===== Penyimpanan otomatis isian & sesi terakhir (localStorage) =====
   Peta key localStorage per modul:
   bosp_ui_v1 .......... isian form terakhir, NPSN aktif & menu terakhir (modul ini)
   bosp_local_v2 ....... Data lembaga, SPJ, Honorarium, Absensi, Kwitansi (per NPSN & periode)
   spj_local_db_v1 ..... basis data lokal lembaga      | bosp_cache_v2 ... cache data server
   bku_local_v2 / bku_monitoring_2026 ... Cek BKU      | sp3b_bku_data ... SP3B
   rkas_triwulan_data .. RKAS                           | si_data_v1 ...... SI (kop, pejabat, nomor surat, rincian) */
const UI_KEY='bosp_ui_v1';
const UI_IDS=['npsn','nsek','kepsek','bend','tw','thn','bln','kota','pjk','jb','jenis','lsame','hta','htfb','htft','htt'];
let uiReady=false;
function uiSnap(){const f={};UI_IDS.forEach(id=>{const e=$(id);if(e&&typeof e.value==='string')f[id]=e.value});return{ver:1,t:new Date().toISOString(),view:view,f:f}}
function uiSaveNow(){clearTimeout(uiSave.t);if(!uiReady||window._uiOff)return;try{localStorage.setItem(UI_KEY,JSON.stringify(uiSnap()))}catch(e){}}
function uiSave(){if(!uiReady||window._uiOff)return;clearTimeout(uiSave.t);uiSave.t=setTimeout(uiSaveNow,250)}
function uiLoad(){try{const d=JSON.parse(localStorage.getItem(UI_KEY)||'null');if(!d||typeof d!=='object'||!d.f||typeof d.f!=='object')return null;return d}catch(e){try{localStorage.removeItem(UI_KEY)}catch(_){}return null}}
function uiRestore(){
 try{const k='__bosp_probe';localStorage.setItem(k,'1');localStorage.removeItem(k)}catch(e){toast('⚠ Penyimpanan browser tidak tersedia — data tidak akan tersimpan setelah halaman ditutup');uiReady=true;return}
 const d=uiLoad();
 if(d){
  UI_IDS.forEach(id=>{const e=$(id),v=d.f[id];if(!e||typeof v!=='string')return;if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===v))return;e.value=v});
  const n=String($('npsn').value||'').trim();
  if(n){try{load()}catch(e){}}
  const v=d.view;if(typeof v==='string'&&v!=='home'&&VT[v]){try{go(v)}catch(e){}}
 }
 uiReady=true}
(function(){const go0=window.go;window.go=function(){const r=go0.apply(this,arguments);uiSave();return r}})();
document.addEventListener('change',e=>{if(e.target&&UI_IDS.indexOf(e.target.id)>-1)uiSave()},true);
document.addEventListener('input',e=>{if(e.target&&UI_IDS.indexOf(e.target.id)>-1)uiSave()},true);
/* Simpan tertunda (honor/kwitansi/cache) langsung ditulis saat tab disembunyikan atau ditutup */
function uiFlushAll(){if(window._uiOff)return;try{htFlush()}catch(e){}try{flushL()}catch(e){}try{qFlush()}catch(e){}try{clearTimeout(ccSave.t);localStorage.setItem(CK,JSON.stringify(CC))}catch(e){}uiSaveNow()}
addEventListener('pagehide',uiFlushAll);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')uiFlushAll()});
/* Peringatan seragam bila penyimpanan penuh (modul lama sebagian gagal diam-diam) */
(function(){const o=Storage.prototype.setItem;let last=0;Storage.prototype.setItem=function(){try{return o.apply(this,arguments)}catch(e){if(Date.now()-last>6000){last=Date.now();try{toast('⚠ Penyimpanan browser penuh — perubahan terbaru mungkin belum tersimpan. Lakukan Backup lalu kosongkan data yang tidak dipakai')}catch(_){}}throw e}}})();

/* ----- Reset Data (per modul, konfirmasi ganda, backup otomatis) ----- */
const UI_MODS=[
 {id:'ui',nama:'Isian terakhir &amp; menu aktif',ket:'Aman — hanya mengosongkan isian form &amp; sesi terakhir, data tidak terhapus',keys:[UI_KEY],safe:1},
 {id:'spj',nama:'Lembaga, SPJ, Honorarium, Absensi &amp; Kwitansi',ket:'Data penerima, honor, absen &amp; kwitansi semua sekolah',keys:[LK,'spj_local_db_v1',CK]},
 {id:'bku',nama:'Cek Pengerjaan BKU',ket:'Monitoring saldo BKU',keys:[BKU_LO,BKU_LS]},
 {id:'sp3b',nama:'Persiapan SP3B',ket:'Hasil import BKU (PDF)',keys:[SP_LS]},
 {id:'rkas',nama:'Import RKAS Triwulan',ket:'Hasil import RKAS',keys:[RK_LS]},
 {id:'si',nama:'Cetak SI',ket:'Kop, pejabat, nomor surat &amp; rincian SI',keys:[SI_LS]}];
const uiSz=ks=>{let n=0;ks.forEach(k=>{try{n+=k.length+(localStorage.getItem(k)||'').length}catch(e){}});return n};
function uiResetClose(){const m=$('uirm');if(m)m.style.display='none'}
function uiResetOpen(){let m=$('uirm');if(!m){m=document.createElement('div');m.id='uirm';m.style.cssText='position:fixed;inset:0;background:#0b1b3acc;z-index:9999;display:none;align-items:center;justify-content:center;padding:16px';m.onclick=e=>{if(e.target===m)uiResetClose()};document.body.appendChild(m)}
 m.innerHTML='<div class="bkm-c" style="max-height:90vh;overflow:auto"><h3>🧹 Reset Data</h3><p>Pilih data yang ingin dikosongkan. Tiap modul dipilih terpisah; data lain tidak disentuh. Untuk data utama akan ada <b>konfirmasi dua kali</b> dan <b>backup otomatis</b> diunduh lebih dulu.</p>'+
 UI_MODS.map(x=>{const kb=Math.round(uiSz(x.keys)/1024*10)/10;return '<label style="display:flex;gap:10px;align-items:flex-start;margin:0 0 9px;padding:9px 11px;border:1px solid #d5e0f5;border-radius:10px;cursor:pointer;font-size:13px;line-height:1.4"><input type="checkbox" class="uirc" value="'+x.id+'"'+(x.safe?' checked':'')+' style="margin-top:3px"><span><b>'+x.nama+'</b> <small style="color:#5a6f99">(±'+kb+' KB)</small><br><small style="color:#5a6f99">'+x.ket+'</small></span></label>'}).join('')+
 '<button class="btn r" onclick="uiResetGo()">Lanjut Reset…</button><button class="btn" onclick="uiResetClose()">Batal</button></div>';
 m.style.display='flex'}
function uiResetGo(){const ids=[...document.querySelectorAll('#uirm .uirc:checked')].map(e=>e.value),ms=UI_MODS.filter(x=>ids.indexOf(x.id)>-1);
 if(!ms.length)return toast('Pilih minimal satu modul');
 uiResetClose();const data=ms.some(x=>!x.safe),lst='<ul style="margin:6px 0 0 18px;padding:0">'+ms.map(x=>'<li>'+x.nama+'</li>').join('')+'</ul>';
 ask('Anda akan mengosongkan:'+lst+'<br>Lanjutkan?',1).then(y=>{if(!y)return toast('Reset dibatalkan');
  ask('<b style="color:#c62828">KONFIRMASI TERAKHIR</b><br>Data di atas akan dihapus permanen dari perangkat ini dan <b>tidak dapat dibatalkan</b>.'+(data?' File backup akan diunduh otomatis sebelum penghapusan.':'')+'<br>Hapus sekarang?',1).then(async y2=>{if(!y2)return toast('Reset dibatalkan');
   try{try{htFlush()}catch(e){}try{flushL()}catch(e){}try{await qFlush()}catch(e){}
    if(data){bkAll();await new Promise(r=>setTimeout(r,900))}
    window._uiOff=true;clearTimeout(uiSave.t);try{clearTimeout(ccSave.t)}catch(e){}
    ms.forEach(x=>x.keys.forEach(k=>{try{localStorage.removeItem(k)}catch(e){}}));
    toast('Data dikosongkan, memuat ulang…');setTimeout(()=>location.reload(),900)}
   catch(e){window._uiOff=false;toast('Reset gagal: '+(e.message||e))}})})}

/* ===== Cetak Adm. BOSP — SK Tim Manajemen BOS & SK Bendahara (F4) =====
   Data tersimpan di localStorage 'adm_bosp_v1' (ikut Backup/Restore). Teks SK = isi berkas Word asli. */
const ADM_LS='adm_bosp_v1';
const ADM_LOGO=ASSET('assets/logo-adm.png');
const ADM_T={"tim":{"mn":["bahwa dalam rangka mendukung kelancaran, transparansi, dan akuntabilitas pengelolaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) pada {sek} Tahun Anggaran {th}, perlu dibentuk Tim BOSP Satuan Pendidikan yang efektif dan efisien sesuai ketentuan peraturan perundang-undangan;","bahwa berdasarkan pertimbangan sebagaimana dimaksud dalam huruf a, perlu menetapkan Keputusan Kepala {sek} tentang Pembentukan Tim BOSP Satuan Pendidikan {sek} Tahun Anggaran {th}."],"mg":["Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional (Lembaran Negara Republik Indonesia Tahun 2003 Nomor 78, Tambahan Lembaran Negara Republik Indonesia Nomor 4301);","Peraturan Pemerintah Nomor 48 Tahun 2008 tentang Pendanaan Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 18 Tahun 2022 tentang Perubahan atas Peraturan Pemerintah Nomor 48 Tahun 2008 tentang Pendanaan Pendidikan;","Peraturan Menteri Dalam Negeri Nomor 3 Tahun 2023 tentang Pengelolaan Dana Bantuan Operasional Satuan Pendidikan pada Pemerintah Daerah;","Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (Berita Negara Republik Indonesia Tahun 2026 Nomor 89);","{perda}"],"k1":"Membentuk Tim Bantuan Operasional Satuan Pendidikan (Tim BOSP) Satuan Pendidikan {sek} Tahun Anggaran {th} dengan susunan keanggotaan dan rincian pembagian tugas sebagaimana tercantum dalam Lampiran yang merupakan bagian tidak terpisahkan dari Keputusan ini.","k2":"Tim BOSP Satuan Pendidikan sebagaimana dimaksud dalam Diktum KESATU mempunyai tugas dan tanggung jawab sebagai berikut:","k2i":["mengisi, mengirim, dan memutakhirkan data pokok pendidikan (Dapodik) Satuan Pendidikan secara lengkap dan valid sesuai dengan kondisi riil di Satuan Pendidikan;","melakukan verifikasi dan validasi isian data Satuan Pendidikan yang masuk dalam aplikasi Dapodik;","menyusun Rencana Kegiatan dan Anggaran Satuan Pendidikan (RKAS) melalui Aplikasi RKAS (ARKAS) berdasarkan prinsip pengelolaan Dana BOSP dan hasil perencanaan berbasis data;","melakukan konfirmasi penerimaan Dana BOSP melalui sistem aplikasi yang disediakan oleh Kementerian Pendidikan Dasar dan Menengah;","melakukan penatausahaan dan penggunaan Dana BOSP sesuai dengan RKAS yang telah disahkan serta ketentuan komponen penggunaan Dana BOS Reguler;","melaksanakan pengadaan barang/jasa dalam penggunaan Dana BOSP sesuai ketentuan peraturan perundang-undangan;","menyusun dan menyampaikan laporan realisasi penggunaan Dana BOSP melalui sistem aplikasi Kementerian tepat waktu; dan","memberikan pelayanan serta penanganan pengaduan masyarakat terhadap pengelolaan Dana BOSP secara transparan dan akuntabel."],"k3":"Segala biaya yang timbul akibat ditetapkannya Keputusan ini dibebankan pada anggaran Dana BOSP (BOS Reguler) {sek} Tahun Anggaran {th} sesuai ketentuan peraturan perundang-undangan.","k4":"Keputusan ini mulai berlaku pada tanggal ditetapkan, dengan ketentuan apabila di kemudian hari terdapat kekeliruan dalam penetapannya akan diadakan perbaikan sebagaimana mestinya.","bt":[["Penanggung Jawab (Kepala Sekolah): ","Bertanggung jawab penuh atas perencanaan, pelaksanaan, penatausahaan, pelaporan, dan pertanggungjawaban Dana BOSP; mengesahkan RKAS pada aplikasi ARKAS; melakukan verifikasi dan persetujuan belanja; serta memastikan pengelolaan Dana BOSP sesuai prinsip transparansi dan akuntabilitas."],["Bendahara BOSP: ","Menerima, menyimpan, membayarkan, menatausahakan, dan mempertanggungjawabkan pengelolaan Dana BOSP; menyusun Buku Kas Umum (BKU), buku pembantu kas, buku pembantu bank, dan buku pembantu pajak; memungut serta menyetorkan pajak sesuai ketentuan; dan menyiapkan bukti pengeluaran yang sah."],["Anggota (Operator Dapodik / ARKAS): ","Menginput, memutakhirkan, dan memvalidasi data peserta didik, PTK, serta sarana prasarana pada aplikasi Dapodik secara akurat; membantu penginputan rincian RKAS serta penatausahaan/pelaporan realisasi penggunaan Dana BOSP ke dalam sistem ARKAS tepat waktu."],["Anggota (Unsur Komite Sekolah): ","Memberikan pertimbangan dan masukan dalam penyusunan RKAS sesuai kebutuhan prioritas peningkatan mutu layanan pendidikan; melaksanakan fungsi pengawasan partisipatif; serta membantu sosialisasi program kerja dan penggunaan Dana BOSP kepada pemangku kepentingan sekolah."],["Anggota (Unsur Orang Tua / Wali Peserta Didik): ","Mewakili aspirasi orang tua/wali peserta didik di luar kepengurusan Komite Sekolah dalam perencanaan dan pemantauan pemanfaatan Dana BOSP, serta ikut memastikan keterbukaan informasi publik atas laporan realisasi Dana BOSP di satuan pendidikan."]],"ket":"Keterangan: Susunan keanggotaan di atas disusun berdasarkan Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana BOSP."},"bend":{"mn":["bahwa dalam rangka mendukung ketertiban administrasi, transparansi, dan akuntabilitas pengelolaan keuangan serta Dana Bantuan Operasional Satuan Pendidikan (BOSP) pada {sek} Tahun Anggaran {th}, perlu mengangkat Bendahara BOSP Satuan Pendidikan;","bahwa pegawai/tenaga kependidikan yang namanya tercantum dalam Keputusan ini dipandang cakap, memenuhi syarat, dan mampu melaksanakan tugas sebagai Bendahara BOSP pada {sek};","bahwa berdasarkan pertimbangan sebagaimana dimaksud dalam huruf a dan huruf b, perlu menetapkan Keputusan Kepala {sek} tentang Pengangkatan Bendahara BOSP Satuan Pendidikan {sek} Tahun Anggaran {th}."],"mg":["Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional (Lembaran Negara Republik Indonesia Tahun 2003 Nomor 78, Tambahan Lembaran Negara Republik Indonesia Nomor 4301);","Undang-Undang Nomor 15 Tahun 2004 tentang Pemeriksaan Pengelolaan dan Tanggung Jawab Keuangan Negara (Lembaran Negara Republik Indonesia Tahun 2004 Nomor 66, Tambahan Lembaran Negara Republik Indonesia Nomor 4400);","Peraturan Pemerintah Nomor 48 Tahun 2008 tentang Pendanaan Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 18 Tahun 2022 tentang Perubahan atas Peraturan Pemerintah Nomor 48 Tahun 2008 tentang Pendanaan Pendidikan;","Peraturan Menteri Dalam Negeri Nomor 3 Tahun 2023 tentang Pengelolaan Dana Bantuan Operasional Satuan Pendidikan pada Pemerintah Daerah;","Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (Berita Negara Republik Indonesia Tahun 2026 Nomor 89);","{perda}"],"k1":"Mengangkat sebagai Bendahara Bantuan Operasional Satuan Pendidikan (Bendahara BOSP) {sek} Tahun Anggaran {th}:","k2":"Bendahara BOSP sebagaimana dimaksud dalam Diktum KESATU bertugas menerima, menyimpan, membayarkan, menatausahakan, dan mempertanggungjawabkan penggunaan Dana BOSP (BOS Reguler) {sek} sesuai Rencana Kegiatan dan Anggaran Satuan Pendidikan (RKAS/ARKAS) serta ketentuan peraturan perundang-undangan yang berlaku.","k3":"Keputusan ini berlaku sejak tanggal ditetapkan, dengan ketentuan apabila di kemudian hari terdapat kekeliruan dalam penetapannya akan diadakan perbaikan sebagaimana mestinya."}};
const ADM_DEF={ver:1,sk:'tim',mode:'manual',kopImg:'',logo:'def',
 k:['PEMERINTAH KABUPATEN BEKASI','DINAS PENDIDIKAN','SD NEGERI MUARA BAKTI 01','KECAMATAN BABELAN','Jl. Bayangkara RT. 12/07 Ds. Muara Bakti','Email : sdnmuarabakti1@gmail.com'],
 auto:{k0:1,k2:1},
 sek:'SD Negeri Muara Bakti 01',kab:'Kabupaten Bekasi',thn:'2026',tmp:'Muara Bakti',tgl:'2026-02-02',perda:'',
 nKl:'421.2',nKs:'SDN.MB01',nUrT:'007',nUrB:'008',
 spJenis:'reg',nSpKl:'400.3.5.5',nSpUr:'007',nSrUr:'008',spBlS:'',spBlP:'',spTmp:'Bekasi',spTgl:'',spTgl2:'',spKec:'',spSek:'',spJab:'Plt. Kepala Sekolah',spSif:'Penting',spLamp:'1 Bundel',opN:'',opNip:'',pwN:'',pwNip:'',spStd:['','','','','','',''],spPagu:'',
 kN:'Rohiman Supriyadi',kNip:'',kNik:'',
 bN:'Rafidan Athari Supriyadi',bNip:'',bNik:'',bTmp:'',bTgl:'',bJab:'Guru / Tenaga Kependidikan',bAlm:'',
 tim:[{j:'Penanggung Jawab',u:'Kepala Satuan Pendidikan (Kepala Sekolah)'},
  {j:'Bendahara BOSP',u:'Guru / Tenaga Kependidikan (ASN/Non-ASN)'},
  {n:'',id:'',j:'Anggota (Operator Dapodik / ARKAS)',u:'Guru / Tenaga Administrasi Sekolah'},
  {n:'',id:'',j:'Anggota',u:'Unsur Komite Sekolah'},
  {n:'',id:'',j:'Anggota',u:'Unsur Orang Tua / Wali Peserta Didik (di luar Komite)'}]};
let A=JSON.parse(JSON.stringify(ADM_DEF)),admIn=false;
const admClone=o=>JSON.parse(JSON.stringify(o));

/* ---------- Simpan / muat ---------- */
function admLoad(){try{const d=JSON.parse(localStorage.getItem(ADM_LS)||'null');if(d&&typeof d==='object'){
  A=Object.assign(admClone(ADM_DEF),d);
  if(!Array.isArray(A.k))A.k=ADM_DEF.k.slice();while(A.k.length<6)A.k.push('');
  A.auto=Object.assign({},ADM_DEF.auto,d.auto||{});
  const t=admClone(ADM_DEF.tim);if(Array.isArray(d.tim))d.tim.forEach((r,i)=>{if(t[i]&&r)Object.assign(t[i],r)});A.tim=t;
  if(!ADM_SK[A.sk])A.sk='tim';if(A.mode!=='upload')A.mode='manual';
  if(!Array.isArray(A.spStd))A.spStd=['','','','','','',''];while(A.spStd.length<7)A.spStd.push('');if(A.spJenis!=='per')A.spJenis='reg'}}catch(e){}}
const admSave=()=>{try{localStorage.setItem(ADM_LS,JSON.stringify(A))}catch(e){toast('Penyimpanan penuh — gunakan gambar kop/logo yang lebih kecil')}};
const admGet=p=>p.split('.').reduce((o,k)=>o==null?o:o[k],A);
function admSet(p,v){const a=p.split('.');let o=A;for(let i=0;i<a.length-1;i++)o=o[a[i]];o[a[a.length-1]]=v}
function admPut(p){const e=document.querySelector('#v-adm [data-a="'+p+'"]');if(e){const v=admGet(p);e.value=v==null?'':v}}

/* ---------- Pengikatan isian ---------- */
function admBind(el){const p=el.dataset.a;let v=el.value;
 if(/^(spPagu|spStd\.\d)$/.test(p)){v=v.replace(/\D/g,'');if(el.value!==v)el.value=v}
 if(/^(kNip|kNik|bNip|bNik)$/.test(p)){v=v.replace(/\D/g,'');if(el.value!==v)el.value=v}
 admSet(p,v);if(p==='spTmp')A.auto.spT=0;if(p==='spJab')A.auto.spJ=0;
 const m=p.match(/^k\.(\d)$/);if(m){if(m[1]==='0')A.auto.k0=0;if(m[1]==='2')A.auto.k2=0}
 if(p==='kab'&&A.auto.k0){A.k[0]=('PEMERINTAH '+v.trim()).toUpperCase().trim();admPut('k.0')}
 if(p==='sek'&&A.auto.k2){A.k[2]=v.trim().toUpperCase();admPut('k.2')}
 admSave();admRender();admLinked()}
function admLinked(){const kp=A.kNip||A.kNik||'',bd=A.bNip||A.bNik||'';
 [['0n',A.kN],['0i',kp],['1n',A.bN],['1i',bd]].forEach(x=>{const e=document.querySelector('#adm_tim [data-lk="'+x[0]+'"]');if(e)e.value=x[1]||''})}

/* ---------- Panel ---------- */
function admTimForm(){
 $('adm_tim').innerHTML='<table class="adm-tt"><thead><tr><th>NO</th><th style="width:25%">NAMA LENGKAP</th><th style="width:18%">NIP / NIK</th><th style="width:25%">JABATAN DALAM TIM</th><th>UNSUR / JABATAN POKOK</th></tr></thead><tbody>'+
 A.tim.map((r,i)=>{const lk=i<2;
  const nm=lk?'<input class="si-ei" readonly tabindex="-1" data-lk="'+i+'n">':'<input class="si-ei" list="adm_dl" data-a="tim.'+i+'.n" oninput="admBind(this)" placeholder="Nama anggota">';
  const id=lk?'<input class="si-ei" readonly tabindex="-1" data-lk="'+i+'i">':'<input class="si-ei" data-a="tim.'+i+'.id" oninput="admBind(this)" inputmode="numeric" placeholder="NIP / NIK">';
  return '<tr><td class="n">'+(i+1)+'.</td><td>'+nm+'</td><td>'+id+'</td><td><input class="si-ei" data-a="tim.'+i+'.j" oninput="admBind(this)"></td><td><input class="si-ei" data-a="tim.'+i+'.u" oninput="admBind(this)"></td></tr>'}).join('')+'</tbody></table>'}
function admPanel(){admTimForm();admSpTable();
 document.querySelectorAll('#v-adm [data-a]').forEach(e=>{const v=admGet(e.dataset.a);e.value=v==null?'':v});
 admLinked();admKopUi();admDl()}
function admDl(){try{const s=[...new Set((cur.rows||[]).map(r=>String(r.nama||'').trim()).filter(Boolean))];$('adm_dl').innerHTML=s.map(n=>'<option value="'+esc(n)+'"></option>').join('')}catch(e){}}
function admKopUi(){const up=A.mode==='upload';$('adm_km').classList.toggle('hide',up);$('adm_ku').classList.toggle('hide',!up);
 const sel=document.querySelector('#v-adm [data-a="mode"]');if(sel)sel.value=A.mode;
 $('adm_kp').innerHTML=A.kopImg?'<img src="'+A.kopImg+'" style="max-width:100%;max-height:130px;border:1px solid #c9d8f2;border-radius:8px">':'<small style="color:#5a6f99">Belum ada gambar kop</small>';
 const lg=admLogoSrc();$('adm_lp').innerHTML=lg?'<img src="'+lg+'" alt="Logo">':'<small style="color:#5a6f99">Tanpa logo</small>'}
function admShow(w){A.sk=ADM_SK[w]?w:'tim';admSave();
 ['tim','bend','sptjm','surat'].forEach(k=>{const b=$('adm_b_'+k);if(b)b.classList.toggle('on',A.sk===k)});
 const sp=A.sk==='sptjm'||A.sk==='surat',sh=(c,on)=>document.querySelectorAll('#v-adm .'+c).forEach(e=>e.style.display=on?'':'none');
 if(sp)admFillRK(false);sh('adm-tim-only',A.sk==='tim');sh('adm-bend-only',A.sk==='bend');sh('adm-sp-only',sp);sh('adm-sj-only',A.sk==='sptjm');sh('adm-sr-only',A.sk==='surat');
 $('adm_pl').textContent=ADM_SK[A.sk][0];admRender()}
function admOpen(){if(!admIn){admIn=true;admLoad();admPanel();document.fonts&&document.fonts.ready&&document.fonts.ready.then(()=>{if(view==='adm')admFit()})}else admDl();admShow(A.sk)}

/* ---------- Kop: mode, logo, gambar ---------- */
function admMode(v){A.mode=v==='upload'?'upload':'manual';admSave();admKopUi();admRender()}
const admLogoSrc=()=>A.logo==='def'?ADM_LOGO:(A.logo||'');
function admLogoDef(){A.logo='def';admSave();admKopUi();admRender()}
function admLogoNone(){A.logo='';admSave();admKopUi();admRender()}
function admUpLogo(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');
 siImg(f,400,'image/png',d=>{A.logo=d;admSave();admKopUi();admRender();toast('Logo kabupaten berhasil diunggah')})}
function admUpKop(inp){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\/(png|jpe?g)$/i.test(f.type))return toast('Gunakan file gambar PNG atau JPG');
 siImg(f,1600,'image/jpeg',d=>{A.kopImg=d;A.mode='upload';admSave();admKopUi();admRender();toast('Gambar kop berhasil diunggah')})}
function admDelKop(){A.kopImg='';admSave();admKopUi();admRender()}

/* ---------- Ambil data dari modul lain ---------- */
const admTitle=s=>{s=String(s||'').trim();if(/[a-z]/.test(s))return s;return s.toLowerCase().replace(/\S+/g,w=>/^(sd|smp|sma|smk|tk|tkit|sdit|smpit|paud|sdn|ra|mi|mts|ma|kb)$/.test(w.replace(/\./g,''))?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1))};
function admFromSI(){let d=null;try{d=JSON.parse(localStorage.getItem(SI_LS)||'null')}catch(e){}
 const s=d&&d.s;if(!s)return toast('Data Cetak SI belum ada — isi dulu pada menu Cetak SI');
 const t=v=>String(v==null?'':v).trim();let n=0;
 (s.k||[]).forEach((v,i)=>{if(t(v)&&i<6){A.k[i]=t(v);n++}});
 const m0=t(s.k&&s.k[0]).match(/^PEMERINTAH\s+(.+)$/i);
 if(m0){A.kab=admTitle(m0[1]);A.auto.k0=(('PEMERINTAH '+A.kab).toUpperCase()===A.k[0].toUpperCase())?1:0}
 if(t(s.k&&s.k[2])){A.sek=admTitle(s.k[2]);A.auto.k2=(A.sek.toUpperCase()===A.k[2].toUpperCase())?1:0}
 if(s.tipe==='swasta'&&s.kop){A.kopImg=s.kop;A.mode='upload'}else A.mode='manual';
 if(s.logo)A.logo=s.logo;
 [['ksN','kN'],['ksNip','kNip'],['ksNik','kNik'],['bdN','bN'],['bdNip','bNip'],['bdNik','bNik'],['thn','thn']].forEach(p=>{if(t(s[p[0]])){A[p[1]]=t(s[p[0]]);n++}});
 admSave();admPanel();admRender();toast(n?'Data kop & pejabat diambil dari Cetak SI':'Cetak SI belum berisi data kop/pejabat')}
function admFromLem(){const g=id=>{const e=$(id);return e?String(e.value||'').trim():''};
 const kp=g('kepsek'),bd=g('bend'),nm=String((cur&&cur.lembaga)||g('nsek')||'').trim();
 if(!kp&&!bd&&!nm)return toast('Belum ada lembaga aktif — muat lembaga lebih dulu di menu SPJ Tanda Terima Honor');
 if(nm){A.sek=admTitle(nm);if(A.auto.k2)A.k[2]=A.sek.toUpperCase()}
 if(kp)A.kN=kp;if(bd)A.bN=bd;
 admSave();admPanel();admRender();toast('Data diambil dari lembaga aktif')}
function admReset(){ask('Kosongkan <b>seluruh isian Cetak Adm. BOSP</b> (kop, pejabat, susunan tim) dan kembalikan ke bawaan?',1).then(y=>{if(!y)return;
 const sk=A.sk;A=admClone(ADM_DEF);A.sk=sk;admSave();admPanel();admShow(A.sk);toast('Isian dikembalikan ke bawaan')})}

/* ---------- Pembentuk dokumen ---------- */
const admDot=n=>'.'.repeat(n);
const admDate=(iso,up)=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return admDot(18);const s=(+m[3])+' '+BLN[+m[2]-1]+' '+m[1];return up?s.toUpperCase():s};
const admIdv=(nip,nik)=>nip?{l:'NIP',v:nip}:nik?{l:'NIK',v:nik}:{l:'NIP',v:''};
const admNomor=ur=>{const t=v=>String(v||'').trim()||'…';return t(A.nKl)+'/'+t(ur)+'/'+t(A.nKs)+'/'+t(A.thn)};
function admVals(){const t=(s,d)=>String(s||'').trim()||d;
 const sek=t(A.sek,admDot(24)),th=t(A.thn,admDot(4)),kab=t(A.kab,'');
 let perda=String(A.perda||'').trim();
 if(!perda){const nm=kab.replace(/^(kabupaten|kota)\s+/i,'');
  perda='Peraturan '+(/^kota\s/i.test(kab)?'Wali Kota':'Bupati')+' '+(nm||admDot(12))+' tentang Penjabaran Anggaran Pendapatan dan Belanja Daerah (APBD) '+(kab||admDot(14))+' Tahun Anggaran '+th+'.'}
 return{sek:esc(sek),SEK:esc(sek.toUpperCase()),th:esc(th),perda:esc(perda)}}
const admSub=(s,V)=>s.replace(/\{(sek|SEK|th|perda)\}/g,(m,k)=>V[k]);
const admR=(lab,mk,tx,b,a,bt)=>'<div class="ak-r '+(mk==null?'r2':'r3')+'" style="margin:'+b+'pt 0 '+a+'pt"><b class="l">'+(lab||'')+'</b><span class="c">'+(lab?':':'')+'</span>'+(mk==null?'':'<span class="m">'+mk+'</span>')+'<span class="t'+(bt?' bt':'')+'">'+tx+'</span></div>';

function admKop(){
 if(A.mode==='upload')return A.kopImg?'<div class="ak-kimg"><img src="'+A.kopImg+'" alt="Kop surat"></div>':'<div class="ak-kimg ak-ph">Gambar kop belum diunggah — unggah pada panel “Kop Surat”.</div>';
 const lg=admLogoSrc();
 const L=[0,1,2,3,4,5].map(i=>String(A.k[i]||'').trim()?'<div class="ak-l a'+i+'"><span>'+esc(String(A.k[i]).trim())+'</span></div>':'').join('');
 return'<div class="ak-kop"><div class="ak-kw">'+(lg?'<img class="ak-logo" src="'+lg+'" alt="">':'')+'<div class="ak-kt">'+L+'</div></div></div>'}

function admHead(V,ur,tentang){
 return admKop()+'<div class="ak-ttl"><div class="x1">KEPUTUSAN KEPALA '+V.SEK+'</div><div class="x2">NOMOR : '+esc(admNomor(ur))+'</div><div class="x2">&nbsp;</div><div class="x3">TENTANG</div>'+
 tentang.map(s=>'<div class="x3">'+s+'</div>').join('')+'</div><div class="ak-kp">KEPALA '+V.SEK+',</div>'}

function admSign(V,b,a1,a2){
 const kn=String(A.kN||'').trim(),id=admIdv(A.kNip,A.kNik);
 return'<div class="ak-sg"><div class="ak-ds" style="margin-top:'+b+'pt"><span>Ditetapkan di</span><span>: '+esc(String(A.tmp||'').trim()||admDot(12))+'</span></div>'+
 '<div class="ak-ds" style="margin-bottom:'+a1+'pt"><span>Pada tanggal</span><span>: '+esc(admDate(A.tgl))+'</span></div>'+
 '<div class="ak-kj" style="margin-bottom:'+a2+'pt">Kepala '+V.sek+',</div>'+
 '<div class="ak-nm">'+(kn?esc(kn):admDot(52))+'</div><div class="ak-ni">'+id.l+'. '+(id.v?esc(id.v):admDot(44))+'</div></div>'}

function admDocTim(){
 const V=admVals(),T=ADM_T.tim,S=s=>admSub(s,V),nm=a=>a.n?esc(a.n):admDot(48);
 let h='<div class="adm-pg" data-doc="tim">'+admHead(V,A.nUrT,['PEMBENTUKAN TIM BOSP SATUAN PENDIDIKAN',V.SEK+' TAHUN ANGGARAN '+V.th]);
 h+=admR('Menimbang','a.',S(T.mn[0]),0,3)+admR('','b.',S(T.mn[1]),0,6);
 T.mg.forEach((x,i)=>{h+=admR(i?'':'Mengingat',(i+1)+'.',S(x),i?0:2,i===T.mg.length-1?8:3)});
 h+='<div class="ak-mm">MEMUTUSKAN :</div>';
 h+=admR('Menetapkan',null,'KEPUTUSAN KEPALA '+V.SEK+' TENTANG PEMBENTUKAN TIM BOSP SATUAN PENDIDIKAN '+V.SEK+' TAHUN ANGGARAN '+V.th+'.',0,4,1);
 h+=admR('KESATU',null,S(T.k1),3,4)+admR('KEDUA',null,S(T.k2),3,2);
 T.k2i.forEach((x,i)=>{h+=admR('',String.fromCharCode(97+i)+'.',S(x),0,2)});
 h+=admR('KETIGA',null,S(T.k3),4,4)+admR('KEEMPAT',null,S(T.k4),3,10);
 h+=admSign(V,4,6,34)+'</div>';
 /* Lampiran */
 const ids=[[A.kN,A.kNip||A.kNik],[A.bN,A.bNip||A.bNik]];
 const rows=A.tim.map((r,i)=>i<2?{n:ids[i][0],id:ids[i][1],j:r.j,u:r.u}:r);
 h+='<div class="adm-pg" data-doc="tim"><div class="ak-lh">'+
  '<div><span>LAMPIRAN</span><span>:</span><span><b>KEPUTUSAN KEPALA '+V.SEK+'</b></span></div>'+
  '<div><span>NOMOR</span><span>:</span><span>'+esc(admNomor(A.nUrT))+'</span></div>'+
  '<div><span>TANGGAL</span><span>:</span><span>'+esc(admDate(A.tgl,1))+'</span></div>'+
  '<div><span>TENTANG</span><span>:</span><span><b>PEMBENTUKAN TIM BOSP SATUAN PENDIDIKAN '+V.SEK+' TAHUN ANGGARAN '+V.th+'</b></span></div></div>'+
  '<div class="ak-lt">SUSUNAN KEANGGOTAAN DAN PEMBAGIAN TUGAS<br>TIM BOSP SATUAN PENDIDIKAN<br>'+V.SEK+'<br>TAHUN ANGGARAN '+V.th+'</div>'+
  '<div class="ak-sh">A. SUSUNAN KEANGGOTAAN TIM BOSP SATUAN PENDIDIKAN</div>'+
  '<table class="ak-tb"><colgroup><col style="width:11mm"><col style="width:49mm"><col style="width:38mm"><col style="width:39mm"><col style="width:38mm"></colgroup>'+
  '<thead><tr><th>NO</th><th>NAMA LENGKAP</th><th>NIP / NIK</th><th>JABATAN DALAM TIM</th><th>UNSUR / JABATAN POKOK</th></tr></thead><tbody>'+
  rows.map((r,i)=>'<tr><td class="c">'+(i+1)+'.</td><td>'+(String(r.n||'').trim()?esc(String(r.n).trim()):admDot(48))+'</td><td class="c">'+(String(r.id||'').trim()?esc(String(r.id).trim()):admDot(40))+'</td><td>'+esc(r.j||'')+'</td><td>'+esc(r.u||'')+'</td></tr>').join('')+
  '</tbody></table><div class="ak-sh" style="margin-top:10pt">B. RINCIAN PEMBAGIAN TUGAS TIM BOSP SATUAN PENDIDIKAN</div>'+
  T.bt.map((x,i)=>'<div class="ak-bi"><span>'+(i+1)+'.</span><span><b>'+esc(x[0])+'</b>'+esc(x[1])+'</span></div>').join('')+
  '<div class="ak-ket">'+esc(T.ket)+'</div>'+admSign(V,6,6,34)+'</div>';
 return h}

function admDocBend(){
 const V=admVals(),T=ADM_T.bend,S=s=>admSub(s,V),t=v=>String(v||'').trim();
 const id=t(A.bNip)||t(A.bNik),ttl=(t(A.bTmp)||t(A.bTgl))?[t(A.bTmp),t(A.bTgl)?admDate(A.bTgl):''].filter(Boolean).join(', '):'';
 const D=(l,v,b)=>'<div><span>'+l+'</span><span>:</span><span>'+(b?'<b>'+v+'</b>':v)+'</span></div>';
 let h='<div class="adm-pg" data-doc="bend">'+admHead(V,A.nUrB,['PENGANGKATAN BENDAHARA BOSP SATUAN PENDIDIKAN',V.SEK+' TAHUN ANGGARAN '+V.th]);
 h+=admR('Menimbang','a.',S(T.mn[0]),0,3)+admR('','b.',S(T.mn[1]),0,3)+admR('','c.',S(T.mn[2]),0,6);
 T.mg.forEach((x,i)=>{h+=admR(i?'':'Mengingat',(i+1)+'.',S(x),i?0:2,i===T.mg.length-1?8:3)});
 h+='<div class="ak-mm">MEMUTUSKAN :</div>';
 h+=admR('Menetapkan',null,'KEPUTUSAN KEPALA '+V.SEK+' TENTANG PENGANGKATAN BENDAHARA BOSP SATUAN PENDIDIKAN '+V.SEK+' TAHUN ANGGARAN '+V.th+'.',0,4,1);
 h+=admR('KESATU',null,S(T.k1),3,3);
 h+='<div class="ak-dt">'+D('Nama',t(A.bN)?esc(t(A.bN)):admDot(52),1)+D('NIP / NIK',id?esc(id):admDot(52))+D('Tempat, Tanggal Lahir',ttl?esc(ttl):admDot(52))+
  D('Jabatan Pokok',esc((t(A.bJab)+' '+t(A.sek)).trim()||admDot(52)))+D('Alamat',t(A.bAlm)?esc(t(A.bAlm)):admDot(52))+'</div>';
 h+=admR('KEDUA',null,S(T.k2),4,4)+admR('KETIGA',null,S(T.k3),3,12);
 h+=admSign(V,6,8,36)+'</div>';
 return h}

/* ---------- Cek kelengkapan ---------- */
function admChk(w){const m=[],f=[],t=v=>String(v||'').trim(),both=w==='both',tim=both||w==='tim',bend=both||w==='bend';
 if(!t(A.sek))m.push('Nama sekolah');if(!t(A.kab))m.push('Kabupaten/Kota');
 if(!t(A.kN))m.push('Nama Kepala Sekolah');if(!(A.kNip||A.kNik))m.push('NIP/NIK Kepala Sekolah');
 if(w!=='surat'){if(!t(A.bN))m.push('Nama Bendahara');if(!(A.bNip||A.bNik))m.push('NIP/NIK Bendahara')}
 if(bend){if(!t(A.bTmp)||!A.bTgl)m.push('Tempat & tanggal lahir Bendahara');if(!t(A.bAlm))m.push('Alamat Bendahara')}
 if(tim)[2,3,4].forEach(i=>{if(!t(A.tim[i].n))m.push('Nama anggota Tim no. '+(i+1))});
  if(w==='sptjm'||w==='surat'){const K=admSpVals();
   if(!A.spTgl&&!(w==='surat'&&A.spTgl2))m.push('Tanggal surat');if(!t(A.spTmp))m.push('Tempat surat');
   if(w==='sptjm'){if(!t(A.opN))m.push('Nama Operator Sekolah');if(K.pagu==null)m.push('Pagu & rincian anggaran (impor RKAS Triwulan atau isi manual)');else if(K.std.some(v=>v==null))m.push('Rincian anggaran per standar')}
   else{if(!t(A.pwN))m.push('Nama Pengawas Bina');if(!t(A.pwNip))m.push('NIP Pengawas Bina');if(!admKec())m.push('Kecamatan');if(K.pagu==null)m.push('Pagu anggaran (impor RKAS Triwulan atau isi manual)')}
   if(K.pagu!=null&&K.dif)f.push('Total pagu Rp '+admRp(K.pagu)+' tidak sama dengan jumlah 7 rincian Rp '+admRp(K.sum)+' (selisih Rp '+admRp(Math.abs(K.dif))+')')}
  if(A.mode==='upload'&&!A.kopImg)m.push('Gambar kop');
 [['kNip','NIP Kepala Sekolah',18],['bNip','NIP Bendahara',18],['kNik','NIK Kepala Sekolah',16],['bNik','NIK Bendahara',16]].forEach(x=>{const v=A[x[0]]||'';if(v&&v.length!==x[2])f.push(x[1]+' harus '+x[2]+' digit (terisi '+v.length+')')});
 const el=$('adm_warn');if(!el)return;
 if(!m.length&&!f.length){el.className='si-wn ok adm-np';el.innerHTML='✔ Data lengkap — siap dicetak.'}
 else{el.className='si-wn bad adm-np';el.innerHTML=(m.length?'⚠ Belum diisi (tercetak titik-titik): <b>'+m.map(esc).join(', ')+'</b>.':'')+(f.length?(m.length?'<br>':'')+'⚠ Periksa: <b>'+f.map(esc).join('; ')+'</b>.':'')}
 el.style.display='block'}

/* ---------- Render, pas-kan kop, cetak ---------- */
function admFit(){document.querySelectorAll('#adm_doc .ak-l').forEach(l=>{const s=l.firstElementChild;if(!s)return;s.style.transform='';
 const av=l.clientWidth,w=s.getBoundingClientRect().width;if(av>0&&w>av)s.style.transform='scaleX('+(av/w).toFixed(4)+')'})}
function admRender(w){w=w||A.sk;const el=$('adm_doc');if(!el)return;
 el.innerHTML=admDocOf(w);
 const n=$('adm_nom');if(n)n.textContent=A.sk==='sptjm'?admNomorSp(A.nSpUr,A.spBlS,A.spTgl):A.sk==='surat'?admNomorSp(A.nSrUr,A.spBlP,A.spTgl2||A.spTgl):admNomor(A.sk==='bend'?A.nUrB:A.nUrT);
  const n2=$('adm_nom2');if(n2)n2.textContent=n?n.textContent:'';admSpInfo();
 const pn=$('adm_pn');if(pn)pn.textContent=(ADM_SK[A.sk]||ADM_SK.tim)[1]+' • F4';
 admChk(A.sk);admFit()}
function admPrint(w){w=w==='both'?'both':A.sk;
 if(w!=='both')admChk(w);admRender(w);
 const t0=document.title,sek=String(A.sek||'Sekolah').replace(/[^\w]+/g,'_');
 document.title=({both:'SK_Tim_dan_Bendahara',bend:'SK_Bendahara',sptjm:'SPTJM_'+(admJenis().per?'RKAS_Perubahan':'RKAS'),surat:'Surat_Permohonan_Pengesahan_'+(admJenis().per?'RKAS_Perubahan':'RKAS')}[w]||'SK_Tim_Manajemen')+'_BOSP_'+sek+'_'+(A.thn||'');
 const done=()=>{removeEventListener('afterprint',done);document.title=t0;admRender()};
 addEventListener('afterprint',done);
 setTimeout(()=>{admFit();window.print()},150)}
addEventListener('beforeprint',()=>{if(view==='adm')admFit()});

/* ---------- SPTJM RKAS & Surat Permohonan Pengesahan (pagu & rincian dibaca dari Import RKAS Triwulan) ---------- */
const ADM_SK={tim:['SK Tim','SK Tim Manajemen BOS'],bend:['SK Bendahara','SK Bendahara'],sptjm:['SPTJM RKAS','SPTJM RKAS'],surat:['Surat Permohonan','Surat Permohonan Pengesahan']};
const ADM_STD=[['Standar Isi',/\bisi\b/],['Standar Proses',/\bproses\b/],['Standar Pendidik & Tenaga Kependidikan',/pendidik(?!an)|tenaga\s+kependidikan|\bptk\b/],['Standar Sarana Prasarana',/sarana|prasarana|sarpras/],['Standar Pengelolaan',/pengelolaan/],['Standar Pembiayaan',/pembiayaan/],['Standar Penilaian Pendidikan',/penilaian/]];
const ADM_ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
const admRp=n=>String(Math.round(+n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const admDate2=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?String(+m[3]).padStart(2,'0')+' '+BLN[+m[2]-1]+' '+m[1]:admDot(18)};
const admRom=(sel,iso)=>{if(sel)return sel;const m=String(iso||'').match(/^\d{4}-(\d{2})-\d{2}$/);return m?ADM_ROM[+m[1]-1]:'…'};
const admNomorSp=(ur,bl,iso)=>{const t=v=>String(v||'').trim()||'…';return t(A.nSpKl)+'/'+t(ur)+'/'+t(A.nKs)+'/'+admRom(bl,iso)+'/'+t(A.thn)};
const admShort=()=>{const x=String(A.spSek||'').trim();return x||String(A.sek||'').trim().replace(/^(SD|SMP|SMA|SMK)\s+Negeri\b/i,(m,a)=>a.toUpperCase()+'N')};
const admKec=()=>{let x=String(A.spKec||'').trim();if(!x){x=String((A.k&&A.k[3])||'').trim();if(x)x=admTitle(x.replace(/^kecamatan\s+/i,''))}return x.replace(/^kecamatan\s+/i,'')};
function admJenis(){const per=A.spJenis==='per';return{per,J:'RKAS BOSP Reguler'+(per?' Perubahan':''),D:'BOSP Reguler'+(per?' Perubahan':''),DT:'DANA BOS REGULER'+(per?' PERUBAHAN':'')}}

/* Baca RKAS triwulan: jumlah Tw 1-4 per uraian; standar ditentukan oleh judul tingkat-1 (kode 2 digit, mis. 03 Standar Proses) */
function admRk(){try{if(!rkIn)rkInit()}catch(e){}
 const R=Array.isArray(rkRows)?rkRows:[],o={has:false,std:ADM_STD.map(()=>0),stw:ADM_STD.map(()=>[0,0,0,0]),tw:[0,0,0,0],un:0,unN:[],pagu:0};let cur=-1,top='';
 R.forEach(r=>{if(r.t==='h'){if(r.lvl<=1&&/^\d+$/.test(String(r.kp||''))){top=String(r.ur||'').trim();cur=ADM_STD.findIndex(s=>s[1].test(top.toLowerCase()));if(cur<0){const kd=+r.kp;if(kd>=2&&kd<=8)cur=kd-2}}return}
  if(r.t!=='i')return;o.has=true;const v=(r.tw||[]).reduce((a,b)=>a+(+b||0),0)||+r.harga||0;o.pagu+=v;for(let c=0;c<4;c++){const w=+(r.tw||[])[c]||0;o.tw[c]+=w;if(cur>=0)o.stw[cur][c]+=w}
  if(cur>=0)o.std[cur]+=v;else{o.un+=v;if(v){const nm=top||'(tanpa kegiatan)';if(o.unN.indexOf(nm)<0)o.unN.push(nm)}}});
 return o}
/* Ambil identitas & pejabat dari RKAS yang diimpor (force=true: timpa semua; false: hanya isian yang masih kosong) */
function admFillRK(force){try{if(!rkIn)rkInit()}catch(e){}
 const m=rkMeta||{};if(!m.nama&&!m.kepsek&&!m.bend){if(force)toast('Data RKAS belum diimpor — impor dulu di menu Import RKAS Triwulan');return 0}
 const t=v=>String(v==null?'':v).trim(),dg=v=>t(v).replace(/\D/g,'');let n=0;
 const put=(k,v,all)=>{v=t(v);if(!v)return;if((force||all)||!t(A[k])){if(A[k]!==v){A[k]=v;n++}}};
 if(force){if(m.nama)put('sek',admTitle(m.nama),1);if(m.kab)put('kab',admTitle(t(m.kab).replace(/^kab\.?\s*/i,'Kabupaten ')).replace(/^Kabupaten\s+/i,'Kabupaten '),1);if(/^\d{4}$/.test(t(m.thn)))put('thn',m.thn,1);
  const k=(t(m.ttd).match(/Kec\.?\s*([^,]+)/i)||t(m.alamat).match(/Kec\.?\s*([^,]+)/i));if(k)put('spKec',admTitle(k[1]),1)}
 put('kN',m.kepsek);put('kNip',dg(m.nipKs));put('bN',m.bend);put('bNip',dg(m.nipBd));
 {const kc=t(m.ttd).match(/Kec\.?\s*([^,]+)/i)||t(m.alamat).match(/Kec\.?\s*([^,]+)/i);if(kc){put('spKec',admTitle(kc[1].trim()));
  const dfT=!t(A.spTmp)||A.spTmp==='Bekasi';if(A.auto.spT!==0&&dfT)put('spTmp',admTitle(kc[1].trim()),1)}
  if(t(m.jabKs)&&A.auto.spJ!==0&&(!t(A.spJab)||A.spJab==='Plt. Kepala Sekolah'))put('spJab',m.jabKs,1)}
 const d=t(m.ttd).match(/,\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);if(d){const mi=BLN.findIndex(x=>x.toLowerCase()===d[2].toLowerCase());if(mi>-1)put('spTgl',d[3]+'-'+String(mi+1).padStart(2,'0')+'-'+String(+d[1]).padStart(2,'0'))}
 if(force){if(A.auto.k2&&A.sek)A.k[2]=A.sek.toUpperCase();if(A.auto.k0&&A.kab)A.k[0]=('PEMERINTAH '+A.kab).toUpperCase()}
 if(n){admSave();admPanel()}return n}
function admFromRK(){const n=admFillRK(true);if(n){admRender();toast('Data sekolah, pejabat & tanggal diambil dari RKAS')}else if(rkMeta&&(rkMeta.nama||rkMeta.kepsek))toast('Data sudah sesuai dengan RKAS')}
function admSpVals(){const k=admRk(),dg=v=>String(v==null?'':v).replace(/\D/g,'');
 const std=k.std.map((a,i)=>{const m=dg((A.spStd||[])[i]);return m!==''?+m:(k.has?a:null)});
 const any=std.some(v=>v!=null),sum=std.reduce((a,v)=>a+(v||0),0),pm=dg(A.spPagu);
 const pagu=pm!==''?+pm:(k.has?sum+k.un:(any?sum:null));
 return{has:k.has,auto:k.std,autoPagu:k.pagu,stw:k.stw,tw:k.tw,std,sum,pagu,dif:pagu==null?0:pagu-sum,un:k.un,unN:k.unN}}
function admSpTable(){const el=$('adm_sp_tb');if(!el)return;
 el.innerHTML='<table class="adm-tt" style="min-width:560px"><thead><tr><th>NO</th><th>RINCIAN ANGGARAN</th><th style="width:170px">DARI RKAS (OTOMATIS)</th><th style="width:190px">ISIAN MANUAL (OPSIONAL)</th></tr></thead><tbody>'+
 ADM_STD.map((s,i)=>'<tr><td class="n">'+(i+1)+'.</td><td style="padding-top:10px">● '+esc(s[0])+'</td><td><input class="si-ei" readonly tabindex="-1" id="adm_sa'+i+'"></td><td><input class="si-ei" data-a="spStd.'+i+'" oninput="admBind(this)" inputmode="numeric" placeholder="kosong = pakai RKAS"></td></tr>').join('')+
 '<tr><td class="n"></td><td style="padding-top:10px"><b>TOTAL PAGU ANGGARAN</b></td><td><input class="si-ei" readonly tabindex="-1" id="adm_sat"></td><td><input class="si-ei" data-a="spPagu" oninput="admBind(this)" inputmode="numeric" placeholder="kosong = total RKAS"></td></tr></tbody></table>'}
function admSpInfo(){if(!$('adm_sp_tb'))return;const K=admSpVals();
 ADM_STD.forEach((s,i)=>{const e=$('adm_sa'+i);if(e)e.value=K.has?'Rp '+admRp(K.auto[i]):'(RKAS belum diimpor)'});
 const t=$('adm_sat');if(t)t.value=K.has?'Rp '+admRp(K.autoPagu):'—';
 const inf=$('adm_sp_inf');if(!inf)return;
 if(!K.has){inf.className='si-wn bad adm-np';inf.innerHTML='⚠ Data RKAS belum diimpor. Buka menu <b>Import RKAS Triwulan</b> dan impor PDF Kertas Kerja RKAS, atau isi pagu &amp; rincian secara manual.'}
 else if(K.un){inf.className='si-wn bad adm-np';inf.innerHTML='⚠ Anggaran <b>Rp '+admRp(K.un)+'</b> berada di luar 7 standar yang tercetak (kegiatan: '+K.unN.map(esc).join('; ')+'). Total pagu tetap dihitung dari seluruh RKAS; bila tidak diinginkan, isi manual pada kolom kanan.'}
 else{inf.className='si-wn ok adm-np';inf.innerHTML='✔ Pagu &amp; rincian dibaca dari RKAS yang diimpor'+(rkMeta&&rkMeta.nama?' ('+esc(rkMeta.nama)+(rkMeta.thn?', TA '+esc(rkMeta.thn):'')+')':'')+' — Total Rp '+admRp(K.autoPagu)+'.'}
 inf.style.display='block';admSpTw(K)}
function admSpTw(K){const el=$('adm_sp_tw');if(!el)return;if(!K.has){el.style.display='none';el.innerHTML='';return}
 const tt=rkTot&&rkTot.tw?rkTot.tw:null,pt=rkMeta&&rkMeta.penTotal?+rkMeta.penTotal:0,f=n=>admRp(n),sm=a=>a.reduce((x,y)=>x+y,0);
 const rows=ADM_STD.map((s,i)=>'<tr><td class="n">'+(i+1)+'.</td><td style="padding-top:8px">'+esc(s[0])+'</td>'+K.stw[i].map(v=>'<td style="text-align:right;padding:8px 6px">'+f(v)+'</td>').join('')+'<td style="text-align:right;padding:8px 6px;font-weight:700">'+f(sm(K.stw[i]))+'</td></tr>').join('');
 const ok1=tt?K.tw.every((v,c)=>Math.abs(v-tt[c])<.5):null,ok2=pt?Math.abs(K.autoPagu-pt)<.5:null;
 const cek=(ok1===null&&ok2===null)?'':'<div class="si-wn '+((ok1!==false&&ok2!==false)?'ok':'bad')+'" style="margin:8px 0 0">'+((ok1!==false&&ok2!==false)?'✔ Total per triwulan &amp; total pagu <b>cocok</b> dengan baris Jumlah'+(pt?' dan Total Penerimaan (Rp '+f(pt)+')':'')+' pada PDF RKAS.':'⚠ Total hasil baca tidak sama dengan baris Jumlah/Total Penerimaan pada PDF RKAS — impor ulang PDF atau periksa data.')+'</div>';
 el.innerHTML='<table class="adm-tt" style="min-width:640px"><thead><tr><th>NO</th><th>REKAPITULASI RKAS PER TRIWULAN</th><th>TRIWULAN 1</th><th>TRIWULAN 2</th><th>TRIWULAN 3</th><th>TRIWULAN 4</th><th>JUMLAH</th></tr></thead><tbody>'+rows+
  '<tr><td class="n"></td><td style="padding-top:8px"><b>TOTAL</b></td>'+K.tw.map(v=>'<td style="text-align:right;padding:8px 6px;font-weight:700">'+f(v)+'</td>').join('')+'<td style="text-align:right;padding:8px 6px;font-weight:700">'+f(K.autoPagu)+'</td></tr></tbody></table>'+cek;
 el.style.display='block'}
const admNipL=(l,v)=>l+' : '+(String(v||'').trim()?esc(String(v).trim()):admDot(30));

function admDocSptjm(){const K=admSpVals(),J=admJenis(),t=v=>String(v||'').trim(),th=esc(t(A.thn)||admDot(4)),sk=esc(admShort()||admDot(22)),id=admIdv(A.kNip,A.kNik),bd=admIdv(A.bNip,A.bNik);
 const li=ADM_STD.map((s,i)=>'<div class="as-li"><span>● '+esc(s[0])+'</span><span class="c">:</span><span class="a"><span>Rp</span><span>'+(K.std[i]==null?admDot(12):admRp(K.std[i]))+'</span></span></div>').join('');
 const nm=(v,d)=>'<div class="as-nm">'+(t(v)?esc(t(v)):admDot(d))+'</div>';
 const sig='<div class="as-sg s3"><div><div>&nbsp;</div><div>Operator Sekolah</div><div>'+sk+'</div><div class="sp"></div>'+nm(A.opN,26)+(t(A.opNip)?'<div>'+admNipL('NIP',A.opNip)+'</div>':'')+'</div>'+
  '<div><div>&nbsp;</div><div>Bendahara Sekolah</div><div>'+sk+'</div><div class="sp"></div>'+nm(A.bN,26)+'<div>'+admNipL(bd.l,bd.v)+'</div></div>'+
  '<div><div>'+esc(t(A.spTmp)||admDot(10))+', '+esc(admDate2(A.spTgl))+'</div><div>'+esc(t(A.spJab)||'Kepala Sekolah')+'</div><div>'+sk+'</div><div class="sp"></div>'+nm(A.kN,26)+'<div>'+admNipL(id.l,id.v)+'</div></div></div>';
 return'<div class="adm-pg" data-doc="sptjm">'+admKop()+'<div class="as-t">SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK BELANJA (SPTJM)</div><div class="as-t">'+J.DT+' TAHUN '+th+'</div>'+
  '<div class="as-n">Nomor : '+esc(admNomorSp(A.nSpUr,A.spBlS,A.spTgl))+'</div>'+
  '<p class="as-p">Dengan ini menyatakan tanggung jawab atas perencanaan dan penyusunan '+J.J+' dan penggunaan seluruh Anggaran Dana '+J.D+' Tahun '+th+' dengan Pagu anggaran Rp. '+(K.pagu==null?admDot(14):admRp(K.pagu))+' adapun rincian anggaran sebagai berikut :</p>'+li+
  '<p class="as-p" style="margin-top:12pt">Apabila di kemudian hari terjadi penyelewengan anggaran, kami bersedia bertanggung jawab sepenuhnya atas penyelewengan anggaran yang dimaksud dan dapat dituntut penggantian sesuai dengan ketentuan peraturan perundang-undangan.</p>'+
  '<p class="as-p">Demikian surat pernyataan tanggung jawab mutlak ini dibuat dengan sebenarnya.</p>'+sig+'</div>'}

function admDocSurat(){const K=admSpVals(),J=admJenis(),t=v=>String(v||'').trim(),th=esc(t(A.thn)||admDot(4)),sk=esc(admShort()||admDot(22)),kec=esc(admKec()||admDot(14)),kab=esc(t(A.kab)||admDot(14)),id=admIdv(A.kNip,A.kNik),iso=A.spTgl2||A.spTgl;
 const H=(l,v,b)=>'<div class="as-hr"><span>'+l+'</span><span>:</span><span'+(b?' class="b"':'')+'>'+v+'</span></div>';
 const nm=(v,d)=>'<div class="as-nm">'+(t(v)?esc(t(v)):admDot(d))+'</div>';
 const sig='<div class="as-sg s2"><div><div>Mengetahui</div><div>Pengawas Bina Kec. '+kec+'</div><div class="sp"></div>'+nm(A.pwN,26)+'<div>'+admNipL('NIP',A.pwNip)+'</div></div>'+
  '<div><div>&nbsp;</div><div>'+esc(t(A.spJab)||'Kepala Sekolah')+'</div><div>'+sk+'</div><div class="sp"></div>'+nm(A.kN,24)+'<div>'+admNipL(id.l,id.v)+'</div></div></div>';
 return'<div class="adm-pg" data-doc="surat">'+admKop()+'<div class="as-tr">'+esc(t(A.spTmp)||admDot(10))+', '+esc(admDate2(iso))+'</div>'+
  H('Nomor',esc(admNomorSp(A.nSrUr,A.spBlP,iso)))+H('Sifat',esc(t(A.spSif)||'Penting'))+H('Lampiran',esc(t(A.spLamp)||'1 Bundel'))+
  H('Perihal','Permohonan Pengesahan '+J.J+'<br>Tahun Anggaran '+th,1)+
  '<div class="as-kp">Kepada Yth. Kepala Dinas Pendidikan<div class="in">'+kab+'</div><div class="in">di – Tempat</div></div>'+
  '<p class="as-p">Sehubungan dengan telah selesainya penyusunan '+J.J+' Tahun Anggaran '+th+' '+sk+' Kecamatan '+kec+' sesuai dengan ketentuan yang berlaku, dengan jumlah pagu anggaran sebesar Rp. '+(K.pagu==null?admDot(14):admRp(K.pagu))+' dan dalam penyusunan ini juga telah dianggarkan minimal 50% kegiatan dari rekomendasi prioritas Raport Pendidikan yang sudah dikonsultasikan dengan Pengawas Binaan Sekolah.</p>'+
  '<p class="as-p">Dengan ini disampaikan dengan hormat kepada Kepala Dinas Pendidikan '+kab+' berkenan menyetujui permohonan kami.</p>'+
  '<p class="as-p">Demikian surat permohonan ini dibuat, kami sampaikan terimakasih.</p>'+sig+'</div>'}
const admDocOf=w=>w==='both'?admDocTim()+admDocBend():w==='bend'?admDocBend():w==='sptjm'?admDocSptjm():w==='surat'?admDocSurat():admDocTim();

/* ---------- Navigasi menu 'adm' (tanpa mengubah go() bawaan) ---------- */
VT.adm=['🗂️','Cetak Adm. BOSP','SK Tim, SK Bendahara, SPTJM RKAS & Surat Permohonan Pengesahan'];
UI_MODS.push({id:'adm',nama:'Cetak Adm. BOSP',ket:'Kop, pejabat, bendahara, susunan Tim BOSP, SPTJM RKAS &amp; Surat Permohonan',keys:[ADM_LS]});
(function(){const go1=window.go;window.go=function(v){
 if(v==='adm'){view='adm';scrollTo(0,0);$('pg').textContent='@page{size:215mm 330mm;margin:12mm 20mm 15mm}';
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview');document.body.classList.add('admview');
  document.querySelectorAll('.nav[data-v]').forEach(n=>n.classList.toggle('on',n.dataset.v==='adm'));
  ['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b'].forEach(i=>$(i).classList.add('hide'));
  const w=$('v-adm');w.classList.remove('hide');w.classList.remove('fade');void w.offsetWidth;w.classList.add('fade');
  admOpen();uiSave();return}
 $('v-adm').classList.add('hide');document.body.classList.remove('admview');
 return go1.apply(this,arguments)}})();

const COV_IMG=ASSET('assets/cover-rkas.jpg');
/* ===== [BARU] Cetak Cover RKAS — 2 desain, 5 palet warna, form real-time, cetak F4 ===== */
const COV_LS='cov_rkas_v1';
const COV_DEF={dz:1,pal:0,sek:'SDN MUARA BAKTI 01',kec:'Kecamatan Babelan',thn:'2027',tag:'Mengelola Anggaran dengan Bijak untuk Pendidikan yang Lebih Baik',lL:'def',lR:'def'};
/* palet: [nama, utama gelap, utama tengah, utama terang, emas terang, emas, emas gelap, latar atas, latar bawah, tinta] */
const COV_PAL=[['Royal Navy & Gold','#061a4d','#0b3d91','#1e6fe0','#fff1b0','#f5c542','#b8860b','#5db8ff','#e9f6ff','#0a2a6b'],
['Emerald & Champagne Gold','#03402f','#0a6b4f','#1fa77a','#fbf0cf','#e6c88a','#a9833a','#7fd8b8','#effaf4','#06382a'],
['Burgundy & Warm Gold','#4a0d1e','#7d1530','#b02a4a','#ffe3a0','#f0b030','#a8690a','#f2b5b0','#fff3ee','#4a0d1e'],
['Deep Teal & Gold','#032e3a','#0b5566','#1b8da3','#fff0b8','#e9c24d','#a9801c','#7ccbd6','#eafafc','#052f3b'],
['Midnight Slate & Copper Gold','#1b2233','#34415c','#5b6b8c','#f6d9b0','#d9965b','#9a5a2a','#b4bfd6','#f3f5fa','#1b2233']];
const COV_TW=ASSET('assets/logo-tut-wuri.png');
const COV_PH='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#eef2f9" stroke="#9fb3d9" stroke-width="4"/><text x="50" y="57" font-size="20" text-anchor="middle" fill="#5a6f99" font-family="Arial">LOGO</text></svg>');
function covLoad(){try{const d=JSON.parse(localStorage.getItem(COV_LS)||'null');if(d&&typeof d==='object')return Object.assign({},COV_DEF,d)}catch(e){}return Object.assign({},COV_DEF)}
let COV=covLoad();
const covSave=()=>{try{localStorage.setItem(COV_LS,JSON.stringify(COV))}catch(e){toast('⚠ Penyimpanan penuh — logo terlalu besar?')}};
const covE=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function covLogo(k){const v=COV[k];if(v==='none')return'';if(v==='def')return k==='lL'?COV_TW:(typeof ADM_LOGO==='string'?ADM_LOGO:COV_PH);return v}
function covSet(k,v){COV[k]=v;covSave();covRender()}
function covIn(k,v){COV[k]=v;covSave();covRender()}
function covPal(i){COV.pal=i;covSave();covRender()}
function covUp(inp,k){const f=inp.files[0];inp.value='';if(!f)return;if(!/^image\//.test(f.type))return toast('Gunakan file gambar');
 const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{try{const s=Math.min(1,400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);logoMsg(logoCutout(c));covSet(k,c.toDataURL('image/png'))}catch(e){covSet(k,r.result)}};im.onerror=()=>toast('Gambar tidak dapat dibaca');im.src=r.result};r.readAsDataURL(f)}
function covReset(){ask('Kembalikan seluruh isian, desain &amp; warna Cover RKAS ke bawaan?',1).then(y=>{if(!y)return;COV=Object.assign({},COV_DEF);covSave();covForm();covRender();toast('Cover RKAS dikembalikan ke bawaan')})}
function covForm(){['sek','kec','thn','tag'].forEach(k=>{const e=$('cov_'+k);if(e)e.value=COV[k]})}
function covWrap(s){s=String(s||'').trim();const w=s.split(/\s+/);if(w.length<2)return[s];let b=0,bd=1e9;for(let i=1;i<w.length;i++){const d=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(d<bd){bd=d;b=i}}return[w.slice(0,b).join(' '),w.slice(b).join(' ')]}
const covFs=(s,max,mw,k)=>Math.max(14,Math.min(max,mw/(Math.max(1,String(s).length)*k)));
/* --- fragmen SVG bersama --- */
function covDefs(P){return'<defs><linearGradient id="cM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+P[3]+'"/><stop offset="1" stop-color="'+P[1]+'"/></linearGradient><linearGradient id="cG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+P[4]+'"/><stop offset=".5" stop-color="'+P[5]+'"/><stop offset="1" stop-color="'+P[6]+'"/></linearGradient><linearGradient id="cS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+P[7]+'"/><stop offset=".6" stop-color="'+P[8]+'"/><stop offset="1" stop-color="#fff"/></linearGradient><radialGradient id="cB" cx=".35" cy=".3"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#0b4aa8"/></radialGradient></defs>'}
const covImg=(u,x,y,s)=>u?'<image href="'+u+'" x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" preserveAspectRatio="xMidYMid meet"/>':'';
const covBook=(x,y,k,P)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 40Q60 20 100 50V105Q60 80 0 95Z" fill="'+P[2]+'"/><path d="M200 40Q140 20 100 50V105Q140 80 200 95Z" fill="'+P[1]+'"/><path d="M0 95Q60 80 100 105Q140 80 200 95" fill="none" stroke="url(#cG)" stroke-width="8"/><path d="M10 52Q60 36 96 60M10 68Q60 52 96 76" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/></g>';
/* --- DESAIN 1: poster meriah --- */
function covSvg1(D,P){const sek=covE(D.sek),kec=covE(D.kec),thn=covE(D.thn),tg=covWrap(D.tag),tm=Math.max.apply(null,tg.map(x=>x.length)),tf=covFs('x'.repeat(tm),34,520,.5);
 let win='';for(let r=0;r<2;r++)for(let i=0;i<14;i++){if(i>=6&&i<=8&&r==1)continue;win+='<rect x="'+(92+i*62)+'" y="'+(75+r*80)+'" width="38" height="50" fill="#16407a" stroke="#fff" stroke-width="3"/>'}
 return'<svg viewBox="0 0 1000 1535" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;font-family:Poppins,Arial,sans-serif">'+covDefs(P)+'<rect width="1000" height="1535" fill="url(#cS)"/>'
 +'<g fill="#fff" opacity=".9"><ellipse cx="850" cy="150" rx="120" ry="40"/><ellipse cx="800" cy="125" rx="70" ry="38"/><ellipse cx="60" cy="640" rx="90" ry="34"/><ellipse cx="930" cy="760" rx="100" ry="38"/><ellipse cx="760" cy="905" rx="90" ry="30"/></g>'
 +'<g fill="#2f9142"><circle cx="40" cy="90" r="70"/><circle cx="110" cy="40" r="55"/><circle cx="30" cy="190" r="50"/></g><g fill="#3fae52"><circle cx="70" cy="120" r="45"/><circle cx="130" cy="75" r="30"/></g>'
 +'<path d="M0 0H470C320 45 140 100 0 250Z" fill="url(#cM)"/><path d="M0 0H520C350 60 160 130 0 300" fill="none" stroke="url(#cG)" stroke-width="14"/>'
 +covImg(covLogo('lL'),320,60,170)+covImg(covLogo('lR'),520,60,170)
 +'<path d="M300 330C420 215 700 215 880 330" fill="none" stroke="url(#cG)" stroke-width="14" stroke-linecap="round"/>'
 +'<text x="40" y="650" font-size="330" font-weight="900" fill="url(#cM)" stroke="url(#cG)" stroke-width="9" paint-order="stroke" textLength="650" lengthAdjust="spacingAndGlyphs" font-family="Poppins,Arial Black,Arial">RKAS</text>'
 +'<g transform="translate(720 330)"><circle cx="110" cy="40" r="28" fill="'+P[2]+'"/><path d="M30 120Q95 80 105 76L125 70Q150 40 160 14Q150 70 130 110Q80 100 30 120Z" fill="'+P[2]+'"/></g>'+covBook(740,415,1.35,P)
 +'<polygon points="920,255 930,282 958,284 936,302 944,330 920,314 896,330 904,302 882,284 910,282" fill="url(#cG)"/>'
 +'<g stroke="url(#cG)" stroke-width="5"><path d="M30 712H110M50 728H110M890 712H970M890 728H950" /></g>'
 +'<rect x="120" y="680" width="810" height="90" rx="40" fill="'+P[1]+'" stroke="url(#cG)" stroke-width="6"/><text x="525" y="742" font-size="46" font-weight="700" fill="#fff" text-anchor="middle" textLength="700" lengthAdjust="spacingAndGlyphs">Rencana Kerja dan Anggaran Sekolah</text>'
 +'<path d="M215 795H830L850 835L830 880V965H215V880L195 835Z" fill="url(#cG)" stroke="'+P[1]+'" stroke-width="5"/><text x="525" y="848" font-size="38" font-weight="700" fill="'+P[9]+'" text-anchor="middle">Tahun Anggaran</text>'
 +'<path d="M245 905H365M685 905H805" stroke="'+P[1]+'" stroke-width="4"/><text x="525" y="945" font-size="100" font-weight="900" fill="'+P[9]+'" text-anchor="middle" textLength="'+Math.min(300,thn.length*75)+'" lengthAdjust="spacingAndGlyphs">'+thn+'</text>'
 +'<path d="M170 1030L205 980H845L880 1030L845 1085H205Z" fill="url(#cM)" stroke="url(#cG)" stroke-width="6"/>'
 +'<text x="525" y="1038" font-size="'+covFs(D.sek,62,620,.72)+'" font-weight="800" fill="#fff" text-anchor="middle">'+sek+'</text>'
 +'<text x="525" y="1074" font-size="'+covFs(D.kec,34,520,.55)+'" font-weight="700" fill="'+P[4]+'" text-anchor="middle">'+kec+'</text>'
 +'<g transform="translate(0 1100)"><rect y="230" width="1000" height="440" fill="#c9c9cf"/><rect x="70" y="50" width="860" height="180" fill="#f6ecd2"/><rect x="70" y="50" width="860" height="12" fill="#16407a"/>'+win+'<rect x="440" y="150" width="120" height="80" fill="#8a4b2a"/><path d="M380 130H620L600 160H400Z" fill="#c8402a"/><path d="M150 0H850L960 50H40Z" fill="#c8402a"/><rect x="557" y="-5" width="6" height="235" fill="#ddd"/><path d="M563 0H670V50H563Z" fill="#fff"/><path d="M563 0H670V25H563Z" fill="#d6222a"/><rect y="228" width="1000" height="12" fill="#3f9b4a"/></g>'
 +'<g fill="#2f9142"><circle cx="30" cy="1230" r="80"/><circle cx="970" cy="1200" r="85"/></g><g fill="#3fae52"><circle cx="70" cy="1190" r="50"/><circle cx="935" cy="1160" r="55"/></g>'
 +'<path d="M0 1500C120 1430 400 1440 560 1425C760 1405 900 1370 1000 1330V1535H0Z" fill="url(#cM)"/><path d="M180 1480C400 1430 650 1430 1000 1345" fill="none" stroke="url(#cG)" stroke-width="7"/>'
 +'<rect x="0" y="1495" width="270" height="45" fill="#2f9a5a" stroke="#fff" stroke-width="3"/><rect x="0" y="1450" width="290" height="45" fill="#c8302a" stroke="#fff" stroke-width="3"/><rect x="0" y="1405" width="250" height="45" fill="#2a63c9" stroke="#fff" stroke-width="3"/>'
 +'<rect x="40" y="1325" width="95" height="80" rx="8" fill="#2c2c34"/><path d="M55 1328 70 1250M80 1328 95 1245M105 1328 118 1255M125 1328 140 1262" stroke="#e8a21a" stroke-width="9"/><path d="M65 1328 82 1240M112 1328 126 1248" stroke="#1565d8" stroke-width="9"/>'
 +'<circle cx="320" cy="1360" r="78" fill="url(#cB)"/><path d="M275 1330Q310 1305 345 1335Q330 1372 295 1365Z M350 1380Q375 1372 380 1405Q358 1418 345 1400Z" fill="'+P[5]+'"/><path d="M235 1425Q320 1470 405 1425" fill="none" stroke="url(#cG)" stroke-width="9"/>'
 +'<g transform="rotate(10 360 1490)"><rect x="295" y="1445" width="135" height="95" rx="9" fill="#2f3340"/><rect x="305" y="1455" width="115" height="22" fill="#b9d6e8"/><g fill="#e5e7ee">'+Array.from({length:8},(_,i)=>'<rect x="'+(305+(i%4)*30)+'" y="'+(1485+Math.floor(i/4)*22)+'" width="24" height="15" rx="3"/>').join('')+'</g></g>'
 +'<text font-size="'+tf+'" font-style="italic" font-weight="700" fill="#fff" text-anchor="middle" font-family="\'Playfair Display\',Georgia,serif">'+tg.map((l,i)=>'<tspan x="725" y="'+(1465+i*(tf+9))+'">'+covE(l)+'</tspan>').join('')+'</text>'
 +'<g transform="translate(925 1460) scale(.3)">'+covBook(0,0,1,[0,P[5],P[4]])+'</g></svg>'}
/* --- DESAIN 1 (sesuai gambar referensi): gambar sampul sebagai latar + teks/badge bisa diedit --- */
function covSvgP(D,P){const k=1619/1491,Y=v=>+(v*k).toFixed(1),sek=covE(D.sek),kec=covE(D.kec),thn=covE(D.thn),tg=covWrap(D.tag),
 tf=covFs('x'.repeat(Math.max.apply(null,tg.map(x=>x.length))),36,430,.5),sf=covFs(D.sek,62,610,.72),kf=covFs(D.kec,38,500,.58),kw=String(D.kec).length*kf*.56/2+24,
 lg=(key,cx,cy)=>{const v=COV[key];if(v==='def')return'';if(v==='none')return'<circle cx="'+cx+'" cy="'+Y(cy)+'" r="120" fill="url(#cSk)" filter="url(#cFe)"/>';
  return'<circle cx="'+cx+'" cy="'+Y(cy)+'" r="108" fill="url(#cSk)" filter="url(#cFe)"/><circle cx="'+cx+'" cy="'+Y(cy)+'" r="98" fill="#fff" stroke="url(#cG)" stroke-width="6"/>'+covImg(v,cx-72,Y(cy)-72,144)};
 const mid=P[1];
 return'<svg viewBox="0 0 1055 1619" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;font-family:Poppins,Arial,sans-serif">'+covDefs(P)
 +'<defs><filter id="cFe" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="8"/></filter><radialGradient id="cSk"><stop offset=".6" stop-color="#5fb6f7"/><stop offset="1" stop-color="#5fb6f7" stop-opacity="0"/></radialGradient><linearGradient id="cBn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a3290"/><stop offset="1" stop-color="#02256a"/></linearGradient></defs>'
 +lg('lL',527,140)+lg('lR',880,122)
 /* badge Tahun Anggaran */
 +'<path d="M192 '+Y(626)+'L232 '+Y(578)+'Q248 '+Y(560)+' 275 '+Y(560)+'H780Q807 '+Y(560)+' 823 '+Y(578)+'L863 '+Y(626)+'L823 '+Y(676)+'Q807 '+Y(694)+' 780 '+Y(694)+'H275Q248 '+Y(694)+' 232 '+Y(676)+'Z" fill="url(#cG)" stroke="'+P[1]+'" stroke-width="4"/>'
 +'<path d="M222 '+Y(626)+'L248 '+Y(590)+'Q258 '+Y(576)+' 278 '+Y(576)+'H777Q797 '+Y(576)+' 807 '+Y(590)+'L833 '+Y(626)+'L807 '+Y(662)+'Q797 '+Y(678)+' 777 '+Y(678)+'H278Q258 '+Y(678)+' 248 '+Y(662)+'Z" fill="none" stroke="'+P[6]+'" stroke-width="2" opacity=".6"/>'
 +'<text x="527" y="'+Y(606)+'" font-size="37" font-weight="700" fill="'+P[9]+'" text-anchor="middle">Tahun Anggaran</text>'
 +'<path d="M262 '+Y(637)+'H370M685 '+Y(637)+'H793" stroke="'+P[1]+'" stroke-width="4"/>'
 +'<text x="527" y="'+Y(680)+'" font-size="84" font-weight="900" fill="'+P[9]+'" text-anchor="middle" textLength="'+Math.min(300,thn.length*74)+'" lengthAdjust="spacingAndGlyphs">'+thn+'</text>'
 /* badge identitas sekolah */
 +'<path d="M148 '+Y(766)+'L204 '+Y(700)+'H851L907 '+Y(766)+'L851 '+Y(834)+'H204Z" fill="url(#cM)" stroke="url(#cG)" stroke-width="7"/><path d="M168 '+Y(766)+'L214 '+Y(712)+'H841L887 '+Y(766)+'L841 '+Y(822)+'H214Z" fill="none" stroke="'+P[5]+'" stroke-width="2" opacity=".7"/>'
 +'<text x="527" y="'+Y(772)+'" font-size="'+sf+'" font-weight="800" fill="#fff" text-anchor="middle">'+sek+'</text>'
 +'<text x="527" y="'+Y(814)+'" font-size="'+kf+'" font-weight="700" fill="'+P[4]+'" text-anchor="middle">'+kec+'</text>'
 +'<path d="M'+(527-kw-110)+' '+Y(803)+'H'+(527-kw)+'M'+(527+kw)+' '+Y(803)+'H'+(527+kw+110)+'" stroke="'+P[5]+'" stroke-width="3"/>'
 /* tagline */
 +'<rect x="462" y="'+Y(1352)+'" width="490" height="'+Y(112)+'" rx="30" fill="url(#cBn)" filter="url(#cFe)"/>'
 +'<text font-size="'+tf+'" font-style="italic" font-weight="700" fill="#fff" text-anchor="middle" font-family="\'Playfair Display\',Georgia,serif">'+tg.map((l,i)=>'<tspan x="707" y="'+Y(1396+i*(tf*1.05+8))+'">'+covE(l)+'</tspan>').join('')+'</text></svg>'}
/* --- DESAIN 2: resmi institusional --- */
function covSvg2(D,P){const sek=covE(D.sek.toUpperCase()),kec=covE(D.kec),thn=covE(D.thn),tg=covWrap(D.tag),tm=Math.max.apply(null,tg.map(x=>x.length)),tf=covFs('x'.repeat(tm),34,760,.5);
 const co=[[66,66],[934,66],[66,1469],[934,1469]].map(c=>'<circle cx="'+c[0]+'" cy="'+c[1]+'" r="30" fill="url(#cG)" stroke="'+P[1]+'" stroke-width="4"/><circle cx="'+c[0]+'" cy="'+c[1]+'" r="12" fill="'+P[1]+'"/>').join('');
 const dv=y=>'<path d="M150 '+y+'H450M550 '+y+'H850" stroke="url(#cG)" stroke-width="4"/><polygon points="500,'+(y-16)+' 518,'+y+' 500,'+(y+16)+' 482,'+y+'" fill="'+P[1]+'"/>';
 return'<svg viewBox="0 0 1000 1535" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;font-family:Poppins,Arial,sans-serif">'+covDefs(P)+'<rect width="1000" height="1535" fill="#fffdf8"/>'
 +'<g fill="none" stroke="'+P[1]+'" opacity=".06" stroke-width="10"><circle cx="500" cy="900" r="420"/><circle cx="500" cy="900" r="330"/><circle cx="500" cy="900" r="240"/></g>'
 +'<rect x="30" y="30" width="940" height="1475" fill="none" stroke="url(#cM)" stroke-width="16"/><rect x="54" y="54" width="892" height="1427" fill="none" stroke="url(#cG)" stroke-width="5"/><rect x="70" y="70" width="860" height="1395" fill="none" stroke="'+P[1]+'" stroke-width="1.5"/>'+co
 +covImg(covLogo('lL'),230,130,210)+covImg(covLogo('lR'),560,130,210)+dv(400)
 +'<text x="500" y="490" font-size="58" font-weight="800" fill="'+P[1]+'" text-anchor="middle">RENCANA KERJA</text><text x="500" y="560" font-size="58" font-weight="800" fill="'+P[1]+'" text-anchor="middle">DAN ANGGARAN SEKOLAH</text>'
 +'<text x="500" y="650" font-size="86" font-weight="900" fill="url(#cG)" stroke="'+P[6]+'" stroke-width="1.5" text-anchor="middle" letter-spacing="8">(RKAS)</text>'+dv(700)
 +'<rect x="300" y="745" width="400" height="190" rx="26" fill="url(#cM)" stroke="url(#cG)" stroke-width="6"/><text x="500" y="800" font-size="30" font-weight="600" fill="#fff" text-anchor="middle" letter-spacing="4">TAHUN ANGGARAN</text><text x="500" y="900" font-size="104" font-weight="900" fill="url(#cG)" text-anchor="middle" textLength="'+Math.min(320,thn.length*80)+'" lengthAdjust="spacingAndGlyphs">'+thn+'</text>'
 +'<circle cx="500" cy="1070" r="105" fill="none" stroke="url(#cG)" stroke-width="6"/><circle cx="500" cy="1070" r="92" fill="'+P[1]+'"/>'+covBook(430,1025,.7,[0,P[5],P[4]])+'<circle cx="500" cy="1012" r="14" fill="url(#cG)"/>'
 +'<text x="500" y="1255" font-size="'+covFs(D.sek,64,780,.72)+'" font-weight="800" fill="'+P[1]+'" text-anchor="middle">'+sek+'</text>'
 +'<text x="500" y="1315" font-size="'+covFs(D.kec,42,640,.55)+'" font-weight="700" fill="'+P[6]+'" text-anchor="middle" letter-spacing="2">'+kec+'</text>'+dv(1355)
 +'<rect x="100" y="1385" width="800" height="55" rx="10" fill="'+P[1]+'"/><rect x="100" y="1385" width="800" height="55" rx="10" fill="none" stroke="url(#cG)" stroke-width="3"/>'
 +'<text font-size="'+Math.min(tf,22)+'" font-style="italic" fill="#fff" text-anchor="middle" font-family="\'Playfair Display\',Georgia,serif">'+'<tspan x="500" y="1419">'+covE(tg.join(' '))+'</tspan></text></svg>'}
function covRender(){const sh=$('cov_sh');if(!sh)return;const P=COV_PAL[COV.pal]||COV_PAL[0];const ph=COV.dz!=2&&typeof COV_IMG==='string';sh.style.backgroundImage=ph?'url('+COV_IMG+')':'none';sh.style.backgroundSize='100% 100%';sh.innerHTML=(COV.dz==2?covSvg2:ph?covSvgP:covSvg1)(COV,P);
 $('cov_d1').classList.toggle('on',COV.dz!=2);$('cov_d2').classList.toggle('on',COV.dz==2);
 document.querySelectorAll('#cov_pl button').forEach((b,i)=>b.classList.toggle('on',i===+COV.pal))}
function covOpen(){const pl=$('cov_pl');if(!pl.firstChild)pl.innerHTML=COV_PAL.map((p,i)=>'<button onclick="covPal('+i+')"><i><b style="background:'+p[1]+'"></b><b style="background:'+p[3]+'"></b><b style="background:'+p[5]+'"></b><b style="background:'+p[7]+'"></b></i>'+(i+1)+'. '+covE(p[0])+'</button>').join('');covForm();covRender()}
function covPrint(){covRender();const t0=document.title;document.title='Cover_RKAS_'+String(COV.sek||'Sekolah').replace(/[^\w]+/g,'_')+'_'+(COV.thn||'');
 const done=()=>{removeEventListener('afterprint',done);document.title=t0};addEventListener('afterprint',done);setTimeout(()=>window.print(),150)}
VT.cov=['📘','Cetak Cover RKAS','Cover RKAS 2 desain, 5 kombinasi warna, cetak F4 (215 × 330 mm)'];
(function(){const g=window.go;window.go=function(v){
 if(v==='cov'){view='cov';scrollTo(0,0);$('pg').textContent='@page{size:215mm 330mm;margin:0}';
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview','admview');document.body.classList.add('covview');
  document.querySelectorAll('.nav[data-v]').forEach(n=>n.classList.toggle('on',n.dataset.v==='cov'));
  ['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b','v-adm'].forEach(i=>$(i).classList.add('hide'));
  const w=$('v-cov');w.classList.remove('hide');w.classList.remove('fade');void w.offsetWidth;w.classList.add('fade');
  covOpen();uiSave();return}
 $('v-cov').classList.add('hide');document.body.classList.remove('covview');return g.apply(this,arguments)}})();


uiRestore();

/* ===== PANDUAN PER MENU (📖) — blok lipat di bawah judul tiap menu; tidak mengubah isi menu lain ===== */
const PG_G={
bku:{t:'Cek Pengerjaan BKU',intro:'Dipakai untuk memastikan saldo BKU sama dengan saldo rekening koran, bulan demi bulan, sebelum laporan dibuat.',s:[
['Langkah kerja',['Pilih <b>📅 Periode Laporan</b> (bulan yang sedang dicek).','Isi <b>🔑 NPSN</b> (klik 👁 untuk melihat/menyembunyikan angkanya); <b>🏫 Nama Lembaga</b> terisi otomatis dari NPSN.','Isi <b>🕘 SiLPA Tahun sebelumnya</b> (sisa dana tahun lalu) sesuai BKU.','Isi <b>🏦 Saldo Awal Rek. Koran</b> dan <b>👛 Saldo Akhir Rekening</b> dari rekening koran bank bulan itu.','Isi <b>📖 Saldo BKU</b> (saldo akhir menurut Buku Kas Umum bulan itu).','Lihat <b>Hasil Verifikasi Selisih</b>: bila selisih 0 berarti OK, bila tidak berarti periksa transaksi (bunga, adm bank, pajak yang belum dibukukan, atau transaksi yang belum dicatat).','Klik <b>💾 SIMPAN DATA MONITORING</b> agar status bulan tersebut tercatat di tabel.']],
['Tombol lain',['Tabel/dashboard <b>📈 Dashboard Pendampingan Sinkronisasi BKU</b> menampilkan status OK/CEK tiap bulan. Klik label <b>OK/CEK</b> pada tabel untuk menghapus status bulan tersebut.','<b>🖨 Cetak Rekap</b> mencetak rekap monitoring.','<b>HAPUS SEMUA DATA BKU</b> menghapus seluruh data monitoring di perangkat ini (minta konfirmasi; buat Backup Data dulu bila ragu).']]]},
rkas:{t:'Import RKAS Triwulan',intro:'RKAS adalah sumber <b>anggaran/pagu</b> untuk Realisasi, Cetak SI, dan Cetak Adm. BOSP. Impor dulu RKAS sekolah yang sedang dikerjakan.',s:[
['Langkah kerja',['Klik <b>⬆ Import File PDF</b> lalu pilih PDF <i>Kertas Kerja RKAS per Triwulan</i> dari ARKAS (harus PDF asli, bukan hasil scan). Tunggu sampai tabel muncul.','Pilih <b>TRIWULAN</b> 1–4 atau semua.','Atur <b>TAMPILKAN</b>: <i>Hanya yang bernilai &gt; 0</i> atau <i>Semua uraian</i>; gunakan <b>CARI URAIAN / KODE</b> untuk menyaring.','Centang uraian belanja/kegiatan yang dipakai (centang pada baris induk akan mencentang semua isinya). <b>☑ Pilih Semua</b> dan <b>☐ Kosongkan</b> mempercepat.','Pilih <b>ORIENTASI EXCEL</b> (Landscape/Portrait F4), lalu <b>📗 Export Excel (F4)</b> (harga, jumlah, subtotal, total sudah berumus) atau <b>🖨 CETAK</b>.']],
['Penting',['Satu RKAS tersimpan di browser dalam satu waktu. Saat pindah sekolah (mis. dari SD ke TK), impor ulang RKAS sekolah baru. RKAS milik sekolah lain tidak dipakai pada kolom Jumlah Anggaran Realisasi.','<b>🗑 Hapus Data</b> menghapus RKAS yang sudah diimpor.','Setiap tahun anggaran, impor RKAS tahun baru; sebelumnya buat <b>Backup Data</b> agar RKAS tahun lalu tidak hilang.']]]},
sp3b:{t:'Persiapan SP3B',intro:'Urutan kerja: (1) impor BKU tahunan, (2) pilih kode rekening belanja per bulan di Rekap, (3) cek dan cetak SP3B, SPTJM, Realisasi, dan Buku Kas. Keempat dokumen memakai satu sumber angka yang sama.',s:[
['1. 📋 Rincian Transaksi',['Klik <b>⬆ Import File PDF</b> (BKU Tahunan dari ARKAS). Bisa lebih dari satu file.','Gunakan filter <b>Tanggal</b> (tahun › bulan › tanggal, bisa centang beberapa tanggal), <b>Bulan</b>, <b>Kode Kegiatan</b>, <b>No. Bukti</b>, <b>Cari Uraian / Kode</b>; <b>Baris Nominal 0</b> dan <b>Baris Pajak (Siplah)</b> dapat ditampilkan/disembunyikan.','Centang kode rekening untuk melihat jumlah penerimaan &amp; pengeluarannya. <b>↺ Reset Filter</b> mengembalikan semua filter.','<b>📗 Export Excel</b>, <b>📄 SAVE PDF</b>, <b>🖨 CETAK</b> untuk keluaran; <b>🗑 Hapus Data</b> menghapus BKU yang diimpor.']],
['2. 🧾 Rekap Belanja (Triwulan)',['Pilih tahun dan bulan, lalu <b>centang kode rekening belanja</b> yang dipakai: 5.1.02 (Barang &amp; Jasa), 5.2.02 (Modal KIB-B Peralatan dan Mesin), 5.2.05 (Modal KIB-E Aset Tetap Lainnya).','Ulangi untuk setiap bulan dalam triwulan. Bila ada selisih antara belanja BKU dan yang dicentang, akan muncul peringatan di Sumber Angka Otomatis.','Pemilihan ini menentukan angka belanja di SP3B, SPTJM, Realisasi, dan Buku Kas.']],
['3. 📄 SP3B · 📝 SPTJM · 📊 Realisasi · 📒 Buku_Kas',['Pilih <b>Triwulan</b> (otomatis = triwulan terakhir yang ada belanjanya) dan periksa panel <b>Sumber Angka Otomatis</b>: saldo awal, pendapatan, belanja, saldo akhir, dan pesan peringatan.','Panel <b>Penerimaan dana pada triwulan ini</b>: hanya dana BOSP/BOP yang dihitung sebagai pendapatan. Baris lain (tarik tunai, pemindahbukuan, pengembalian) tampil "Tidak dihitung". Bila ada dana BOSP yang tidak terdeteksi, <b>centang kolom Hitung</b> pada barisnya.','Pastikan pesan hijau "Saldo akhir hitungan sama dengan saldo BKU" muncul. Bila merah, ikuti petunjuk di pesan.','Panel <b>Identitas &amp; Penandatangan</b>: lengkapi nama sekolah, kepala sekolah, bendahara, tanggal, nomor surat. Kosong = otomatis dari BKU/Cetak Adm. BOSP.','<b>Realisasi</b>: kolom Jumlah Anggaran diambil dari RKAS sekolah yang sama. Bila kosong, impor RKAS di menu Import RKAS Triwulan, atau ketik anggarannya pada kotak isian di atas dokumen.','Gunakan tombol cetak/Save PDF pada dokumen; <b>Reset</b> pada panel menghapus isian &amp; koreksi dokumen (BKU, Rekap, dan RKAS tidak terhapus).']],
['4. 🏫 Kop Surat Sekolah (Negeri / Swasta)',['Buka panel <b>🏫 Kop Surat Sekolah</b>. Pilih <b>JENIS SEKOLAH</b>: <b>Negeri</b> (kop disusun otomatis dari isian) atau <b>Swasta</b> (unggah gambar kop jadi).','Sekolah <b>Negeri</b> mengisi enam baris: <b>Instansi</b> (baris 1, mis. PEMERINTAH KABUPATEN BEKASI), <b>Dinas Pendidikan</b> (baris 2), <b>Nama Sekolah</b> (baris 3), <b>Kecamatan</b> (baris 4), <b>Alamat &amp; Kontak</b> (baris 5), dan <b>Email</b> (baris 6). Baris yang dikosongkan tidak dicetak. Logo kiri kop: unggah sendiri, logo Kab. Bekasi, atau tanpa logo.','Sekolah <b>Swasta</b> mengunggah <b>gambar kop</b> (PNG/JPG lebar penuh) yang sudah jadi.','Kop dipakai pada <b>SPTJM, Realisasi, dan Buku Kas</b>. Lembar <b>SP3B</b> memakai format baku Pemerintah Kabupaten, jadi tidak berubah. Data kop sama dengan menu <b>Cetak Adm. BOSP</b>, cukup diisi sekali.']],
['5. ⚙ Dasar SP3B, SiLPA &amp; Koreksi Manual',['<b>DASAR SP3B</b>: <b>Per triwulan</b> (bawaan, format Dinas) = saldo awal adalah saldo akhir triwulan sebelumnya, pendapatan dan belanja hanya triwulan terpilih. <b>Kumulatif</b> = saldo awal adalah saldo tahun lalu, pendapatan dan belanja dihitung dari 1 Januari sampai akhir triwulan terpilih. Saldo akhir keduanya sama.','<b>SILPA KUNCIAN (RP)</b>: isi bila ada sisa dana tahun lalu yang dikunci di luar baris \"Saldo …\" pada BKU. Angkanya ditambahkan ke saldo awal.','Panel <b>🔢 Angka Anggaran &amp; Koreksi Manual</b>: kosong = otomatis. Isi hanya bila angka otomatis perlu dikoreksi; koreksi berlaku di semua triwulan sampai dihapus (tombol <b>Hapus koreksi</b>).','Baris <b>bunga bank, administrasi bank, dan pajak/Siplah</b> tidak ikut SP3B dan ditampilkan di bagian \"Dikecualikan\" agar mudah diperiksa.']],
['6. 📅 Mengelola Triwulan 1–4 &amp; Pergantian Tahun',['Tiap triwulan: impor BKU terbaru, centang kode rekening belanja bulan-bulan triwulan itu di <b>Rekap Belanja</b>, pilih triwulan di menu dokumen, pastikan pesan hijau \"saldo akhir sama dengan saldo BKU\", lalu cetak.','Tahun baru: <b>Backup Data</b> dulu, impor BKU tahun baru (harus memuat baris \"Saldo … Desember\" tahun lalu), centang ulang kode rekening di Rekap, dan impor RKAS tahun baru. Satu BKU dan satu RKAS tersimpan dalam satu waktu.','Setelah mengubah sesuatu, klik <b>Backup Data › ✅ Uji Akurasi</b> untuk memastikan rumus SP3B tetap benar pada data contoh TK dan SD.']]]},
si:{t:'Cetak SI (Standing Instruction)',intro:'SI Non Tunai, SI Tunai, dan SI Pajak disusun otomatis dari RKAS triwulan yang sudah diimpor.',s:[
['Langkah kerja',['Pastikan RKAS sudah diimpor di menu Import RKAS Triwulan.','Pilih <b>TRIWULAN</b> dan <b>TAMPILKAN / CETAK</b> (Semua, SI Non Tunai, SI Tunai, SI Pajak).','Buka panel <b>🏫 Data Sekolah, Kop, Pejabat &amp; Rekening</b>: isi kop (jenis sekolah Negeri/Swasta, baris kop, logo, atau unggah gambar kop jadi), kepala sekolah &amp; bendahara (NIP angka saja), rekening, tujuan surat, kota, tanggal, nomor, tarif pajak (PPN, PPh 21/22/23) dan batas pemungutan. Klik <b>💾 Simpan</b>.','Panel <b>⚙ Klasifikasi Belanja RKAS</b>: tentukan tiap belanja Tunai / Non Tunai / Pajak, lalu <b>✔ Terapkan ke SI</b>.','Panel <b>🗂 Pengelompokan per Kode Rekening</b>: satu kode = satu baris; <b>＋ Tambah Kode</b> untuk kode baru, <b>👥 Ambil Rekening Guru</b> untuk mengisi dari data guru.','Panel <b>✏ Edit Data SI</b>: koreksi nama barang, atas nama rekening, bank, nomor rekening, nominal &amp; terbilang.','<b>↻ Susun Ulang dari RKAS</b> menyusun ulang SI dari RKAS (isian edit manual dapat tertimpa).','Keluaran: <b>📗 Export Excel</b>, <b>📄 SAVE PDF</b> (pilih jenis SI), <b>🖨 CETAK</b> (F4).']]]},
spj:{t:'SPJ Tanda Terima Honor',intro:'Menyusun tanda terima honorarium per penerima dan menghitung total serta pajaknya.',s:[
['Langkah kerja',['Isi data lembaga: ketik <b>NPSN</b> (8 digit; 👁 untuk melihat) lalu <b>Muat Lembaga</b>, atau pakai <b>⬆ Upload Excel</b> (siapkan lewat <b>⬇ Template Excel</b>), atau isi <b>Nama Sekolah (manual)</b>.','Isi <b>Kepala Sekolah</b>, <b>Bendahara</b>, <b>Triwulan</b>, <b>Tahun</b>, <b>Bulan</b>, <b>Kota</b>, <b>Pajak %</b>, dan <b>Jml Bulan</b>.','Pilih jenis honor (Transport, Jam Tatap Muka, Uang Koreksi Soal, Tunjangan, Kasbonan) pada <b>Tambah Penerima</b> lalu klik <b>＋</b>.','Tambah pegawai lewat <b>＋ Tambah Data Pegawai</b> (nama, jabatan, honor, bank, rekening) atau dari Excel.','<b>✔ Cek Data</b> memeriksa kelengkapan (nama, honor, bank, rekening); perbaiki yang ditandai.','<b>🖨 CETAK</b> untuk mencetak tanda terima (A4). <b>🗑 Hapus Lembaga</b> menghapus data lembaga di perangkat ini.']]]},
absen:{t:'Absen Kehadiran Honor',intro:'Daftar hadir bulanan; rekap dan persentase terhitung otomatis.',s:[
['Langkah kerja',['Isi data lembaga dan periode seperti di menu SPJ (NPSN/Upload Excel, Bulan, Tahun, Kepala Sekolah, Bendahara).','Pastikan data pegawai ada (<b>＋ Tambah Data Pegawai</b> atau Upload Excel).','Klik sel tanggal untuk mengisi kehadiran; rekap &amp; persentase menghitung sendiri.','<b>✓ Isi Hadir Otomatis</b> mengisi kehadiran sekaligus; koreksi sel yang berbeda secara manual.','<b>✔ Cek Data</b> untuk memeriksa kelengkapan, lalu <b>🖨 CETAK</b> (A4 landscape).']]]},
kw:{t:'Kwitansi Pembayaran Honor',intro:'Kwitansi per penerima lengkap dengan terbilang, nomor, dan materai otomatis.',s:[
['Langkah kerja',['Isi data lembaga dan periode (NPSN/Upload Excel, Bulan, Tahun, Kota, Kepala Sekolah, Bendahara).','Pastikan data pegawai dan honor sudah terisi; klik <b>✔ Cek Data</b>.','Terbilang dan nomor kwitansi tersusun otomatis; materai muncul sesuai nominal.','<b>🖨 CETAK</b> (A4 portrait).']]]},
lain:{t:'Honorarium Kegiatan',intro:'Honorarium guru &amp; staff berdasarkan JTM, kehadiran, tunjangan, dan koreksi soal, dalam format Excel F4 berumus.',s:[
['Langkah kerja',['Isi <b>Tahun Ajaran</b> dan data lembaga; gunakan <b>Filter Bulan (dari – sampai)</b> lalu <b>🔎 Filter Periode</b> (<b>✕</b> untuk menghapus filter).','<b>⚙ Pengaturan Tarif</b>: isi tarif per JTM/bulan dan tarif per kehadiran, tempat &amp; tanggal tanda tangan, nama terang bendahara.','<b>＋ Tambah Data Honor</b>: isi nama guru/staff, mapel/jabatan, bulan dari–sampai, JTM, jumlah hadir, tunjangan/bulan, dan koreksi soal. Centang "mengajar lebih dari 1 mapel" bila perlu sub-baris. Klik <b>Simpan</b> atau <b>Simpan &amp; Tambah Lagi</b>.','Periksa tabel, lalu <b>📗 Export Excel (.xlsx)</b> atau <b>🖨 Cetak / Export PDF</b> (F4).']]]},
cov:{t:'Cetak Cover RKAS',intro:'Cover RKAS siap cetak F4 dengan pratinjau langsung.',s:[
['Langkah kerja',['Pilih <b>Desain 1 (Poster Meriah)</b> atau <b>Desain 2 (Resmi Institusional)</b> dan <b>Kombinasi Warna</b>.','Isi <b>Identitas Cover</b>: nama sekolah, kecamatan, tahun anggaran, tagline.','Logo kiri/kanan: <b>⬆ Unggah</b> gambar sendiri, <b>↺ Bawaan</b> kembali ke logo bawaan, <b>✖ Kosong</b> menghapus logo.','<b>🧹 Reset Default</b> mengembalikan semua isian; <b>🖨 Cetak Cover (F4)</b> mencetak.']]]},
adm:{t:'Cetak Adm. BOSP',intro:'SK Tim Manajemen BOS, SK Bendahara, SPTJM RKAS, dan Surat Permohonan Pengesahan. Isi data sekali, semua dokumen memakainya.',s:[
['Langkah kerja',['Pilih dokumen di <b>PILIH DOKUMEN</b>: SK Tim, SK Bendahara, SPTJM RKAS, atau Surat Permohonan Pengesahan.','Isi panel <b>Kop Surat</b> (edit manual + logo kabupaten, atau unggah gambar kop jadi). Data kop yang sama juga bisa diisi dari menu <b>Persiapan SP3B</b> (panel Kop Surat Sekolah, pilihan Negeri/Swasta).','Isi <b>Identitas Sekolah, Nomor &amp; Penetapan</b>, <b>Kepala Sekolah &amp; Bendahara</b>, <b>Susunan Keanggotaan Tim BOSP</b> (khusus SK Tim), serta <b>Data SPTJM RKAS &amp; Surat</b> (jenis RKAS Reguler/Perubahan, nomor, tanggal, penandatangan). Pagu &amp; rincian anggaran terisi otomatis dari RKAS.','Tombol bantu: <b>↻ Ambil dari Cetak SI</b>, <b>↻ Ambil dari RKAS</b>, <b>↻ Dari Data Lembaga</b>, <b>🧹 Kosongkan</b>.','Cetak: <b>🖨 CETAK SK Tim</b> / tombol cetak dokumen terpilih, atau <b>🖨 Cetak Keduanya</b> (SPTJM + Surat) — kertas F4.']]]}};
const PG_WK={spj:1,absen:1,kw:1,lain:1};
function pgHtml(k){const g=PG_G[k];if(!g)return'';return'<summary>📖 Panduan: '+g.t+'</summary><div class="pg-b"><p>'+g.intro+'</p>'+g.s.map(x=>'<h5>'+x[0]+'</h5><ol>'+x[1].map(i=>'<li>'+i+'</li>').join('')+'</ol>').join('')+'<p class="pg-t">💾 Simpan cadangan berkala lewat menu <b>Backup Data</b> di sidebar. Panduan umum ada di menu <b>Bantuan</b>.</p></div>'}
function pgEnsure(id,key){const sec=document.getElementById(id);if(!sec)return;let d=sec.querySelector(':scope>details.pg-guide');if(!d){d=document.createElement('details');d.className='pg-guide';const vt=sec.querySelector(':scope>.vt');vt?vt.insertAdjacentElement('afterend',d):sec.prepend(d)}
 if(d.dataset.k!==key){d.dataset.k=key;d.innerHTML=pgHtml(key);d.open=false}}
function pgInit(){['bku','sp3b','rkas','si','cov','adm'].forEach(k=>pgEnsure('v-'+k,k))}
pgInit();
(function(){const g0=go;go=function(v){const r=g0.apply(this,arguments);try{if(PG_WK[v])pgEnsure('v-work',v)}catch(e){}return r}})();

/* ===== [BARU] KALDIK OTOMATIS & KALKULATOR BOSP ===== */
(function(){
const P2=n=>String(n).padStart(2,'0'),ky=d=>d.getFullYear()+'-'+P2(d.getMonth()+1)+'-'+P2(d.getDate()),pd=s=>{const a=s.split('-').map(Number);return new Date(a[0],a[1]-1,a[2])},ad=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monA=(y,m,d)=>{const x=new Date(y,m,d);while(x.getDay()!==1)x.setDate(x.getDate()+1);return x};
const fd=s=>{const d=pd(s);return d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear()};
const R=n=>'Rp '+rp(Math.round(n)),num=v=>+String(v||'').replace(/\D/g,'')||0,lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const PR={lib:4,cb:3,ls:2,kg:1},TN={lib:'Libur Nasional',cb:'Cuti Bersama',ls:'Libur Sekolah',kg:'Kegiatan Non-Efektif'};
/* Libur resmi (SKB 3 Menteri). Jul 2026–Des 2027 tercakup; di luar itu hanya tanggal tetap → tambah manual */
const HD={2026:[['08-17','lib','Proklamasi Kemerdekaan RI'],['08-25','lib','Maulid Nabi Muhammad SAW'],['12-24','cb','Cuti Bersama Natal'],['12-25','lib','Kelahiran Yesus Kristus']],
2027:[['01-01','lib','Tahun Baru 2027 Masehi'],['01-05','lib','Isra Mi\u2019raj Nabi Muhammad SAW'],['02-05','cb','Cuti Bersama Tahun Baru Imlek'],['02-06','lib','Tahun Baru Imlek 2578'],['03-08','lib','Hari Suci Nyepi'],['03-09','cb','Cuti Bersama Idul Fitri'],['03-10','lib','Idul Fitri 1448 H'],['03-11','lib','Idul Fitri 1448 H'],['03-12','cb','Cuti Bersama Idul Fitri'],['03-15','cb','Cuti Bersama Idul Fitri'],['03-25','cb','Cuti Bersama Wafat Yesus Kristus'],['03-26','lib','Wafat Yesus Kristus'],['03-28','lib','Paskah'],['05-01','lib','Hari Buruh Internasional'],['05-06','lib','Kenaikan Yesus Kristus'],['05-17','lib','Idul Adha 1448 H'],['05-18','cb','Cuti Bersama Idul Adha'],['05-19','cb','Cuti Bersama Waisak'],['05-20','lib','Hari Raya Waisak 2571'],['06-01','lib','Hari Lahir Pancasila'],['06-06','lib','Tahun Baru Islam 1449 H'],['08-15','lib','Maulid Nabi Muhammad SAW'],['08-17','lib','Proklamasi Kemerdekaan RI'],['12-24','cb','Cuti Bersama Natal'],['12-25','lib','Kelahiran Yesus Kristus'],['12-26','lib','Isra Mi\u2019raj Nabi Muhammad SAW']]};
const FIX=[['01-01','lib','Tahun Baru Masehi'],['05-01','lib','Hari Buruh Internasional'],['06-01','lib','Hari Lahir Pancasila'],['08-17','lib','Proklamasi Kemerdekaan RI'],['12-25','lib','Kelahiran Yesus Kristus']];
let KD=Object.assign({ta:2026,jj:'SD',hr:5,prov:'',kab:'',sek:'',kep:'',nip:'',kota:'',s:'',s2:'',e:'',ev:[]},lsGet('bosp_kaldik_v1')||{});
const kdSave=()=>lsSet('bosp_kaldik_v1',KD);
function gen(){const y=+KD.ta,S=monA(y,6,11),E=ad(monA(y+1,6,11),-1),L1=monA(y,11,20),L1e=ad(L1,13),S2=ad(L1e,1),L2=monA(y+1,5,28),ev=[];
 const A=(s,e,t,n)=>ev.push({s:ky(s),e:ky(e),t:t,n:n});
 [y,y+1].forEach(yy=>(HD[yy]||FIX).forEach(h=>{const d=new Date(yy+'-'+h[0]+'T00:00:00');if(d>=S&&d<=E)A(d,d,h[1],h[2])}));
 A(S,ad(S,4),'kg','MPLS (Masa Pengenalan Lingkungan Sekolah)');A(ad(S,63),ad(S,67),'kg','Penilaian Tengah Semester Ganjil');
 const P1=monA(y,11,7);A(P1,ad(P1,4),'kg','Penilaian Akhir Semester Ganjil');A(ad(L1,-7),ad(L1,-4),'kg','Remedial & Class Meeting Semester Ganjil');A(ad(L1,-3),ad(L1,-3),'kg','Pembagian Rapor Semester Ganjil');
 A(L1,L1e,'ls','Libur Semester Ganjil');A(ad(S2,56),ad(S2,60),'kg','Penilaian Tengah Semester Genap');
 const K={SD:'VI',SMP:'IX',SMA:'XII'}[KD.jj];if(K){const u=monA(y+1,3,5);A(u,ad(u,11),'kg','Asesmen Akhir Jenjang Kelas '+K)}
 const P=monA(y+1,5,7);A(P,ad(P,4),'kg','Penilaian Akhir Semester Genap');A(ad(L2,-7),ad(L2,-4),'kg','Remedial & Class Meeting Semester Genap');A(ad(L2,-3),ad(L2,-3),'kg','Pembagian Rapor & Kenaikan Kelas');A(L2,E,'ls','Libur Kenaikan Kelas');
 KD.s=ky(S);KD.s2=ky(S2);KD.e=ky(E);KD.ev=ev}
function dmap(){const m={};KD.ev.forEach(e=>{if(!e.s)return;const a=pd(e.s),b=pd(e.e||e.s);let c=0;for(let d=a;d<=b&&c<400;d=ad(d,1),c++){const k=ky(d);if(!m[k]||PR[m[k].t]<PR[e.t])m[k]={t:e.t,n:e.n}}});return m}
function calc(){const S=pd(KD.s),E=pd(KD.e),S2=pd(KD.s2),dm=dmap(),y=S.getFullYear(),M=[],T=[0,1].map(()=>({kal:0,wk:0,hl:0,ls:0,kg:0,ef:0}));for(let i=0;i<13;i++)M.push({kal:0,wk:0,hl:0,ls:0,kg:0,ef:0});
 const mx=KD.hr==6?6:5;for(let d=S,c=0;d<=E&&c<500;d=ad(d,1),c++){const i=Math.min(12,Math.max(0,(d.getFullYear()-y)*12+d.getMonth()-6)),r=M[i],t=T[d<S2?0:1];r.kal++;t.kal++;const w=d.getDay();if(w<1||w>mx){r.wk++;t.wk++;continue}
  const x=dm[ky(d)],k=!x?'ef':(x.t==='lib'||x.t==='cb')?'hl':x.t;r[k]++;t[k]++}
 return{M:M,T:T,dm:dm,S:S,E:E}}
function warn(){const S=pd(KD.s),E=pd(KD.e);return(S<new Date(2026,6,1)||E>new Date(2027,11,31))?'⚠ Data libur resmi (SKB 3 Menteri) yang tersedia mencakup Juli 2026 – Desember 2027. Di luar rentang itu hanya tanggal tetap yang terisi — lengkapi libur keagamaan lewat panel “Daftar Libur & Kegiatan”.':''}
function mon(y,m,dm,S,E){let h='<div class="kd-m"><h5>'+BLN[m].toUpperCase()+' '+y+'</h5><table><tr>'+['Mg','Sn','Sl','Rb','Km','Jm','Sb'].map(x=>'<th>'+x+'</th>').join('')+'</tr><tr>',f=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
 for(let i=0;i<f;i++)h+='<td></td>';for(let d=1;d<=n;d++){const D=new Date(y,m,d),w=D.getDay(),x=dm[ky(D)];let c=D<S||D>E?'o':x?x.t:w===0?'su':(w===6&&KD.hr==5)?'sa':'';if(!(D<S||D>E)&&!x&&w===0)c='su';
  if((f+d-1)%7===0&&d>1)h+='</tr><tr>';h+='<td class="'+c+'"'+(x?' title="'+esc(x.n)+'"':'')+'>'+d+'</td>'}
 return h+'</tr></table></div>'}
function render(){const c=calc(),y=c.S.getFullYear(),M=c.M,names=[];let h='<div class="kd-pg"><div class="kd-hd"><b>'+esc((KD.sek||'NAMA SEKOLAH').toUpperCase())+'</b>'+((KD.kab||KD.prov)?'<div style="font-size:10pt">'+esc([KD.kab,KD.prov].filter(Boolean).join(', '))+'</div>':'')+'</div><div class="kd-t">KALENDER PENDIDIKAN<br>TAHUN PELAJARAN '+y+'/'+(y+1)+'</div><div class="kd-g">';
 for(let i=0;i<12;i++){const m=(6+i)%12;h+=mon(y+(6+i>=12?1:0),m,c.dm,c.S,c.E);names.push(m)}
 h+='</div><div class="kd-lg"><span><i style="background:#e53935"></i>Libur Nasional</span><span><i style="background:#fb8c00"></i>Cuti Bersama</span><span><i style="background:#e1bee7"></i>Libur Semester/Kenaikan Kelas</span><span><i style="background:#b2dfdb"></i>Kegiatan Non-Efektif (ujian, rapor, dll.)</span><span><i style="background:#eceff4"></i>Sabtu/Minggu</span><span><i style="background:#fff"></i>Hari Efektif Belajar</span></div><div class="kd-2"><div>';
 const row=(n,r,j)=>'<tr'+(j?' class="j"':'')+'><td'+(j?'':' class="l"')+'>'+n+'</td>'+[r.kal,r.wk,r.hl,r.ls,r.kg,r.ef].map(v=>'<td class="c">'+v+'</td>').join('')+'<td class="c">'+(r.ef/(KD.hr==6?6:5)).toFixed(1)+'</td></tr>';
 h+='<table class="kd-tb"><tr><th>Bulan</th><th>Hari Kalender</th><th>Sabtu/ Minggu</th><th>Libur Nas. &amp; CB</th><th>Libur Sekolah</th><th>Kegiatan Non-Efektif</th><th>Hari Efektif</th><th>Minggu Efektif</th></tr>';
 M.forEach((r,i)=>{if(i===12&&!r.kal)return;h+=row(i===12?'Juli (lanjutan)':BLN[(6+i)%12]+' '+(y+(6+i>=12?1:0)),r)});
 const tot={};['kal','wk','hl','ls','kg','ef'].forEach(k=>tot[k]=c.T[0][k]+c.T[1][k]);
 h+=row('Jumlah Semester Ganjil',c.T[0],1)+row('Jumlah Semester Genap',c.T[1],1)+row('JUMLAH SETAHUN',tot,1)+'</table></div><div><table class="kd-tb" style="margin-top:0"><tr><th style="width:36%">Tanggal</th><th>Keterangan</th></tr>';
 KD.ev.slice().sort((a,b)=>a.s<b.s?-1:1).forEach(e=>{h+='<tr><td class="c">'+fd(e.s)+(e.e&&e.e!==e.s?' – '+fd(e.e):'')+'</td><td>'+esc(e.n)+' <i style="color:#666">('+TN[e.t]+')</i></td></tr>'});
 h+='</table></div></div><div class="kd-sg">'+esc(KD.kota||'..........')+', ........................ '+(y)+'<br>Kepala Sekolah<div></div><b><u>'+esc(KD.kep||'.............................')+'</u></b><br>'+(KD.nip?'NIP. '+esc(KD.nip):'')+'</div></div>';
 $('kd_doc').innerHTML=h;$('kd_wn').textContent=warn();rg();
 $('kd_st').innerHTML=[['Hari Efektif Setahun',tot.ef+' hari'],['Minggu Efektif',(tot.ef/(KD.hr==6?6:5)).toFixed(1)+' minggu'],['Efektif Smt Ganjil',c.T[0].ef+' hari'],['Efektif Smt Genap',c.T[1].ef+' hari'],['Libur Nas. + CB',tot.hl+' hari'],['Kegiatan Non-Efektif',tot.kg+' hari']].map(x=>'<div class="st"><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('');
 let t='<tr><th>Mulai</th><th>Sampai</th><th>Jenis</th><th>Keterangan</th><th></th></tr>';KD.ev.forEach((e,i)=>{t+='<tr><td><input type="date" value="'+e.s+'" onchange="kdUp('+i+',\'s\',this.value)"></td><td><input type="date" value="'+(e.e||e.s)+'" onchange="kdUp('+i+',\'e\',this.value)"></td><td><select onchange="kdUp('+i+',\'t\',this.value)">'+Object.keys(TN).map(k=>'<option value="'+k+'"'+(k===e.t?' selected':'')+'>'+TN[k]+'</option>').join('')+'</select></td><td><input style="width:100%;min-width:220px" value="'+esc(e.n)+'" onchange="kdUp('+i+',\'n\',this.value)"></td><td><button class="del" onclick="kdDel('+i+')">✕</button></td></tr>'});
 $('kd_ev').innerHTML=t;kdSave()}
const PV=['Aceh','Sumatera Utara','Sumatera Barat','Riau','Kepulauan Riau','Jambi','Sumatera Selatan','Bangka Belitung','Bengkulu','Lampung','DKI Jakarta','Jawa Barat','Banten','Jawa Tengah','DI Yogyakarta','Jawa Timur','Bali','Nusa Tenggara Barat','Nusa Tenggara Timur','Kalimantan Barat','Kalimantan Tengah','Kalimantan Selatan','Kalimantan Timur','Kalimantan Utara','Sulawesi Utara','Gorontalo','Sulawesi Tengah','Sulawesi Barat','Sulawesi Selatan','Sulawesi Tenggara','Maluku','Maluku Utara','Papua','Papua Barat','Papua Barat Daya','Papua Tengah','Papua Pegunungan','Papua Selatan'];
function opts(){const n=new Date().getFullYear(),a=Math.min(n-1,+KD.ta),b=Math.max(n+8,+KD.ta);let h='';for(let y=a;y<=b;y++)h+='<option value="'+y+'">'+y+'/'+(y+1)+'</option>';$('kd_ta').innerHTML=h;$('kd_prov').innerHTML='<option value="">— pilih provinsi —</option>'+PV.map(p=>'<option>'+p+'</option>').join('')}
function rg(){$('kd_rg').innerHTML='ℹ️ Kaldik ini disusun dari <b>pola standar nasional</b>'+(KD.prov?' dan dicatat untuk wilayah <b>'+esc((KD.kab?KD.kab+', ':'')+KD.prov)+'</b>':'')+'. Tanggal mulai tahun pelajaran, libur semester, libur Ramadan, dan libur daerah (hari jadi daerah, hari raya adat, dll.) <b>ditetapkan Dinas Pendidikan provinsi/kabupaten/kota</b>, jadi cocokkan dengan kaldik resmi daerah Anda lalu ubah tanggal di atas atau di panel “Daftar Libur &amp; Kegiatan”.'}
function form(){['ta','jj','hr','s','s2','e','prov','kab','sek','kep','nip','kota'].forEach(k=>{const e=$('kd_'+k);if(e)e.value=KD[k]||''})}
window.kdOpen=function(){if(!KD.ev.length||!KD.s)gen();opts();if(!KD.sek)KD.sek=($('nsek')&&$('nsek').value)||'';if(!KD.kep)KD.kep=($('kepsek')&&$('kepsek').value)||'';if(!KD.kota)KD.kota=($('kota')&&$('kota').value)||'';form();render()};
window.kdSet=function(k,v,g){KD[k]=v;if(g){gen();form();toast('Kalender disusun ulang otomatis')}render()};
window.kdGen=function(t){gen();form();render();toast('Kaldik disusun ulang otomatis')};
window.kdUp=function(i,k,v){KD.ev[i][k]=v;render()};window.kdDel=function(i){KD.ev.splice(i,1);render()};
window.kdAdd=function(){const s=$('kd_as').value,e=$('kd_ae').value||s,n=$('kd_an').value.trim();if(!s||!n)return toast('Isi tanggal mulai dan keterangan');KD.ev.push({s:s,e:e<s?s:e,t:$('kd_at').value,n:n});$('kd_an').value='';render();toast('Ditambahkan')};
window.kdXls=function(){try{const c=calc(),y=c.S.getFullYear(),a=[['KALENDER PENDIDIKAN TAHUN PELAJARAN '+y+'/'+(y+1)],[KD.sek],[],['Bulan','Hari Kalender','Sabtu/Minggu','Libur Nas & CB','Libur Sekolah','Kegiatan Non-Efektif','Hari Efektif']];
 c.M.forEach((r,i)=>{if(i===12&&!r.kal)return;a.push([BLN[(6+i)%12]+' '+(y+(6+i>=12?1:0)),r.kal,r.wk,r.hl,r.ls,r.kg,r.ef])});
 c.T.forEach((r,i)=>a.push(['Jumlah Semester '+(i?'Genap':'Ganjil'),r.kal,r.wk,r.hl,r.ls,r.kg,r.ef]));
 const b=[['Mulai','Sampai','Jenis','Keterangan']].concat(KD.ev.slice().sort((p,q)=>p.s<q.s?-1:1).map(e=>[e.s,e.e||e.s,TN[e.t],e.n])),wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Rekap Hari Efektif');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Libur & Kegiatan');XLSX.writeFile(wb,'Kaldik_'+y+'-'+(y+1)+'.xlsx')}catch(e){toast('Export gagal: '+e.message)}};
/* ---------- Kalkulator BOSP ---------- */
const JJ={TK:['TK / PAUD',9,'BOP PAUD'],SD:['SD',60,'BOS'],SMP:['SMP',60,'BOS'],SMA:['SMA',60,'BOS']};
let KC=Object.assign({sek:'',np:'',kec:'',mode:'B',jj:'SD',khusus:false,pagu:0,t1:50,sat:{TK:600000,SD:900000,SMP:1100000,SMA:1500000},rows:[{j:'SD',n:0}]},lsGet('bosp_kalk_v1')||{});
const kcSave=()=>lsSet('bosp_kalk_v1',KC),jo=(v)=>Object.keys(JJ).map(k=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+JJ[k][0]+'</option>').join('');
const fm=el=>{el.value=num(el.value)?rp(num(el.value)):''};
function kform(){$('kk_mA').classList.toggle('on',KC.mode==='A');$('kk_mB').classList.toggle('on',KC.mode==='B');
 let h='<div><label>TINGKAT PAGU SEKOLAH</label><label style="font-weight:600"><input type="checkbox" '+(KC.khusus?'checked':'')+' onchange="kkSet(\'khusus\',this.checked)"> Daerah khusus (min. 9/60 siswa)</label></div><div><label>TAHAP I (%) — TAHAP II SISANYA</label><input type="number" min="0" max="100" value="'+KC.t1+'" style="width:80px" oninput="kkSet(\'t1\',Math.min(100,Math.max(0,+this.value||0)))"></div>';
 if(KC.mode==='A')h+='<div><label>JENJANG</label><select onchange="kkSet(\'jj\',this.value)">'+jo(KC.jj)+'</select></div><div><label>PAGU BOSP SATU TAHUN (RP)</label><input id="kk_pg" inputmode="numeric" style="width:200px" value="'+(KC.pagu?rp(KC.pagu):'')+'" placeholder="mis. 450.000.000" oninput="fm(this);kkSet(\'pagu\',num(this.value))"></div>';
 else{h+='<div style="flex:1 1 100%"><label>JUMLAH SISWA PER JENJANG (bisa lebih dari satu, mis. SD–SMP satu atap)</label><table class="sp-t" style="min-width:0"><tr><th>Jenjang</th><th>Jumlah Siswa</th><th></th></tr>'+KC.rows.map((r,i)=>'<tr><td><select onchange="kkRow('+i+',\'j\',this.value)">'+jo(r.j)+'</select></td><td><input inputmode="numeric" value="'+(r.n||'')+'" placeholder="0" oninput="fm(this);kkRow('+i+',\'n\',num(this.value))"></td><td>'+(KC.rows.length>1?'<button class="del" onclick="kkDel('+i+')">✕</button>':'')+'</td></tr>').join('')+'</table><button class="btn g" style="margin-top:8px" onclick="kkAdd()">＋ Tambah Jenjang</button></div>'}
 $('kk_f').innerHTML=h;$('kk_sat').innerHTML=Object.keys(JJ).map(k=>'<div><label>'+JJ[k][0]+'</label><input inputmode="numeric" style="width:130px" value="'+rp(KC.sat[k])+'" oninput="fm(this);kkSat(\''+k+'\',num(this.value))"></div>').join('')+'<div><button class="btn r" onclick="kkRst()">↺ Bawaan</button></div>'}
const card=(l,v)=>'<div class="st"><small>'+l+'</small><b>'+v+'</b></div>';
function kRender(){const S=KC.sat,mn=j=>KC.khusus?JJ[j][1]:0;let P=0,N=0,tb='',inf='',cs='';
 if(KC.mode==='A'){const s=S[KC.jj]||1,n=Math.floor(KC.pagu/s),sisa=KC.pagu-n*s;P=KC.pagu;N=n;
  tb='<table class="sp-t"><tr><th>Uraian</th><th>Nilai</th></tr><tr><td>Pagu BOSP satu tahun</td><td class="n">'+R(P)+'</td></tr><tr><td>Satuan biaya '+JJ[KC.jj][0]+' / siswa / tahun</td><td class="n">'+R(s)+'</td></tr><tr><td>Jumlah siswa dasar hitung (pembulatan ke bawah)</td><td class="n"><b>'+rp(n)+' siswa</b></td></tr><tr><td>Jumlah siswa (desimal)</td><td class="n">'+(P/s).toFixed(2).replace('.',',')+'</td></tr><tr><td>Sisa pagu yang tidak habis dibagi</td><td class="n">'+R(sisa)+'</td></tr></table>';
  if(KC.khusus&&P>0&&n<=mn(KC.jj))inf='Pagu ini setara dengan batas minimal '+mn(KC.jj)+' siswa (daerah khusus); jumlah siswa riil boleh lebih sedikit.';cs='Jumlah siswa untuk pagu '+R(P)}
 else{let b='';KC.rows.forEach(r=>{const eff=Math.max(r.n,mn(r.j)),sub=eff*S[r.j];P+=sub;N+=r.n;b+='<tr><td>'+JJ[r.j][0]+'</td><td class="n">'+rp(r.n)+(eff!==r.n?' <small>(dihitung '+eff+')</small>':'')+'</td><td class="n">'+R(S[r.j])+'</td><td class="n"><b>'+R(sub)+'</b></td></tr>'});
  tb='<table class="sp-t"><tr><th>Jenjang</th><th>Siswa</th><th>Satuan Biaya</th><th>Pagu / Tahun</th></tr>'+b+'<tfoot><tr><td>TOTAL</td><td class="n">'+rp(N)+'</td><td></td><td class="n">'+R(P)+'</td></tr></tfoot></table>';cs='Jika total '+rp(N)+' siswa berada di jenjang lain'}
 const lib=KC.mode==='A'?(KC.jj==='TK'?.05:.1):(KC.rows.every(r=>r.j==='TK')?.05:.1),t1=P*KC.t1/100;
 $('kk_st').innerHTML=card(KC.mode==='A'?'Jumlah Siswa':'Pagu Satu Tahun',KC.mode==='A'?rp(N)+' siswa':R(P))+card('Tahap I ('+KC.t1+'%)',R(t1))+card('Tahap II ('+(100-KC.t1)+'%)',R(P-t1))+card('Per Triwulan',R(P/4))+card('Per Bulan',R(P/12))+card('Min. Perpustakaan ('+(lib*100)+'%)',R(P*lib));
 $('kk_in').textContent=inf;$('kk_tb').innerHTML=tb;$('kk_cs').textContent=cs;
 $('kk_cmp').innerHTML='<table class="sp-t"><tr><th>Jenjang</th><th>Satuan Biaya</th><th>'+(KC.mode==='A'?'Jumlah Siswa':'Pagu / Tahun')+'</th></tr>'+Object.keys(JJ).map(k=>'<tr><td>'+JJ[k][0]+'</td><td class="n">'+R(S[k])+'</td><td class="n">'+(KC.mode==='A'?rp(Math.floor(P/(S[k]||1)))+' siswa':R(Math.max(N,mn(k))*S[k]))+'</td></tr>').join('')+'</table>';kcSave()}
window.fm=fm;window.num=num;
const kfind=n=>{const b=(typeof BKU_DB!=='undefined'&&BKU_DB[n])||null;if(b)return{nama:b.nama,kec:b.kec||''};try{const l=(LMB||[]).find(x=>String(x.npsn||'')===n);if(l)return{nama:l.nama,kec:l.kec||l.kecamatan||''}}catch(e){}return null};
function kid(){$('kk_np').value=KC.np||'';$('kk_ns').value=KC.sek||'';$('kk_kc').value=KC.kec||'';
 $('kk_hd').textContent=(KC.sek||KC.np)?('🏫 '+(KC.sek||'(nama sekolah belum diisi)')+(KC.np?'  •  NPSN '+KC.np:'')+(KC.kec?'  •  Kec. '+KC.kec:'')):''}
window.kkId=(k,v)=>{KC[k]=v;kid2()};const kid2=()=>{$('kk_hd').textContent=(KC.sek||KC.np)?('🏫 '+(KC.sek||'(nama sekolah belum diisi)')+(KC.np?'  •  NPSN '+KC.np:'')+(KC.kec?'  •  Kec. '+KC.kec:'')):'';kcSave()};
window.kkNp=el=>{el.value=el.value.replace(/\D/g,'');KC.np=el.value;const i=el.value.length===8?kfind(el.value):null;if(i){KC.sek=i.nama;KC.kec=i.kec||KC.kec;$('kk_ns').value=KC.sek;$('kk_kc').value=KC.kec;toast('Sekolah ditemukan: '+i.nama)}else if(el.value.length===8)toast('NPSN belum terdaftar — isi nama sekolah secara manual');kid2()};
window.kkNm=el=>{const v=(el.value||'').trim().toUpperCase(),k=(typeof BKU_DB!=='undefined')&&Object.keys(BKU_DB).find(x=>String(BKU_DB[x].nama||'').trim().toUpperCase()===v);if(k){KC.np=k;KC.sek=BKU_DB[k].nama;KC.kec=BKU_DB[k].kec||KC.kec;kid()}kcSave()};
window.kkOpen=function(){try{$('kk_dl').innerHTML=Object.keys(BKU_DB).map(k=>'<option value="'+esc(BKU_DB[k].nama)+'"></option>').join('')}catch(e){}
 if(!KC.np&&$('npsn')&&/^\d{8}$/.test(($('npsn').value||'').trim())){KC.np=$('npsn').value.trim();const i=kfind(KC.np);if(i&&!KC.sek){KC.sek=i.nama;KC.kec=i.kec||''}}
 if(!KC.sek&&$('nsek')&&$('nsek').value)KC.sek=$('nsek').value;kform();kid();kRender()};window.kkMode=m=>{KC.mode=m;kform();kRender()};
window.kkSet=(k,v)=>{KC[k]=v;if(k==='jj')kform();kRender()};window.kkSat=(k,v)=>{KC.sat[k]=v;kRender()};
window.kkRow=(i,k,v)=>{KC.rows[i][k]=v;kRender()};window.kkAdd=()=>{KC.rows.push({j:'SMP',n:0});kform();kRender()};window.kkDel=i=>{KC.rows.splice(i,1);kform();kRender()};
window.kkRst=()=>{KC.sat={TK:600000,SD:900000,SMP:1100000,SMA:1500000};kform();kRender();toast('Satuan biaya dikembalikan ke bawaan')};
/* ---------- Navigasi ---------- */
VT.kaldik=['🗓️','Kaldik Otomatis','Kalender pendidikan otomatis, hari efektif & cetak F4'];VT.kalk=['🧮','Kalkulator BOSP Canggih','Pagu ⇄ jumlah siswa untuk TK, SD, SMP & SMA'];
PG_G.kaldik={t:'Kaldik Otomatis',intro:'Kalender pendidikan satu tahun pelajaran tersusun otomatis lengkap rekap hari efektif.',s:[['Langkah kerja',['Pilih <b>Tahun Pelajaran</b> dan <b>Jenjang</b>; kalender, libur, semester, ujian &amp; rapor tersusun otomatis.','Atur <b>Hari Sekolah/Pekan</b> (5 atau 6) dan tanggal mulai/akhir bila berbeda dengan kaldik Dinas.','Buka <b>Daftar Libur &amp; Kegiatan</b> untuk mengubah tanggal, menghapus, atau menambah kegiatan (mis. Ramadan, Hari Guru).','Isi nama sekolah, kepala sekolah, NIP dan kota, lalu <b>🖨 CETAK (F4 landscape)</b> atau <b>Export Excel</b>.','<b>♻ Susun Ulang Otomatis</b> mengembalikan semua ke bawaan (edit manual akan hilang).']]]};
PG_G.kalk={t:'Kalkulator BOSP Canggih',intro:'Menghitung pagu BOSP dari jumlah siswa, atau sebaliknya.',s:[['Langkah kerja',['Pilih mode <b>Pagu → Jumlah Siswa</b> atau <b>Jumlah Siswa → Pagu</b>.','Cek <b>Satuan Biaya</b> tiap jenjang dan sesuaikan dengan SK pagu sekolah Anda.','Isi pagu atau jumlah siswa (boleh lebih dari satu jenjang); hasil, pembagian tahap, triwulan, bulanan dan perbandingan jenjang terhitung otomatis.']]]};
const ALL=['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b','v-adm','v-cov','v-kaldik','v-kalk'],g=window.go;
window.go=function(v){
 if(v==='kaldik'||v==='kalk'){view=v;scrollTo(0,0);$('pg').textContent=v==='kaldik'?'@page{size:330mm 215mm;margin:8mm}':'@page{size:A4 portrait;margin:10mm}';
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview','admview','covview','kdview','kkview');document.body.classList.add(v==='kaldik'?'kdview':'kkview');
  document.querySelectorAll('.nav[data-v]').forEach(n=>n.classList.toggle('on',n.dataset.v===v));ALL.forEach(i=>{const e=$(i);if(e)e.classList.add('hide')});
  const w=$(v==='kaldik'?'v-kaldik':'v-kalk');w.classList.remove('hide','fade');void w.offsetWidth;w.classList.add('fade');
  pgEnsure(w.id,v);v==='kaldik'?window.kdOpen():window.kkOpen();uiSave();return}
 $('v-kaldik').classList.add('hide');$('v-kalk').classList.add('hide');document.body.classList.remove('kdview','kkview');return g.apply(this,arguments)};
})();

/* ===== Tanda Terima Honor & Absen per KATEGORI HONOR (otomatis dari RKAS Triwulan) =====
   Setiap kegiatan berhonor di RKAS (Pramuka, Paskibra, TKA, dst.) dibuatkan tanda terima + absen sendiri.
   Pilihan "Honor Guru & Tendik (Data Lembaga)" = tampilan lama, tidak berubah. */
(function(){
const HK_LS='bosp_hk_v1',HK={ov:{},ex:{},abs:{},sel:'',ld:{},xn:0};
try{const d=JSON.parse(localStorage.getItem(HK_LS)||'null');if(d){HK.ov=d.ov||{};HK.ex=d.ex||{}}}catch(e){}
const hkSave=()=>{try{localStorage.setItem(HK_LS,JSON.stringify({ov:HK.ov,ex:HK.ex}))}catch(e){}};
const HONRE=/honor|honorarium|pelatih|instruktur|pembina|pengawas|proktor|teknisi|narasumber|tutor|juri/i,BAD=/listrik|internet|telepon|telpon|langganan|servis|service|sewa|cetak|penggandaan/i,
 ROLE=/\b(HONOR|HONORARIUM|BELANJA|GAJI|UPAH|PEMBAYARAN|JUMLAH|TOTAL|JASA|PELATIH|INSTRUKTUR|PEMBINA|NARASUMBER|PENGAWAS|PROKTOR|TEKNISI|TUTOR|JURI|PANITIA|GURU|KEGIATAN|TKA|EKSTRAKURIKULER)\b/;
const nrm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function hkRows(){if(!rkRows.length){try{const d=JSON.parse(localStorage.getItem(RK_LS)||'null');if(d&&d.rows){rkRows=d.rows;if(d.meta&&!Object.keys(rkMeta||{}).length)rkMeta=d.meta}}catch(e){}}return rkRows}
/* kategori sebuah baris belanja RKAS (null = bukan honor kategori khusus) */
function catOf(i){const r=rkRows[i],u=String(r.ur||''),rk=siGk(siCode(r.rek));
 let txt=u,lv=1e9,hn='';for(let k=i-1;k>=0;k--){const h=rkRows[k];if(h.t==='h'){if(!hn)hn=h.ur||'';if((h.lvl||1)<lv){lv=h.lvl||1;txt+=' '+(h.ur||'')}}}
 if(SI_LOMBA.test(u+' '+hn))return null;
 const e=siEks(i);if(e)return{k:nrm(e),l:e};
 if(!((/^51020201/.test(rk)||HONRE.test(u))&&!BAD.test(u)))return null;
 if(/\bTKA\b|tes kemampuan akademik/i.test(txt))return{k:'tka',l:'TKA (Pengawas, Teknisi & Proktor)'};
 hn=String(hn).replace(/\s+/g,' ').trim();
 if(rk===SI_HON&&!(/tenaga\s+kependidikan|tendik|selain\s+pendidik/i.test(hn)&&!/pendidik\s+dan\s+tenaga|guru\s+dan\s+tendik/i.test(hn)))return null;
 const lb=hn.replace(/^pembayaran\s+(honor(arium)?\s+)?/i,'').replace(/^honor(arium)?\s+/i,'').trim()||hn;
 return hn?{k:'h'+nrm(hn).slice(0,40),l:lb.charAt(0).toUpperCase()+lb.slice(1)}:null}
function hkCats(tw){const R=hkRows(),C={};R.forEach((r,i)=>{if(r.t!=='i'||!((r.tw||[])[tw-1]>0))return;const c=catOf(i);if(!c)return;(C[c.k]=C[c.k]||{k:c.k,l:c.l,rows:[]}).rows.push(i)});
 /* Pilihan tetap: Pramuka (03.03.06) & Paskibra (03.03.07) selalu tersedia, walau triwulan ini belum ada anggarannya (baris bisa ditambah manual) */
 HK_FIX.forEach(f=>{if(!C[f.k])C[f.k]={k:f.k,l:f.l,kd:f.kd,rows:[],fx:1};else C[f.k].kd=f.kd});return C}
const HK_FIX=[{k:'pelatih instruktur pramuka',l:'Pelatih/Instruktur Pramuka',kd:'03.03.06'},{k:'pelatih instruktur paskibra',l:'Pelatih/Instruktur Paskibra',kd:'03.03.07'}];
const unit=u=>/bulan/i.test(u||'')||!u?'Bln':u;
function hkRecips(tw,c){const R=rkRows,M={},out=[];
 c.rows.forEach(i=>{const r=R[i],v=r.tw[tw-1]||0,u=String(r.ur||''),n0=siGuruNm(u),isN=/[A-Z]{3,}/.test(n0)&&!ROLE.test(n0),id=isN?'n:'+nrm(n0):'r'+i,pm=u.match(/[\(\[]([^\)\]]+)/),t=r.tarif>0?r.tarif:0,q=t>0?v/t:1;
  if(isN&&M[id]){const o=M[id];o.v+=v;o.q+=q;if(t!==o.t)o.mix=1;return}
  const o={id,nm:isN?n0:'',jb:pm?pm[1].trim():(isN?c.l:u),v,t,q,mix:0,un:unit(r.sat)};out.push(o);if(isN)M[id]=o});
 const key=tw+'|'+c.k,ex=HK.ex[key]||[],all=out.concat(ex.map(x=>({id:x.id,nm:x.nm,jb:x.jb,v:0,t:0,q:0,mix:0,un:x.un||'Bln',x:1,sat0:x.sat,vol0:x.vol})));
 const res=[];all.forEach(o=>{const ov=HK.ov[key+'|'+o.id]||{};if(ov.del)return;
  /* Nominal = nilai RKAS triwulan ini (apa adanya). Satuan = tarif RKAS; jumlah = nilai ÷ tarif. Hanya jika diedit manual: satuan × jumlah. */
  let sat0,vol0;if(o.x){sat0=o.sat0;vol0=o.vol0}else if(o.t>0&&!o.mix){sat0=o.t;vol0=Math.round(o.q*100)/100}else{sat0=o.v;vol0=1}
  const sat=ov.sat!=null?ov.sat:sat0,vol=ov.vol!=null?ov.vol:vol0,chg=ov.sat!=null||ov.vol!=null||o.x,j=chg?Math.round(sat*vol):o.v;
  const warn=!chg&&o.t>0&&!o.mix&&Math.abs(o.q*2-Math.round(o.q*2))>0.02;
  const nm=ov.nm!=null?ov.nm:o.nm,f=nm?siGuruFind(nm):null;
  res.push({id:o.id,nm,jb:ov.jb!=null?ov.jb:o.jb,sat,vol,un:o.un,j,x:o.x,warn,bank:(f&&f.bank)||'',norek:(f&&f.norek)||''})});
 return res}
/* daftar baris sumber RKAS (kode kegiatan, uraian, volume x tarif, nilai triwulan) untuk pemeriksaan */
function hkSrc(tw,c){return c.rows.map(i=>{const r=rkRows[i];let kg='',kn='';for(let k=i-1;k>=0;k--){if(rkRows[k].t==='h'){kg=rkRows[k].kp||'';kn=rkRows[k].ur||'';break}}return{kg,kn,ur:r.ur||'',vol:r.vol,sat:r.sat||'',tarif:r.tarif||0,v:r.tw[tw-1]||0}})}
const sel=()=>HK.sel,ta=()=>$('tw')?+$('tw').value||1:1;
function curCat(){if(!HK.sel)return null;const c=hkCats(ta())[HK.sel];return c||null}
function hkOpts(){const w=$('hk_wrap'),s=$('hk_sel');if(!w||!s)return;w.classList.toggle('hide',!(view==='spj'||view==='absen'));
 const C=hkCats(ta()),ks=Object.keys(C).sort((a,b)=>C[a].l.localeCompare(C[b].l,'id'));if(HK.sel&&!C[HK.sel])HK.sel='';
 const sg=ks.join('~')+'|'+HK.sel+'|'+ta()+'|'+ks.map(k=>C[k].rows.length).join(',');if(s.dataset.sg===sg)return;s.dataset.sg=sg;
 s.innerHTML='<option value="">📄 Honor Guru &amp; Tendik (Data Lembaga)</option>'+ks.map(k=>'<option value="'+esc(k)+'">🏷 Honor '+esc(C[k].l)+(C[k].kd?' ('+C[k].kd+')':'')+(C[k].fx?' — belum ada anggaran Tw '+ta():'')+'</option>').join('');s.value=HK.sel;
 const h=$('hk_hint');if(h)h.textContent=ks.length?ks.filter(k=>C[k].rows.length).length+' kategori honor ditemukan di RKAS Triwulan '+ta()+' (Pramuka 03.03.06 & Paskibra 03.03.07 selalu tersedia)':(rkRows.length?'Tidak ada honor kegiatan di RKAS Triwulan '+ta():'Import RKAS dulu untuk kategori honor')}
function hkInject(){if($('hk_wrap'))return;const set=$('set');if(!set)return;const d=document.createElement('div');d.id='hk_wrap';d.className='hide';
 d.innerHTML='<label>KATEGORI TANDA TERIMA / ABSEN (DARI RKAS)</label><select id="hk_sel" style="max-width:300px" onchange="hkSel(this.value)"></select><small id="hk_hint" style="display:block;color:#5a6f99;font-size:11px"></small>';
 const a=[].find.call(set.children,e=>e.querySelector&&e.querySelector('#addn'));set.insertBefore(d,a||null)}
window.hkSel=function(v){HK.sel=v;if(view==='spj'||view==='absen')draw();else go('spj')};
window.hkF=function(id,f,v){const c=curCat();if(!c)return;const k=ta()+'|'+c.k+'|'+id,o=HK.ov[k]=HK.ov[k]||{};
 if(f==='sat')v=parseInt(String(v).replace(/\D/g,''),10)||0;else if(f==='vol')v=Math.round((parseFloat(String(v).replace(',','.'))||0)*10)/10;
 o[f]=v;hkSave();draw()};
window.hkDel=function(id){const c=curCat();if(!c)return;ask('Hapus baris ini dari tanda terima & absen kategori ini?',1).then(y=>{if(!y)return;const key=ta()+'|'+c.k,ex=HK.ex[key]||[],i=ex.findIndex(x=>x.id===id);if(i>-1)ex.splice(i,1);else{(HK.ov[key+'|'+id]=HK.ov[key+'|'+id]||{}).del=1}hkSave();draw()})};
window.hkAdd=function(){const c=curCat();if(!c)return;const key=ta()+'|'+c.k;(HK.ex[key]=HK.ex[key]||[]).push({id:'x'+Date.now(),nm:'',jb:c.l,sat:0,vol:1,un:'Bln'});hkSave();draw()};
window.hkReset=function(){const c=curCat();if(!c)return;ask('Kembalikan kategori ini ke data RKAS (nama, satuan, baris tambahan hasil edit dihapus)?',1).then(y=>{if(!y)return;const key=ta()+'|'+c.k;delete HK.ex[key];Object.keys(HK.ov).forEach(k=>{if(k.indexOf(key+'|')===0)delete HK.ov[k]});hkSave();draw()})};
const akeyC=c=>akey()+'_'+c.k.replace(/[^a-z0-9]/g,'').slice(0,30),npsC=()=>cur.npsn||siGk((rkMeta||{}).npsn)||'RKAS';
function absLoad(c){const k=akeyC(c);if(HK.abs[k])return HK.abs[k];if(!HK.ld[k]){HK.ld[k]=1;g('getAbsen',npsC(),k).then(a=>{HK.abs[k]=a||{};draw()},()=>{HK.abs[k]={};draw()})}return null}
function absSave(c){const k=akeyC(c),n=npsC(),o=HK.abs[k];clearTimeout(window._thk2);window._thk2=setTimeout(()=>g('saveAbsen',n,k,o),600)}
window.hkCel=function(i,x){const c=curCat();if(!c)return;const L=hkRecips(ta(),c),r=L[i],A=absLoad(c);if(!r||!A)return;const a=A[r.id]=A[r.id]||{},o=['','H','S','I','A'];a[x]=o[(o.indexOf(a[x]||'')+1)%5];if(!a[x])delete a[x];absSave(c);draw()};
const _fill=fillH;fillH=function(){const c=curCat();if(!c)return _fill.apply(this,arguments);const A=absLoad(c);if(!A)return;const n=new Date(+$('thn').value,+$('bln').value+1,0).getDate();
 hkRecips(ta(),c).forEach(r=>{const a=A[r.id]=A[r.id]||{};for(let x=1;x<=n;x++)if(!isOff(x)&&!a[x])a[x]='H'});absSave(c);draw();toast('Semua hari kerja terisi Hadir')};
function hkChk(tw,c,J){const S=hkSrc(tw,c),T=S.reduce((a,x)=>a+x.v,0),ok=T===J,f=n=>'Rp '+rp(n);
 return '<div class="np" style="margin-top:10px;font-size:12px;padding:8px 12px;border-radius:10px;background:'+(ok?'#e8f7ee':'#fff3cd')+'">'+(ok?'✔ <b>Sesuai RKAS.</b> Total tanda terima '+f(J)+' = jumlah '+S.length+' baris RKAS Triwulan '+tw+'.':'⚠ <b>Berbeda dari RKAS.</b> Total tanda terima '+f(J)+', total RKAS Triwulan '+tw+' = '+f(T)+' (selisih '+f(Math.abs(T-J))+'). Penyebab: ada baris yang diedit, dihapus, atau ditambah manual.')+'</div>'+
 '<details class="np" style="margin-top:6px;font-size:12px"><summary style="cursor:pointer;color:#0b3d91;font-weight:700">🔎 Lihat sumber RKAS kategori ini ('+S.length+' baris)</summary><table class="sp-t" style="margin-top:6px"><tr><th>Kode Kegiatan</th><th>Kegiatan</th><th>Uraian</th><th>Volume</th><th>Tarif</th><th>Nilai Tw '+tw+'</th></tr>'+S.map(x=>'<tr><td>'+esc(x.kg)+'</td><td>'+esc(x.kn)+'</td><td>'+esc(x.ur)+'</td><td>'+esc(x.vol==null?'':x.vol)+' '+esc(x.sat)+'</td><td class="n">'+rp(x.tarif)+'</td><td class="n">'+rp(x.v)+'</td></tr>').join('')+'</table></details>'} const sek=()=>esc(
cur.lembaga||(rkMeta&&rkMeta.nama)||$('nsek').value||'NAMA SEKOLAH');
function hkDraw0(c){const d=$('doc'),tw=ta(),thn=$('thn').value,pj=+$('pjk').value||0,b0=(tw-1)*3,L=hkRecips(tw,c),T=c.l.toUpperCase();
 d.setAttribute('data-hk','1');$('btnH').classList.toggle('hide',view!=='absen');
 const empty='<tr><td colspan="9" style="text-align:center;color:#999;padding:12px">Belum ada penerima. Klik ＋ Tambah Baris.</td></tr>';
 if(view==='spj'){let J=0,P=0,N=0;
  const tr=L.map((r,i)=>{const p=Math.round(r.j*pj/100);J+=r.j;P+=p;N+=r.j-p;
   return `<tr><td class="c">${i+1}</td><td><input class="np" style="width:100%;min-width:140px" value="${esc(r.nm)}" placeholder="nama penerima" onchange="hkF('${r.id}','nm',this.value)"><span class="po"><b>${esc(r.nm)}</b></span><br><input class="np" style="width:100%;font-size:11px" value="${esc(r.jb)}" onchange="hkF('${r.id}','jb',this.value)"><i class="po" style="font-size:11px">${esc(r.jb)}</i></td><td class="c">1 Org x <input class="sat np" style="width:44px" value="${r.vol}" onchange="hkF('${r.id}','vol',this.value)"><span class="po">${r.vol}</span> ${esc(r.un)}${r.warn?' <span class="np" title="Nilai RKAS dibagi tarif tidak bulat — periksa volume/tarif di RKAS" style="color:#dc2626;cursor:help">⚠</span>':''} x Rp <input class="sat np" value="${r.sat}" onchange="hkF('${r.id}','sat',this.value)"><span class="po">${rp(r.sat)}</span></td><td class="r">${rp(r.j)}</td><td class="r">${rp(p)}</td><td class="r"><b>${rp(r.j-p)}</b></td><td class="c">${esc(r.bank)}<br>${esc(r.norek)}</td><td>${i+1}. ............</td><td class="c np"><button class="del" onclick="hkDel('${r.id}')">🗑</button></td></tr>`}).join('');
  d.innerHTML=`<h4>TANDA TERIMA HONORARIUM ${esc(T)}</h4><h2>${sek()}</h2><div class="sub">TRIWULAN ${tw} ( ${BLN[b0].toUpperCase()} - ${BLN[b0+2].toUpperCase()} )</div><div class="ul">TAHUN ANGGARAN ${esc(thn)}</div>
  <table class="t" data-hk="1"><tr><th>NO</th><th>NAMA PENERIMA / JABATAN</th><th>JUMLAH SATUAN (RP)</th><th>JUMLAH (RP)</th><th>PAJAK</th><th>DITERIMA</th><th>KETERANGAN</th><th>TTD</th><th class="np"></th></tr>${tr||empty}
  <tr><td colspan="3" class="c"><b>TOTAL KESELURUHAN</b></td><td class="r"><b>${rp(J)}</b></td><td class="r"><b>${rp(P)}</b></td><td class="r"><b>${rp(N)}</b></td><td colspan="2"></td><td class="np"></td></tr></table>
  <p style="margin-top:8px;font-size:13px"><b>Terbilang:</b> <i>${cap(N)} rupiah</i></p>${sign()}
  ${hkChk(tw,c,J)}<div class="np" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" onclick="hkAdd()">＋ Tambah Baris</button><button class="btn" onclick="hkReset()">↺ Kembalikan ke Data RKAS</button></div>`;
  $('stats').innerHTML=st([['Penerima',L.length],['Total Jumlah','Rp '+rp(J)],['Pajak','Rp '+rp(P)],['Total Diterima','Rp '+rp(N)]])}
 else{const m=+$('bln').value,y=+thn,n=new Date(y,m+1,0).getDate(),Lb=cur.libur[akey()]||[],A=absLoad(c);
  if(!A){d.innerHTML='<div style="text-align:center;padding:30px;color:#5a6f99">Memuat absen…</div>';return}
  const off=x=>{const w=new Date(y,m,x).getDay();return w===0||Lb.indexOf(x)>-1?'lib':w===6?'sat6':''};let wd=0,h2='';for(let x=1;x<=n;x++){if(!isOff(x))wd++;h2+=`<th class="${off(x)}" onclick="tgl(${x})" title="Klik untuk libur">${x}</th>`}
  let tH=0;const tr=L.map((r,i)=>{const a=A[r.id]||{},k={H:0,S:0,I:0,A:0};Object.values(a).forEach(v=>{if(k[v]!==undefined)k[v]++});tH+=k.H;
   const cells=Array.from({length:n},(_,q)=>{const x=q+1,o=off(x),v=a[x]||'';return `<td class="${o} c" ${o?'':`onclick="hkCel(${i},${x})" style="cursor:pointer"`}>${v==='H'?'✓':v}</td>`}).join('');
   return `<tr><td class="c"><b>${i+1}</b></td><td style="padding:4px 6px;white-space:nowrap"><b>${esc(r.nm||'(isi nama)')}</b><br><i style="font-size:10px">${esc(r.jb)}</i></td>${cells}<td class="c">${k.H}</td><td class="c">${k.S}</td><td class="c">${k.I}</td><td class="c">${k.A}</td><td class="c"><b>${wd?Math.round(k.H/wd*100):0}%</b></td></tr>`}).join('');
  d.innerHTML=`<h4>DAFTAR HADIR HARIAN ${esc(T)}</h4><h2>${sek()}</h2><div class="c" style="font-size:13px">NPSN: ${npsM(cur.npsn||(rkMeta&&rkMeta.npsn)||'')}</div><div class="ul">BULAN ${BLN[m].toUpperCase()} ${y}</div>
  <table class="t abs" data-hk="1"><tr><th rowspan="2">NO</th><th rowspan="2">NAMA LENGKAP</th><th colspan="${n}">TANGGAL</th><th colspan="5">REKAP</th></tr><tr>${h2}<th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr>${tr}</table>
  <p class="np" style="font-size:12px;margin-top:6px">Klik sel: ✓ Hadir → S Sakit → I Izin → A Alpa. Klik tanggal: tandai libur. Hari kerja efektif: <b>${wd}</b> hari. Nama penerima diisi di tampilan Tanda Terima kategori yang sama.</p>
  <div style="margin:24px 80px 0 auto;width:260px;text-align:center;font-size:14px">${esc($('kota').value)}, ${n} ${BLN[m]} ${y}<br>Mengetahui,<br><b>Kepala Sekolah</b><br><br><br><br><u><b>${esc($('kepsek').value||'................')}</b></u></div>`;
  $('stats').innerHTML=st([['Penerima',L.length],['Hari Kerja Efektif',wd],['Total Hadir',tH],['Rata-rata Hadir',(wd&&L.length?Math.round(tH/(wd*L.length)*100):0)+'%']])}}
/* Bila kategori kosong di triwulan terpilih tetapi ada anggarannya di triwulan lain, tampilkan petunjuk + tombol pindah triwulan */
function hkDraw(c){hkDraw0(c);const d=$('doc'),tw=ta();if(!d||c.rows.length)return;
 const oth=[];for(let t=1;t<=4;t++){if(t===tw)continue;const k=hkCats(t)[c.k];if(k&&k.rows.length)oth.push({t,v:k.rows.reduce((a,i)=>a+(rkRows[i].tw[t-1]||0),0)})}
 const html='<div class="np" style="margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#fff3cd;font-size:13px;line-height:1.6">⚠ <b>'+esc(c.l)+'</b> tidak memiliki anggaran di RKAS <b>Triwulan '+tw+'</b>.'+
  (oth.length?' Anggarannya ada di: '+oth.map(o=>'<button class="btn g" style="margin:2px 4px;padding:4px 12px" onclick="hkTw('+o.t+')">Triwulan '+o.t+' — Rp '+rp(o.v)+'</button>').join(''):' Belum ada anggaran di triwulan mana pun pada RKAS yang diimpor (pastikan RKAS sudah diimpor).')+'</div>';
 d.insertAdjacentHTML('afterbegin',html)}
window.hkTw=function(t){const e=$('tw'),b=$('bln');if(!e)return;e.value=String(t);if(b)b.value=String((t-1)*3);sv(1)};
const _draw=draw;draw=function(){hkInject();hkOpts();const c=(view==='spj'||view==='absen')?curCat():null;const dd=$('doc');
 if(c)return hkDraw(c);if(dd)dd.removeAttribute('data-hk');return _draw.apply(this,arguments)};
const _go=go;go=function(){const r=_go.apply(this,arguments);hkInject();hkOpts();return r};
hkInject();
window.hkApi={curCat,hkRecips,ta,HK,save:hkSave};
})();

/* ===== Edit Penerima: ubah nama, jabatan, honor, bank & rekening penerima yang sudah ada (SPJ, Absen, Kwitansi, Honorarium Kegiatan) ===== */
(function(){
const EP={mode:'lem',rows:[],cat:null};
const q=i=>document.getElementById(i);
function inj(){if(q('epd'))return;const d=document.createElement('div');d.className='dlg';d.id='epd';
 d.innerHTML='<div class="dbox" style="max-width:1000px;width:96vw;max-height:90vh;overflow:auto"><h3 id="ep_h">✏ Edit Penerima</h3><div class="pgs" id="ep_s"></div><div style="overflow:auto"><table class="sp-t" style="min-width:760px" id="ep_t"></table></div><div id="pgb" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn g" onclick="epAdd()">＋ Tambah Baris</button><span style="flex:1"></span><button class="btn r" onclick="epClose()">Batal</button><button class="btn g" onclick="epSave()">💾 Simpan Perubahan</button></div></div>';
 document.body.appendChild(d);
 const b=document.querySelector('#set [onclick^="pgOpen"]');if(b&&!q('ep_btn')){const e=document.createElement('button');e.className='btn y';e.id='ep_btn';e.style.marginLeft='6px';e.textContent='✏ Edit Penerima';e.setAttribute('onclick','epOpen()');b.parentNode.appendChild(e)}}
const val=(i,f,v,ph,w)=>'<input data-i="'+i+'" data-f="'+f+'" value="'+esc(v==null?'':v)+'" placeholder="'+(ph||'')+'" style="width:100%;min-width:'+(w||90)+'px;padding:6px 8px;border:2px solid #c9d6f2;border-radius:8px;box-sizing:border-box" oninput="epSet(this)">';
function draw_(){const t=q('ep_t'),c=EP.mode==='cat';
 t.innerHTML='<thead><tr><th>No</th><th>Nama Penerima</th><th>Jabatan</th>'+(c?'<th>Satuan (Rp)</th><th>Jumlah</th>':'<th>Honor / Satuan (Rp)</th><th>Bank</th><th>No. Rekening</th>')+'<th></th></tr></thead><tbody>'+
 EP.rows.map((r,i)=>r.del?'':'<tr><td class="c">'+(i+1)+'</td><td>'+val(i,'nama',r.nama,'nama lengkap',170)+'</td><td>'+val(i,'jabatan',r.jabatan,'',120)+'</td>'+(c?'<td>'+val(i,'satuan',r.satuan,'',90)+'</td><td>'+val(i,'vol',r.vol,'',60)+'</td>':'<td>'+val(i,'satuan',r.satuan,'0',90)+'</td><td>'+val(i,'bank',r.bank,'BJB',70)+'</td><td>'+val(i,'norek',r.norek,'angka saja',130)+'</td>')+'<td><button class="del" onclick="epDel('+i+')">🗑</button></td></tr>').join('')+'</tbody>'}
window.epSet=function(el){EP.rows[+el.dataset.i][el.dataset.f]=el.value;el.style.borderColor='#c9d6f2'};
window.epDel=function(i){const r=EP.rows[i];if(r.o==null&&!r.nama){EP.rows.splice(i,1)}else r.del=1;draw_()};
window.epAdd=function(){EP.rows.push(EP.mode==='cat'?{o:null,nama:'',jabatan:EP.cat?EP.cat.l:'',satuan:0,vol:1}:{o:null,nama:'',jabatan:'Guru',satuan:0,bank:'',norek:''});draw_()};
window.epClose=function(){q('epd').style.display='none'};
window.epOpen=function(){inj();const A=window.hkApi,c=A&&(view==='spj'||view==='absen')?A.curCat():null;
 if(c){EP.mode='cat';EP.cat=c;const L=A.hkRecips(A.ta(),c);EP.rows=L.map(r=>({o:r.id,x:r.x,nama:r.nm,jabatan:r.jb,satuan:r.sat,vol:r.vol,s0:r.sat,v0:r.vol,n0:r.nm,j0:r.jb}));
  q('ep_h').textContent='✏ Edit Penerima — '+c.l;q('ep_s').textContent='Perubahan berlaku untuk tanda terima & absen kategori ini. Jumlah honor tetap mengikuti RKAS kecuali Anda ubah satuan / jumlah.'}
 else{if(!cur.rows||!cur.rows.length)return toast('Belum ada penerima — muat lembaga atau tambah data pegawai dahulu');EP.mode='lem';EP.cat=null;
  EP.rows=cur.rows.map((r,i)=>({o:i,old:r.nama,nama:r.nama,jabatan:r.jabatan,satuan:r.satuan,bank:r.bank,norek:r.norek}));
  q('ep_h').textContent='✏ Edit Penerima';q('ep_s').innerHTML='NPSN '+npsM(cur.npsn)+(cur.lembaga?' — '+esc(cur.lembaga):'')+'. Jika nama diganti, data absen &amp; honorarium yang sudah terisi ikut dipindahkan ke nama baru.'}
 draw_();q('epd').style.display='flex'};
/* pindahkan data berkunci nama (absen bulanan, honorarium kegiatan) dari nama lama ke nama baru */
function mv(o,map){if(!o||typeof o!=='object')return false;const t={};let ch=false;map.forEach((b,a)=>{if(Object.prototype.hasOwnProperty.call(o,a)){t[b]=o[a];ch=true}});if(!ch)return false;map.forEach((b,a)=>{delete o[a]});Object.assign(o,t);return true}
function migrate(map){const pre=cur.npsn+'|',ks={};Object.keys(LO.abs).concat(Object.keys(CC.abs||{})).forEach(k=>{if(k.indexOf(pre)===0)ks[k]=1});let n=0;
 Object.keys(ks).forEach(k=>{const o=LO.abs[k]?LO.abs[k]:cl(CC.abs[k]);if(!o)return;const hit=k.slice(pre.length).indexOf('HT_')===0?mv(o.rows,map):mv(o,map);if(hit){LO.abs[k]=o;n++}});
 mv(cur.abs,map);mv(cur.lain,map);if(cur.ht)mv(cur.ht.rows,map);if(n)loSave();return n}
window.epSave=function(){const bad=[];let ok=true;const seen={};
 if(EP.mode==='cat'){const A=window.hkApi,c=EP.cat,key=A.ta()+'|'+c.k;
  EP.rows.forEach(r=>{if(r.del||(!r.o&&!r.nama&&!r.jabatan))return;if(+String(r.satuan).replace(/\D/g,'')<0)ok=false});
  EP.rows.forEach(r=>{const id=r.o;const sat=parseInt(String(r.satuan).replace(/\D/g,''),10)||0,vol=Math.round((parseFloat(String(r.vol).replace(',','.'))||0)*10)/10,nm=String(r.nama||'').trim().toUpperCase(),jb=String(r.jabatan||'').trim();
   if(id==null){if(r.del||(!nm&&!sat))return;(A.HK.ex[key]=A.HK.ex[key]||[]).push({id:'x'+Date.now()+Math.random().toString(36).slice(2,5),nm,jb,sat,vol:vol||1,un:'Bln'});return}
   const k=key+'|'+id;if(r.x){const ex=A.HK.ex[key]||[],e=ex.find(z=>z.id===id);if(!e)return;if(r.del){ex.splice(ex.indexOf(e),1)}else{e.nm=nm;e.jb=jb;e.sat=sat;e.vol=vol||1}return}
   const o=A.HK.ov[k]=A.HK.ov[k]||{};if(r.del){o.del=1;return}
   if(nm!==String(r.n0||'').toUpperCase())o.nm=nm;if(jb!==r.j0)o.jb=jb;if(sat!==+r.s0)o.sat=sat;if(vol!==+r.v0)o.vol=vol});
  A.save();epClose();draw();toast('Penerima kategori '+c.l+' diperbarui');return}
 EP.rows.forEach(r=>{if(r.del)return;const nm=String(r.nama||'').trim().toUpperCase(),rek=String(r.norek||'').replace(/\s/g,'');
  if(!nm){bad.push('Nama tidak boleh kosong');ok=false}else if(seen[nm]){bad.push('Nama ganda: '+nm);ok=false}seen[nm]=1;if(rek&&!/^\d+$/.test(rek)){bad.push(nm+': rekening hanya angka');ok=false}});
 if(!ok)return toast(bad[0]);
 const map=new Map(),nr=[];EP.rows.forEach(r=>{if(r.del)return;const nm=String(r.nama).trim().replace(/\s+/g,' ').toUpperCase();if(r.old!=null&&r.old!==nm)map.set(r.old,nm);
  nr.push({nama:nm,jabatan:String(r.jabatan||'').trim()||'Guru',satuan:parseInt(String(r.satuan).replace(/\D/g,''),10)||0,bank:String(r.bank||'').trim().toUpperCase(),norek:String(r.norek||'').replace(/\s/g,'')})});
 if(!nr.length)return toast('Minimal satu penerima. Untuk menghapus semua gunakan Hapus Lembaga');
 const mg=map.size?migrate(map):0;cur.rows=nr;persist();try{siGuruSync(true)}catch(e){}draw();try{summary()}catch(e){}epClose();
 toast('Data penerima disimpan'+(map.size?' — '+map.size+' nama diganti'+(mg?', data absen & honorarium ikut dipindahkan':''):''))};
document.addEventListener('keydown',e=>{const d=q('epd');if(d&&d.style.display==='flex'&&e.key==='Escape')epClose()});
const _go2=go;go=function(){const r=_go2.apply(this,arguments);inj();return r};
inj();
})();
