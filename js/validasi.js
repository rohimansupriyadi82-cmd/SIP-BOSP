/* ===== Modul tambahan: Validasi & Keamanan Data (cek kewajaran, konsistensi, pagu, pra-cetak, IndexedDB, riwayat/undo, rekening koran) ===== */
(function(){'use strict';
var KV='bosp_val_v1';
function $(i){return document.getElementById(i)}
function E(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function N(n){return Math.round(+n||0).toLocaleString('id-ID')}
function R(n){return 'Rp '+N(n)}
function p2(n){return('0'+n).slice(-2)}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function toast_(m){if(window.toast)window.toast(m)}
function tgl(iso){return iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4)}
function sh(s){s=String(s||'');return s.length>60?s.slice(0,58)+'…':s}
var V=Object.assign({warn:80,pre:1,cap:0,minDup:100000},jget(KV,{}));
var oSet=Storage.prototype.setItem,oRem=Storage.prototype.removeItem;
function sv(){try{oSet.call(localStorage,KV,JSON.stringify(V))}catch(e){}}

/* ---------- IndexedDB: cadangan otomatis + riwayat perubahan ---------- */
var dbp=new Promise(function(res,rej){try{var q=indexedDB.open('bosp_safe_v1',1);q.onupgradeneeded=function(){var d=q.result;d.createObjectStore('mirror');d.createObjectStore('log',{keyPath:'id',autoIncrement:true})};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}}catch(e){rej(e)}});
dbp.catch(function(){});
function tx(st,mode,fn){return dbp.then(function(d){return new Promise(function(res,rej){var t=d.transaction(st,mode),r=fn(t.objectStore(st));t.oncomplete=function(){res(r&&r.result)};t.onerror=t.onabort=function(){rej(t.error)}})})}
var lastLog={},pend={},pt=0;
function flush(){pt=0;var p=pend;pend={};tx('mirror','readwrite',function(s){Object.keys(p).forEach(function(k){p[k]===null?s.delete(k):s.put(p[k],k)})}).catch(function(){})}
function note(k,old,nv){if(k===KV)return;pend[k]=nv;if(!pt)pt=setTimeout(flush,900);
 var now=Date.now(),first=now-(lastLog[k]||0)>=2500;lastLog[k]=now;if(!first)return;
 var big=old!=null&&old.length>2e6;tx('log','readwrite',function(s){s.add({t:now,k:k,old:big?undefined:old,big:big?1:0,n:nv==null?0:nv.length})}).catch(function(){})}
Storage.prototype.setItem=function(k,v){if(this===localStorage){var old=null;try{old=localStorage.getItem(k)}catch(e){}var r=oSet.apply(this,arguments);if(old!==String(v))note(k,old,String(v));return r}return oSet.apply(this,arguments)};
Storage.prototype.removeItem=function(k){if(this===localStorage){var old=localStorage.getItem(k),r=oRem.apply(this,arguments);if(old!=null)note(k,old,null);return r}return oRem.apply(this,arguments)};
function mirrorAll(){return dbp.then(function(d){return new Promise(function(res){var t=d.transaction('mirror'),s=t.objectStore('mirror'),k=s.getAllKeys(),v=s.getAll();t.oncomplete=function(){res({k:k.result,v:v.result})};t.onerror=function(){res({k:[],v:[]})}})})}
setTimeout(function(){try{
 if(!localStorage.length&&!sessionStorage.getItem('bv_rs')){sessionStorage.setItem('bv_rs','1');
  mirrorAll().then(function(m){if(!m.k.length)return;m.k.forEach(function(k,i){oSet.call(localStorage,k,m.v[i])});toast_('Data dipulihkan dari cadangan IndexedDB — memuat ulang…');setTimeout(function(){location.reload()},900)});return}
 for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k!==KV)pend[k]=localStorage.getItem(k)}flush()}catch(e){}},3500);
window.bvUndo=function(id){tx('log','readonly',function(s){return s.get(id)}).then(function(e){if(!e)return;if(e.big)return toast_('Versi lama terlalu besar, tidak tersimpan');
 if(e.old==null)oRem.call(localStorage,e.k);else oSet.call(localStorage,e.k,e.old);pend[e.k]=e.old==null?null:e.old;flush();tx('log','readwrite',function(s){s.delete(id)});toast_('Dikembalikan: '+e.k+' — memuat ulang…');setTimeout(function(){location.reload()},900)})};
window.bvRestore=function(){if(!confirm('Pulihkan semua data dari cadangan IndexedDB? Data di browser saat ini akan ditimpa.'))return;mirrorAll().then(function(m){if(!m.k.length)return toast_('Cadangan IndexedDB masih kosong');m.k.forEach(function(k,i){oSet.call(localStorage,k,m.v[i])});toast_('Dipulihkan — memuat ulang…');setTimeout(function(){location.reload()},900)})};

/* ---------- sumber data ---------- */
function nk(s){return String(s||'').replace(/\s+/g,'').replace(/\.+$/,'')}
function k6(s){return nk(s).split('.').slice(0,6).join('.')}
function isTax(x){return /\b(ppn|pph|pajak)\b/i.test(x.ur||'')}
function isHon(x){return /honor|gaji|upah/i.test(x.ur||'')}
function raw(){var r=[];try{if(typeof spRows!=='undefined'&&spRows&&spRows.length)r=spRows}catch(e){}
 if(!r.length){var d=jget('sp3b_bku_data',null);if(d)r=d.rows||[]}return r.filter(function(x){return/^\d{4}-\d{2}-\d{2}$/.test(x.iso||'')})}
function rkas(){var r=[];try{if(typeof rkRows!=='undefined'&&rkRows&&rkRows.length)r=rkRows}catch(e){}
 if(!r.length){var d=jget('rkas_triwulan_data',null);if(d)r=d.rows||[]}return r.filter(function(x){return x.t==='i'&&/^5\./.test(nk(x.rek))})}
function lim(){var I=null;try{I=window.pcInfo?window.pcInfo():null}catch(e){}var d=I&&I.d;return{P:d?d.P:0,hp:d?d.hp:20}}
function comp(){var B=raw(),m={};
 rkas().forEach(function(x){var k=k6(x.rek),tw=x.tw||[0,0,0,0],s=(+tw[0]||0)+(+tw[1]||0)+(+tw[2]||0)+(+tw[3]||0),c=m[k]=m[k]||{k:k,ur:String(x.ur||''),plan:0,real:0};c.plan+=s>0?s:(+x.harga||0)});
 B.forEach(function(x){var kr=nk(x.kr);if(!/^5\./.test(kr)||isTax(x)||!(+x.pl>0))return;var k=k6(kr),c=m[k]=m[k]||{k:k,ur:String(x.ur||''),plan:0,real:0,out:1};c.real+=+x.pl});
 return Object.keys(m).sort().map(function(k){return m[k]})}

/* ---------- pengecekan ---------- */
function checks(){var F=[],B=raw(),now=new Date().toISOString().slice(0,10);
 function add(lv,g,t){F.push({lv:lv,g:g,t:t})}
 function many(lv,g,head,a,f){if(!a.length)return;add(lv,g,head+' ('+a.length+'): '+a.slice(0,4).map(f).join('; ')+(a.length>4?'; dan '+(a.length-4)+' lainnya':''))}
 if(!B.length){add('y','Data','Belum ada data BKU. Impor dulu di menu Persiapan SP3B agar pengecekan berjalan.');return{F:F,C:comp()}}
 var bel=B.filter(function(x){return+x.pl>0&&!isTax(x)}),s1={},s2={},wk=[],hl=[],fu=[],nb=[],HF=['0101','0501','0601','0817','1225'];
 bel.forEach(function(x){var a=x.iso+'|'+x.pl+'|'+nk(x.kr);(s1[a]=s1[a]||[]).push(x);
  if(!isHon(x)){var b=x.pl+'|'+String(x.ur).toLowerCase().replace(/[^a-z]/g,'').slice(0,40);(s2[b]=s2[b]||[]).push(x)}
  var dw=new Date(x.iso+'T00:00:00').getDay();if(dw===0)wk.push(x);else if(HF.indexOf(x.iso.slice(5,7)+x.iso.slice(8,10))>-1)hl.push(x);
  if(x.iso>now)fu.push(x);if(!String(x.nb||'').trim()&&/^5\./.test(nk(x.kr)))nb.push(x)});
 Object.keys(s1).forEach(function(k){var a=s1[k];if(a.length>1&&a[0].pl>=V.minDup)add('r','Kewajaran','Transaksi kembar '+a.length+'× pada '+tgl(a[0].iso)+' sebesar '+R(a[0].pl)+' ('+sh(a[0].ur)+'). Periksa kemungkinan input ganda.')});
 Object.keys(s2).forEach(function(k){var a=s2[k],d={};a.forEach(function(x){d[x.iso]=1});var n=Object.keys(d).length;if(n>1&&a[0].pl>=V.minDup)add('y','Kewajaran','Nominal '+R(a[0].pl)+' dengan uraian sama muncul di '+n+' tanggal berbeda ('+sh(a[0].ur)+').')});
 many('y','Kewajaran','Belanja bertanggal hari Minggu',wk,function(x){return tgl(x.iso)+' '+R(x.pl)});
 many('y','Kewajaran','Belanja bertanggal libur nasional (tanggal tetap)',hl,function(x){return tgl(x.iso)+' '+R(x.pl)});
 many('r','Kewajaran','Tanggal transaksi di masa depan',fu,function(x){return tgl(x.iso)+' '+R(x.pl)});
 many('y','Kewajaran','Belanja tanpa nomor bukti',nb,function(x){return tgl(x.iso)+' '+sh(x.ur)});
 var L=lim(),hon=bel.filter(isHon),ht=hon.reduce(function(t,x){return t+x.pl},0);
 if(L.P>0&&ht>0){var lm=L.P*L.hp/100;if(ht>lm)add('r','Kewajaran','Total honor '+R(ht)+' melebihi batas '+L.hp+'% pagu ('+R(lm)+').');else if(ht>=lm*V.warn/100)add('y','Kewajaran','Total honor '+R(ht)+' sudah '+Math.round(ht/lm*100)+'% dari batas '+R(lm)+'.')}
 var cr=[];try{cr=(cur&&cur.rows)||[]}catch(e){}
 if(V.cap>0)many('r','Kewajaran','Honor per bulan melebihi batas yang Anda tetapkan ('+R(V.cap)+')',cr.filter(function(x){return+x.satuan>V.cap}),function(x){return x.nama+' '+R(x.satuan)});
 /* konsistensi */
 var pr=null,bad=[];B.forEach(function(x){if(typeof x.sd!=='number'||isNaN(x.sd))return;if(pr!=null&&Math.abs(pr+(+x.pm||0)-(+x.pl||0)-x.sd)>1)bad.push(x);pr=x.sd});
 many('y','Konsistensi','Saldo BKU tidak sinambung (saldo ≠ saldo sebelumnya + penerimaan − pengeluaran)',bad,function(x){return tgl(x.iso)+' '+sh(x.ur)});
 var spj=cr.reduce(function(t,x){return t+(+x.satuan||0)},0);
 if(spj>0&&hon.length){var q=[0,0,0,0];hon.forEach(function(x){q[Math.floor((+x.iso.slice(5,7)-1)/3)]+=x.pl});
  q.forEach(function(v,i){if(v>0&&Math.abs(v-spj*3)>1)add('y','Konsistensi','Honor TW '+(i+1)+': BKU '+R(v)+' ≠ SPJ honor 3 bulan '+R(spj*3)+' (selisih '+R(v-spj*3)+'). Cocokkan daftar penerima SPJ dengan BKU.')})}
 try{var ab=JSON.stringify(cur.abs||{}).toUpperCase();if(cr.length&&ab.length>4){var no=cr.filter(function(x){return ab.indexOf(String(x.nama).toUpperCase())<0});many('y','Konsistensi','Penerima honor di SPJ yang belum ada di data absen',no,function(x){return x.nama})}}catch(e){}
 var C=comp();
 many('y','Konsistensi','Kode rekening belanja BKU yang tidak ada di RKAS',C.filter(function(c){return c.out}),function(c){return c.k+' '+R(c.real)});
 C.forEach(function(c){if(c.out||!c.plan)return;var p=c.real/c.plan*100;
  if(p>100)add('r','Pagu','Realisasi '+c.k+' ('+sh(c.ur)+') melebihi RKAS '+R(c.real-c.plan)+'.');
  else if(p>=V.warn)add('y','Pagu','Sisa pagu '+c.k+' ('+sh(c.ur)+') tinggal '+R(c.plan-c.real)+' ('+Math.round(100-p)+'%).')});
 if(!F.length)add('g','Hasil','Tidak ditemukan masalah pada data yang tersedia.');
 return{F:F,C:C}}

/* ---------- peringatan sebelum cetak ---------- */
var REQ={npsn:'NPSN',nsek:'Nama sekolah',kepsek:'Nama kepala sekolah',bend:'Nama bendahara',kota:'Kota / tempat surat',thn:'Tahun'};
function missing(){return Object.keys(REQ).filter(function(id){var e=$(id);return e&&!String(e.value||'').trim()}).map(function(id){return REQ[id]})}
var oPrint=window.print;
window.print=function(){var a=arguments,m=V.pre?missing():[];if(!m.length)return oPrint.apply(window,a);
 var h='<b>Data berikut belum diisi:</b><br>• '+m.join('<br>• ')+'<br><br>Tetap cetak?';
 if(typeof ask==='function')ask(h,1).then(function(y){if(y)oPrint.apply(window,a)});else if(confirm(m.join(', ')+' belum diisi. Tetap cetak?'))oPrint.apply(window,a)};

/* ---------- inti rekening koran v2: baca per kolom, uji saldo berjalan, rekonsiliasi bulanan ---------- */
var MON={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,agt:8,aug:8,ags:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12};
var DSRC='\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[\\/\\-.]\\d{1,2}[\\/\\-.]\\d{2,4}|\\d{1,2}[ \\-][A-Za-z]{3,9}[ \\-,]+\\d{2,4}';
function p2(n){return('0'+n).slice(-2)}
function num(s){if(typeof s==='number')return Math.abs(s);s=String(s==null?'':s).replace(/[^\d.,]/g,'');if(!s)return 0;
 var a=s.lastIndexOf('.'),b=s.lastIndexOf(',');
 if(a>-1&&b>-1)s=b>a?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
 else if(b>-1)s=(s.match(/,/g)||[]).length===1&&/,\d{1,2}$/.test(s)?s.replace(',','.'):s.replace(/,/g,'');
 else if(a>-1)s=(s.match(/\./g)||[]).length===1&&/\.\d{1,2}$/.test(s)?s:s.replace(/\./g,'');
 return parseFloat(s)||0}
function isNeg(s){if(typeof s==='number')return s<0;s=String(s==null?'':s).trim();return /^\(.*\)$/.test(s)||/^[-−]\s*\d/.test(s)}
function isMoney(t){t=String(t).trim().replace(/^\(|\)$/g,'').replace(/^[-+−]/,'').replace(/(DB|CR|DR)$/i,'');
 return /^\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?$/.test(t)||/^\d+[.,]\d{2}$/.test(t)}
function pd(v){if(v instanceof Date&&!isNaN(v))return v.getFullYear()+'-'+p2(v.getMonth()+1)+'-'+p2(v.getDate());
 if(typeof v==='number'){if(v>30000&&v<80000)return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);return''}
 var s=String(v||'').trim(),m,y,d,mo;
 function ok(y,mo,d){return y>=1990&&y<=2100&&mo>=1&&mo<=12&&d>=1&&d<=31?y+'-'+p2(mo)+'-'+p2(d):''}
 if(m=s.match(/(\d{4})-(\d{2})-(\d{2})/))return ok(+m[1],+m[2],+m[3]);
 if(m=s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/)){d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=2000;if(mo>12&&d<=12){var t=d;d=mo;mo=t}return ok(y,mo,d)}
 if(m=s.match(/(\d{1,2})[ \-]([A-Za-z]{3})[a-z]*[ \-,]+(\d{2,4})/)){mo=MON[m[2].toLowerCase()];if(!mo)return'';y=+m[3];if(y<100)y+=2000;return ok(y,mo,+m[1])}
 return''}
function stripDates(s){return s.replace(new RegExp(DSRC,'g'),function(x){return pd(x)?' ':x})}
function cleanU(s){return s.replace(/\s+/g,' ').replace(/^[\s\-]+|[\s\-]+$/g,'').trim()}

/* --- tahap 1: token & baris dari item teks PDF {s,x,y,w} --- */
function toks(items){var T=[];items.forEach(function(it){var s=String(it.s==null?'':it.s);if(!s.trim())return;var w=it.w>0?it.w:s.length*4,cw=w/Math.max(s.length,1),re=/\S+/g,m;
 while((m=re.exec(s)))T.push({s:m[0],x0:it.x+m.index*cw,x1:it.x+(m.index+m[0].length)*cw,y:it.y})});return T}
function lines(T){var L=[];T.slice().sort(function(a,b){return b.y-a.y||a.x0-b.x0}).forEach(function(t){var l=L.length&&Math.abs(L[L.length-1].y-t.y)<=2.2?L[L.length-1]:null;if(!l){l={y:t.y,a:[]};L.push(l)}l.a.push(t)});
 L.forEach(function(l){l.a.sort(function(a,b){return a.x0-b.x0});l.t=l.a.map(function(t){return t.s}).join(' ')});return L}
var STARTRX=new RegExp('^\\s*(?:'+DSRC+')');
function lastMoney(l){var m=l.a.filter(function(t){return isMoney(t.s)});return m.length?num(m[m.length-1].s):null}
function clusterKeys(v){v=v.slice().sort(function(a,b){return a-b});var C=[];v.forEach(function(k){var c=C[C.length-1];if(c&&k-c.hi<=10){c.hi=k;c.n++;c.sum+=k}else C.push({lo:k,hi:k,n:1,sum:k})});C.forEach(function(c){c.m=c.sum/c.n});return C}

/* parsePages: pages = [ [items], [items] ] -> {rows, saldoAwal, footer, meta} */
function parsePages(pages){var recs=[],saldoAwal=null,footer=null,metaTxt=[],orderKD=false;
 pages.forEach(function(items){var cur=null;
  lines(toks(items)).forEach(function(l){var t=l.t;
   if(/saldo\s*awal/i.test(t)&&!STARTRX.test(t)){var v=lastMoney(l);if(v!=null)saldoAwal=v;cur=null;return}
   if(/^(saldo\s*akhir|ending\s*balance|closing\s*balance|total\b|jumlah\b)/i.test(t)&&!STARTRX.test(t)){if(/^saldo/i.test(t)||/^(ending|closing)/i.test(t)){var f=lastMoney(l);if(f!=null)footer=f}cur=null;return}
   if(/(debet|debit)/i.test(t)&&/(kredit|credit)/i.test(t)){var dx=null,kx=null;l.a.forEach(function(k){if(/^(debet|debit)$/i.test(k.s))dx=k.x0;if(/^(kredit|credit)$/i.test(k.s))kx=k.x0});if(dx!=null&&kx!=null)orderKD=kx<dx;cur=null;return}
   if(/^(halaman|page|mutasi\s*rekening|bersambung|tgl\s*posting|tanggal\s*posting|tanggal\s+transaksi\b)/i.test(t)){cur=null;return}
   var m=t.match(STARTRX);
   if(m&&pd(m[0])){cur={iso:pd(m[0]),lines:[l]};recs.push(cur);return}
   if(cur)cur.lines.push(l);else metaTxt.push(t)})});
 /* kolom angka: dikelompokkan dari posisi tengah / tepi kanan angka */
 var all=[];recs.forEach(function(r){r.lines.forEach(function(l){l.a.forEach(function(t){if(isMoney(t.s)){t.neg=isNeg(t.s);t.v=num(t.s);all.push(t);r.m=1}})})});
 var best=null;['c','r'].forEach(function(rep){var K=all.map(function(t){return rep==='c'?(t.x0+t.x1)/2:t.x1}),C=clusterKeys(K),big=C.filter(function(c){return c.n>=2}),sc=(big.length||C.length)*1000+C.reduce(function(a,c){return a+(c.hi-c.lo)},0);
  if(!best||sc<best.sc)best={rep:rep,C:C,sc:sc}});
 var cols=[];if(best){cols=best.C.slice().sort(function(a,b){return b.n-a.n}).slice(0,3).sort(function(a,b){return a.m-b.m})}
 function colOf(t){if(!best)return-1;var k=best.rep==='c'?(t.x0+t.x1)/2:t.x1,bi=-1,bd=1e9;cols.forEach(function(c,i){var d=Math.abs(k-c.m);if(d<bd){bd=d;bi=i}});return bd<=Math.max(12,0)+((cols[bi]&&(cols[bi].hi-cols[bi].lo))||0)?bi:-1}
 var nc=cols.length,raw=[];
 recs.forEach(function(r){var o={iso:r.iso,D:null,K:null,M:null,S:null,neg:false,hint:'',u:'',w:''},us=[],first=true;
  r.lines.forEach(function(l,li){l.a.forEach(function(t,ti){
   if(li===0&&first&&pd(t.s+' '+(l.a[ti+1]?l.a[ti+1].s:'')+' '+(l.a[ti+2]?l.a[ti+2].s:''))&&ti<3&&!isMoney(t.s)){us.push(t.s);return}
   us.push(t.s)})});
  /* angka -> kolom */
  r.lines.forEach(function(l){l.a.forEach(function(t){if(!isMoney(t.s))return;var c=colOf(t);if(c<0)return;t.col=c;
   var key=nc===3?['D','K','S'][c]:nc===2?['M','S'][c]:'M';if(nc===3&&orderKD&&c<2)key=c===0?'K':'D';if(o[key]==null){o[key]=t.v;if(t.neg)o.neg=o.neg||key==='M'}})});
  var tx=r.lines.map(function(l){return l.t}).join(' ');if(/\b(DB|DR|DEBET|DEBIT)\b/.test(tx))o.hint='d';else if(/\b(CR|KREDIT|CREDIT)\b/.test(tx))o.hint='k';
  /* uraian: buang tanggal, angka kolom, strip '-' di zona angka */
  var amtX=cols.length?cols[0].lo-40:1e9,parts=[];
  r.lines.forEach(function(l){var ps=[];l.a.forEach(function(t){if(t.col!=null)return;if(isMoney(t.s)&&t.x0>=amtX&&colOf(t)>-1)return;if(t.s==='-'&&t.x0>=amtX)return;ps.push(t.s)});parts.push(ps.join(' '))});
  o.u=cleanU(stripDates(parts.join(' ')));
  raw.push(o)});
 return{raw:raw,saldoAwal:saldoAwal,footer:footer,meta:metaOf(metaTxt.join(' | ')),nc:nc}}
function metaOf(t){var m=function(r,i){var x=t.match(r);return x?(x[i||1]||'').trim():''},p=t.match(/Tanggal Data\s*:?\s*(\d{1,2} \w{3,9} \d{4})\s*s\.?\s*d\.?\s*(\d{1,2} \w{3,9} \d{4})/i);
 return{rek:m(/No\.?\s*Rekening\s*:?\s*([\d\-]{6,})/i),nama:m(/Nama\s*:\s*(.+?)(?:\s+Cabang|\s*\||$)/i),dari:p?pd(p[1]):'',sampai:p?pd(p[2]):''}}

/* --- tahap 2: tentukan debet/kredit memakai saldo berjalan --- */
function resolve(raw,saldoAwal,footer){var warn=[],rows=[],prev=saldoAwal;
 if(raw.length>1&&raw[0].iso>raw[raw.length-1].iso){raw=raw.slice().reverse();prev=null;warn.push('Urutan file dari terbaru ke terlama — dibalik otomatis')}
 raw.forEach(function(o,i){var s=o.S,db=0,kr=0,w='';
  if(o.D!=null||o.K!=null){db=o.D||0;kr=o.K||0}
  else if(o.M!=null){var a=o.M;
   if(s!=null&&prev!=null){if(Math.abs(prev+a-s)<1)kr=a;else if(Math.abs(prev-a-s)<1)db=a;else{if(o.neg||o.hint==='d')db=a;else kr=a}}
   else if(o.neg||o.hint==='d')db=a;else if(o.hint==='k')kr=a;else{kr=a;w='arah mutasi (debet/kredit) tidak pasti'}}
  if(s!=null&&prev!=null&&Math.abs(prev+kr-db-s)>=1){var a2=db||kr;
   if(a2&&Math.abs(prev+a2-s)<1){kr=a2;db=0;w='kolom debet/kredit dikoreksi memakai saldo'}
   else if(a2&&Math.abs(prev-a2-s)<1){db=a2;kr=0;w='kolom debet/kredit dikoreksi memakai saldo'}
   else if(!a2){var d=s-prev;if(Math.abs(d)>=1){if(d>0)kr=d;else db=-d;w='nominal diturunkan dari selisih saldo'}}
   else w='saldo tidak sinambung (selisih '+Math.round(prev+kr-db-s)+')'}
  if(!db&&!kr)return;
  var sd=s!=null?s:(prev!=null?prev+kr-db:null);
  if(prev==null&&s!=null&&!i){saldoAwal=s-kr+db}
  rows.push({iso:o.iso,u:o.u,db:db,kr:kr,sd:sd,w:w});prev=sd!=null?sd:prev});
 return finish(rows,saldoAwal,footer,warn)}
function finish(rows,saldoAwal,footer,warn){var sdb=0,skr=0;rows.forEach(function(r){sdb+=r.db;skr+=r.kr});
 var lastSd=rows.length?rows[rows.length-1].sd:null,tercetak=footer!=null?footer:lastSd,hit=saldoAwal!=null?saldoAwal+skr-sdb:null,
 breaks=rows.filter(function(r){return r.w&&/sinambung/.test(r.w)}).length;
 var chk={awal:saldoAwal,sdb:sdb,skr:skr,hit:hit,tercetak:tercetak,lastSd:lastSd,diff:(hit!=null&&tercetak!=null)?hit-tercetak:null,breaks:breaks,fix:rows.filter(function(r){return r.w}).length};
 chk.ok=chk.diff!=null&&Math.abs(chk.diff)<1&&!breaks&&(footer==null||lastSd==null||Math.abs(footer-lastSd)<1);
 return{rows:rows,chk:chk,warn:warn||[]}}

/* --- Excel / CSV: grid -> baris --- */
function parseGrid(A){var h=-1,c={};
 for(var i=0;i<Math.min(A.length,40);i++){var j=A[i].map(function(x){return String(x).toLowerCase()}).join('|');if(/tanggal|tgl|date/.test(j)&&/debet|debit|kredit|credit|mutasi|jumlah|amount|saldo/.test(j)){h=i;break}}
 if(h<0)throw new Error('Baris judul kolom (Tanggal, Debet/Kredit, Saldo) tidak ditemukan');
 A[h].forEach(function(x,i){var t=String(x).toLowerCase();if(c.t==null&&/tanggal|tgl|date/.test(t))c.t=i;else if(c.u==null&&/keterangan|uraian|remark|deskripsi|transaksi|description|berita/.test(t))c.u=i;else if(c.d==null&&/debet|debit|keluar|^db/.test(t))c.d=i;else if(c.k==null&&/kredit|credit|masuk|^cr/.test(t))c.k=i;else if(c.m==null&&/mutasi|jumlah|amount/.test(t))c.m=i;else if(c.s==null&&/saldo|balance/.test(t))c.s=i});
 var raw=[],sa=null,footer=null;
 for(var r=h+1;r<A.length;r++){var w=A[r],txt=w.join(' ');
  if(/saldo\s*awal/i.test(txt)&&!pd(w[c.t])){var nums=w.filter(function(x){return x!==''&&(typeof x==='number'||isMoney(x))});if(nums.length)sa=num(nums[nums.length-1]);continue}
  var iso=pd(w[c.t]);if(!iso){if(/^\s*saldo\s*akhir/i.test(String(w[0]||w[c.u]||''))&&c.s!=null&&w[c.s]!=='')footer=num(w[c.s]);continue}
  var o={iso:iso,D:null,K:null,M:null,S:c.s!=null&&w[c.s]!==''?num(w[c.s]):null,neg:false,hint:'',u:c.u!=null?String(w[c.u]).replace(/\s+/g,' ').trim():''};
  if(c.d!=null&&w[c.d]!==''&&num(w[c.d]))o.D=num(w[c.d]);if(c.k!=null&&w[c.k]!==''&&num(w[c.k]))o.K=num(w[c.k]);
  if(o.D==null&&o.K==null&&c.m!=null&&w[c.m]!==''){var v=w[c.m];if(num(v)){o.M=num(v);o.neg=isNeg(v);var tx=String(v);if(/\bDB\b|\bDR\b|DEBIT/i.test(tx))o.hint='d';else if(/\bCR\b|CREDIT|KREDIT/i.test(tx))o.hint='k'}}
  if(o.D==null&&o.K==null&&o.M==null&&!(o.S!=null))continue;
  if(c.d!=null&&c.k!=null&&o.D==null&&o.K==null)o.D=0;
  raw.push(o)}
 return{raw:raw,saldoAwal:sa,footer:footer,meta:{}}}

/* --- rekonsiliasi dengan BKU --- */
var DAY=864e5;function T_(iso){return new Date(iso+'T00:00:00Z').getTime()}
function isSaldoRow(x){return /^\s*saldo\s+(bank|tunai|kas|awal)/i.test(x.ur||'')}
function bnet(x){return(+x.pm||0)-(+x.pl||0)}
function isTaxRow(x){return /\b(ppn|pph|pajak)\b/i.test(x.ur||'')}
function subs(a){var r=[{s:0,l:[]}];a.forEach(function(c){var n=r.length;for(var i=0;i<n;i++)r.push({s:r[i].s+c.v,l:r[i].l.concat([c])})});return r}
function subsetFind(C,amt){var Q=C.slice(0,22),h=Q.length>>1,Lh=subs(Q.slice(0,h)),Rh=subs(Q.slice(h)),mp={};
 Rh.forEach(function(e){var z=Math.round(e.s*100);if(!(z in mp)||e.l.length<mp[z].l.length)mp[z]=e});
 var best=null;for(var j=0;j<Lh.length;j++){var e=mp[Math.round((amt-Lh[j].s)*100)];if(e){var l=Lh[j].l.concat(e.l);if(l.length&&(!best||l.length<best.length))best=l}}return best}
function ym(iso){return iso.slice(0,7)}
function recon(B,rows){var W=7*DAY,bu=B.map(function(x){return{x:x,i:0}}),n=B.length,used=new Array(n),bused=new Array(rows.length),G=[];
 var cand=[];B.forEach(function(x,i){if(!isSaldoRow(x)&&bnet(x))cand.push({i:i,v:bnet(x),iso:x.iso})});
 function take(bi,ids,how){bi.forEach(function(k){bused[k]=1});ids.forEach(function(i){used[i]=1});
  var dd=0;bi.forEach(function(k){ids.forEach(function(i){dd=Math.max(dd,Math.round(Math.abs(T_(rows[k].iso)-T_(B[i].iso))/DAY))})});
  G.push({bank:bi,bku:ids,how:how,dd:dd})}
 function freeC(f){return cand.filter(function(c){return!used[c.i]&&(!f||f(c))})}
 function a_(r){return r.kr-r.db}
 /* P0: total harian bank = total harian BKU */
 var dates={};rows.forEach(function(r,k){(dates[r.iso]=dates[r.iso]||[]).push(k)});
 Object.keys(dates).sort().forEach(function(d){var bk=dates[d].filter(function(k){return!bused[k]}),sb=bk.reduce(function(t,k){return t+a_(rows[k])},0),cs=freeC(function(c){return c.iso===d});
  if(bk.length&&cs.length&&Math.abs(sb)>=1&&Math.abs(cs.reduce(function(t,c){return t+c.v},0)-sb)<1)take(bk,cs.map(function(c){return c.i}),'net tanggal sama')});
 /* P1: per mutasi bank */
 rows.forEach(function(r,k){if(bused[k])return;var a=a_(r),t=T_(r.iso),hit=null,how='';
  var same=freeC(function(c){return c.iso===r.iso}),win=freeC(function(c){return Math.abs(T_(c.iso)-t)<=W||ym(c.iso)===ym(r.iso)}).sort(function(p,q){return Math.abs(T_(p.iso)-t)-Math.abs(T_(q.iso)-t)});
  function one(L){for(var i=0;i<L.length;i++)if(Math.abs(L[i].v-a)<1)return[L[i]];return null}
  function grp(L){var g={},o=null;L.forEach(function(c){(g[c.iso]=g[c.iso]||[]).push(c)});Object.keys(g).some(function(d){if(g[d].length>1&&Math.abs(g[d].reduce(function(s,c){return s+c.v},0)-a)<1){o=g[d];return true}});return o}
  (hit=one(same))&&(how='1 baris')||(hit=grp(same))&&(how='1 tanggal')||(same.length>1&&(hit=subsetFind(same,a))&&(how='beberapa baris'))||
  (hit=one(win))&&(how='1 baris')||(hit=grp(win))&&(how='1 tanggal')||(win.length>1&&(hit=subsetFind(win,a))&&(how='beberapa baris'));
  if(hit)take([k],hit.map(function(c){return c.i}),how)});
 /* P2: beberapa mutasi bank = satu baris BKU */
 cand.forEach(function(c){if(used[c.i])return;var t=T_(c.iso),P=[];rows.forEach(function(r,k){if(!bused[k]&&(Math.abs(T_(r.iso)-t)<=W||ym(r.iso)===ym(c.iso)))P.push({i:k,v:a_(r)})});
  if(P.length<2)return;var h=subsetFind(P,c.v);if(h&&h.length>1)take(h.map(function(p){return p.i}),[c.i],'gabungan mutasi bank')});
 /* hasil */
 var rs=rows.map(function(r,k){return{b:r,ok:!!bused[k],n:0,how:'',dd:0}});
 G.forEach(function(g){g.bank.forEach(function(k){rs[k].n=g.bku.length;rs[k].how=g.how;rs[k].dd=g.dd})});
 /* baris BKU tanpa mutasi bank (PPN terima-setor yang saling meniadakan dipisah) */
 var mn=rows.reduce(function(m,b){return b.iso<m?b.iso:m},'9999'),mx=rows.reduce(function(m,b){return b.iso>m?b.iso:m},'0000'),nb=[],transit=[],tm={};
 B.forEach(function(x,i){if(used[i]||isSaldoRow(x)||!(+x.pl>0||+x.pm>0))return;
  if(isTaxRow(x)){var k=x.iso+'|'+(x.pm||x.pl);(tm[k]=tm[k]||{pm:[],pl:[]})[x.pm>0?'pm':'pl'].push(i);return}
  if(x.iso>=mn&&x.iso<=mx)nb.push(i)});
 Object.keys(tm).forEach(function(k){var g=tm[k],z=Math.min(g.pm.length,g.pl.length);for(var q=0;q<g.pm.length;q++)if(q<z){transit.push(g.pm[q]);transit.push(g.pl[q])}else nb.push(g.pm[q]);
  for(var q2=z;q2<g.pl.length;q2++)nb.push(g.pl[q2])});
 nb=nb.filter(function(i){return B[i].iso>=mn&&B[i].iso<=mx}).sort(function(a,b){return a-b});
 return{rs:rs,G:G,nb:nb,transit:transit,B:B,mn:mn,mx:mx,used:used}}

/* --- saldo per bulan --- */
function monthly(R,bank,tunai){var rows=bank.rows,chk=bank.chk;if(!rows.length)return null;var B=R.B,yr=rows[0].iso.slice(0,4),out=[],awalB=0;
 B.forEach(function(x){if(/^\s*saldo\s+bank/i.test(x.ur||''))awalB+=bnet(x)});
 var selAwal=(chk.awal||0)-awalB,last=+rows[rows.length-1].iso.slice(5,7),lastY=rows[rows.length-1].iso.slice(0,4);
 var bmo=function(iso){return+iso.slice(5,7)};
 var unB={},unK={},tim=[];
 R.rs.forEach(function(r,k){if(!r.ok)unB[k]=1});R.nb.forEach(function(i){unK[i]=1});
 for(var m=1;m<=12;m++){if(yr===lastY&&m>last)break;var end=yr+'-'+p2(m)+'-31',mi=yr+'-'+p2(m);
  var mIn=0,mOut=0,bs=chk.awal,bn=0;
  rows.forEach(function(r){if(r.iso<=end){bs=r.sd!=null?r.sd:bs}if(r.iso.slice(0,7)===mi){mIn+=r.kr;mOut+=r.db}});
  var ke=0;B.forEach(function(x){if(x.iso<=end)ke+=bnet(x)});
  var k=ke-(+tunai||0),sel=bs-k,bers=sel-selAwal,ub=0,uk=0,ubn=0,ukn=0,tg=0;
  R.rs.forEach(function(r,i){if(!r.ok&&r.b.iso<=end){ub+=r.b.kr-r.b.db;ubn++}});
  R.nb.forEach(function(i){if(B[i].iso<=end){uk+=bnet(B[i]);ukn++}});
  R.G.forEach(function(g){var bb=0,kk=0;g.bank.forEach(function(q){if(rows[q].iso<=end)bb+=rows[q].kr-rows[q].db});g.bku.forEach(function(q){if(B[q].iso<=end)kk+=bnet(B[q])});tg+=bb-kk});
  var resid=bers-(ub-uk+tg);
  var st=Math.abs(bers)<1?'ok':Math.abs(resid)<1?'jelas':'cek',why=[];
  if(ubn)why.push(ubn+' mutasi bank belum di BKU (Rp '+Math.round(ub).toLocaleString('id-ID')+')');if(ukn)why.push(ukn+' baris BKU belum ada di bank (Rp '+Math.round(uk).toLocaleString('id-ID')+')');if(Math.abs(tg)>=1)why.push('beda tanggal catat lintas bulan (Rp '+Math.round(tg).toLocaleString('id-ID')+')');
  out.push({m:m,iso:mi,masuk:mIn,keluar:mOut,bank:bs,bku:k,sel:sel,bers:bers,resid:resid,st:st,why:why})}
 return{months:out,selAwal:selAwal,awalB:awalB}}
var RK={parsePages:parsePages,parseGrid:parseGrid,resolve:resolve,recon:recon,monthly:monthly,num:num,pd:pd,isMoney:isMoney};


/* ---------- pembaca file, penyimpanan & ekspor ---------- */
var BK={rows:[],file:'',meta:{},chk:null,warn:[]},RKK='bosp_rekkor_v1';
try{var sv0=jget(RKK,null);if(sv0&&sv0.rows&&sv0.rows.length)BK=sv0}catch(e){}
function bkSave(){try{localStorage.setItem(RKK,JSON.stringify(BK))}catch(e){}}
async function fromPdf(buf){if(!window.pdfjsLib)throw new Error('pdf.js belum termuat (periksa koneksi internet)');
 if(pdfjsLib.GlobalWorkerOptions&&!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 var pdf=await pdfjsLib.getDocument({data:buf}).promise,pages=[];
 for(var p=1;p<=pdf.numPages;p++){var tc=await(await pdf.getPage(p)).getTextContent();
  pages.push(tc.items.filter(function(i){return Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01}).map(function(i){return{s:String(i.str),x:i.transform[4],y:i.transform[5],w:i.width}}))}
 var P=parsePages(pages),r=resolve(P.raw,P.saldoAwal,P.footer);r.meta=P.meta;return r}
function fromSheet(wb){var err=null;
 for(var i=0;i<wb.SheetNames.length;i++){try{var A=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[i]],{header:1,raw:true,defval:''}),P=parseGrid(A),r=resolve(P.raw,P.saldoAwal,P.footer);r.meta={};return r}catch(e){err=e}}
 throw err||new Error('Sheet tidak terbaca')}
window.bvFile=function(inp){var f=inp.files&&inp.files[0];if(!f)return;toast_('Membaca '+f.name+'…');
 f.arrayBuffer().then(function(buf){return/\.pdf$/i.test(f.name)?fromPdf(buf):fromSheet(XLSX.read(buf,{type:'array'}))}).then(function(r){
  if(!r.rows.length)throw new Error('Tidak ada baris transaksi yang terbaca');BK={rows:r.rows,file:f.name,meta:r.meta||{},chk:r.chk,warn:r.warn||[]};bkSave();render();
  toast_(r.rows.length+' mutasi terbaca — '+(r.chk.ok?'saldo berjalan cocok, hitungan akurat':'ada selisih saldo, periksa hasilnya'))}).catch(function(e){toast_('Gagal membaca: '+(e.message||e))});inp.value=''};
window.bvClr=function(){if(!confirm('Hapus data rekening koran yang sudah diimpor? (BKU tidak terpengaruh)'))return;BK={rows:[],file:'',meta:{},chk:null,warn:[]};try{localStorage.removeItem(RKK)}catch(e){}render()};
function MR(){var B=raw();if(!BK.rows.length)return null;var R=recon(B,BK.rows);return{R:R,M:B.length?monthly(R,BK,V.tunai):null,B:B}}
window.bvDraft=function(all){if(!BK.rows.length)return;var X=MR(),a=[['DRAF BKU DARI REKENING KORAN — '+BK.file],['Periksa & lengkapi uraian, kode rekening dan nomor bukti sebelum dipakai'],[],['Tanggal','Uraian','Penerimaan','Pengeluaran','Saldo bank','Status']];
 X.R.rs.forEach(function(r){if(all||!r.ok)a.push([tgl(r.b.iso),r.b.u,r.b.kr||'',r.b.db||'',r.b.sd==null?'':r.b.sd,r.ok?'sudah ada di BKU':'belum ada di BKU'])});
 var ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16},{wch:16},{wch:20}];var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Draf BKU');XLSX.writeFile(wb,'Draf_BKU_dari_Rekening_Koran.xlsx')};
window.bvRekon=function(){var X=MR();if(!X||!X.M)return toast_('Impor BKU di menu Persiapan SP3B dulu');var c=BK.chk,wb=XLSX.utils.book_new(),
 a=[['REKONSILIASI REKENING KORAN vs BKU — '+BK.file],['Saldo awal rekening',c.awal],['Saldo awal BKU (bank)',X.M.awalB],['Selisih saldo awal (tetap)',X.M.selAwal],[],['Bulan','Masuk bank','Keluar bank','Saldo bank','Saldo BKU','Selisih','Selisih bersih','Status','Keterangan']];
 X.M.months.forEach(function(m){a.push([m.iso,m.masuk,m.keluar,m.bank,m.bku,m.sel,m.bers,{ok:'SINKRON',jelas:'TERJELASKAN',cek:'PERIKSA'}[m.st],m.why.join('; ')])});
 var w1=XLSX.utils.aoa_to_sheet(a);w1['!cols']=[{wch:10},{wch:16},{wch:16},{wch:16},{wch:16},{wch:16},{wch:16},{wch:14},{wch:70}];XLSX.utils.book_append_sheet(wb,w1,'Rekonsiliasi');
 var b=[['Tanggal','Uraian bank','Masuk','Keluar','Saldo','Status','Baris BKU','Cara cocok','Beda hari']];X.R.rs.forEach(function(r){b.push([tgl(r.b.iso),r.b.u,r.b.kr||'',r.b.db||'',r.b.sd,r.ok?'ADA DI BKU':'BELUM DI BKU',r.n||'',r.how,r.ok?r.dd:''])});
 var w2=XLSX.utils.aoa_to_sheet(b);w2['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16},{wch:16},{wch:16},{wch:10},{wch:22},{wch:9}];XLSX.utils.book_append_sheet(wb,w2,'Mutasi Bank');
 var d=[['Tanggal','Uraian BKU','Penerimaan','Pengeluaran']];X.R.nb.forEach(function(i){var x=X.B[i];d.push([tgl(x.iso),x.ur,x.pm||'',x.pl||''])});
 var w3=XLSX.utils.aoa_to_sheet(d);w3['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,w3,'BKU tanpa mutasi bank');XLSX.writeFile(wb,'Rekonsiliasi_Rekening_Koran_vs_BKU.xlsx')};
window.bvToBku=function(m){var X=MR();if(!X||!X.M)return;var r=X.M.months.filter(function(z){return z.m===m})[0];if(!r)return;
 window.go('bku');setTimeout(function(){try{var s=function(id,v){var e=$(id);if(e){e.value='Rp '+N(Math.max(0,v));}};
  if($('bk_bulan'))$('bk_bulan').value=BKU_M[m-1];
  try{if(spMeta&&spMeta.npsn&&!$('bk_npsn').value){$('bk_npsn').value=spMeta.npsn;bkuCari()}}catch(e){}
  s('bk_silpa',X.M.awalB);s('bk_awal',BK.chk.awal||0);s('bk_akhir',r.bank);s('bk_bku',r.bku);bkuHit();
  toast_('Saldo '+BLN[m-1]+' diisi dari rekening koran — lengkapi NPSN bila perlu, lalu Simpan')}catch(e){toast_('Gagal mengisi form Cek Pengerjaan BKU')}},120)};

function rkHtml(){var B0=raw(),rg=B0.length?B0.map(function(x){return x.iso}).sort():[],h='',tn=V.tunai||0;
 var st='<style>.rk-s{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.rk-c{flex:1 1 140px;border:1px solid #d6e0f5;border-radius:10px;padding:8px 10px;background:#f7faff}.rk-c b{display:block;font-size:14px;color:#0b3d91}.rk-c small{color:#5a6f99;font-size:11px}.rk-ok,.rk-bd{border-radius:10px;padding:8px 12px;margin:8px 0;font-size:12.5px;line-height:1.5}.rk-ok{background:#e8f7ee;color:#15803d;border:1px solid #b7e4c7}.rk-bd{background:#fdeaea;color:#b91c1c;border:1px solid #f5b5b5}.rk-wn{background:#fff7e6;color:#92400e;border:1px solid #f5d9a6;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:12px;line-height:1.5}</style>';
 h+=st+'<div class="bv-box"><h3>1. Import Rekening Koran (Excel / CSV / PDF)</h3><div class="bv-tl"><input type="file" accept=".xlsx,.xls,.csv,.pdf" onchange="bvFile(this)"><label>Saldo kas tunai BKU (bila ada) Rp <input value="'+N(tn)+'" style="width:110px" inputmode="numeric" onchange="bvSet(\'tunai\',this.value)"></label>'+(BK.rows.length?'<button class="btn" onclick="bvClr()">🗑 Hapus data rek. koran</button>':'')+'</div>'
 +'<div class="x-nt">Kolom Debet / Kredit / Saldo dibaca <b>per posisi kolom</b>, lalu <b>diuji dengan saldo berjalan</b> (saldo awal + masuk − keluar = saldo akhir) sehingga arah dan nominal mutasi terverifikasi. Mutasi bank dicocokkan dengan BKU per tanggal (netto, termasuk PPN SIPLah yang saling meniadakan), per baris, atau gabungan beberapa baris. Bunga bank yang dicatat akhir bulan tetap dikenali. Data hanya dibandingkan dan dibuatkan draf Excel; <b>BKU Anda tidak diubah</b>.<br>Data BKU yang terbaca: <b>'+B0.length+' baris</b>'+(rg.length?' ('+tgl(rg[0])+' s.d. '+tgl(rg[rg.length-1])+')':' — impor BKU dulu di menu Persiapan SP3B')+'.</div>';
 if(!BK.rows.length)return h;
 var c=BK.chk||{},m=BK.meta||{},X=MR(),ok=X.R.rs.filter(function(r){return r.ok}).length;
 h+='<div class="x-nt"><b>'+E(BK.file)+'</b>'+(m.nama?' — '+E(m.nama):'')+(m.rek?' — Rek. '+E(m.rek):'')+(m.dari?' — periode '+tgl(m.dari)+' s.d. '+tgl(m.sampai):'')+'</div>';
 h+='<div class="rk-s"><div class="rk-c"><small>Saldo awal</small><b>'+(c.awal==null?'-':R(c.awal))+'</b></div><div class="rk-c"><small>Total masuk ('+BK.rows.filter(function(r){return r.kr}).length+')</small><b style="color:'+CL.g+'">'+R(c.skr)+'</b></div><div class="rk-c"><small>Total keluar ('+BK.rows.filter(function(r){return r.db}).length+')</small><b style="color:'+CL.r+'">'+R(c.sdb)+'</b></div><div class="rk-c"><small>Saldo akhir (hitungan)</small><b>'+(c.hit==null?'-':R(c.hit))+'</b></div><div class="rk-c"><small>Saldo akhir (tercetak)</small><b>'+(c.tercetak==null?'-':R(c.tercetak))+'</b></div></div>';
 h+=c.ok?'<div class="rk-ok">✔ <b>Hitungan rekening koran akurat</b> — '+BK.rows.length+' mutasi, saldo berjalan nyambung di setiap baris dan saldo akhir hitungan sama dengan saldo akhir rekening.</div>'
  :'<div class="rk-bd">✖ <b>Hitungan belum cocok</b> — selisih saldo akhir '+(c.diff==null?'(saldo awal/akhir tidak terbaca)':R(c.diff))+(c.breaks?', '+c.breaks+' baris saldo tidak nyambung (kemungkinan ada mutasi yang tidak terbaca)':'')+'. Periksa file atau impor ulang.</div>';
 var wr=(BK.warn||[]).concat(BK.rows.filter(function(r){return r.w}).slice(0,6).map(function(r){return tgl(r.iso)+': '+r.w}));
 if(wr.length)h+='<div class="rk-wn">⚠ '+wr.map(E).join('<br>⚠ ')+'</div>';
 if(B0.length&&X.M){var M=X.M;
  h+='<h3 style="margin-top:14px">Rekonsiliasi saldo per bulan (rekening koran vs BKU)</h3>';
  if(Math.abs(M.selAwal)>=1)h+='<div class="rk-wn">Saldo awal rekening <b>'+R(c.awal)+'</b> berbeda dengan saldo awal BKU <b>'+R(M.awalB)+'</b> → selisih tetap <b>'+R(M.selAwal)+'</b>. Selisih ini dikeluarkan dari kolom <i>Selisih bersih</i>. Bila berasal dari SiLPA/dana lain yang belum dicatat, lengkapi di BKU.</div>';
  h+='<div class="sp-tw" style="overflow:auto"><table class="xt"><tr><th>Bulan</th><th>Masuk bank</th><th>Keluar bank</th><th>Saldo bank</th><th>Saldo BKU</th><th>Selisih</th><th>Selisih bersih</th><th>Status</th><th>Keterangan</th><th></th></tr>'
  +M.months.map(function(z){var col=z.st==='ok'?CL.g:z.st==='jelas'?CL.y:CL.r,lb=z.st==='ok'?'SINKRON':z.st==='jelas'?'TERJELASKAN':'PERIKSA';
   return'<tr><td>'+BLN[z.m-1]+'</td><td class="n">'+N(z.masuk)+'</td><td class="n">'+N(z.keluar)+'</td><td class="n">'+N(z.bank)+'</td><td class="n">'+N(z.bku)+'</td><td class="n">'+N(z.sel)+'</td><td class="n"><b>'+N(z.bers)+'</b></td><td><span class="xp" style="background:'+col+'">'+lb+'</span></td><td style="font-size:11.5px;text-align:left">'+(z.why.length?E(z.why.join('; ')):(z.st==='cek'?'Selisih Rp '+N(z.resid)+' tidak terjelaskan — periksa saldo/tunai BKU':'-'))+'</td><td><button class="btn" onclick="bvToBku('+z.m+')" title="Isi form Cek Pengerjaan BKU dengan saldo bulan ini">↗ Cek BKU</button></td></tr>'}).join('')+'</table></div>'}
 h+='<div class="bv-tl" style="margin-top:12px"><b>'+BK.rows.length+' mutasi</b>, <span style="color:'+CL.g+'">'+ok+' cocok dengan BKU</span>, <span style="color:'+CL.r+'">'+(BK.rows.length-ok)+' belum ada di BKU</span>, '+X.R.nb.length+' baris BKU tanpa mutasi bank (cek tunai / belum cair)'+(X.R.transit.length?', '+X.R.transit.length+' baris PPN transit':'')+'<button class="btn g" onclick="bvDraft(0)">📗 Draf BKU (yang belum ada)</button><button class="btn" onclick="bvDraft(1)">📗 Semua mutasi</button><button class="btn y" onclick="bvRekon()">📗 Export Rekonsiliasi</button></div>'
 +'<div class="sp-tw" style="max-height:360px;overflow:auto"><table class="xt"><tr><th>Tanggal</th><th>Uraian bank</th><th>Masuk</th><th>Keluar</th><th>Saldo</th><th>Status</th></tr>'+X.R.rs.slice(0,300).map(function(r){return'<tr><td>'+tgl(r.b.iso)+'</td><td>'+E(sh(r.b.u)||'(tanpa uraian)')+(r.b.w?' <span title="'+E(r.b.w)+'">⚠</span>':'')+'</td><td class="n">'+(r.b.kr?N(r.b.kr):'')+'</td><td class="n">'+(r.b.db?N(r.b.db):'')+'</td><td class="n">'+(r.b.sd==null?'':N(r.b.sd))+'</td><td><span class="xp" style="background:'+(r.ok?CL.g:CL.r)+'">'+(r.ok?'ADA DI BKU ('+r.n+' baris'+(r.dd>0?', ±'+r.dd+' hr':'')+')':'BELUM DI BKU')+'</span></td></tr>'}).join('')+'</table></div>';
 if(X.R.nb.length)h+='<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700;font-size:13px">Baris BKU tanpa mutasi bank ('+X.R.nb.length+')</summary><div class="sp-tw" style="max-height:260px;overflow:auto"><table class="xt"><tr><th>Tanggal</th><th>Uraian BKU</th><th>Penerimaan</th><th>Pengeluaran</th></tr>'+X.R.nb.slice(0,150).map(function(i){var x=X.B[i];return'<tr><td>'+tgl(x.iso)+'</td><td style="text-align:left">'+E(sh(x.ur))+'</td><td class="n">'+(x.pm?N(x.pm):'')+'</td><td class="n">'+(x.pl?N(x.pl):'')+'</td></tr>'}).join('')+'</table></div></details>';
 return h}

window.bvXls=function(){var d=checks(),a=[['HASIL VALIDASI DATA BOSP'],[],['Tingkat','Kelompok','Temuan']];d.F.forEach(function(f){a.push([{r:'MERAH',y:'KUNING',g:'OK'}[f.lv],f.g,f.t])});
 var ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=[{wch:10},{wch:14},{wch:120}];var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Validasi');XLSX.writeFile(wb,'Hasil_Validasi_BOSP.xlsx')};
window.bvSet=function(k,v){V[k]=k==='pre'?(v?1:0):(+String(v).replace(/\D/g,'')||0);sv();render()};

/* ---------- tampilan ---------- */
var CL={r:'#dc2626',y:'#f59e0b',g:'#17a34a'},LB={r:'✖ PERLU DIPERBAIKI',y:'▲ PERIKSA',g:'● OK'};
function render(){var el=$('bv_body');if(!el)return;var B0=raw(),h='';
 var rg=B0.length?B0.map(function(x){return x.iso}).sort():[];
 h+=rkHtml();
 h+='</div><div class="bv-box"><h3>2. Penyimpanan IndexedDB & Riwayat Perubahan</h3><div class="bv-tl"><span id="bv_st">Memuat…</span><button class="btn y" onclick="bvRestore()">♻ Pulihkan dari IndexedDB</button><label><input type="checkbox" '+(V.pre?'checked':'')+' onchange="bvSet(\'pre\',this.checked)"> Peringatan sebelum cetak</label></div><div class="x-nt">Setiap perubahan data otomatis disalin ke IndexedDB (cadangan kedua di browser). Jika data browser hilang, aplikasi memulihkannya otomatis saat dibuka. Sinkron ke Google Drive belum tersedia — gunakan menu Backup untuk menyimpan file ke Drive Anda.</div><div id="bv_log"></div></div>';
 el.innerHTML=h;logRender()}
function logRender(){var s=$('bv_st'),l=$('bv_log');if(!s)return;
 tx('log','readonly',function(o){return o.getAll()}).then(function(a){a=(a||[]).sort(function(x,y){return y.id-x.id});
  tx('log','readwrite',function(o){a.slice(40).forEach(function(e){o.delete(e.id)})}).catch(function(){});a=a.slice(0,40);
  mirrorAll().then(function(m){if($('bv_st'))$('bv_st').textContent='✔ IndexedDB aktif — '+m.k.length+' data tercadang, '+a.length+' titik riwayat'});
  if(l)l.innerHTML=a.length?'<table class="xt"><tr><th style="width:150px">Waktu</th><th>Data (kunci)</th><th>Ukuran baru</th><th style="width:130px"></th></tr>'+a.map(function(e){return'<tr><td>'+new Date(e.t).toLocaleString('id-ID')+'</td><td>'+E(e.k)+'</td><td class="n">'+N(e.n/1024)+' KB</td><td>'+(e.big?'<small>terlalu besar</small>':'<button class="btn" onclick="bvUndo('+e.id+')">↩ Kembalikan</button>')+'</td></tr>'}).join('')+'</table>':'<div class="x-nt">Belum ada riwayat. Riwayat tercatat mulai sekarang setiap data diubah.</div>'}).catch(function(){if($('bv_st'))$('bv_st').textContent='⚠ IndexedDB tidak tersedia di browser ini'})}
window.bvRender=render;

/* ---------- navigasi ---------- */
var ALL=['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b','v-adm','v-cov','v-kaldik','v-kalk','v-mon','v-rvr','v-inv','v-hon'],prev=window.go;
try{if(typeof VT!=='undefined')VT.val=['🛡️','Validasi & Keamanan Data','Import rekening koran, riwayat perubahan & cadangan IndexedDB']}catch(e){}
window.go=function(v){var s=$('v-val');
 if(v==='val'){try{view=v}catch(e){}
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview','admview','covview','kdview','kkview','xprint','x-mon','x-rvr','x-inv','x-hon');document.body.classList.add('xview');
  ALL.forEach(function(i){var e=$(i);if(e)e.classList.add('hide')});
  document.querySelectorAll('.nav[data-v]').forEach(function(n){n.classList.toggle('on',n.dataset.v==='val')});
  s.classList.remove('hide','fade');void s.offsetWidth;s.classList.add('fade');render();window.scrollTo(0,0);if(typeof uiSave==='function')uiSave();return}
 if(s)s.classList.add('hide');return prev.apply(this,arguments)};
})();
