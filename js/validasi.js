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
/* ---------- foto / gambar rekening koran (OCR) ---------- */
/* normalisasi salah baca khas OCR pada angka: kurung terbaca { } [ ], pemisah desimal koma/titik tertukar, karakter sisa di ujung */
function ocrTok(s){var m=String(s).match(/^([\(\{\[]?)(-?[\d.,]{4,})([\)\}\]\u00b0'`\u2019]*)$/);if(!m)return String(s);
 var core=m[2];if(!/[.,]/.test(core)||!/^-?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?$/.test(core))return String(s);
 var neg=!!m[1]||/[\)\}\]]/.test(m[3]),dec=null,ip=core;
 if(/[.,]\d\d$/.test(core)&&(core.match(/[.,]/g)||[]).length&&!/^-?\d{1,3}[.,]\d{3}$/.test(core)){dec=core.slice(-2);ip=core.slice(0,-3)}
 var sg=ip.charAt(0)==='-'?'-':'';ip=ip.replace(/[^\d]/g,'');if(!ip)return String(s);
 ip=ip.replace(/\B(?=(\d{3})+(?!\d))/g,',');var o=sg+ip+(dec!=null?'.'+dec:'');return neg?'('+o+')':o}
/* kata hasil OCR [{text,x0,y0,x1,y1}] -> format halaman seperti pdf.js, sehingga memakai pembaca rekening koran yang sama */
function ocrPages(words,W,H){var sc=595/W,out=[];
 words.forEach(function(w){var s=String(w.text||'').trim();if(!s)return;var parts=s.split('|').filter(Boolean);if(!parts.length)return;
  var tw=w.x1-w.x0,tot=parts.join('').length||1,acc=0;
  parts.forEach(function(p){var wd=tw*p.length/tot;out.push({s:ocrTok(p),x:(w.x0+acc)*sc,w:wd*sc,y:(H-w.y1)*sc});acc+=wd})});
 return[out]}
/* syarat ketat untuk gambar: saldo awal & saldo akhir benar-benar terbaca, semua baris nyambung apa adanya, tanpa koreksi otomatis */
function ocrStrict(P,r){return!!(r&&r.rows.length&&P.saldoAwal!=null&&P.footer!=null&&r.chk.ok&&!r.chk.fix&&!r.rows.some(function(x){return x.w}))}
RK.ocrPages=ocrPages;RK.ocrStrict=ocrStrict;RK.ocrTok=ocrTok;
/* ---------- pembaca gambar: persiapan (skala + luruskan), OCR, editor koreksi ---------- */
function ocrSkew(cv){var sw=Math.min(700,cv.width),sh=Math.round(cv.height*sw/cv.width),c=document.createElement('canvas');c.width=sw;c.height=sh;var x=c.getContext('2d');x.drawImage(cv,0,0,sw,sh);
 var d=x.getImageData(0,0,sw,sh).data,n=sw*sh,g=new Uint8Array(n),hist=new Array(256).fill(0),i;
 for(i=0;i<n;i++){var v=((d[i*4]*299+d[i*4+1]*587+d[i*4+2]*114)/1000)|0;g[i]=v;hist[v]++}
 var sum=0;for(i=0;i<256;i++)sum+=i*hist[i];var sB=0,wB=0,mx=-1,th=128;
 for(i=0;i<256;i++){wB+=hist[i];if(!wB)continue;var wF=n-wB;if(!wF)break;sB+=i*hist[i];var mB=sB/wB,mF=(sum-sB)/wF,b=wB*wF*(mB-mF)*(mB-mF);if(b>mx){mx=b;th=i}}
 var px=[],py=[];for(var y=0;y<sh;y++)for(var xx=0;xx<sw;xx++)if(g[y*sw+xx]<th){px.push(xx);py.push(y)}
 if(px.length<200||px.length>n*.5)return 0;
 var best=-1,ba=0,m=px.length,off=sw+5,L=sh+sw*2+12;
 for(var a=-5;a<=5.001;a+=.25){var t=a*Math.PI/180,cs=Math.cos(t),sn=Math.sin(t),bins=new Float64Array(L),k;
  for(k=0;k<m;k++)bins[Math.round(py[k]*cs+px[k]*sn)+off]++;
  var mean=m/L,v2=0;for(k=0;k<L;k++){var dd=bins[k]-mean;v2+=dd*dd}
  if(v2>best){best=v2;ba=a}}
 return ba}
function ocrLoad(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){res({im:im,url:u})};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('gambar tidak bisa dibuka'))};im.src=u})}
function ocrDeskew(c){var a=ocrSkew(c);if(Math.abs(a)<.4)return{canvas:c,angle:0};
 var c2=document.createElement('canvas');c2.width=c.width;c2.height=c.height;var y=c2.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,c2.width,c2.height);y.imageSmoothingQuality='high';
 y.translate(c2.width/2,c2.height/2);y.rotate(a*Math.PI/180);y.drawImage(c,-c.width/2,-c.height/2);return{canvas:c2,angle:a}}
async function ocrPrepare(file){var L=await ocrLoad(file),im=L.im,w=im.naturalWidth,h=im.naturalHeight,tw=w<1600?1632:(w>2400?2400:w),f=tw/w,c=document.createElement('canvas');
 c.width=tw;c.height=Math.round(h*f);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);
 var dk=ocrDeskew(c);return{canvas:dk.canvas,url:L.url,angle:dk.angle}}
function ocrWords(d){var w=[];d=d||{};
 if(d.words&&d.words.length)d.words.forEach(function(k){if(k.bbox)w.push({text:k.text,x0:k.bbox.x0,y0:k.bbox.y0,x1:k.bbox.x1,y1:k.bbox.y1})});
 else if(d.blocks)d.blocks.forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){(l.words||[]).forEach(function(k){if(k.bbox)w.push({text:k.text,x0:k.bbox.x0,y0:k.bbox.y0,x1:k.bbox.x1,y1:k.bbox.y1})})})})});
 else if(d.tsv)String(d.tsv).split('\n').forEach(function(l){var c=l.split('\t');if(c[0]==='5'&&c.length>=12&&String(c[11]).trim())w.push({text:c[11],x0:+c[6],y0:+c[7],x1:+c[6]+ +c[8],y1:+c[7]+ +c[9]})});
 return w}
function ocrLoadLib(){return new Promise(function(res,rej){if(window.Tesseract)return res();var srcs=['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js'],i=0;
 (function nx(){if(i>=srcs.length)return rej(new Error('mesin OCR tidak bisa dimuat — periksa koneksi internet'));var s=document.createElement('script');s.src=srcs[i++];s.onload=function(){window.Tesseract?res():nx()};s.onerror=nx;document.head.appendChild(s)})()})}
/* ---------- khusus FOTO: bersihkan bayangan, lalu susun baris dari posisi angka dan uji rangkaian saldo ---------- */
function ocrClean(cv){var w=cv.width,h=cv.height,c=document.createElement('canvas'),s=document.createElement('canvas');c.width=w;c.height=h;s.width=Math.max(1,w>>5);s.height=Math.max(1,h>>5);
 var x=c.getContext('2d'),y=s.getContext('2d');y.drawImage(cv,0,0,s.width,s.height);x.imageSmoothingQuality='high';x.drawImage(s,0,0,w,h);var bg=x.getImageData(0,0,w,h).data;
 x.drawImage(cv,0,0);var im=x.getImageData(0,0,w,h),d=im.data;
 for(var i=0;i<d.length;i+=4){var g=d[i]*.299+d[i+1]*.587+d[i+2]*.114,b=bg[i]*.299+bg[i+1]*.587+bg[i+2]*.114,v=Math.min(255,g*235/Math.max(1,b));d[i]=d[i+1]=d[i+2]=v}
 x.putImageData(im,0,0);return c}
var OCR_MON={jan:1,feb:2,mar:3,apr:4,may:5,mei:5,jun:6,jul:7,aug:8,agu:8,ags:8,sep:9,oct:10,okt:10,nov:11,dec:12,des:12};
/* passes = [daftar kata, ...]; semua dari kanvas berukuran sama */
function ocrBuild(passes){var T=[];
 passes.forEach(function(ws,p){ws.forEach(function(w){String(w.text||'').split('|').forEach(function(q){var m=ocrTok(q.trim()).match(/^(\()?(\d{1,3}(?:,\d{3})*)\.\d\d\)?$/);
  if(m)T.push({v:+m[2].replace(/,/g,''),x:w.x1,y:(w.y0+w.y1)/2,h:w.y1-w.y0,p:p})})})});
 if(T.length<4)return null;
 var hs=T.map(function(t){return t.h}).sort(function(a,b){return a-b}),mh=hs[hs.length>>1]||10;
 var cl=[];T.slice().sort(function(a,b){return a.x-b.x}).forEach(function(t){var c=cl[cl.length-1];if(c&&t.x-c[c.length-1].x<mh*3)c.push(t);else cl.push([t])});
 var col=cl.filter(function(c){return c.length>=3}).pop();if(!col)return null;var left=col[0].x-mh;
 var G=[];T.slice().sort(function(a,b){return a.y-b.y}).forEach(function(t){var g=G[G.length-1];if(!g||t.y-g.y>mh*.9)G.push(g={y:t.y,n:0,S:{},M:{}});g.y=(g.y*g.n+t.y)/(g.n+1);g.n++;
  var o=t.x>=left?g.S:g.M;(o[t.v]||(o[t.v]={})) [t.p]=1});
 function list(o){return Object.keys(o).map(function(k){return{v:+k,n:Object.keys(o[k]).length}}).sort(function(a,b){return b.n-a.n})}
 var R=G.map(function(g){return{y:g.y,S:list(g.S),M:list(g.M)}}),awal=null,akhir=null;
 function has(a,v){return a.some(function(c){return c.v===v})}
 if(R.length>1){var f=R[0],m0=f.M.filter(function(m){return has(f.S,m.v)})[0];if(m0){awal=m0.v;R.shift()}}
 if(R.length>1){var l=R[R.length-1];if(!l.M.length&&l.S.length){akhir=l.S[0].v;R.pop()}}
 /* pilih satu bacaan per sel: utamakan yang membuat saldo nyambung, lalu yang paling sering terbaca */
 var prev=[{v:awal,sc:0,path:[]}];
 R.forEach(function(r){var next=(r.S.length?r.S:[{v:0,n:0}]).map(function(s){var best=null;
  prev.forEach(function(p){var link=null,sg=0;r.M.forEach(function(m){[1,-1].forEach(function(k){if(!link&&p.v!==null&&s.v&&p.v+k*m.v===s.v){link=m;sg=k}})});
   var mm=link||r.M[0],sc=p.sc+s.n+(link?100+link.n:0);
   if(!best||sc>best.sc){var kr=link?sg>0:!!(mm&&p.v!==null&&s.v>p.v);
    best={v:s.v||null,sc:sc,path:p.path.concat([{y:r.y,sd:s.v,db:mm&&!kr?mm.v:0,kr:mm&&kr?mm.v:0,ok:!!link}])}}});
  return best});prev=next});
 var fin=prev.sort(function(a,b){return((b.v===akhir)-(a.v===akhir))||(b.sc-a.sc)})[0],rows=fin.path;
 if(!rows.length)return null;
 var W=passes[0].slice().sort(function(a,b){return(a.y0+a.y1)-(b.y0+b.y1)||a.x0-b.x0});
 rows.forEach(function(r){var band=W.filter(function(w){return Math.abs((w.y0+w.y1)/2-r.y)<mh*1.5&&w.x1<left}).sort(function(a,b){return a.x0-b.x0}),t=band.map(function(w){return w.text}).join(' '),
   d=t.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(20\d\d)/),mo=d&&OCR_MON[d[2].toLowerCase()];
  r.iso=mo?d[3]+'-'+p2(mo)+'-'+p2(+d[1]):'';r.u=t.replace(/\(?[\d.,]{6,}\)?/g,'').replace(/\s+/g,' ').trim().slice(0,60)});
 return{rows:rows,awal:awal,akhir:akhir,links:rows.filter(function(r){return r.ok}).length}}
RK.ocrBuild=ocrBuild;
/* jalankan OCR pada satu atau beberapa kanvas (halaman) lalu baca dengan pembaca rekening koran yang sama */
async function ocrRun(cvs,urls,name){var el=$('ck_busy'),worker=null,pages=[],txt='',first=null;
 try{worker=await Tesseract.createWorker('eng',1,{logger:function(m){if(m&&m.status==='recognizing text'){var e=$('ck_busy');if(e)e.textContent='Membaca gambar '+Math.round((m.progress||0)*100)+'% …'}}});
  await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
  for(var i=0;i<cvs.length;i++){if(el&&cvs.length>1)el.textContent='Membaca halaman '+(i+1)+' dari '+cvs.length+' …';
   var out=await worker.recognize(cvs[i],{},{blocks:true,tsv:true}),words=ocrWords(out.data);txt+=' '+cp(words.map(function(w){return w.text}).join(' '));
   pages.push(ocrPages(words,cvs[i].width,cvs[i].height)[0]);if(!i)first=words}
  var Pp=null,r=null,fail=null,b=null;try{Pp=parsePages(pages);r=resolve(Pp.raw,Pp.saldoAwal,Pp.footer)}catch(e){fail=e}
  /* bila belum pasti (hanya 1 halaman): baca ulang dua kali lagi dengan gambar bersih */
  if(cvs.length===1&&!(r&&ocrStrict(Pp,r))){var clean=ocrClean(cvs[0]),all=[first],modes=['6','11'];
   for(var k=0;k<modes.length;k++){if(el)el.textContent='Membaca ulang agar lebih teliti ('+(k+1)+'/2) …';
    await worker.setParameters({tessedit_pageseg_mode:modes[k]});all.push(ocrWords((await worker.recognize(clean,{},{blocks:true,tsv:true})).data))}
   b=ocrBuild(all)}}
 finally{try{if(worker)await worker.terminate()}catch(e){}}
 var strict=!!r&&ocrStrict(Pp,r);
 /* hasil penyusun foto selalu lewat jendela periksa, tidak pernah diterapkan otomatis */
 if(!strict&&b&&(!r||b.rows.length>=r.rows.length)){Pp={saldoAwal:b.awal,footer:b.akhir,meta:Pp?Pp.meta:{}};r={rows:b.rows,chk:{awal:0,lastSd:b.rows[b.rows.length-1].sd}}}
 else if(fail)throw fail;
 r.meta=Pp.meta;
 return{r:r,P:Pp,strict:strict,isBku:txt.indexOf('BUKUKASUMUM')>-1,urls:urls,file:name}}
async function fromImage(file){var el=$('ck_busy');if(el)el.textContent='Memuat mesin OCR (pertama kali perlu internet, ±10 MB) …';await ocrLoadLib();
 if(el)el.textContent='Menyiapkan gambar …';var P=await ocrPrepare(file);return ocrRun([P.canvas],[P.url],file.name)}
/* PDF hasil scan / foto (tanpa teks): setiap halaman dirender menjadi gambar lalu dibaca dengan OCR */
async function fromScanPdf(buf,name){var el=$('ck_busy');if(el)el.textContent='Memuat mesin OCR (pertama kali perlu internet, ±10 MB) …';await ocrLoadLib();
 if(!window.pdfjsLib)throw new Error('pdf.js belum termuat (periksa koneksi internet)');
 var pdf=await pdfjsLib.getDocument({data:buf}).promise,n=Math.min(pdf.numPages,8),cvs=[],urls=[];
 for(var i=1;i<=n;i++){if(el)el.textContent='Menyiapkan halaman '+i+' dari '+n+' …';var pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:1632/v0.width}),c=document.createElement('canvas');
  c.width=Math.round(vp.width);c.height=Math.round(vp.height);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp,canvas:c}).promise;
  var dk=ocrDeskew(c);cvs.push(dk.canvas);urls.push(dk.canvas.toDataURL('image/jpeg',.85))}
 var o=await ocrRun(cvs,urls,name);if(pdf.numPages>n)o.note='Hanya '+n+' halaman pertama yang dibaca';return o}
window.bvOcr={prep:ocrPrepare,skew:ocrSkew};

/* editor koreksi: gambar di kiri, tabel hasil bacaan di kanan; hanya bisa diterapkan bila saldo berjalan nyambung penuh */
var OE=null;
function oeNum(v){return parseInt(String(v||'').replace(/[^\d]/g,''),10)||0}
function oeF(n){return n?N(n):''}
function oeCalc(){var prev=OE.awal,all=true,sdb=0,skr=0;
 OE.rows.forEach(function(r){var exp=prev+r.kr-r.db;r.exp=exp;r.ok=Math.abs(exp-r.sd)<1&&!!r.iso;if(!r.ok)all=false;prev=r.sd;sdb+=r.db;skr+=r.kr});
 var hit=OE.awal+skr-sdb,last=OE.rows.length?OE.rows[OE.rows.length-1].sd:OE.awal;
 OE.sum={hit:hit,all:all,ok:all&&OE.rows.length>0&&Math.abs(hit-OE.akhir)<1&&Math.abs(last-OE.akhir)<1&&OE.akhir>0,skr:skr,sdb:sdb,last:last}}
function oeRefresh(){oeCalc();OE.rows.forEach(function(r,i){var e=$('oe_s'+i);if(e)e.innerHTML=r.ok?'<span style="color:#15803d">✔</span>':'<span style="color:#b91c1c">✖</span> <small>seharusnya <b>'+N(r.exp)+'</b></small> <button type="button" class="btn" style="padding:1px 8px;font-size:11px" onclick="oeFix('+i+')">pakai</button>'});
 var s=OE.sum,e=$('oe_sum');if(e)e.innerHTML='Saldo awal '+rp(OE.awal)+' + masuk '+rp(s.skr)+' − keluar '+rp(s.sdb)+' = <b>'+rp(s.hit)+'</b> &nbsp;|&nbsp; Saldo akhir tercetak <b>'+rp(OE.akhir)+'</b> &nbsp;'+(s.ok?'<span style="color:#15803d;font-weight:800">✔ SEMUA NYAMBUNG</span>':'<span style="color:#b91c1c;font-weight:800">✖ belum nyambung'+(s.all&&OE.rows.length?' (selisih '+rp(s.hit-OE.akhir)+')':'')+'</span>');
 var b=$('oe_apply');if(b){b.disabled=!s.ok;b.style.opacity=s.ok?'1':'.45'}}
window.oeSet=function(i,k,v){var r=OE.rows[i];if(!r)return;if(k==='iso')r.iso=v;else if(k==='u')r.u=v;else r[k]=oeNum(v);OE.edited=true;oeRefresh()};
window.oeTop=function(k,v){OE[k]=oeNum(v);OE.edited=true;oeRefresh()};
window.oeFix=function(i){var r=OE.rows[i];if(r){r.sd=r.exp;OE.edited=true;var e=$('oe_sd'+i);if(e)e.value=oeF(r.sd);oeRefresh()}};
window.oeFmt=function(el){var n=oeNum(el.value);el.value=oeF(n)};
window.oeDel=function(i){OE.rows.splice(i,1);oeDraw()};
window.oeAdd=function(){var l=OE.rows[OE.rows.length-1];OE.rows.push({iso:l?l.iso:'',u:'',db:0,kr:0,sd:l?l.sd:OE.awal});OE.edited=true;oeDraw()};
window.oeZoom=function(v){Array.prototype.forEach.call(document.querySelectorAll('#ck_ocr_dlg .oe-img'),function(im){im.style.width=v+'%'})};
function oeDraw(){oeCalc();var inp='border:1px solid #c9dcfb;border-radius:6px;padding:3px 5px;font-size:12px;width:100%;box-sizing:border-box;text-align:right';
 var rows=OE.rows.map(function(r,i){return'<tr><td>'+(i+1)+'</td><td><input type="date" value="'+E(r.iso)+'" style="'+inp.replace('text-align:right','text-align:left')+'" onchange="oeSet('+i+',\'iso\',this.value)"></td>'
  +'<td><input value="'+E(r.u||'')+'" style="'+inp.replace('text-align:right','text-align:left')+'" oninput="oeSet('+i+',\'u\',this.value)"></td>'
  +'<td><input inputmode="numeric" value="'+oeF(r.db)+'" style="'+inp+'" oninput="oeSet('+i+',\'db\',this.value)" onblur="oeFmt(this)"></td>'
  +'<td><input inputmode="numeric" value="'+oeF(r.kr)+'" style="'+inp+'" oninput="oeSet('+i+',\'kr\',this.value)" onblur="oeFmt(this)"></td>'
  +'<td><input id="oe_sd'+i+'" inputmode="numeric" value="'+oeF(r.sd)+'" style="'+inp+'" oninput="oeSet('+i+',\'sd\',this.value)" onblur="oeFmt(this)"></td>'
  +'<td id="oe_s'+i+'" style="font-size:12px;white-space:nowrap"></td><td><button type="button" class="btn" style="background:#dc2626;padding:1px 8px" onclick="oeDel('+i+')">🗑</button></td></tr>'}).join('');
 $('oe_tbl').innerHTML='<table class="xt" style="min-width:640px"><tr><th>#</th><th>Tanggal</th><th>Keterangan</th><th>Debet (keluar)</th><th>Kredit (masuk)</th><th>Saldo akhir baris</th><th>Cek</th><th></th></tr>'+rows+'</table>';oeRefresh()}
window.ckOcrEdit=function(o){var r=o.r,P=o.P;
 OE={file:o.file,meta:r.meta||{},edited:false,awal:P.saldoAwal!=null?P.saldoAwal:(r.chk.awal||0),akhir:P.footer!=null?P.footer:(r.chk.lastSd||0),
  rows:r.rows.map(function(x){return{iso:x.iso||'',u:String(x.u||'').replace(/\s+/g,' ').trim().slice(0,60),db:x.db||0,kr:x.kr||0,sd:x.sd||0}})};
 if(!OE.rows.length)OE.rows.push({iso:'',u:'',db:0,kr:0,sd:OE.awal});
 var d=$('ck_ocr_dlg');if(!d){d=document.createElement('div');d.className='dlg';d.id='ck_ocr_dlg';document.body.appendChild(d)}
 d.innerHTML='<div class="dbox" style="max-width:1280px;width:97vw;max-height:94vh;overflow:auto;text-align:left"><h3 style="margin:0 0 4px;color:#0b3d91">🖼️ Periksa hasil baca gambar rekening koran</h3>'
  +'<div class="rk-wn" style="margin:6px 0">Gambar belum terbaca <b>sepenuhnya akurat</b> oleh mesin OCR, sehingga <b>belum dipakai</b>. Bandingkan tabel dengan gambar, perbaiki angka yang salah atau tambah baris yang terlewat. Tombol <b>Terapkan</b> baru aktif bila <b>saldo berjalan nyambung penuh</b> dari saldo awal sampai saldo akhir. Kolom <b>Cek</b> menunjukkan saldo yang seharusnya; angka tetap harus sama dengan gambar asli.</div>'
  +'<div style="display:flex;flex-wrap:wrap;gap:12px"><div style="flex:1 1 300px;min-width:260px"><div style="font-size:12px;margin-bottom:4px">🔍 Perbesar: <input type="range" min="60" max="260" value="150" oninput="oeZoom(this.value)"></div><div style="border:1px solid #c9dcfb;border-radius:10px;overflow:auto;max-height:64vh;background:#f7faff">'+(o.urls||[]).map(function(u){return'<img class="oe-img" src="'+u+'" style="width:150%;display:block;margin-bottom:6px">'}).join('')+'</div></div>'
  +'<div style="flex:2 1 520px;min-width:300px"><div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px;font-size:12px"><label>Saldo awal <input inputmode="numeric" value="'+oeF(OE.awal)+'" style="border:1px solid #c9dcfb;border-radius:6px;padding:3px 6px;width:130px;text-align:right" oninput="oeTop(\'awal\',this.value)" onblur="oeFmt(this)"></label><label>Saldo akhir (tercetak) <input inputmode="numeric" value="'+oeF(OE.akhir)+'" style="border:1px solid #c9dcfb;border-radius:6px;padding:3px 6px;width:130px;text-align:right" oninput="oeTop(\'akhir\',this.value)" onblur="oeFmt(this)"></label></div>'
  +'<div id="oe_tbl" style="overflow:auto;max-height:50vh;border:1px solid #e3ecfc;border-radius:10px"></div><div id="oe_sum" style="font-size:12.5px;margin:8px 0;line-height:1.6"></div>'
  +'<div class="bv-tl"><button type="button" class="btn" onclick="oeAdd()">＋ Tambah baris</button><button type="button" id="oe_apply" class="btn g" onclick="oeApply()">✔ Terapkan sebagai rekening koran</button><button type="button" class="btn" style="background:#64748b" onclick="oeClose()">Batal</button></div></div></div></div>';
 d.style.display='flex';oeDraw()};
window.oeClose=function(){var d=$('ck_ocr_dlg');if(d)d.style.display='none';OE=null};
window.oeApply=function(){if(!OE)return;oeCalc();if(!OE.sum.ok)return toast_('Saldo belum nyambung penuh — periksa baris bertanda ✖');
 var rows=OE.rows.filter(function(r){return r.db||r.kr}).map(function(r){return{iso:r.iso,u:r.u,db:r.db,kr:r.kr,sd:r.sd,w:''}}),f=finish(rows,OE.awal,OE.akhir,['Dibaca dari gambar (OCR) dan diperiksa manual']);
 if(!f.chk.ok)return toast_('Pengujian saldo gagal — periksa kembali angka');
 BK={rows:f.rows,file:OE.file+' (foto)',meta:OE.meta||{},chk:f.chk,warn:f.warn,ocr:1,edited:OE.edited};bkSave();oeClose();render();render_auto();ckAutoFill();toast_('Rekening koran dari gambar diterapkan ('+f.rows.length+' mutasi)')};
async function pdfPages(buf){if(!window.pdfjsLib)throw new Error('pdf.js belum termuat (periksa koneksi internet)');
 if(pdfjsLib.GlobalWorkerOptions&&!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 var pdf=await pdfjsLib.getDocument({data:buf}).promise,pages=[];
 for(var p=1;p<=pdf.numPages;p++){var tc=await(await pdf.getPage(p)).getTextContent();
  pages.push(tc.items.filter(function(i){return Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01&&Math.max(Math.abs(i.transform[3]||0),Math.abs(i.height||0))<40}).map(function(i){return{s:String(i.str),x:i.transform[4],y:i.transform[5],w:i.width}}))}
 return pages}
async function fromPdf(buf){var pages=await pdfPages(buf),P=parsePages(pages),r=resolve(P.raw,P.saldoAwal,P.footer);r.meta=P.meta;return r}
function fromSheet(wb){var err=null;
 for(var i=0;i<wb.SheetNames.length;i++){try{var A=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[i]],{header:1,raw:true,defval:''}),P=parseGrid(A),r=resolve(P.raw,P.saldoAwal,P.footer);r.meta={};return r}catch(e){err=e}}
 throw err||new Error('Sheet tidak terbaca')}
window.bvFile=function(inp){var f=inp.files&&inp.files[0];if(!f)return;toast_('Membaca '+f.name+'…');
 f.arrayBuffer().then(function(buf){return/\.pdf$/i.test(f.name)?fromPdf(buf):fromSheet(XLSX.read(buf,{type:'array'}))}).then(function(r){
  if(!r.rows.length)throw new Error('Tidak ada baris transaksi yang terbaca');BK={rows:r.rows,file:f.name,meta:r.meta||{},chk:r.chk,warn:r.warn||[]};bkSave();render();render_auto();
  toast_(r.rows.length+' mutasi terbaca — '+(r.chk.ok?'saldo berjalan cocok, hitungan akurat':'ada selisih saldo, periksa hasilnya'))}).catch(function(e){toast_('Gagal membaca: '+(e.message||e))});inp.value=''};
window.bvClr=function(){if(!confirm('Hapus data rekening koran yang sudah diimpor? (BKU tidak terpengaruh)'))return;BK={rows:[],file:'',meta:{},chk:null,warn:[]};try{localStorage.removeItem(RKK)}catch(e){}render();try{render_auto()}catch(e){}};
function MR(p){var S=p?bkuSource():null,B=S?S.rows:raw();if(!BK.rows.length)return null;var R=recon(B,BK.rows);return{R:R,M:B.length?monthly(R,BK,S?(S.chk.tunai||0):V.tunai):null,B:B,S:S}}
window.bvDraft=function(all){if(!BK.rows.length)return;var X=MR(),a=[['DRAF BKU DARI REKENING KORAN — '+BK.file],['Periksa & lengkapi uraian, kode rekening dan nomor bukti sebelum dipakai'],[],['Tanggal','Uraian','Penerimaan','Pengeluaran','Saldo bank','Status']];
 X.R.rs.forEach(function(r){if(all||!r.ok)a.push([tgl(r.b.iso),r.b.u,r.b.kr||'',r.b.db||'',r.b.sd==null?'':r.b.sd,r.ok?'sudah ada di BKU':'belum ada di BKU'])});
 var ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16},{wch:16},{wch:20}];var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Draf BKU');XLSX.writeFile(wb,'Draf_BKU_dari_Rekening_Koran.xlsx')};
window.bvRekon=function(p){var X=MR(p);if(!X||!X.M)return toast_('Impor BKU di menu Persiapan SP3B dulu');var c=BK.chk,wb=XLSX.utils.book_new(),
 a=[['REKONSILIASI REKENING KORAN vs BKU — '+BK.file],['Saldo awal rekening',c.awal],['Saldo awal BKU (bank)',X.M.awalB],['Selisih saldo awal (tetap)',X.M.selAwal],[],['Bulan','Masuk bank','Keluar bank','Saldo bank','Saldo BKU','Selisih','Selisih bersih','Status','Keterangan']];
 X.M.months.forEach(function(m){a.push([m.iso,m.masuk,m.keluar,m.bank,m.bku,m.sel,m.bers,{ok:'SINKRON',jelas:'TERJELASKAN',cek:'PERIKSA'}[m.st],m.why.join('; ')])});
 var w1=XLSX.utils.aoa_to_sheet(a);w1['!cols']=[{wch:10},{wch:16},{wch:16},{wch:16},{wch:16},{wch:16},{wch:16},{wch:14},{wch:70}];XLSX.utils.book_append_sheet(wb,w1,'Rekonsiliasi');
 var b=[['Tanggal','Uraian bank','Masuk','Keluar','Saldo','Status','Baris BKU','Cara cocok','Beda hari']];X.R.rs.forEach(function(r){b.push([tgl(r.b.iso),r.b.u,r.b.kr||'',r.b.db||'',r.b.sd,r.ok?'ADA DI BKU':'BELUM DI BKU',r.n||'',r.how,r.ok?r.dd:''])});
 var w2=XLSX.utils.aoa_to_sheet(b);w2['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16},{wch:16},{wch:16},{wch:10},{wch:22},{wch:9}];XLSX.utils.book_append_sheet(wb,w2,'Mutasi Bank');
 var d=[['Tanggal','Uraian BKU','Penerimaan','Pengeluaran']];X.R.nb.forEach(function(i){var x=X.B[i];d.push([tgl(x.iso),x.ur,x.pm||'',x.pl||''])});
 var w3=XLSX.utils.aoa_to_sheet(d);w3['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,w3,'BKU tanpa mutasi bank');XLSX.writeFile(wb,'Rekonsiliasi_Rekening_Koran_vs_BKU.xlsx')};
function fillBku(X,m){var r=X.M.months.filter(function(z){return z.m===m})[0];if(!r)return false;
 var s=function(id,v){var e=$(id);if(e){e.value='Rp '+N(Math.max(0,v));}};
 if($('bk_bulan'))$('bk_bulan').value=BKU_M[m-1];
 try{if(spMeta&&spMeta.npsn&&!$('bk_npsn').value){$('bk_npsn').value=spMeta.npsn;bkuCari()}}catch(e){}
 s('bk_silpa',X.M.awalB);s('bk_awal',BK.chk.awal||0);s('bk_akhir',r.bank);s('bk_bku',r.bku);bkuHit();return true}
window.bvToBku=function(m){var X=MR(1);if(!X||!X.M)return;
 if(!X.M.months.some(function(z){return z.m===m}))return;
 window.go('bku');setTimeout(function(){ckToForm(m)},150)};
/* isi & simpan semua bulan: sama seperti menekan Simpan satu per satu */
window.bvAutoAll=function(){var X=MR(1);if(!X||!X.M)return toast_('Impor BKU dan rekening koran dulu');
 if(!$('bk_npsn')||!String($('bk_npsn').value||'').trim()){return toast_('Isi NPSN di formulir Pendampingan BKU dulu')}
 if(!confirm('Isi dan SIMPAN data monitoring '+X.M.months.length+' bulan sekaligus dari rekening koran & BKU?\nData bulan yang sama akan ditimpa, seperti menekan tombol Simpan per bulan.'))return;
 var i=0,ok=0,list=X.M.months.slice();
 (function step(){if(i>=list.length){toast_(ok+' dari '+list.length+' bulan terisi & tersimpan');if(window.bkuRender)try{bkuRender()}catch(e){}render_auto();return}
  var z=list[i++];try{if(fillBku(X,z.m)){bkuSave();ok++}}catch(e){}setTimeout(step,200)})()};



/* ================= CEK MASSAL SEMUA LEMBAGA: baca BKU + rekening koran, pasangkan, tentukan status ================= */
var MK='bosp_massal_v1',MS={schools:[],bankOnly:[],pairs:{}},MEM={bku:{},bank:{}},MSopen={},MSflt={q:'',st:''},MSbusy='';
try{var m0=jget(MK,null);if(m0&&m0.schools)MS=Object.assign({schools:[],bankOnly:[],pairs:{}},m0)}catch(e){}
function msSave(){try{localStorage.setItem(MK,JSON.stringify(MS))}catch(e){toast_('Penyimpanan browser penuh — hasil massal hanya tersimpan selama halaman terbuka')}}
function nI(s){return parseInt(String(s).replace(/\./g,''),10)||0}
var MNY=/^-?(?:\d{1,3}(?:\.\d{3})*|0)$/;

/* --- pembaca BKU tahunan (PDF dari aplikasi BOSP): baris diawali tanggal dd-mm-yyyy, 3 angka = penerimaan, pengeluaran, saldo --- */
function parseBku(pages){var recs=[],meta={npsn:'',nama:'',tahun:'',sumber:''},foot=null,tail=[],done=false;
 pages.forEach(function(items){var L=lines(toks(items)),A=[],rest=[];
  L.forEach(function(l){var t=l.t.replace(/^(?:[A-Za-z]\s+)+(?=\d{2}-\d{2}-\d{4}\b|Jumlah\b)/,''),mm;
   if(!meta.npsn&&(mm=t.match(/NPSN\s*:\s*(\d{6,10})/)))meta.npsn=mm[1];
   if(!meta.nama&&(mm=t.match(/Nama Sekolah\s*:\s*(.+?)\s+Halaman\b/)))meta.nama=mm[1].trim();
   if(!meta.tahun&&(mm=t.match(/TAHUN\s*:\s*(\d{4})/)))meta.tahun=mm[1];
   if(!meta.sumber&&(mm=t.match(/Sumber Dana\s*:\s*(.+)$/)))meta.sumber=mm[1].trim();
   if(done){tail.push(t);return}
   if(/^(Draft|1 2 3 4 5 6 7 8|BKU Tahun)\b/i.test(t))return;
   if((mm=t.match(/^Jumlah\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*$/))){foot={pm:nI(mm[1]),pl:nI(mm[2]),sd:nI(mm[3])};done=true;return}
   if((mm=t.match(/^(\d{2})-(\d{2})-(\d{4})(?=\s|$)/)))A.push({iso:mm[3]+'-'+mm[2]+'-'+mm[1],y:l.y,L:[l]});else rest.push(l)});
  /* sel tabel rata tengah: baris uraian/kode di atas & bawah garis tanggal dipasangkan ke tanggal terdekat secara vertikal */
  rest.forEach(function(l){var best=null,bd=1e9;A.forEach(function(a){var d=Math.abs(a.y-l.y);if(d<bd){bd=d;best=a}});if(best&&bd<=16)best.L.push(l)});
  A.forEach(function(a){recs.push(a)})});
 var rows=[],prev=0,bad=0,miss=0,fix=0,spm=0,spl=0,notes=[];
 recs.forEach(function(r){var Ls=r.L.slice().sort(function(a,b){return b.y-a.y}),T=[],suf='';
  Ls.forEach(function(l){if(/^\d{1,2}$/.test(l.t)){if(!suf)suf=l.t;return}l.a.forEach(function(k){T.push(k.s)})});
  var di=T.findIndex(function(x){return/^\d{2}-\d{2}-\d{4}$/.test(x)});if(di>-1)T.splice(di,1);
  var C=[];for(var i=0;i+2<T.length;i++)if(MNY.test(T[i])&&MNY.test(T[i+1])&&MNY.test(T[i+2]))C.push(i);
  if(!C.length){miss++;return}
  var pick=-1;for(var j=0;j<C.length;j++){var a=C[j];if(prev+nI(T[a])-nI(T[a+1])===nI(T[a+2])){pick=a;break}}
  var pm2,pl2,sd2,a2;
  if(pick<0){a2=C[C.length-1];sd2=nI(T[a2+2]);var d=sd2-prev;pm2=d>0?d:0;pl2=d<0?-d:0;fix++;bad++}
  else{a2=pick;pm2=nI(T[a2]);pl2=nI(T[a2+1]);sd2=nI(T[a2+2])}
  var kr='',nb='',U=[];
  T.forEach(function(x,i){if(i>=a2&&i<=a2+2)return;
   if(/^(?:BBU|BNU)\d+$/.test(x)){nb=x;return}
   if(/^\d{2}\.\d{2}\.\d{2}\.$/.test(x))return;
   if(/^[Drfta]$/.test(x))return;
   if(/^5\.\d\.\d{2}\.\d{2}\.\d{2}\.\d{2,4}$/.test(x)){kr=x.length>=17?x:(suf?x+suf:x);return}
   U.push(x)});
  rows.push({iso:r.iso,ur:U.join(' ').replace(/\s+/g,' ').trim(),pm:pm2,pl:pl2,sd:sd2,kr:kr,nb:nb,w:pick<0?'saldo tidak sinambung — nominal diturunkan dari saldo':''});
  spm+=pm2;spl+=pl2;prev=sd2});
 var tv=[];tail.join(' ').replace(/Rp\.?\s*(-?[\d.]+)/g,function(m,v){tv.push(nI(v));return m});
 var tunai=0,tn=false;if(tv.length>=3&&tv[1]+tv[2]===tv[0]){tunai=tv[2];tn=true}
 var chk={n:rows.length,pm:spm,pl:spl,lastSd:rows.length?rows[rows.length-1].sd:0,foot:foot,bad:bad,miss:miss,fix:fix,tunai:tunai,tunaiOk:tn};
 var ok=rows.length>0&&!bad&&!miss;
 if(foot){if(foot.pm!==spm||foot.pl!==spl||foot.sd!==chk.lastSd){ok=false;notes.push('total pada baris "Jumlah" BKU berbeda dengan hitungan baris-baris yang terbaca')}}
 else notes.push('baris "Jumlah" BKU tidak ditemukan');
 if(miss)notes.push(miss+' baris tanggal tanpa angka terbaca');if(bad)notes.push(bad+' baris saldo tidak sinambung');
 if(!tn)notes.push('rincian saldo bank/tunai penutup tidak terbaca (dianggap tunai Rp 0)');
 chk.ok=ok;chk.notes=notes;return{meta:meta,rows:rows,chk:chk}}

/* --- pemasangan nama lembaga <-> file rekening koran --- */
var GEN={};'TK TKIT TKN TKS KB TPA PAUD SPS SD SDN SDIT SMP SMPN SMPIT NEGERI SWASTA ISLAMIC ISLAM ISLAMI TERPADU IT AL AN AS AT DAN YAYASAN'.split(' ').forEach(function(k){GEN[k]=1});
function cp(s){return String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function ntok(nama){var a=String(nama||'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim().split(' ').filter(Boolean),b=a.filter(function(t){return!GEN[t]&&t.length>=4});
 if(!b.length)b=a.filter(function(t){return!GEN[t]});if(!b.length)b=a;return b}
function mscore(nama,text){var t=ntok(nama);if(!t.length)return 0;var c=cp(text),n=0;t.forEach(function(k){if(c.indexOf(k)>-1)n++});return n/t.length}

/* --- evaluasi: BKU vs rekening koran satu lembaga --- */
function rp(n){return(n<0?'−':'')+'Rp '+N(Math.abs(n))}
var ROUT={'biaya administrasi bank':1,'jasa giro / bunga':1,'pajak bunga':1};
var SARAN={'biaya administrasi bank':'Catat biaya administrasi bank di BKU (sebagai pengeluaran) pada tanggal sesuai rekening koran.','jasa giro / bunga':'Catat bunga / jasa giro bank di BKU sebagai penerimaan.','pajak bunga':'Catat pajak bunga di BKU sebagai pengeluaran.','penerimaan dana BOSP':'Penerimaan dana belum ada di BKU — catat penerimaan dana pada tanggal sesuai rekening koran.','transaksi lain':'Cari bukti transaksi ini lalu catat di BKU; bila tidak dikenal, konfirmasi ke bank.','belum muncul di bank':'Periksa: mungkin belum cair, dibayar tunai, atau tanggal / nominalnya berbeda dengan rekening koran.'};
/* kelompokkan transaksi yang belum cocok (bank belum di BKU / BKU belum di bank) sampai tanggal endI */
function grpUpTo(R,B,endI){var grp={},ord=[];
 function G(j,dir){var k=j+'|'+dir;if(!grp[k]){grp[k]={j:j,dir:dir,n:0,v:0,items:[],saran:SARAN[j]||''};ord.push(k)}return grp[k]}
 R.rs.forEach(function(r){if(r.ok||r.b.iso>endI)return;var a=r.b.kr-r.b.db,g=G(kind(r.b.u),a<0?'keluar':'masuk');g.n++;g.v+=a;if(g.items.length<40)g.items.push({t:r.b.iso,u:sh(r.b.u),v:a})});
 R.nb.forEach(function(i){var x=B[i];if(x.iso>endI)return;var a=bnet(x),g=G('belum muncul di bank',a<0?'keluar':'masuk');g.n++;g.v+=a;if(g.items.length<40)g.items.push({t:x.iso,u:sh(x.ur),v:a})});
 return ord.map(function(k){return grp[k]}).sort(function(a,b){return Math.abs(b.v)-Math.abs(a.v)})}
function evalSchool(bku,bank){var o={status:'',notes:[],months:[],groups:[],sBku:null,sBank:null,sel:null,cut:0,selAwal:0,awalB:0};
 var B=bku.rows.map(function(r){return{iso:r.iso,ur:r.ur,pm:r.pm,pl:r.pl,sd:r.sd,kr:r.kr,nb:r.nb}});
 var lastB=B.filter(function(x){return!isSaldoRow(x)&&(+x.pm||+x.pl)}).reduce(function(m,x){return x.iso>m?x.iso:m},'');
 if(!bku.chk.ok){o.notes=(bku.chk.notes||[]).slice();o.notes.unshift('BKU belum terbaca akurat — periksa file BKU');o.status='PERLU PERBAIKAN'}
 if(!bank){if(!o.status)o.status='BELUM ADA REKENING';return o}
 if(!bank.chk||!bank.chk.ok){o.notes.push('Rekening koran belum terbaca akurat (saldo berjalan tidak cocok) — periksa file rekening');o.status='PERLU PERBAIKAN'}
 var by=bank.rows.length?bank.rows[0].iso.slice(0,4):'',ky=B.length?B[0].iso.slice(0,4):'';
 if(by&&ky&&by!==ky){o.notes.push('Tahun rekening koran ('+by+') berbeda dengan tahun BKU ('+ky+')');o.status='PERLU PERBAIKAN';return o}
 var R=recon(B,bank.rows),M=monthly(R,bank,bku.chk.tunai||0);if(!M){o.notes.push('Rekening koran kosong');o.status='PERLU PERBAIKAN';return o}
 o.selAwal=M.selAwal;o.awalB=M.awalB;
 var lastBm=lastB?+lastB.slice(5,7):12,lastBank=M.months.length?M.months[M.months.length-1].m:0,cutM=Math.min(lastBm,lastBank),z=M.months.filter(function(q){return q.m===cutM})[0];
 if(!z){o.notes.push('Periode BKU dan rekening koran tidak beririsan');o.status='PERLU PERBAIKAN';return o}
 if(lastBm>lastBank)o.notes.push('BKU memuat transaksi sampai bulan '+BLN[lastBm-1]+', sedangkan rekening koran baru sampai bulan '+BLN[lastBank-1]+' (dicek sampai '+BLN[cutM-1]+')');
 o.cut=cutM;o.sBku=z.bku;o.sBank=z.bank;o.sel=z.sel;
 o.months=M.months.filter(function(q){return q.m<=cutM});
 if(bku.chk.tunai)o.notes.push('Ada saldo kas tunai penutup '+rp(bku.chk.tunai)+': saldo bulan sebelum bulan terakhir hanya perkiraan');
 if(Math.abs(M.selAwal)>=1)o.notes.push('Saldo awal rekening '+rp(bank.chk.awal||0)+' berbeda dengan saldo awal BKU '+rp(M.awalB)+' (selisih '+rp(M.selAwal)+')');
 o.groups=grpUpTo(R,B,by+'-'+p2(cutM)+'-31');
 var asing=o.groups.filter(function(g){return!ROUT[g.j]}).length;
 o.expl={awal:M.selAwal,bank:o.groups.filter(function(g){return g.j!=='belum muncul di bank'}).reduce(function(t,g){return t+g.v},0),bku:o.groups.filter(function(g){return g.j==='belum muncul di bank'}).reduce(function(t,g){return t+g.v},0)};
 if(o.status==='PERLU PERBAIKAN')return o;
 if(Math.abs(z.sel)<1)o.status='BALANCE';
 else if(Math.abs(z.resid)<1){o.status=asing?'PERLU PERBAIKAN':'ADA SELISIH';if(asing)o.notes.push('Ada transaksi selain biaya / bunga / pajak bank yang rutin — pastikan dicatat atau dikoreksi di BKU')}
 else{o.status='PERLU PERBAIKAN';o.notes.push('Selisih '+rp(z.resid)+' belum bisa dijelaskan oleh mutasi yang belum cocok — periksa manual')}
 return o}
RK.parseBku=parseBku;RK.evalSchool=evalSchool;RK.mscore=mscore;

/* --- sumber BKU: file BKU yang diunggah di panel ini, atau data Persiapan SP3B --- */
var CKK='bosp_cekbku_v1',CK={bku:null};
try{var c0=jget(CKK,null);if(c0&&c0.rows&&c0.rows.length)CK.bku=c0}catch(e){}
function ckSave(){try{if(CK.bku)localStorage.setItem(CKK,JSON.stringify(CK.bku));else localStorage.removeItem(CKK)}catch(e){toast_('Penyimpanan browser penuh — BKU hanya tersimpan selama halaman terbuka')}}
function bkuSource(){if(CK.bku&&CK.bku.rows.length)return{rows:CK.bku.rows,chk:CK.bku.chk,meta:CK.bku.meta||{},label:'file '+CK.bku.file,own:1};
 var B=raw();if(!B.length)return null;var pr=null,bad=0;
 B.forEach(function(x){if(typeof x.sd!=='number'||isNaN(x.sd))return;if(pr!=null&&Math.abs(pr+(+x.pm||0)-(+x.pl||0)-x.sd)>1)bad++;pr=x.sd});
 var meta={};try{meta={npsn:spMeta.npsn||'',nama:spMeta.nama||spMeta.sekolah||''}}catch(e){}
 return{rows:B,chk:{ok:!bad,bad:bad,tunai:V.tunai||0,notes:bad?[bad+' baris saldo BKU tidak sinambung']:[],n:B.length},meta:meta,label:'data Persiapan SP3B'}}
function kindOf(pages){var c=cp(pages.map(function(p){return p.map(function(i){return i.s}).join(' ')}).join(' '));
 if(c.indexOf('BUKUKASUMUM')>-1)return'bku';if(c.indexOf('MUTASIREKENING')>-1||(c.indexOf('MUTASIDEBET')>-1&&c.indexOf('SALDOAKHIR')>-1))return'bank';
 if(c.indexOf('SUMBERDANA')>-1&&c.indexOf('NPSN')>-1)return'bku';return''}
window.ckFiles=async function(inp){var fs=Array.prototype.slice.call(inp.files||[]);if(!fs.length)return;window.__ckbusy=1;var bad=[],gb=0,gk=0,ed=null,el=$('ck_busy');
 for(var i=0;i<fs.length;i++){var f=fs[i];if(el)el.textContent='Membaca '+(i+1)+'/'+fs.length+': '+f.name+' …';
  try{var buf=await f.arrayBuffer();
   if(/\.pdf$/i.test(f.name)){var pg=await pdfPages(buf.slice(0));
    if(!pg.some(function(p){return p.length})){var so=await fromScanPdf(buf,f.name);if(so.isBku)throw new Error('BKU harus berupa PDF asli (bukan hasil scan). Pilih PDF hasil scan ini hanya untuk rekening koran.');
     if(so.strict){BK={rows:so.r.rows,file:f.name+' (scan)',meta:so.r.meta||{},chk:so.r.chk,warn:so.r.warn||[],ocr:1};bkSave();gk=1}else{ed=so}
     if(so.note)bad.push(f.name+' — '+so.note);continue}
    var k=kindOf(pg);
    if(k==='bku'){var b=parseBku(pg);if(!b.rows.length)throw new Error('tidak ada baris transaksi BKU terbaca');CK.bku={meta:b.meta,rows:b.rows,chk:b.chk,file:f.name};ckSave();gb=1}
    else if(k==='bank'){var P=parsePages(pg),r=resolve(P.raw,P.saldoAwal,P.footer);r.meta=P.meta;if(!r.rows.length)throw new Error('tidak ada mutasi rekening terbaca');BK={rows:r.rows,file:f.name,meta:r.meta||{},chk:r.chk,warn:r.warn||[]};bkSave();gk=1}
    else throw new Error('bukan BKU tahunan atau rekening koran')}
   else if(/^image\//.test(f.type||'')||/\.(png|jpe?g|webp|bmp|gif)$/i.test(f.name)){var io=await fromImage(f);
    if(io.isBku)throw new Error('BKU harus berupa PDF, bukan gambar. Pilih gambar ini hanya untuk rekening koran.');
    if(io.strict){BK={rows:io.r.rows,file:f.name+' (foto)',meta:io.r.meta||{},chk:io.r.chk,warn:io.r.warn||[],ocr:1};bkSave();gk=1}
    else{ed=io}}
   else{var r2=fromSheet(XLSX.read(buf,{type:'array'}));BK={rows:r2.rows,file:f.name,meta:r2.meta||{},chk:r2.chk,warn:r2.warn||[]};bkSave();gk=1}}
  catch(e){bad.push(f.name+' — '+(e.message||e))}}
 inp.value='';window.__ckbusy=0;render();render_auto();if(ed)ckOcrEdit(ed);
 if(gb||gk)ckAutoFill();
 var ban=$('ck_bad');if(ban)ban.innerHTML=bad.length?'<div class="rk-wn">⚠ File tidak bisa dibaca:<br>'+bad.map(E).join('<br>')+'</div>':'';
 toast_(fs.length-bad.length+' file terbaca'+(bad.length?', '+bad.length+' gagal':''))};
window.ckDrop=function(e){e.preventDefault();var f=e.dataTransfer&&e.dataTransfer.files;if(f&&f.length)ckFiles({files:f,value:''})};
window.ckDelBku=function(){if(!confirm('Hapus file BKU yang diunggah di sini? (BKU di Persiapan SP3B tidak terpengaruh)'))return;CK.bku=null;ckSave();render_auto()};
/* NPSN & nama lembaga di formulir Pendampingan BKU diisi dari data BKU (NPSN tetap tersamar di layar; tombol 👁 milik aplikasi tidak dilewati) */
function ckIdentity(m){m=m||{};var np=$('bk_npsn'),nm=$('bk_nama');if(!np)return;
 if(m.npsn&&np.value!==m.npsn){if(nm)nm.value='';np.value=m.npsn;try{bkuCari()}catch(e){}}
 if(nm&&!nm.value&&m.nama)nm.value=m.nama}
function ckPick(){var S=bkuSource();if(!S||!BK.rows.length)return null;var X=MR(1);if(!X||!X.M)return null;
 var ev=evalSchool({rows:S.rows,chk:S.chk},{rows:BK.rows,chk:BK.chk});return{S:S,X:X,ev:ev}}
function ckAutoFill(){try{var k=ckPick();if(!k||!k.ev.cut)return;ckIdentity(k.S.meta);fillBku(k.X,k.ev.cut)}catch(e){}}
/* tombol "Isi ke Pendampingan BKU" / "Isi form": isi semua kolom, hitung hasil verifikasi, lalu turun ke formulir */
window.ckToForm=function(m){var k=ckPick();if(!k)return toast_('Impor BKU dan rekening koran dulu');
 m=m||k.ev.cut;if(!m||!k.X.M.months.some(function(z){return z.m===m}))return toast_('Bulan tidak tersedia pada data yang diimpor');
 try{ckIdentity(k.S.meta);if(!fillBku(k.X,m))throw 0}catch(e){return toast_('Gagal mengisi formulir Pendampingan BKU')}
 var f=document.querySelector('#v-bku .bk-form');
 if(f){try{f.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){f.scrollIntoView()}
  try{var o=f.style.boxShadow;f.style.transition='box-shadow .4s';f.style.boxShadow='0 0 0 4px #f59e0b';setTimeout(function(){f.style.boxShadow=o||''},2200)}catch(e){}}
 toast_('Formulir Pendampingan BKU terisi ('+BLN[m-1]+') — periksa hasil verifikasi, lalu tekan SIMPAN DATA MONITORING')};


/* ---------- keterangan penyebab & solusi selisih (formulir Pendampingan BKU + panel Cek Otomatis) ---------- */
function diagBuild(o){var d1=o.awal-o.silpa,d2=o.akhir-o.bku,dt=d2-d1,A=Math.abs(d1)>=1,T=Math.abs(dt)>=1;
 if(!A&&!T&&Math.abs(d2)<1)return'';
 var c=[],s=[],gs=(o.groups||[]).filter(function(g){return g.n});
 if(A)c.push('<b>Saldo awal berbeda.</b> Saldo awal rekening koran '+rp(o.awal)+', sedangkan SiLPA / saldo awal di BKU '+rp(o.silpa)+' (selisih '+rp(d1)+'). '+(d1>0?'Artinya ada dana di rekening yang belum tercatat sebagai saldo awal BKU — umumnya <b>SiLPA tahun lalu yang belum dimasukkan</b> (atau belum penuh), atau sisa bunga / dana lain.':'Artinya saldo awal di BKU lebih besar daripada rekening — angka SiLPA mungkin keliru, atau ada dana tahun lalu yang sudah keluar dari rekening tetapi belum dicatat.'));
 if(A&&!T)c.push('Semua transaksi sepanjang tahun sudah sama antara BKU dan rekening koran; selisih <b>seluruhnya berasal dari saldo awal</b>.');
 if(T)c.push('<b>Transaksi tahun berjalan tidak sama</b> (selisih '+rp(dt)+'). '+(dt<0?'Rekening berkurang lebih banyak daripada BKU: biasanya <b>biaya administrasi, pajak bunga, atau potongan bank</b> yang belum dicatat di BKU, atau penerimaan di BKU yang belum masuk ke bank.':'Rekening bertambah lebih banyak (atau berkurang lebih sedikit) daripada BKU: biasanya <b>bunga / penerimaan di bank yang belum dicatat</b> di BKU, atau pengeluaran di BKU yang belum benar-benar keluar dari bank (belum cair / dibayar tunai).'));
 if(gs.length)c.push('<b>Terdeteksi dari file yang diimpor:</b><ul style="margin:3px 0 0 16px;padding:0">'+gs.slice(0,5).map(function(g){var ds=g.items.slice(0,4).map(function(x){return tgl(x.t).slice(0,5)}).join(', ');return'<li>'+E(g.j)+' ('+g.dir+') ×'+g.n+' = <b>'+rp(g.v)+'</b>'+(ds?' — tgl '+ds+(g.n>4?', …':''):'')+'</li>'}).join('')+'</ul>');
 if(A){s.push('Bandingkan <b>saldo akhir 31 Desember tahun lalu</b> pada rekening koran dan BKU tahun lalu dengan saldo awal tahun ini.');
  s.push(d1>0?'Bila dana itu sah (SiLPA / sisa dana tahun lalu): di aplikasi penyusun BKU, isi <b>saldo awal bank (Desember tahun lalu)</b> sebesar <b>'+rp(o.awal)+'</b>.':'Periksa kembali angka SiLPA di BKU; sesuaikan dengan saldo rekening <b>'+rp(o.awal)+'</b> bila memang sah.');
  s.push('Bila dana itu <b>bukan SiLPA BOSP</b> (mis. dana lain atau bunga), catat sesuai ketentuan dan konsultasikan dengan pengawas / admin BOSP Dinas.')}
 if(T){s.push(gs.length?'Catat transaksi yang terdaftar di atas pada BKU (tanggal sesuai rekening koran). Rinciannya ada di <b>Yang perlu diperbaiki di BKU</b> pada panel Cek Otomatis.':'Cocokkan mutasi rekening koran dengan BKU bulan demi bulan. Impor BKU dan rekening koran di panel <b>Cek Otomatis</b> agar transaksi penyebabnya terdaftar otomatis.');
  s.push(dt<0?'Catat biaya administrasi, pajak bunga, atau potongan bank yang belum ada di BKU; pastikan penerimaan di BKU benar-benar sudah masuk ke bank.':'Catat bunga / penerimaan bank yang belum ada di BKU; pastikan pengeluaran di BKU sudah benar-benar dibayarkan lewat bank pada periode ini.')}
 s.push('Setelah BKU diperbaiki: <b>cetak ulang PDF</b>, impor lagi di panel Cek Otomatis, klik <b>Isi ke Pendampingan BKU</b>, lalu simpan.');
 s.push('<b>Jangan</b> mengubah angka di formulir agar selisih tampak nol — selisih hilang hanya bila BKU-nya yang diperbaiki.');
 return'<div style="border:1px solid #f5c542;background:#fffaf0;border-radius:12px;padding:10px 12px;margin:8px 0;font-size:12px;line-height:1.55;color:#243b6b;text-align:left"><div style="font-weight:800;color:#b45309;margin-bottom:4px">🔎 Keterangan &amp; solusi — selisih rekening − BKU = '+rp(d2)+'</div><b>Kemungkinan penyebab</b><ul style="margin:3px 0 8px 18px;padding:0">'+c.map(function(x){return'<li style="margin-bottom:3px">'+x+'</li>'}).join('')+'</ul><b>Solusi — yang perlu dilakukan</b><ol style="margin:3px 0 0 18px;padding:0">'+s.map(function(x){return'<li style="margin-bottom:3px">'+x+'</li>'}).join('')+'</ol></div>'}
function pv(id){var e=$(id);return e?(parseInt(String(e.value||'').replace(/[^\d-]/g,''),10)||0):0}
function formDiag(){var el=$('bv_expl');if(!el)return;var st=$('bk_stt'),tx=st?st.textContent:'',
 o={silpa:pv('bk_silpa'),awal:pv('bk_awal'),akhir:pv('bk_akhir'),bku:pv('bk_bku')};
 if(!/PERBAIKAN/i.test(tx)||(!o.silpa&&!o.awal&&!o.akhir&&!o.bku)){el.innerHTML='';return}
 /* pengayaan dari file yang diimpor — hanya bila angka formulir persis sama dengan data bulan itu dan NPSN cocok */
 try{var k=ckPick();if(k&&$('bk_bulan')){var m=BKU_M.indexOf($('bk_bulan').value)+1,z=k.X.M.months.filter(function(q){return q.m===m})[0],
  np=String(($('bk_npsn')||{}).value||''),mp=String((k.S.meta&&k.S.meta.npsn)||'');
  if(z&&(!mp||!np||np===mp)&&z.bank===o.akhir&&z.bku===o.bku)o.groups=grpUpTo(k.X.R,k.X.B,BK.rows[0].iso.slice(0,4)+'-'+p2(m)+'-31')}}catch(e){}
 el.innerHTML=diagBuild(o)}
function mountDiag(){var sel=document.querySelector('#v-bku .bk-sel');if(!sel)return;
 if(!$('bv_expl')){var d=document.createElement('div');d.id='bv_expl';sel.parentNode.insertBefore(d,sel.nextSibling)}
 ['bk_silpa','bk_awal','bk_akhir','bk_bku'].forEach(function(id){var e=$(id);if(e&&!e.__vd){e.__vd=1;e.addEventListener('input',function(){setTimeout(formDiag,0)})}});
 var b=$('bk_bulan');if(b&&!b.__vd){b.__vd=1;b.addEventListener('change',function(){setTimeout(formDiag,60)})}
 if(typeof window.bkuHit==='function'&&!window.bkuHit.__vd){var h0=window.bkuHit;window.bkuHit=function(){var r=h0.apply(this,arguments);try{formDiag()}catch(e){}return r};window.bkuHit.__vd=1}
 formDiag()}

/* --- panel di menu Cek Pengerjaan BKU --- */
function kind(u){u=String(u||'').toLowerCase();
 if(/pajak|pph|pjk/.test(u))return'pajak bunga';
 if(/bunga|jasa\s*giro|interest/.test(u))return'jasa giro / bunga';
 if(/biaya|admin|adm\b|minimum|materai|meterai/.test(u))return'biaya administrasi bank';
 if(/span|penyaluran dana|bosp|\bbop\b/.test(u))return'penerimaan dana BOSP';
 return'transaksi lain'}
var VC={'BALANCE':['#e8f7ee','#15803d','✔'],'ADA SELISIH':['#fff7e0','#b45309','▲'],'PERLU PERBAIKAN':['#fdecec','#b91c1c','✖']};
function render_auto(){var el=$('bv_auto');if(!el)return;
 var S=bkuSource(),hasB=BK.rows.length>0,
 h='<div style="background:#fff;border:2px solid #1565d8;border-radius:18px;overflow:hidden;margin:0 0 18px;box-shadow:0 10px 28px #1565d82e"><div style="background:linear-gradient(90deg,#0b3d91,#1565d8);color:#fff;padding:13px 18px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:22px">⚙️</span><span style="font-weight:800;font-size:16px">Cek Otomatis BKU vs Rekening Koran</span><span style="margin-left:auto;background:#fbbf24;color:#5a3a00;font-weight:800;font-size:11px;padding:3px 10px;border-radius:999px">MULAI DI SINI</span></div><div style="padding:14px 18px">';
 function stp(n,t,ok){return'<div style="flex:1 1 170px;display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;background:'+(ok?'#e8f7ee':'#f1f5ff')+';border:1px solid '+(ok?'#86d9a4':'#d1def8')+';font-size:12.5px;font-weight:700;color:'+(ok?'#15803d':'#0b3d91')+'"><span style="width:24px;height:24px;flex:none;border-radius:50%;background:'+(ok?'#17a34a':'#1565d8')+';color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px">'+(ok?'✔':n)+'</span>'+t+'</div>'}
 function zone(ok,ic,tt,sub,acc){return'<label style="display:block;border:2.5px dashed '+(ok?'#17a34a':'#1565d8')+';background:'+(ok?'#f0fbf4':'#f4f8ff')+';border-radius:16px;padding:20px 14px;text-align:center;cursor:pointer;line-height:1.5" ondragover="event.preventDefault()" ondrop="ckDrop(event)"><div style="font-size:34px">'+(ok?'✅':ic)+'</div><div style="font-weight:800;font-size:15px;color:'+(ok?'#15803d':'#0b3d91')+'">'+tt+'</div><div style="font-size:12px;color:#4b5f88;margin-top:3px">'+sub+'</div><div style="display:inline-block;margin-top:8px;background:'+(ok?'#17a34a':'#1565d8')+';color:#fff;font-weight:700;font-size:12px;padding:6px 16px;border-radius:999px">'+(ok?'Ganti file':'Pilih file / seret ke sini')+'</div><input type="file" accept="'+acc+'" multiple style="display:none" onchange="ckFiles(this)"></label>'}
 h+='<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px">'+stp(1,'Impor BKU',!!S)+stp(2,'Impor Rekening Koran',hasB)+stp(3,'Lihat hasil &amp; isi formulir',!!S&&hasB)+'</div>'
 +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:0 0 6px">'
 +zone(!!S,'📘','Impor BKU (PDF)',S?E(S.label)+' — '+S.rows.length+' baris':'BKU tahunan dari aplikasi BOSP','.pdf')
 +zone(hasB,'🏦','Impor Rekening Koran (PDF / Excel / Foto)',hasB?E(BK.file)+' — '+BK.rows.length+' mutasi':'Mutasi rekening BJB — PDF, Excel, atau gambar (PNG/JPG)','.pdf,.xlsx,.xls,.csv,image/*')+'</div>'
 +'<div><span id="ck_busy" style="font-size:12px;color:#0b3d91"></span></div><div id="ck_bad"></div>'
 +'<div class="x-nt">Jenis file dikenali otomatis (tidak masalah bila tertukar kotak). Aplikasi <b>memverifikasi keakuratan bacaan</b> kedua file, lalu menampilkan apakah BKU sudah balance, penyebab selisih, dan langkah perbaikannya.</div>'
 +'<details style="margin:6px 0;font-size:12.5px"><summary style="cursor:pointer;font-weight:700;color:#0b3d91">📷 Rekening koran hanya berupa foto? Baca tips ini</summary><div style="padding:6px 4px;line-height:1.6;color:#243b6b">Kotak rekening koran menerima <b>gambar (PNG/JPG)</b> dan <b>PDF hasil scan</b>; teksnya dibaca otomatis (OCR) di perangkat Anda. Hasil hanya diterima bila <b>saldo berjalan nyambung penuh</b>; bila tidak, Anda diminta memeriksa dan mengoreksi lewat tabel di samping gambar. Agar terbaca baik: cahaya merata, kamera lurus dari atas, <b>seluruh tabel masuk bingkai</b>, tidak buram — atau pakai aplikasi pemindai (mis. Google Drive › Pindai). <b>BKU harus tetap PDF asli.</b></div></details>';
 h+='<div class="rk-s" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0"><div class="rk-c"><small>BKU</small><b style="font-size:12.5px">'+(S?E(S.label)+' — '+S.rows.length+' baris':'belum ada')+'</b>'+(S&&S.own?'<button class="btn" style="margin-top:4px" onclick="ckDelBku()">Hapus</button>':'')+'</div><div class="rk-c"><small>Rekening koran</small><b style="font-size:12.5px">'+(hasB?E(BK.file)+' — '+BK.rows.length+' mutasi':'belum ada')+'</b>'+(hasB?'<button class="btn" style="margin-top:4px" onclick="bvClr()">Hapus</button>':'')+'</div></div>';
 if(!S||!hasB){h+='<div class="x-nt">'+(!S&&!hasB?'Belum ada file. Pilih file BKU dan rekening koran di atas.':!S?'Tinggal BKU: pilih file BKU tahunan (PDF) di atas, atau impor di menu <b>Persiapan SP3B</b>.':'Tinggal rekening koran: pilih file rekening koran BJB (PDF / Excel) di atas.')+'</div></div></div>';el.innerHTML=h;return}
 var bkuObj={rows:S.rows,chk:S.chk},bankObj={rows:BK.rows,chk:BK.chk},ev=evalSchool(bkuObj,bankObj),X=MR(1),M=X&&X.M,vc=VC[ev.status]||['#eef2fb','#0b3d91','●'];
 /* kesimpulan */
 var head=ev.status==='BALANCE'?'Saldo BKU sama dengan saldo rekening koran sampai akhir '+BLN[ev.cut-1]+' ('+rp(ev.sBku)+').'
  :ev.status==='ADA SELISIH'?'Saldo rekening '+rp(ev.sBank)+' vs saldo BKU '+rp(ev.sBku)+' → selisih '+rp(ev.sel)+' (bank − BKU) sampai akhir '+BLN[ev.cut-1]+'. Penyebabnya sudah teridentifikasi di bawah.'
  :(ev.sel!=null?'Saldo rekening '+rp(ev.sBank)+' vs saldo BKU '+rp(ev.sBku)+' → selisih '+rp(ev.sel)+' sampai akhir '+BLN[ev.cut-1]+'. ':'')+((ev.notes&&ev.notes[0])||'Periksa rincian di bawah.');
 h+='<div style="background:'+vc[0]+';color:'+vc[1]+';border-radius:12px;padding:12px 14px;margin:10px 0;border:1px solid '+vc[1]+'33"><div style="font-size:18px;font-weight:800">'+vc[2]+' '+E(ev.status)+'</div><div style="font-size:13px;margin-top:4px;line-height:1.5">'+E(head)+'</div></div>';
 if(ev.expl&&ev.sel!=null&&Math.abs(ev.sel)>=1&&Math.abs(ev.expl.awal+ev.expl.bank-ev.expl.bku-ev.sel)<1){var e=ev.expl,pz=[];if(Math.abs(e.awal)>=1)pz.push('selisih saldo awal '+rp(e.awal));if(Math.abs(e.bank)>=1)pz.push('mutasi bank yang belum ada di BKU '+rp(e.bank));if(Math.abs(e.bku)>=1)pz.push('baris BKU yang belum ada di bank '+rp(-e.bku));h+='<div style="font-size:12.5px;margin:2px 0 8px"><b>Penjabaran selisih:</b> '+pz.map(E).join(' + ')+' = <b>'+rp(ev.sel)+'</b></div>'}
 if(ev.status!=='BALANCE'&&ev.sBank!=null)h+=diagBuild({silpa:ev.awalB,awal:BK.chk.awal||0,akhir:ev.sBank,bku:ev.sBku,groups:ev.groups});
 /* uji keakuratan */
 var ck=[];
 ck.push([S.chk.ok,S.own?(S.chk.ok?'BKU terbaca akurat: '+S.chk.n+' baris, saldo berjalan nyambung'+(S.chk.foot?', total penerimaan, pengeluaran & saldo akhir sama dengan baris "Jumlah" pada PDF':''):'BKU belum terbaca akurat: '+(S.chk.notes||[]).join('; ')):(S.chk.ok?'Saldo berjalan BKU nyambung ('+S.rows.length+' baris)':'BKU: '+(S.chk.notes||[]).join('; '))]);
 var bc=BK.chk||{};ck.push([!!bc.ok,bc.ok?'Rekening koran terbaca akurat: '+BK.rows.length+' mutasi, saldo awal '+rp(bc.awal||0)+' + mutasi = saldo akhir '+rp(bc.tercetak||0):'Rekening koran belum terbaca akurat'+(bc.diff!=null?' (selisih hitungan '+rp(bc.diff)+')':'')]);
 if(BK.ocr)ck.push([false,'Rekening koran berasal dari gambar (OCR)'+(BK.edited?' dan dikoreksi manual':'')+': setiap baris lolos uji saldo berjalan, namun tetap cocokkan angka penting dengan gambar aslinya.']);
 var by=BK.rows[0].iso.slice(0,4),ky=S.rows[0].iso.slice(0,4);ck.push([by===ky,'Tahun BKU '+ky+(by===ky?' sama dengan':' BERBEDA dari')+' tahun rekening koran '+by]);
 var bt=cp(BK.file+' '+((BK.meta&&BK.meta.nama)||'')+' '+BK.rows.slice(0,80).map(function(r){return r.u}).join(' ')),nm=S.meta&&S.meta.nama;
 if(nm)ck.push([mscore(nm,bt)>=.6,mscore(nm,bt)>=.6?'Nama lembaga "'+nm+'" ditemukan di rekening koran':'Nama lembaga "'+nm+'" tidak ditemukan di rekening koran — pastikan kedua file milik lembaga yang sama']);
 h+='<div style="font-size:12.5px;line-height:1.7;margin:6px 0">'+ck.map(function(c){return'<div style="color:'+(c[0]?'#15803d':'#b45309')+'">'+(c[0]?'✔':'⚠')+' '+E(c[1])+'</div>'}).join('')+'</div>';
 if(ev.notes.length>(ev.status==='PERLU PERBAIKAN'&&ev.sel==null?1:0))h+='<div class="rk-wn">'+ev.notes.map(function(n){return'• '+E(n)}).join('<br>')+'</div>';
 /* langkah perbaikan */
 if(ev.groups.length){h+='<h3 style="margin:12px 0 4px">Yang perlu diperbaiki di BKU</h3>';
  ev.groups.forEach(function(g,i){var ds=g.items.slice(0,6).map(function(x){return tgl(x.iso||x.t).slice(0,5)}).join(', ');
   h+='<details style="margin:6px 0;border:1px solid #d6e0f5;border-radius:10px;padding:6px 10px"><summary style="cursor:pointer;font-size:13px"><b>'+(i+1)+'. '+E(g.j)+' ('+g.dir+')</b> — '+g.n+' transaksi, total '+rp(g.v)+'</summary><div style="font-size:12.5px;margin:6px 0">➜ '+E(g.saran)+'</div><table class="xt"><tr><th>Tanggal</th><th>Uraian</th><th>Nominal</th></tr>'+g.items.map(function(x){return'<tr><td>'+tgl(x.t)+'</td><td style="text-align:left">'+E(x.u)+'</td><td class="n">'+N(x.v)+'</td></tr>'}).join('')+'</table>'+(g.n>g.items.length?'<small>… dan '+(g.n-g.items.length)+' lainnya (lihat Export Excel)</small>':'')+'</details>'})}
 else if(ev.status==='BALANCE')h+='<div class="rk-ok">✔ Tidak ada transaksi yang perlu diperbaiki.</div>';
 /* tabel per bulan */
 if(M&&ev.months.length)h+='<h3 style="margin:12px 0 4px">Per bulan</h3><div style="overflow:auto"><table class="xt"><tr><th>Bulan</th><th>Saldo BKU</th><th>Saldo Rekening</th><th>Selisih</th><th>Status</th><th></th></tr>'
  +ev.months.map(function(z){var col=z.st==='ok'?CL.g:z.st==='jelas'?CL.y:CL.r,lb=z.st==='ok'?'SINKRON':z.st==='jelas'?'TERJELASKAN':'PERIKSA';
   return'<tr><td>'+BLN[z.m-1]+'</td><td class="n">'+N(z.bku)+'</td><td class="n">'+N(z.bank)+'</td><td class="n"><b>'+N(z.sel)+'</b></td><td><span class="xp" style="background:'+col+'">'+lb+'</span></td><td><button class="btn" onclick="ckToForm('+z.m+')">Isi form ⬇</button></td></tr>'}).join('')+'</table></div>';
 h+='<div class="bv-tl" style="margin-top:12px"><button class="btn g" onclick="ckToForm()">📝 Isi ke Pendampingan BKU ⬇</button><button class="btn" onclick="bvRekon(1)">📗 Export Excel hasil cek</button><button class="btn y" onclick="bvAutoAll()">💾 Simpan semua bulan ke monitoring</button></div><div class="x-nt">Tombol hijau mengisi NPSN, nama lembaga, SiLPA, saldo awal &amp; akhir rekening, dan saldo BKU ke formulir <b>Pendampingan BKU</b> (bulan terakhir yang ada di BKU), menampilkan <b>Hasil Verifikasi Selisih</b>, lalu langsung turun ke formulir. Periksa, lalu tekan <b>SIMPAN DATA MONITORING</b>. NPSN tetap tersamar; tekan 👁 untuk melihatnya. Pencocokan transaksi bersifat dugaan; verifikasi akhir tetap oleh admin BOSP. Rumus SiLPA yang ada tidak diubah.</div></div></div>';
 el.innerHTML=h}
function mountAuto(){var sec=$('v-bku');if(!sec)return;var el=$('bv_auto');if(!el){el=document.createElement('div');el.id='bv_auto';el.style.cssText='padding:0 0 4px';var vt=sec.querySelector('.vt'),w=sec.querySelector('.bk-wrap');if(vt&&vt.parentNode)vt.parentNode.insertBefore(el,vt.nextSibling);else if(w)w.parentNode.insertBefore(el,w);else return}if(window.__ckbusy&&el.innerHTML){mountDiag();return}render_auto();mountDiag()}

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
window.bvRender=render;window.bvAutoRender=render_auto;

/* ---------- navigasi ---------- */
var ALL=['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b','v-adm','v-cov','v-kaldik','v-kalk','v-mon','v-rvr','v-inv','v-hon'],prev=window.go;
try{if(typeof VT!=='undefined')VT.val=['🛡️','Validasi & Keamanan Data','Import rekening koran, riwayat perubahan & cadangan IndexedDB']}catch(e){}
window.go=function(v){var s=$('v-val');
 if(v==='val'){try{view=v}catch(e){}
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview','admview','covview','kdview','kkview','xprint','x-mon','x-rvr','x-inv','x-hon');document.body.classList.add('xview');
  ALL.forEach(function(i){var e=$(i);if(e)e.classList.add('hide')});
  document.querySelectorAll('.nav[data-v]').forEach(function(n){n.classList.toggle('on',n.dataset.v==='val')});
  s.classList.remove('hide','fade');void s.offsetWidth;s.classList.add('fade');render();window.scrollTo(0,0);if(typeof uiSave==='function')uiSave();return}
 if(s)s.classList.add('hide');var rv=prev.apply(this,arguments);if(v==='bku'){try{mountAuto()}catch(e){}setTimeout(function(){try{mountAuto()}catch(e){}},80)}return rv};
/* kartu Cek Otomatis dipasang sejak halaman dimuat, sehingga langsung ada walau menu dipulihkan dari sesi terakhir tanpa klik */
[0,300,1200].forEach(function(t){setTimeout(function(){try{mountAuto()}catch(e){}},t)});
try{var sB=$('v-bku');if(sB&&window.MutationObserver)new MutationObserver(function(){if(!$('bv_auto')){try{mountAuto()}catch(e){}}}).observe(sB,{childList:true})}catch(e){}

})();
