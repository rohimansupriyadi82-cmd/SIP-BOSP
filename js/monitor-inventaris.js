/* ===== Modul tambahan: Monitor Batas Juknis • RKAS vs Realisasi • Buku Inventaris • Cek Kelayakan Honor ===== */
(function(){
'use strict';
var KS='bosp_xmod_v1',KH='bosp_honor_cek_v1';
var BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var TWL=['Triwulan I (Jan–Mar)','Triwulan II (Apr–Jun)','Triwulan III (Jul–Sep)','Triwulan IV (Okt–Des)'];
var COL={g:'#17a34a',y:'#f59e0b',r:'#dc2626',na:'#94a3b8'};
function $(i){return document.getElementById(i)}
function E(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function R(n){n=Math.round(+n||0);return(n<0?'-Rp ':'Rp ')+Math.abs(n).toLocaleString('id-ID')}
function N(n){return Math.round(+n||0).toLocaleString('id-ID')}
function P1(n){return(Math.round((+n||0)*10)/10).toLocaleString('id-ID')+'%'}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function toast_(m){if(window.toast)window.toast(m)}
function today(){return new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}
var S=jget(KS,{});
S=Object.assign({ov:{},warn:80,pagu:0,yr:'',pos:0,inv:{},kib:'BJ',tw:'all',kat:'all',invAll:0,ttd:{},q:'',f:'all'},S);
if(!S.ov||typeof S.ov!=='object')S.ov={};if(!S.inv||typeof S.inv!=='object')S.inv={};if(!S.ttd||typeof S.ttd!=='object')S.ttd={};
function sv(){jset(KS,S)}

/* ---------- sumber data (memakai data yang sudah diimpor di menu lain) ---------- */
function nk(s){return String(s||'').replace(/\s+/g,'').replace(/\.+$/,'')}
function k6(s){return nk(s).split('.').slice(0,6).join('.')}
function isTax(r){try{if(typeof spTax==='function')return spTax(r)}catch(e){}return /\b(ppn|pph|pajak)\b/i.test(r.ur||'')}
function bku(){var r=[],m={},out=[];
 try{if(typeof spRows!=='undefined'&&spRows&&spRows.length){r=spRows;m=(typeof spMeta!=='undefined'&&spMeta)||{}}}catch(e){}
 if(!r.length){var d=jget('sp3b_bku_data',null);if(d){r=d.rows||[];m=d.meta||{}}}
 r.forEach(function(x,i){var iso=x.iso||((x.y||'')+'-'+(x.b||'')+'-'+(x.h||''));if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return;
  var kr=nk(x.kr);if(!/^5\./.test(kr))return;if(isTax(x))return;var pl=+x.pl||0;if(pl<=0)return;
  out.push({i:i,iso:iso,y:iso.slice(0,4),m:+iso.slice(5,7),kr:kr,k:k6(kr),ur:String(x.ur||''),nb:String(x.nb||''),pl:pl})});
 return{rows:out,meta:m}}
function rkas(){var r=[],m={},out=[];
 try{if(typeof rkRows!=='undefined'&&rkRows&&rkRows.length){r=rkRows;m=(typeof rkMeta!=='undefined'&&rkMeta)||{}}}catch(e){}
 if(!r.length){var d=jget('rkas_triwulan_data',null);if(d){r=d.rows||[];m=d.meta||{}}}
 r.forEach(function(x){if(x.t!=='i')return;var kr=nk(x.rek);if(!/^5\./.test(kr))return;
  var tw=(x.tw||[0,0,0,0]).map(function(v){return+v||0}),s=tw[0]+tw[1]+tw[2]+tw[3];
  out.push({kr:kr,k:k6(kr),ur:String(x.ur||''),tw:tw,sumTw:s,total:s>0?s:(+x.harga||0),vol:+x.vol||0,sat:String(x.sat||'')})});
 return{rows:out,meta:m,has:out.length>0}}
function years(B){var s={};B.rows.forEach(function(r){s[r.y]=1});return Object.keys(s).sort()}
function pickYr(B,Rk){var Y=years(B);if(S.yr&&Y.indexOf(S.yr)>-1)return S.yr;var t=String((B.meta&&B.meta.thn)||(Rk&&Rk.meta&&Rk.meta.thn)||'');return Y.indexOf(t)>-1?t:(Y[Y.length-1]||t||String(new Date().getFullYear()))}
function lastM(rows){var m=0;rows.forEach(function(r){if(r.m>m)m=r.m});return m}
function lim(){var I=null;try{I=window.pcInfo?window.pcInfo():null}catch(e){}
 var d=I&&I.d,st=I&&I.st;return{P:d?d.P:0,hp:d?d.hp:20,bp:d?d.bp:10,mp:d?d.mp:20,stt:st?st.st:'N',ds:st?st.ds:'Permendikdasmen No. 8 Tahun 2026'}}
function pagu(L,Rk){if(S.pagu>0)return{v:S.pagu,s:'diisi manual'};if(L.P>0)return{v:L.P,s:'dari Kalkulator'};var pt=+(Rk.meta&&Rk.meta.penTotal)||0;if(pt>0)return{v:pt,s:'total penerimaan di RKAS'};return{v:0,s:''}}
function schoolName(B){var K=jget('bosp_kalk_v1',null)||{};return(B.meta&&B.meta.nama)||K.sek||''}
function npsn(B){var K=jget('bosp_kalk_v1',null)||{};return(B.meta&&B.meta.npsn)||K.np||''}
function inputVal(id){var e=$(id);return e&&e.value?String(e.value).trim():''}

/* ---------- klasifikasi kategori juknis ---------- */
var CATS={hon:'Honor',pem:'Pemeliharaan',buk:'Buku',lain:'Belanja lainnya'};
var RX_BUKU=/\bbuku\b|perpustakaan|pustaka|e-?book/i,RX_BUKU_X=/buku\s+(tulis|kas|tamu|absen|agenda|induk|rapor|raport|register|besar|gambar|folio|nota|bank|cek|ekspedisi|inventaris)|bukti|pembukuan/i;
var RX_HON=/honor|gaji|upah/i,RX_PEM=/pemeliharaan|perawatan|perbaikan|rehabilitasi|rehab\b|servis|service|renovasi/i;
function autoCls(k,ur){var u=String(ur||'');
 if(RX_BUKU.test(u)&&!RX_BUKU_X.test(u))return'buk';
 if(RX_HON.test(u))return'hon';
 if(/^5\.1\.02\.03/.test(k)||RX_PEM.test(u))return'pem';
 return'lain'}
function cls(k,ur){var o=S.ov[k];if(o&&CATS[o])return o;return autoCls(k,ur)}

/* ================= 1. MONITOR KEPATUHAN BATAS JUKNIS ================= */
function monCalc(){var B=bku(),Rk=rkas(),L=lim(),y=pickYr(B,Rk),rows=B.rows.filter(function(r){return r.y===y}),lm=lastM(rows),pos=S.pos>0?S.pos:lm,
 inR=rows.filter(function(r){return r.m<=pos}),pg=pagu(L,Rk),acc={hon:{real:0,plan:0},pem:{real:0,plan:0},buk:{real:0,plan:0},lain:{real:0,plan:0}},tot=0;
 inR.forEach(function(r){acc[cls(r.k,r.ur)].real+=r.pl;tot+=r.pl});
 Rk.rows.forEach(function(x){acc[cls(x.k,x.ur)].plan+=x.total});
 var P=pg.v,w=S.warn/100,mo=pos;
 function ev(key,pct,kind,name){var a=acc[key],limit=P*pct/100,real=a.real,plan=a.plan,proj=(mo>=1&&mo<12)?real/mo*12:real,c={key:key,name:name,kind:kind,pct:pct,limit:limit,real:real,plan:plan,st:'na',msg:'',proj:proj};
  if(!P){c.msg='Isi pagu dulu (di kolom Pagu atau menu Kalkulator) agar batas dapat dihitung.';return c}
  if(kind==='max'){
   if(real>limit){c.st='r';c.msg='MELEBIHI batas '+R(real-limit)+'. Hentikan belanja kategori ini atau alihkan ke pos lain.'}
   else if(Rk.has&&plan>limit){c.st='r';c.msg='Rencana RKAS ('+R(plan)+') melebihi batas '+R(limit)+'. Revisi RKAS sebelum dibelanjakan.'}
   else if(real>=limit*w){c.st='y';c.msg='Sudah '+P1(real/limit*100)+' dari batas — sisa ruang tinggal '+R(limit-real)+'.'}
   else if(!Rk.has&&proj>limit){c.st='y';c.msg='Dengan laju belanja sejauh ini, proyeksi setahun '+R(proj)+' akan melewati batas '+R(limit)+'.'}
   else{c.st='g';c.msg='Aman. Sisa ruang '+R(limit-real)+'.'}
  }else{
   if(real>=limit){c.st='g';c.msg='Minimal terpenuhi'+(real>limit?' (lebih '+R(real-limit)+')':'')+'.'}
   else if(pos>=12){c.st='r';c.msg='Belum memenuhi minimal — kurang '+R(limit-real)+' sampai akhir tahun.'}
   else if(Rk.has&&plan<limit){c.st='r';c.msg='Rencana buku di RKAS ('+R(plan)+') di bawah minimal '+R(limit)+'. Tambahkan rencana belanja buku.'}
   else{c.st='y';c.msg='Belum tercapai — kurang '+R(limit-real)+(pos>=1?' dengan sisa '+(12-pos)+' bulan.':'.')}
  }return c}
 var cards=[ev('hon',L.hp,'max','Honor'),ev('pem',L.mp,'max','Pemeliharaan sarpras'),ev('buk',L.bp,'min','Buku / perpustakaan')];
 return{B:B,Rk:Rk,L:L,y:y,rows:rows,inR:inR,pos:pos,pg:pg,acc:acc,tot:tot,cards:cards}}
var PILL={max:{g:'AMAN',y:'WASPADA',r:'MELEBIHI',na:'—'},min:{g:'TERPENUHI',y:'BELUM TERCAPAI',r:'KURANG',na:'—'}};
var ICO={g:'●',y:'▲',r:'✖',na:'○'};
function pill(c){return'<span class="xp" style="background:'+COL[c.st]+'">'+ICO[c.st]+' '+PILL[c.kind][c.st]+'</span>'}
function gauge(c){var pc=c.limit>0?c.real/c.limit:0,sc=1.25,w=Math.min(pc,sc)/sc*100;
 return'<div class="xg"><div class="xgb" style="width:'+w.toFixed(1)+'%;background:'+COL[c.st]+'"></div><i class="xgm" style="left:'+(100/sc)+'%"></i></div><div class="xgl"><span>0</span><span>'+(c.kind==='max'?'batas':'minimal')+' '+R(c.limit)+'</span></div>'}
function empty(t,d){return'<div class="x-em"><div style="font-size:52px">📭</div><b style="font-size:16px">'+t+'</b><br>'+d+'</div>'}
function monRender(){var el=$('x_mon');if(!el)return;var D=monCalc();
 if(!D.B.rows.length){el.innerHTML=empty('Belum ada data BKU','Buka menu <b>Persiapan SP3B</b> → <b>Rincian Transaksi</b> → <b>Import File PDF</b> (Buku Kas Umum Tahunan), lalu kembali ke menu ini.');return}
 var L=D.L,Y=years(D.B),ms={};D.rows.forEach(function(r){ms[r.m]=1});
 var opM='<option value="0"'+(S.pos===0?' selected':'')+'>Otomatis (bulan terakhir: '+(lastM(D.rows)?BL[lastM(D.rows)-1]:'-')+')</option>'+Object.keys(ms).map(Number).sort(function(a,b){return a-b}).map(function(m){return'<option value="'+m+'"'+(S.pos===m?' selected':'')+'>s.d. '+BL[m-1]+'</option>'}).join('');
 var h='<div class="tools x-np" style="margin-top:4px">'
 +(Y.length>1?'<div><label>TAHUN</label><select onchange="xSet(\'yr\',this.value,\'mon\')">'+Y.map(function(y){return'<option'+(y===D.y?' selected':'')+'>'+y+'</option>'}).join('')+'</select></div>':'')
 +'<div><label>POSISI REALISASI</label><select onchange="xSet(\'pos\',+this.value,\'mon\')">'+opM+'</select></div>'
 +'<div><label>STATUS SEKOLAH</label><select onchange="xPc(\'st\',this.value)"><option value="N"'+(L.stt==='N'?' selected':'')+'>Negeri — honor maks. '+L.hp+'%</option><option value="S"'+(L.stt==='S'?' selected':'')+'>Swasta — honor maks. '+L.hp+'%</option></select></div>'
 +'<div><label>BUKU MINIMAL</label><select onchange="xPc(\'bk\',+this.value)"><option value="10"'+(L.bp===10?' selected':'')+'>10%</option><option value="5"'+(L.bp===5?' selected':'')+'>5%</option></select></div>'
 +'<div><label>PAGU BOSP SETAHUN (Rp)</label><input id="x_pagu" inputmode="numeric" style="width:200px" placeholder="'+(L.P?'otomatis: '+N(L.P):D.pg.v?'otomatis: '+N(D.pg.v):'isi pagu')+'" value="'+(S.pagu?N(S.pagu):'')+'" oninput="xPagu(this.value)"></div>'
 +'<div><label>PERINGATAN DINI DI (%)</label><input type="number" min="50" max="99" value="'+S.warn+'" style="width:90px" onchange="xSet(\'warn\',Math.max(50,Math.min(99,+this.value||80)),\'mon\')"></div>'
 +'<div class="bg"><button class="btn g" onclick="xXls(\'mon\')">📗 Export Excel</button><button class="btn y" onclick="xPrint(\'mon\')">🖨 CETAK</button></div></div>';
 h+='<div class="x-ph"><b style="font-size:15px">MONITOR KEPATUHAN BATAS PERSENTASE JUKNIS BOSP</b><br>'+E(schoolName(D.B))+(npsn(D.B)?' • NPSN '+E(npsn(D.B)):'')+'<br>Tahun '+E(D.y)+' • Realisasi s.d. '+(D.pos?BL[D.pos-1]:'-')+' • Status: '+(L.stt==='N'?'Negeri':'Swasta')+'<br>Dasar aturan: '+E(L.ds)+' • Dicetak: '+today()+'</div>';
 h+='<div class="sp-info x-np">Pagu dipakai: <b>'+(D.pg.v?R(D.pg.v):'belum ada')+'</b>'+(D.pg.s?' <small>('+D.pg.s+')</small>':'')+' • Batas persentase mengikuti menu <a href="#" onclick="go(\'kalk\');return false" style="color:#1565d8;font-weight:700">Kalkulator Canggih</a> ('+E(L.ds)+'). Pagu bisa diganti manual di kolom di atas.</div>';
 if(!D.pg.v)h+='<div class="x-warn">⚠ Pagu belum diketahui, jadi batas rupiah belum bisa dihitung. Isi kolom <b>Pagu BOSP Setahun</b>, atau isi pagu/jumlah siswa di Kalkulator, atau impor RKAS.</div>';
 h+='<div class="x-cards">'+D.cards.map(function(c){var rule=c.kind==='max'?'Maksimal '+c.pct+'% dari pagu':'Minimal '+c.pct+'% dari pagu';
  return'<div class="x-card" style="border-top:6px solid '+COL[c.st]+'"><div class="x-ct">'+c.name+'</div><div class="x-cr">'+rule+(D.pg.v?' = <b>'+R(c.limit)+'</b>':'')+'</div>'+pill(c)
  +'<div class="x-cn"><div><small>Realisasi BKU</small><b>'+R(c.real)+'</b></div><div><small>Rencana RKAS</small><b>'+(D.Rk.has?R(c.plan):'—')+'</b></div></div>'
  +(D.pg.v?gauge(c):'')+'<div class="x-cm">'+E(c.msg)+'</div></div>'}).join('')+'</div>';
 var tr=D.cards.map(function(c){var sisa=c.kind==='max'?c.limit-c.real:c.real-c.limit;
  return'<tr><td>'+c.name+'</td><td>'+(c.kind==='max'?'Maks. ':'Min. ')+c.pct+'%</td><td class="n">'+(D.pg.v?R(c.limit):'—')+'</td><td class="n">'+(D.Rk.has?R(c.plan):'—')+'</td><td class="n"><b>'+R(c.real)+'</b></td><td class="n">'+(D.pg.v?(c.kind==='max'?(sisa>=0?'sisa ':'lebih ')+R(Math.abs(sisa)):(sisa>=0?'lebih ':'kurang ')+R(Math.abs(sisa))):'—')+'</td><td class="n">'+(D.pg.v&&c.limit?P1(c.real/c.limit*100):'—')+'</td><td class="c"><span class="xp" style="background:'+COL[c.st]+'">'+ICO[c.st]+' '+PILL[c.kind][c.st]+'</span></td></tr>'}).join('');
 var lain=D.acc.lain;
 h+='<div class="bk-card sp-card" style="margin-top:14px"><div class="sp-tw"><table class="xt"><tr><th>Kategori</th><th>Aturan</th><th>Batas (Rp)</th><th>Rencana RKAS</th><th>Realisasi BKU</th><th>Sisa / Selisih</th><th>% dari batas</th><th>Status</th></tr>'+tr
 +'<tfoot><tr><td colspan="4">Total belanja s.d. '+(D.pos?BL[D.pos-1]:'-')+' (termasuk belanja lainnya '+R(lain.real)+')</td><td class="n">'+R(D.tot)+'</td><td></td><td class="n">'+(D.pg.v?P1(D.tot/D.pg.v*100)+' pagu':'—')+'</td><td></td></tr></tfoot></table></div></div>';
 h+='<div class="x-nt">Catatan: realisasi dihitung dari kolom Pengeluaran BKU (baris pajak & tanpa kode rekening tidak dihitung). Batas dihitung dari total pagu setahun, bukan dari sisa. Peringatan <b>waspada</b> muncul saat realisasi mencapai '+S.warn+'% dari batas'+(D.Rk.has?'.':' atau, bila RKAS belum diimpor, saat proyeksi laju belanja bulanan melewati batas (perkiraan sederhana).')+' Status <b>merah</b> juga muncul bila rencana RKAS sudah melewati batas (atau buku di bawah minimal) sebelum dibelanjakan. Pastikan persentase sesuai juknis tahun berjalan.</div>';
 h+=monMap(D);el.innerHTML=h}
function monMap(D){var G={};
 D.rows.forEach(function(r){var g=G[r.k]||(G[r.k]={k:r.k,ur:r.ur,real:0,plan:0,a:{hon:0,pem:0,buk:0,lain:0}});g.real+=r.pl;g.a[autoCls(r.k,r.ur)]+=r.pl});
 D.Rk.rows.forEach(function(x){var g=G[x.k]||(G[x.k]={k:x.k,ur:x.ur,real:0,plan:0,a:{hon:0,pem:0,buk:0,lain:0}});g.plan+=x.total;if(!g.real)g.a[autoCls(x.k,x.ur)]+=x.total});
 var L=Object.keys(G).sort().map(function(k){return G[k]});if(!L.length)return'';
 var rows=L.map(function(g,i){var best='lain',bv=-1;Object.keys(g.a).forEach(function(c){if(g.a[c]>bv){bv=g.a[c];best=c}});var o=S.ov[g.k]||'auto';
  return'<tr><td style="white-space:nowrap">'+E(g.k)+'</td><td>'+E(g.ur.slice(0,90))+'</td><td class="n">'+R(g.real)+'</td><td class="n">'+(D.Rk.has?R(g.plan):'—')+'</td><td><select onchange="xOv(\''+E(g.k)+'\',this.value)"><option value="auto"'+(o==='auto'?' selected':'')+'>Otomatis → '+CATS[best]+'</option>'+Object.keys(CATS).map(function(c){return'<option value="'+c+'"'+(o===c?' selected':'')+'>'+CATS[c]+'</option>'}).join('')+'</select></td></tr>'}).join('');
 return'<details class="sp-card x-np" style="margin-top:14px"><summary>🧩 Pemetaan kode rekening → kategori juknis ('+L.length+' kode) — periksa & ubah bila ada yang salah kelompok</summary><div class="sp-tw"><table class="xt"><tr><th>Kode rekening</th><th>Uraian contoh</th><th>Realisasi</th><th>Rencana RKAS</th><th>Kategori</th></tr>'+rows+'</table></div><div class="x-nt" style="margin:0 12px 12px">Kategori otomatis ditebak dari kata pada uraian (honor, pemeliharaan/perawatan/perbaikan, buku/perpustakaan) dan kode 5.1.02.03. Jika sebuah kode diubah manual, seluruh transaksi berkode itu ikut kategori pilihan Anda.</div></details>'}

/* ================= 2. RKAS vs REALISASI PER TRIWULAN ================= */
function twOf(m){return Math.ceil(m/3)-1}
function rvrCalc(){var B=bku(),Rk=rkas(),y=pickYr(B,Rk),rows=B.rows.filter(function(r){return r.y===y}),C={},lastTw=0,noTw=0;
 function mk(k,ur){return C[k]||(C[k]={k:k,ur:ur||'',plan:[0,0,0,0],real:[0,0,0,0],noTw:0,inP:false,inR:false})}
 Rk.rows.forEach(function(x){var c=mk(x.k,x.ur);if(!c.inP||!c.ur)c.ur=x.ur||c.ur;c.inP=true;if(x.sumTw>0){for(var t=0;t<4;t++)c.plan[t]+=x.tw[t]}else{c.noTw+=x.total;noTw+=x.total}});
 rows.forEach(function(r){var c=mk(r.k,r.ur);if(!c.ur)c.ur=r.ur;c.inR=true;var t=twOf(r.m);c.real[t]+=r.pl;if(t+1>lastTw)lastTw=t+1});
 var L=Object.keys(C).sort().map(function(k){return C[k]}),T=[0,1,2,3].map(function(t){var p=0,r=0;L.forEach(function(c){p+=c.plan[t];r+=c.real[t]});return{p:p,r:r}});
 return{B:B,Rk:Rk,y:y,L:L,T:T,lastTw:lastTw,noTw:noTw}}
function twSt(p,r,t,last){if(r>p+0.5)return p>0?'r':'r';if(t+1>last&&r===0)return'na';if(p>0&&r<p*0.7&&t+1<=last)return'y';return'g'}
var RVL={g:'● Sesuai',y:'▲ Terserap rendah',r:'✖ Melebihi RKAS',na:'○ Belum berjalan'};
function rvrRender(){var el=$('x_rvr');if(!el)return;var D=rvrCalc();
 if(!D.B.rows.length&&!D.Rk.has){el.innerHTML=empty('Belum ada data','Impor <b>BKU</b> (menu Persiapan SP3B) dan <b>RKAS</b> (menu Import RKAS Triwulan) terlebih dahulu.');return}
 var miss=[];if(!D.Rk.has)miss.push('RKAS belum diimpor — kolom rencana masih kosong (menu <b>Import RKAS Triwulan</b>)');if(!D.B.rows.length)miss.push('BKU belum diimpor — kolom realisasi masih kosong (menu <b>Persiapan SP3B</b>)');
 var Y=years(D.B),cp=0,cr=0,mx=1;D.T.forEach(function(t){mx=Math.max(mx,t.p,t.r)});
 var h='<div class="tools x-np" style="margin-top:4px">'+(Y.length>1?'<div><label>TAHUN</label><select onchange="xSet(\'yr\',this.value,\'rvr\')">'+Y.map(function(y){return'<option'+(y===D.y?' selected':'')+'>'+y+'</option>'}).join('')+'</select></div>':'')
 +'<div><label>TAMPILKAN</label><select onchange="xSet(\'f\',this.value,\'rvr\')">'+[['all','Semua kode rekening'],['over','Hanya yang melebihi RKAS'],['out','Hanya di luar RKAS'],['low','Hanya terserap rendah']].map(function(o){return'<option value="'+o[0]+'"'+(S.f===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div>'
 +'<div><label>CARI KODE / URAIAN</label><input style="width:200px" value="'+E(S.q)+'" oninput="xQ(this.value)" placeholder="ketik untuk menyaring"></div>'
 +'<div class="bg"><button class="btn g" onclick="xXls(\'rvr\')">📗 Export Excel</button><button class="btn y" onclick="xPrint(\'rvr\')">🖨 CETAK</button></div></div>';
 h+='<div class="x-ph"><b style="font-size:15px">RKAS vs REALISASI BELANJA PER TRIWULAN</b><br>'+E(schoolName(D.B))+(npsn(D.B)?' • NPSN '+E(npsn(D.B)):'')+' • Tahun '+E(D.y)+' • Dicetak: '+today()+'</div>';
 miss.forEach(function(m){h+='<div class="x-warn">⚠ '+m+'</div>'});
 if(D.Rk.meta&&D.Rk.meta.thn&&D.Rk.meta.thn!==D.y)h+='<div class="x-warn">⚠ RKAS yang diimpor bertahun anggaran '+E(D.Rk.meta.thn)+', sedangkan BKU yang dipilih tahun '+E(D.y)+'. Pastikan keduanya satu tahun.</div>';
 if(D.noTw>0)h+='<div class="x-warn">ℹ '+R(D.noTw)+' rencana RKAS tidak memiliki rincian per triwulan, jadi tidak ikut kolom triwulan.</div>';
 var tr='',tP=0,tR=0,kp=0,kr=0;
 D.T.forEach(function(t,i){tP+=t.p;tR+=t.r;kp+=t.p;kr+=t.r;var st=twSt(t.p,t.r,i,D.lastTw);
  tr+='<tr><td>'+TWL[i]+'</td><td class="n">'+R(t.p)+'</td><td class="n"><b>'+R(t.r)+'</b></td><td class="n">'+(t.p>=t.r?'sisa ':'lebih ')+R(Math.abs(t.p-t.r))+'</td><td class="n">'+(t.p?P1(t.r/t.p*100):(t.r?'—':'—'))+'</td><td class="n">'+R(kp)+'</td><td class="n">'+R(kr)+'</td><td class="c"><span class="xp" style="background:'+COL[st]+'">'+RVL[st]+'</span></td></tr>'});
 h+='<div class="x-bars">'+D.T.map(function(t,i){return'<div class="x-bg"><div class="x-bb"><i style="height:'+(t.p/mx*100).toFixed(1)+'%;background:#1565d8" title="Rencana"></i><i style="height:'+(t.r/mx*100).toFixed(1)+'%;background:'+COL[twSt(t.p,t.r,i,D.lastTw)==='na'?'g':twSt(t.p,t.r,i,D.lastTw)]+'" title="Realisasi"></i></div><small>TW '+(i+1)+'</small></div>'}).join('')+'<div class="x-bl"><span><i style="background:#1565d8"></i>Rencana RKAS</span><span><i style="background:#17a34a"></i>Realisasi BKU</span></div></div>';
 h+='<div class="bk-card sp-card" style="margin-top:14px"><div class="sp-tw"><table class="xt"><tr><th>Triwulan</th><th>Rencana RKAS</th><th>Realisasi BKU</th><th>Sisa / Selisih</th><th>% Serapan</th><th>Rencana kumulatif</th><th>Realisasi kumulatif</th><th>Status</th></tr>'+tr
 +'<tfoot><tr><td>TOTAL SETAHUN</td><td class="n">'+R(tP)+'</td><td class="n">'+R(tR)+'</td><td class="n">'+(tP>=tR?'sisa ':'lebih ')+R(Math.abs(tP-tR))+'</td><td class="n">'+(tP?P1(tR/tP*100):'—')+'</td><td></td><td></td><td></td></tr></tfoot></table></div></div>';
 var q=S.q.toLowerCase(),vis=D.L.filter(function(c){var P=c.plan[0]+c.plan[1]+c.plan[2]+c.plan[3],Rr=c.real[0]+c.real[1]+c.real[2]+c.real[3];
  if(q&&(c.k+' '+c.ur).toLowerCase().indexOf(q)<0)return false;
  if(S.f==='over')return c.real.some(function(v,t){return v>c.plan[t]+0.5})&&Rr>0;
  if(S.f==='out')return!c.inP&&c.inR||(c.inR&&P===0);
  if(S.f==='low')return P>0&&Rr<P*0.7&&D.lastTw>0;return true});
 var rows=vis.map(function(c){var P=0,Rr=0,cells='',over=false;
  for(var t=0;t<4;t++){P+=c.plan[t];Rr+=c.real[t];var o=c.real[t]>c.plan[t]+0.5;if(o)over=true;
   cells+='<td class="n">'+(c.plan[t]?N(c.plan[t]):'-')+'</td><td class="n'+(o?' x-bad':'')+'">'+(c.real[t]?N(c.real[t]):'-')+'</td>'}
  var tag=(!c.inP&&c.inR)?' <span class="x-tg">di luar RKAS</span>':'';
  return'<tr><td style="white-space:nowrap">'+E(c.k)+'</td><td>'+E(c.ur.slice(0,80))+tag+'</td>'+cells+'<td class="n"><b>'+N(P)+'</b></td><td class="n'+(Rr>P+0.5?' x-bad':'')+'"><b>'+N(Rr)+'</b></td><td class="n">'+(P?P1(Rr/P*100):'—')+'</td></tr>'}).join('');
 h+='<div class="bk-card sp-card" style="margin-top:14px"><div style="padding:10px 16px;font-weight:800;color:#0b3d91">Rincian per Kode Rekening <small style="font-weight:500;color:#5a6f99">('+vis.length+' dari '+D.L.length+' kode, dalam rupiah)</small></div><div class="sp-tw"><table class="xt x-wide"><tr><th rowspan="2">Kode Rekening</th><th rowspan="2">Uraian</th>'+[1,2,3,4].map(function(t){return'<th colspan="2">TW '+t+'</th>'}).join('')+'<th colspan="3">Setahun</th></tr><tr>'+[1,2,3,4].map(function(){return'<th>Rencana</th><th>Realisasi</th>'}).join('')+'<th>Rencana</th><th>Realisasi</th><th>%</th></tr>'+(rows||'<tr><td colspan="13" class="c" style="padding:18px;color:#5a6f99">Tidak ada baris yang cocok dengan filter.</td></tr>')+'</table></div></div>';
 h+='<div class="x-nt">Realisasi dihitung dari kolom Pengeluaran BKU per bulan transaksi (Jan–Mar = TW I, dst.); baris pajak dan tanpa kode rekening tidak dihitung. Perbandingan dilakukan pada 6 tingkat kode rekening. Angka <span class="x-bad">merah</span> = realisasi melebihi rencana RKAS pada triwulan itu. <b>Terserap rendah</b> = kurang dari 70% rencana pada triwulan yang sudah berjalan.</div>';
 el.innerHTML=h}

/* ================= 3. BUKU INVENTARIS (Barang & Jasa • KIB-B • KIB-E) — format Kartu Inventaris ================= */
var INV=[];
var KSUB='LAMPIRAN ADMINISTRASI SPJ & INVENTARIS ASET SEKOLAH';
var KIBN={
 BJ:{t:'KARTU INVENTARIS BARANG DAN JASA (BELANJA DANA BOS / BOSP)',tot:'TOTAL BELANJA BARANG DAN JASA DANA BOS',f:'Kartu_Inventaris_Barang_dan_Jasa_Dana_BOS',sh:'Inventaris Belanja BOS',lb:'Kartu Inventaris Barang & Jasa (5.1.02)',rk:'5.1.02'},
 B:{t:'KARTU INVENTARIS BARANG (KIB-B) PERALATAN DAN MESIN (BELANJA DANA BOS / BOSP)',tot:'TOTAL NILAI PEROLEHAN KIB-B PERALATAN DAN MESIN',f:'Kartu_Inventaris_KIB_B_Peralatan_dan_Mesin',sh:'KIB-B Peralatan dan Mesin',lb:'KIB-B — Belanja Mesin / Peralatan dan Mesin (5.2.02)',rk:'5.2.02'},
 E:{t:'KARTU INVENTARIS BARANG (KIB-E) ASET TETAP LAINNYA (BELANJA DANA BOS / BOSP)',tot:'TOTAL NILAI PEROLEHAN KIB-E ASET TETAP LAINNYA',f:'Kartu_Inventaris_KIB_E_Aset_Tetap_Lainnya',sh:'KIB-E Aset Tetap Lainnya',lb:'KIB-E — Belanja Buku / Aset Tetap Lainnya (5.2.05)',rk:'5.2.05'}};
var KATS=['Belanja Modal (Aset Tetap)','Belanja Barang Habis Pakai','Belanja Jasa','Belanja Pemeliharaan','Belanja Perjalanan Dinas','Belanja Barang dan Jasa Lainnya'];
var KCOL=[5,18,13,11,26,26,30,15,20,10,12,17,18,26];
var KHEAD=['No','Kode Barang / Rekening','No. Register','Jenis','Kategori Belanja BOS','Nama Barang / Jasa','Spesifikasi / Merk / Uraian Jasa','Tgl Perolehan / Transaksi','No. Bukti / BKU / Faktur','Jumlah','Satuan','Harga Satuan (Rp)','Total Harga (Rp)','Lokasi / Kondisi / Keterangan'];
var KONDM={B:'Baik',KB:'Kurang Baik',RB:'Rusak Berat'};
function cap(s){s=String(s||'').trim();return s?s.charAt(0).toUpperCase()+s.slice(1):s}
function invPref(k){return k==='B'?/^5\.2\.02/:k==='E'?/^5\.2\.05/:/^5\.1\.02/}
function invKat(kr){
 if(/^5\.2/.test(kr))return{j:'Barang',k:KATS[0],t:'m'};
 if(/^5\.1\.02\.03/.test(kr))return{j:'Jasa',k:KATS[3],t:'j'};
 if(/^5\.1\.02\.04/.test(kr))return{j:'Jasa',k:KATS[4],t:'j'};
 if(/^5\.1\.02\.02/.test(kr))return{j:'Jasa',k:KATS[2],t:'j'};
 if(/^5\.1\.02\.01/.test(kr))return{j:'Barang',k:KATS[1],t:'h'};
 return{j:'Barang',k:KATS[5],t:'h'}}
function twOk(m){var t=S.tw||'all';if(t==='all')return true;if(t==='T1')return m<=6;if(t==='T2')return m>=7;var q=+t;return m>=(q-1)*3+1&&m<=q*3}
function twLabel(){var t=S.tw||'all';return t==='all'?'Tahap I & Tahap II (Januari–Desember)':t==='T1'?'Tahap I (Januari–Juni)':t==='T2'?'Tahap II (Juli–Desember)':TWL[(+t)-1]}
/* Kode rekening RKAS bisa lebih panjang (menyisipkan kode program: 5.2.05.01.01.05.02.03.0001) daripada BKU (5.2.05.01.01.0001): samakan menjadi 5 segmen awal + segmen terakhir */
function kcmp(kr){var p=nk(kr).split('.');return p.length>6?p.slice(0,5).concat(p[p.length-1]).join('.'):p.slice(0,6).join('.')}
function invList(){var B=bku(),Rk=rkas(),kib=S.kib,pref=invPref(kib),y=pickYr(B,Rk),seen={},used={},
 rows=B.rows.filter(function(r){return pref.test(r.kr)&&(S.invAll||r.y===y)}).sort(function(a,b){return a.iso<b.iso?-1:a.iso>b.iso?1:a.i-b.i});
 var out=rows.map(function(r){var base=[r.iso,r.nb,r.kr,Math.round(r.pl)].join('|');seen[base]=(seen[base]||0)+1;var key=base+'#'+seen[base],m=null,kt=invKat(r.kr);
  for(var j=0;j<Rk.rows.length;j++){var x=Rk.rows[j];if((x.k===r.k||kcmp(x.kr)===kcmp(r.kr))&&!used[j]&&Math.abs(x.total-r.pl)<1&&x.vol>0){m=x;used[j]=1;break}}
  var sat=m&&m.sat?cap(m.sat):(kt.t==='m'?(RX_BUKU.test(r.ur)&&!RX_BUKU_X.test(r.ur)?'Eksemplar':'Unit'):'Paket');
  return{key:key,r:r,jml:m?m.vol:1,sat:sat,kt:kt}});
 var all=out.length;
 out=out.filter(function(it){return twOk(it.r.m)&&(kib!=='BJ'||!S.kat||S.kat==='all'||S.kat==='m'||it.kt.t===S.kat)});
 return{B:B,y:y,list:out,all:all}}
function ed(key){return S.inv[key]||(S.inv[key]={})}
function invAset(it,e){return /modal/i.test(e.kt!=null?e.kt:it.kt.k)}
function invVals(it,e,regNo){var kt=it.kt,aset=invAset(it,e),jm=e.jml!=null?+e.jml:it.jml;if(!(jm>0))jm=1;
 var kond=e.kond&&KONDM[e.kond]?KONDM[e.kond]:(kt.t==='m'?'Baik':kt.t==='h'?'Terpakai':'Selesai');
 return{aset:aset,jm:jm,sat:e.sat!=null?e.sat:it.sat,hs:it.r.pl/jm,
  jn:e.jn!=null?e.jn:kt.j,kc:e.kt!=null?e.kt:kt.k,nm:e.nm!=null?e.nm:it.r.ur,
  kb:e.kb!=null&&e.kb!==''?e.kb:it.r.kr,
  reg:e.reg!=null?e.reg:(aset?String(regNo).padStart(4,'0'):'-'),
  sp:e.sp!=null?e.sp:[e.merk,e.uk,e.bh,e.nopab,e.ad].filter(Boolean).join(', '),
  bk:e.bk!=null?e.bk:it.r.nb,
  lk:e.lk!=null?e.lk:[e.ket,kond].filter(Boolean).join(' / ')}}
var INVNP='';
/* Isian manual (S.ttd) hanya berlaku untuk NPSN yang sama saat diisi; milik sekolah lain diabaikan agar nama pejabat tidak salah. */
function fmtTgl(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));if(!m)return today();var d=new Date(+m[1],+m[2]-1,+m[3]);return isNaN(d)?today():d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}
function tt(k,def){return(S.ttdN===INVNP&&S.ttd[k]!=null)?S.ttd[k]:(def||'')}
function invDoc(D){var m=D.B.meta||{},Rk=rkas(),rm=Rk.meta||{},a0=String(m.npsn||'').trim(),a1=String(rm.npsn||'').trim(),has=Rk.has||!!(rm.nama||rm.kepsek),
 same=!a0||!a1||a0===a1,r=(has&&same)?rm:{},wn=(has&&!same)?'RKAS yang diimpor milik NPSN '+a1+', sedangkan BKU NPSN '+a0+' — data RKAS tidak dipakai. Impor RKAS yang sesuai di menu Import RKAS Triwulan.':'',
 np=a0||(r.npsn?String(r.npsn).trim():'')||npsn(D.B);INVNP=np;
 var spOk=inputVal('npsn')&&inputVal('npsn')===np,spK=spOk?inputVal('kepsek'):'',spB=spOk?inputVal('bend'):'',
 kc=((String(r.ttd||'').match(/^Kec\.?\s*([^,]+),/i)||[])[1]||'').trim(),
 al=r.alamat?[r.alamat,(kc&&!/\bkec/i.test(r.alamat))?'Kec. '+kc:'',r.kab].filter(Boolean).join(', '):[m.alamat,m.kab].filter(Boolean).join(', ');
 return{sek:m.nama||r.nama||schoolName(D.B),np:np,alamat:tt('alamat',al),sd:tt('sd',m.dana||r.dana||'BOS Reguler'),
  thn:S.invAll?'Semua tahun':D.y,tahap:twLabel(),kep:tt('kep',r.kepsek||spK),nip:tt('nip',r.nipKs||''),bnd:tt('bnd',r.bend||spB),nipb:tt('nipb',r.nipBd||''),
  png:tt('png'),nipp:tt('nipp'),kota:tt('kota'),tgl:tt('tgl'),jabKs:r.jabKs||'Kepala Sekolah',wn:wn}}
/* Rekap Jumlah per Satuan (di bawah tabel kartu): Jumlah | Satuan | Harga Satuan (Rp) | Total Harga (Rp) */
function invRekap(){var m={},o=[];INV.forEach(function(it){var e=S.inv[it.key]||{};if(e.x)return;var v=invVals(it,e,0),s=String(v.sat==null?'':v.sat).trim(),k=s.toLowerCase(),g=m[k];
 if(!g){g=m[k]={sat:s,jm:0,tot:0};o.push(g)}g.jm+=v.jm;g.tot+=it.r.pl});return o}
function invRekapIn(){var L=invRekap(),tot=0;
 var rows=L.map(function(g){tot+=g.tot;return'<tr><td class="c">'+N(g.jm)+'</td><td class="c">'+E(g.sat||'-')+'</td><td class="n">'+N(g.jm?g.tot/g.jm:0)+'</td><td class="n"><b>'+N(g.tot)+'</b></td></tr>'}).join('');
 return'<div style="font-weight:800;color:#1f4e78;margin-bottom:6px">REKAP JUMLAH PER SATUAN</div><table class="xt kib" style="width:auto;min-width:560px"><thead><tr><th>Jumlah</th><th>Satuan</th><th>Harga Satuan (Rp)</th><th>Total Harga (Rp)</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td colspan="3">TOTAL</td><td class="n">'+N(tot)+'</td></tr></tfoot></table>'}
function invSg(a,b,nm,nip){return a+'<br>'+b+'<br><br><br><br>'+(nm?'<u><b>'+E(nm)+'</b></u>':'<b>( _____________________ )</b>')+'<br>NIP. '+(nip?E(nip):'_______________')}
function invKopIn(M){return'<b>Nama Sekolah</b><span>: '+E(M.sek||'[Isi Nama Sekolah]')+'</span><b>Sumber Dana</b><span>: '+E(M.sd||'-')+'</span>'
 +'<b>NPSN</b><span>: '+E(M.np||'[Isi NPSN Sekolah]')+'</span><b>Tahun Anggaran</b><span>: '+E(M.thn)+'</span>'
 +'<b>Alamat / Kecamatan</b><span>: '+E(M.alamat||'[Isi Alamat Sekolah]')+'</span><b>Tahap / Triwulan</b><span>: '+E(M.tahap)+'</span>'}
function invSigIn(M){return'<div>'+invSg('Mengetahui,',E(M.jabKs),M.kep,M.nip)+'</div><div>'+invSg('&nbsp;','Bendahara Dana BOS',M.bnd,M.nipb)+'</div><div>'+invSg(E(M.kota)+(M.kota?', ':'')+E(fmtTgl(M.tgl)),'Pengurus Barang / Waka Sarpras',M.png,M.nipp)+'</div>'}
/* perbarui kop & tanda tangan langsung saat isian di panel penandatangan diubah (tanpa merender ulang tabel / kehilangan fokus) */
function invLive(){var el=$('x_inv');if(!el)return;var D=invList(),M=invDoc(D),a=el.querySelector('.kib-i'),b=el.querySelector('.kib-sig');if(a)a.innerHTML=invKopIn(M);if(b)b.innerHTML=invSigIn(M)}
function invRender(){var el=$('x_inv');if(!el)return;var D=invList();INV=D.list;var kib=S.kib,K=KIBN[kib],B=D.B,M=invDoc(D);
 var opt=function(v,cur,l){return'<option value="'+E(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+E(l)+'</option>'};
 var tf=function(lb,k,val,w,ph){return'<div><label>'+lb+'</label><input style="width:'+w+'px" value="'+E(val)+'" placeholder="'+E(ph||'')+'" oninput="xTtd(\''+k+'\',this.value)"></div>'};
 var ctl='<div class="tools x-np" style="margin-top:4px"><div><label>JENIS BUKU INVENTARIS</label><select onchange="xSet(\'kib\',this.value,\'inv\')">'+['BJ','B','E'].map(function(k){return opt(k,kib,KIBN[k].lb)}).join('')+'</select></div>'
 +'<div><label>CAKUPAN</label><select onchange="xSet(\'invAll\',+this.value,\'inv\')">'+opt(0,S.invAll?1:0,'Tahun '+D.y+' saja')+opt(1,S.invAll?1:0,'Semua tahun di BKU')+'</select></div>'
 +'<div><label>TAHAP / TRIWULAN</label><select onchange="xSet(\'tw\',this.value,\'inv\')">'+[['all','Semua (Tahap I & II)'],['T1','Tahap I (Jan–Jun)'],['T2','Tahap II (Jul–Des)'],['1','Triwulan I (Jan–Mar)'],['2','Triwulan II (Apr–Jun)'],['3','Triwulan III (Jul–Sep)'],['4','Triwulan IV (Okt–Des)']].map(function(o){return opt(o[0],S.tw||'all',o[1])}).join('')+'</select></div>'
 +(kib==='BJ'?'<div><label>KATEGORI</label><select onchange="xSet(\'kat\',this.value,\'inv\')">'+[['all','Semua kategori'],['h','Barang Habis Pakai'],['j','Jasa & Pemeliharaan']].map(function(o){return opt(o[0],S.kat||'all',o[1])}).join('')+'</select></div>':'')
 +'<div class="bg"><button class="btn g" onclick="xXls(\'inv\')">📗 Export Excel</button><button class="btn y" onclick="xPrint(\'inv\')">🖨 CETAK (F4)</button></div></div>'
 +'<details class="x-np sp-card" open style="margin-top:10px;display:block"><summary style="cursor:pointer;padding:10px 14px;font-weight:700;color:#0b3d91">✍ Identitas sekolah &amp; penandatangan (tampil di kop dan tanda tangan)</summary><div class="tools" style="margin:0 12px 12px;box-shadow:none;padding:0;background:none">'
 +tf('SUMBER DANA','sd',M.sd,170)+tf('ALAMAT / KECAMATAN','alamat',M.alamat,300,'mis. Jl. Raya No. 1, Kec. Babelan')
 +tf('KEPALA SEKOLAH','kep',M.kep,190)+tf('NIP KEPALA SEKOLAH','nip',M.nip,150)
 +tf('BENDAHARA DANA BOS','bnd',M.bnd,190)+tf('NIP BENDAHARA','nipb',M.nipb,150)
 +tf('PENGURUS BARANG / WAKA SARPRAS','png',M.png,210)+tf('NIP PENGURUS BARANG','nipp',M.nipp,150)
 +tf('KOTA / KABUPATEN','kota',M.kota,150,'mis. Cikarang')
 +'<div><label>TANGGAL TANDA TANGAN (KOSONG = HARI INI)</label><input type="date" style="width:170px" value="'+E(M.tgl)+'" oninput="xTtd(\'tgl\',this.value)"> <button class="btn" type="button" title="Pakai tanggal hari ini" onclick="this.previousElementSibling.value=\'\';xTtd(\'tgl\',\'\')">↺ Hari ini</button></div></div></details>';
 if(!B.rows.length){el.innerHTML=ctl+empty('Belum ada data BKU','Impor BKU di menu <b>Persiapan SP3B</b>. Transaksi berkode <b>5.1.02</b>, <b>5.2.02</b> dan <b>5.2.05</b> akan tersusun otomatis di sini.');return}
 if(!D.list.length){el.innerHTML=ctl+empty(D.all?'Tidak ada transaksi pada filter ini':'Tidak ada belanja berkode '+K.rk,D.all?'Ada '+D.all+' transaksi, tetapi tidak cocok dengan tahap/triwulan atau kategori yang dipilih. Ubah filter di atas.':'Tidak ditemukan transaksi berkode rekening itu pada cakupan yang dipilih.');return}
 var inc=0,tot=0,totJ=0,no=0,reg=0;
 var body=D.list.map(function(it,i){var e=ed(it.key),x=!!e.x;
  if(!x){no++;inc++;tot+=it.r.pl;if(invAset(it,e))reg++}
  var v=invVals(it,e,reg);if(!x)totJ+=v.jm;
  var inp=function(f,val,w){return'<input value="'+E(val)+'" style="min-width:'+w+'px" oninput="xInv('+i+',\''+f+'\',this.value)"><span class="x-pv"></span>'};
  var sl=function(f,val,arr,w){var a=arr.indexOf(val)<0?arr.concat([val]):arr;return'<select style="min-width:'+w+'px" onchange="xInv('+i+',\''+f+'\',this.value)">'+a.map(function(o){return opt(o,val,o)}).join('')+'</select><span class="x-pv"></span>'};
  return'<tr class="'+(x?'x-off ':'')+(!x&&no%2===0?'kz':'')+'"><td class="c x-np"><input type="checkbox" '+(x?'':'checked')+' title="Centang = masuk daftar" onchange="xInv('+i+',\'x\',!this.checked)"></td>'
  +'<td class="c" id="xi_no'+i+'">'+(x?'-':no)+'</td><td>'+inp('kb',v.kb,115)+'</td><td>'+inp('reg',v.reg,58)+'</td><td>'+sl('jn',v.jn,['Barang','Jasa'],92)+'</td><td>'+sl('kt',v.kc,KATS,170)+'</td>'
  +'<td>'+inp('nm',v.nm,200)+'</td><td>'+inp('sp',v.sp,200)+'</td><td class="c">'+E(it.r.iso)+'</td><td>'+inp('bk',v.bk,125)+'</td>'
  +'<td class="n"><input type="number" min="1" step="1" value="'+v.jm+'" style="width:62px" oninput="xInv('+i+',\'jml\',this.value)"><span class="x-pv"></span></td><td>'+inp('sat',v.sat,66)+'</td>'
  +'<td class="n" id="xi_hs'+i+'">'+N(v.hs)+'</td><td class="n" id="xi_jh'+i+'"><b>'+N(it.r.pl)+'</b></td><td>'+inp('lk',v.lk,170)+'</td></tr>'}).join('');
 var th=KHEAD.map(function(t,i){return'<th style="width:'+(KCOL[i]/247*100).toFixed(2)+'%">'+t+'</th>'}).join('');
 var h=ctl
 +'<div class="kib-doc"><div class="kib-t">'+E(K.t)+'</div><div class="kib-s">'+KSUB.replace(/&/g,'&amp;')+'</div><div class="kib-i">'
 +invKopIn(M)+'</div></div>'
 +(M.wn?'<div class="x-warn x-np">⚠ '+E(M.wn)+'</div>':'')
 +'<div class="sp-info x-np" style="margin-top:10px"><b>'+inc+'</b> dari '+D.list.length+' transaksi masuk daftar • Total <b>'+R(tot)+'</b><br><small style="color:#64748b">Daftar tersusun otomatis dari transaksi BKU berkode '+K.rk+'. Jumlah &amp; satuan diambil dari RKAS bila nilainya cocok, selain itu diisi 1. Semua kolom bisa diedit langsung di tabel (tersimpan otomatis). Hilangkan centang untuk mengeluarkan baris dari daftar &amp; cetakan.</small></div>'
 +'<div class="bk-card sp-card" style="margin-top:10px"><div class="sp-tw"><table class="xt kib x-wide x-inv"><thead><tr><th class="x-np"></th>'+th+'</tr></thead><tbody>'+body+'</tbody><tfoot><tr><td class="x-np"></td><td colspan="9">'+K.tot+'</td><td class="n" id="xi_tj">'+N(totJ)+'</td><td></td><td></td><td class="n" id="xi_tot">'+N(tot)+'</td><td></td></tr></tfoot></table></div></div>'
 +'<div class="bk-card sp-card" id="xi_rk" style="margin-top:10px;padding:10px 14px;page-break-inside:avoid;break-inside:avoid">'+invRekapIn()+'</div>'
 +'<div class="x-sig kib-sig">'+invSigIn(M)+'</div>'
 +'<div class="x-nt x-np">Format kolom mengikuti Kartu Inventaris Barang dan Jasa (Belanja Dana BOS/BOSP). Pemisahan otomatis menurut kode rekening: 5.1.02 → Barang &amp; Jasa, 5.2.02 → KIB-B (belanja mesin), 5.2.05 → KIB-E (belanja buku). Kode barang bawaan memakai kode rekening BKU — ganti dengan kode barang aset (mis. 1.3.2.10.01.02) bila perlu. No. Register otomatis hanya untuk KIB-B/KIB-E (belanja modal); Barang &amp; Jasa diisi “-”.</div>';
 el.innerHTML=h}
window.xInv=function(i,f,v){var it=INV[i];if(!it)return;var e=ed(it.key);
 if(f==='jml'){v=+v;if(!(v>0))v=1}
 e[f]=v;sv();
 if(f==='jml'){var h=$('xi_hs'+i);if(h)h.textContent=N(it.r.pl/v)}
 if(f==='x'||f==='jml'||f==='sat')invRefreshTot(f==='x');
 if(f==='kt'||f==='jn')invRender()}
function invRefreshTot(renum){var tot=0,totJ=0,no=0;INV.forEach(function(it,i){var e=S.inv[it.key]||{},x=!!e.x;if(!x){tot+=it.r.pl;totJ+=invVals(it,e,0).jm;no++}var n=$('xi_no'+i);if(n)n.textContent=x?'-':no});var t=$('xi_tot');if(t)t.textContent=N(tot);var tj=$('xi_tj');if(tj)tj.textContent=N(totJ);var rk=$('xi_rk');if(rk)rk.innerHTML=invRekapIn();if(renum)invRender()}
window.xTtd=function(k,v){if(S.ttdN!==INVNP){S.ttd={};S.ttdN=INVNP}S.ttd[k]=v;sv();invLive()};
function pvSync(){document.querySelectorAll('.xt.kib td').forEach(function(td){var i=td.querySelector('input:not([type=checkbox]),select'),s=td.querySelector('.x-pv');if(i&&s)s.textContent=i.tagName==='SELECT'?(i.options[i.selectedIndex]||{}).text||'':i.value})}
window.addEventListener('beforeprint',pvSync);
window.xXlsInv=async function(){
 if(!window.ExcelJS)return toast_('Library Excel belum termuat, periksa koneksi internet');
 var D=invList();if(!D.list.length)return toast_('Tidak ada data inventaris');
 try{
  var kib=S.kib,K=KIBN[kib],M=invDoc(D),wb=new ExcelJS.Workbook(),ws=wb.addWorksheet(K.sh);
  Object.assign(ws.pageSetup,{paperSize:14,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,margins:{left:.4,right:.4,top:.5,bottom:.6,header:.3,footer:.3},printTitlesRow:'8:8'});
  ws.headerFooter.oddFooter='Halaman &P dari &N';
  ws.columns=KCOL.map(function(w){return{width:w}});ws.views=[{state:'frozen',ySplit:8}];
  var thin={style:'thin',color:{argb:'FFBFBFBF'}},BD={top:thin,left:thin,bottom:thin,right:thin},CT={horizontal:'center',vertical:'middle',wrapText:true};
  function put(r,c,v,o){var cl=ws.getCell(r,c);cl.value=v;o=o||{};cl.font=Object.assign({name:'Calibri',size:10},o.f||{});if(o.fill)cl.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}};if(o.al)cl.alignment=o.al;if(o.b)cl.border=BD;if(o.nf)cl.numFmt=o.nf;return cl}
  ws.mergeCells(1,1,1,14);put(1,1,K.t,{f:{bold:true,size:14,color:{argb:'FF1F4E78'}},al:CT});ws.getRow(1).height=26;
  ws.mergeCells(2,1,2,14);put(2,1,KSUB,{f:{bold:true,size:11,color:{argb:'FF333333'}},al:CT});
  [['Nama Sekolah',M.sek||'[Isi Nama Sekolah]','Sumber Dana',M.sd],['NPSN',M.np||'[Isi NPSN Sekolah]','Tahun Anggaran',M.thn],['Alamat / Kecamatan',M.alamat||'[Isi Alamat Sekolah]','Tahap / Triwulan',M.tahap]].forEach(function(a,i){var r=4+i;
   ws.mergeCells(r,1,r,2);ws.mergeCells(r,3,r,6);ws.mergeCells(r,9,r,10);ws.mergeCells(r,11,r,14);
   put(r,1,a[0],{f:{bold:true}});put(r,3,': '+a[1]);put(r,9,a[2],{f:{bold:true}});put(r,11,': '+a[3])});
  KHEAD.forEach(function(t,i){put(8,i+1,t,{f:{bold:true,color:{argb:'FFFFFFFF'}},fill:'FF1F4E78',al:CT,b:1})});ws.getRow(8).height=32;
  var items=D.list.filter(function(it){return!(S.inv[it.key]||{}).x}),n=Math.max(25,items.length),reg=0,totJ=0,tot=0,r0=9;
  for(var i=0;i<n;i++){var r=r0+i,z=i%2===1?'FFF2F6FA':null,it=items[i],vals=null;
   if(it){var e=S.inv[it.key]||{};if(invAset(it,e))reg++;vals=invVals(it,e,reg);totJ+=vals.jm;tot+=it.r.pl}
   var row=vals?[i+1,vals.kb,vals.reg,vals.jn,vals.kc,vals.nm,vals.sp,it.r.iso,vals.bk,vals.jm,vals.sat,vals.hs,null,vals.lk]:[i+1,'','','','','','','','','','','',null,''];
   var lines=1;
   row.forEach(function(v,c){var cl=put(r,c+1,v==null?'':v,{fill:z,b:1,al:{vertical:'middle',wrapText:true,horizontal:(c===0||c===2||c===3||c===7||c===10)?'center':(c===9||c===11||c===12)?'right':'left'},nf:(c===9||c===11||c===12)?'#,##0':null});
    if(typeof v==='string'&&v)lines=Math.max(lines,Math.ceil(v.length/(KCOL[c]*1.05)))});
   put(r,13,{formula:'IF(OR(J'+r+'="",L'+r+'=""),0,J'+r+'*L'+r+')',result:it?it.r.pl:0},{fill:z,b:1,al:{vertical:'middle',horizontal:'right'},nf:'#,##0'});
   ws.getRow(r).height=Math.max(20,lines*13.5)}
  var rt=r0+n;ws.mergeCells(rt,1,rt,9);
  for(var c=1;c<=14;c++)put(rt,c,'',{fill:'FFD9E1F2',b:1,f:{bold:true}});
  put(rt,1,K.tot,{fill:'FFD9E1F2',b:1,f:{bold:true},al:{vertical:'middle'}});
  put(rt,10,{formula:'SUM(J'+r0+':J'+(rt-1)+')',result:totJ},{fill:'FFD9E1F2',b:1,f:{bold:true},al:{horizontal:'right'},nf:'#,##0'});
  put(rt,13,{formula:'SUM(M'+r0+':M'+(rt-1)+')',result:tot},{fill:'FFD9E1F2',b:1,f:{bold:true},al:{horizontal:'right'},nf:'#,##0'});ws.getRow(rt).height=20;
  ws.getCell(r0,4).dataValidation={type:'list',allowBlank:true,formulae:['"Barang,Jasa"']};
  for(var q=r0+1;q<rt;q++)ws.getCell(q,4).dataValidation={type:'list',allowBlank:true,formulae:['"Barang,Jasa"']};
  var rk=[],rm={};items.forEach(function(it){var e=S.inv[it.key]||{},v=invVals(it,e,0),s=String(v.sat==null?'':v.sat).trim(),k=s.toLowerCase(),g=rm[k];if(!g){g=rm[k]={sat:s,jm:0,tot:0};rk.push(g)}g.jm+=v.jm;g.tot+=it.r.pl});
  var rh=rt+2,hf={f:{bold:true,color:{argb:'FFFFFFFF'}},fill:'FF1F4E78',al:CT,b:1};
  ws.mergeCells(rh,1,rh,9);put(rh,1,'REKAP JUMLAH PER SATUAN',{f:{bold:true,size:11,color:{argb:'FF1F4E78'}},al:{vertical:'middle'}});
  ['Jumlah','Satuan','Harga Satuan (Rp)','Total Harga (Rp)'].forEach(function(t,i){put(rh,10+i,t,hf)});ws.getRow(rh).height=22;
  rk.forEach(function(g,i){var rr=rh+1+i;
   put(rr,10,g.jm,{b:1,al:{horizontal:'center',vertical:'middle'},nf:'#,##0'});put(rr,11,g.sat||'-',{b:1,al:{horizontal:'center',vertical:'middle'}});
   put(rr,12,g.jm?Math.round(g.tot/g.jm):0,{b:1,al:{horizontal:'right',vertical:'middle'},nf:'#,##0'});
   put(rr,13,g.sat?{formula:'SUMIF($K$'+r0+':$K$'+(rt-1)+',K'+rr+',$M$'+r0+':$M$'+(rt-1)+')',result:g.tot}:g.tot,{b:1,al:{horizontal:'right',vertical:'middle'},nf:'#,##0'})});
  var rz=rh+1+rk.length;ws.mergeCells(rz,10,rz,12);
  for(var c=10;c<=13;c++)put(rz,c,'',{fill:'FFD9E1F2',b:1,f:{bold:true}});
  put(rz,10,'TOTAL',{fill:'FFD9E1F2',b:1,f:{bold:true},al:{horizontal:'center',vertical:'middle'}});
  put(rz,13,{formula:'SUM(M'+(rh+1)+':M'+(rz-1)+')',result:tot},{fill:'FFD9E1F2',b:1,f:{bold:true},al:{horizontal:'right',vertical:'middle'},nf:'#,##0'});
  var sr=rz+2;
  ws.mergeCells(sr,11,sr,14);put(sr,11,(M.kota?M.kota+', ':'')+fmtTgl(M.tgl),{al:CT});
  var blk=[[1,4,'Mengetahui,\n'+M.jabKs,M.kep,M.nip],[6,9,'Bendahara Dana BOS',M.bnd,M.nipb],[11,14,'Pengurus Barang / Waka Sarpras',M.png,M.nipp]];
  blk.forEach(function(b){ws.mergeCells(sr+1,b[0],sr+1,b[1]);put(sr+1,b[0],b[2],{al:CT});
   ws.mergeCells(sr+5,b[0],sr+5,b[1]);put(sr+5,b[0],'( '+(b[3]||'_________________________')+' )',{f:{bold:true},al:CT});
   ws.mergeCells(sr+6,b[0],sr+6,b[1]);put(sr+6,b[0],'NIP. '+(b[4]||'____________________'),{al:CT})});
  ws.getRow(sr+1).height=30;[2,3,4].forEach(function(k){ws.getRow(sr+k).height=18});
  ws.pageSetup.printArea='A1:N'+(sr+6);
  var buf=await wb.xlsx.writeBuffer(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download=K.f+'_'+(S.invAll?'Semua_Tahun':D.y)+'.xlsx';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);toast_('File Excel dibuat')
 }catch(e){toast_('Export gagal: '+(e.message||e))}}

/* ================= 4. CEK KELAYAKAN PENERIMA HONOR ================= */
var DEF_CRIT=[
 {id:'c1',t:'Berstatus non-ASN (bukan PNS maupun PPPK penuh waktu)',j:'all',w:1,on:1},
 {id:'c2',t:'Terdaftar aktif di Dapodik',j:'all',w:1,on:1},
 {id:'c3',t:'Memiliki NUPTK / nomor unik pendidik yang valid',j:'guru',w:1,on:1},
 {id:'c4',t:'Belum menerima tunjangan profesi guru (sertifikasi)',j:'guru',w:1,on:1},
 {id:'c5',t:'Ditugaskan resmi oleh kepala sekolah (surat penugasan)',j:'tendik',w:1,on:1},
 {id:'c6',t:'Memiliki SK pengangkatan yang sah',j:'all',w:0,on:1},
 {id:'c7',t:'Tidak sedang menjalani sanksi disiplin',j:'all',w:0,on:1},
 {id:'c8',t:'Memenuhi batas waktu (cut-off) data Dapodik/Info GTK sesuai juknis tahun berjalan',j:'all',w:1,on:0}];
var H=jget(KH,null)||{};if(!Array.isArray(H.crit)||!H.crit.length)H.crit=JSON.parse(JSON.stringify(DEF_CRIT));if(!H.p)H.p={};if(!Array.isArray(H.man))H.man=[];
function hsv(){jset(KH,H)}
function guess(jb){return/guru|pengajar|wali|kepala|pendidik|pjok|agama|mapel/i.test(jb||'')?'guru':'tendik'}
function people(){var m={},out=[];
 try{if(typeof cur!=='undefined'&&cur&&Array.isArray(cur.rows))cur.rows.forEach(function(r){var n=String(r.nama||'').trim().toUpperCase();if(n&&!m[n]){m[n]=1;out.push({n:n,jb:r.jabatan||'',hon:+r.satuan||0,src:'spj'})}})}catch(e){}
 H.man.forEach(function(n){if(!m[n]){m[n]=1;out.push({n:n,jb:'',hon:0,src:'man'})}});
 out.forEach(function(p){var s=H.p[p.n]||(H.p[p.n]={});if(!s.c)s.c={};if(!s.j)s.j=guess(s.jb||p.jb);if(s.jb==null)s.jb=p.jb;p.s=s});return out}
function status(p){var s=p.s,ap=H.crit.filter(function(c){return c.on&&(c.j==='all'||c.j===s.j)}),rq=ap.filter(function(c){return c.w}),
 no=rq.filter(function(c){return s.c[c.id]==='n'}),bl=rq.filter(function(c){return s.c[c.id]!=='y'&&s.c[c.id]!=='n'}),op=ap.filter(function(c){return!c.w&&s.c[c.id]==='n'});
 if(no.length)return{k:'tl',l:'✖ Tidak layak',n:no.length+' syarat wajib tidak terpenuhi',col:COL.r};
 if(!rq.length)return{k:'bl',l:'▲ Belum ada syarat',n:'aktifkan syarat wajib',col:COL.y};
 if(bl.length)return{k:'bl',l:'▲ Belum lengkap',n:bl.length+' syarat wajib belum dicek',col:COL.y};
 return{k:'ok',l:'● Layak',n:op.length?op.length+' syarat tambahan tidak terpenuhi (catatan)':'semua syarat wajib terpenuhi',col:COL.g}}
function honRender(){var el=$('x_hon');if(!el)return;var P=people(),L=lim(),B=bku();
 var act=H.crit.filter(function(c){return c.on});
 var warn='<div class="x-warn x-np"><b>Periksa dulu daftar syarat ini.</b> Syarat bawaan di bawah saya rangkum dari panduan/pemberitaan tentang Pasal 43 Permendikdasmen No. 8 Tahun 2026 — <u>belum saya cocokkan dengan teks juknis aslinya</u> dan bisa berubah (mis. aturan transisi PPPK paruh waktu, batas waktu data Dapodik/Info GTK). Cocokkan dengan juknis tahun berjalan, lalu ubah/tambah/matikan syarat pada bagian <b>Daftar Syarat</b>.</div>';
 var ctl='<div class="tools x-np" style="margin-top:8px"><div><label>NAMA PENERIMA HONOR (tambah manual)</label><input id="x_hn" style="width:260px" placeholder="nama lengkap" onkeydown="if(event.key===\'Enter\')xhAdd()"></div><div class="bg"><button class="btn" onclick="xhAdd()">＋ Tambah</button><button class="btn g" onclick="xXls(\'hon\')">📗 Export Excel</button><button class="btn y" onclick="xPrint(\'hon\')">🖨 CETAK</button></div></div>';
 var sch=schoolName(B)||(typeof cur!=='undefined'&&cur&&cur.lembaga)||'';
 var hd='<div class="x-ph"><b style="font-size:15px">DAFTAR PERIKSA KELAYAKAN PENERIMA HONOR — DANA BOSP</b><br>'+E(sch)+' • Dasar: '+E(L.ds)+' (verifikasi dengan juknis tahun berjalan) • Dicetak: '+today()+'</div>';
 var crit=detailsCrit();
 if(!P.length){el.innerHTML=warn+hd+'<div class="sp-info x-np">Belum ada daftar penerima. Isi <b>NPSN</b> di menu <b>SPJ Tanda Terima Honor</b> lalu klik <i>Muat Lembaga</i> agar daftar guru/tenaga honor terisi otomatis, atau tambahkan nama manual di bawah.</div>'+ctl+crit;return}
 var cnt={ok:0,bl:0,tl:0},amt={ok:0,bl:0,tl:0};
 var head='<tr><th style="width:34px">No</th><th>Nama</th><th>Jabatan</th><th>Jenis</th>'+act.map(function(c){return'<th class="x-ch" title="'+E(c.t)+'">'+E(c.t)+(c.w?'':' <small>(catatan)</small>')+'</th>'}).join('')+'<th>Honor / bln</th><th>Status</th><th class="x-np">Catatan</th><th class="x-np"></th></tr>';
 var rows=P.map(function(p,i){var st=status(p);cnt[st.k]++;amt[st.k]+=p.hon;var s=p.s;
  var cells=act.map(function(c){var ap=c.j==='all'||c.j===s.j;if(!ap)return'<td class="c x-na">—</td>';var v=s.c[c.id]||'';
   return'<td class="c"><button class="x-ck x-'+(v||'0')+'" onclick="xhTog('+i+',\''+c.id+'\')" title="klik: belum dicek → ✔ → ✖">'+(v==='y'?'✔':v==='n'?'✖':'·')+'</button></td>'}).join('');
  return'<tr><td class="c">'+(i+1)+'</td><td><b>'+E(p.n)+'</b></td><td><input value="'+E(s.jb||'')+'" style="min-width:110px" oninput="xhJb('+i+',this.value)"></td><td><select onchange="xhJn('+i+',this.value)"><option value="guru"'+(s.j==='guru'?' selected':'')+'>Guru</option><option value="tendik"'+(s.j==='tendik'?' selected':'')+'>Tendik</option></select></td>'+cells
  +'<td class="n">'+(p.hon?N(p.hon):'-')+'</td><td class="c"><span class="xp" style="background:'+st.col+'">'+st.l+'</span><div class="x-sn">'+E(st.n)+'</div></td><td class="x-np"><input value="'+E(s.ket||'')+'" style="min-width:120px" oninput="xhKet('+i+',this.value)"></td><td class="x-np">'+(p.src==='man'?'<button class="del" onclick="xhDel('+i+')">✕</button>':'')+'</td></tr>'}).join('');
 var sum='<div class="x-cards" style="margin-top:12px"><div class="x-card" style="border-top:6px solid '+COL.g+'"><div class="x-ct">● Layak</div><div class="x-big">'+cnt.ok+' orang</div><small>Honor/bln: '+R(amt.ok)+'</small></div><div class="x-card" style="border-top:6px solid '+COL.y+'"><div class="x-ct">▲ Belum lengkap</div><div class="x-big">'+cnt.bl+' orang</div><small>Honor/bln: '+R(amt.bl)+'</small></div><div class="x-card" style="border-top:6px solid '+COL.r+'"><div class="x-ct">✖ Tidak layak</div><div class="x-big">'+cnt.tl+' orang</div><small>Honor/bln: '+R(amt.tl)+'</small></div></div>';
 var alert=(cnt.tl||cnt.bl)&&(amt.tl||amt.bl)?'<div class="x-warn" style="margin-top:12px">⚠ Honor Rp '+N(amt.tl+amt.bl)+' per bulan tercatat untuk '+(cnt.tl+cnt.bl)+' orang yang belum terverifikasi layak. Selesaikan pengecekan sebelum dibayarkan dari BOSP.</div>':'';
 var sig='<div class="x-sig x-ph2"><div><br>Mengetahui,<br>Kepala Sekolah<br><br><br><br><u><b>'+E(inputVal('kepsek'))+'</b></u></div><div>'+today()+'<br>Bendahara<br><br><br><br><u><b>'+E(inputVal('bend'))+'</b></u></div></div>';
 el.innerHTML=warn+hd+sum+alert+ctl+'<div class="bk-card sp-card" style="margin-top:12px"><div class="sp-tw"><table class="xt x-wide x-hon">'+head+rows+'</table></div></div>'
 +'<div class="x-nt">✔ = terpenuhi • ✖ = tidak terpenuhi • · = belum dicek • — = syarat tidak berlaku untuk jenis tersebut. Klik tanda untuk berganti. Syarat yang bukan "wajib" hanya menjadi catatan dan tidak menggugurkan kelayakan.</div>'+sig+crit}
function detailsCrit(){var rows=H.crit.map(function(c,i){return'<tr><td class="c"><input type="checkbox" '+(c.on?'checked':'')+' onchange="xcSet('+i+',\'on\',this.checked?1:0)" title="aktif"></td><td><input value="'+E(c.t)+'" style="width:100%;min-width:320px" oninput="xcSet('+i+',\'t\',this.value,1)"></td><td><select onchange="xcSet('+i+',\'j\',this.value)"><option value="all"'+(c.j==='all'?' selected':'')+'>Semua</option><option value="guru"'+(c.j==='guru'?' selected':'')+'>Guru</option><option value="tendik"'+(c.j==='tendik'?' selected':'')+'>Tendik</option></select></td><td class="c"><input type="checkbox" '+(c.w?'checked':'')+' onchange="xcSet('+i+',\'w\',this.checked?1:0)"></td><td class="c"><button class="del" onclick="xcDel('+i+')">✕</button></td></tr>'}).join('');
 return'<details class="sp-card x-np" style="margin-top:14px"><summary>⚙ Daftar Syarat (bisa diubah sesuai juknis tahun berjalan)</summary><div class="sp-tw"><table class="xt"><tr><th style="width:50px">Aktif</th><th>Syarat</th><th style="width:100px">Berlaku untuk</th><th style="width:70px">Wajib</th><th style="width:40px"></th></tr>'+rows+'</table></div><div class="tools" style="margin:0 12px 12px;box-shadow:none;padding:0;background:none"><div><label>SYARAT BARU</label><input id="x_cn" style="width:380px" placeholder="mis. Memiliki rekening bank atas nama sendiri" onkeydown="if(event.key===\'Enter\')xcAdd()"></div><div class="bg"><button class="btn" onclick="xcAdd()">＋ Tambah Syarat</button><button class="btn r" onclick="xcReset()">↺ Kembalikan Bawaan</button></div></div></details>'}
window.xhTog=function(i,id){var p=people()[i];if(!p)return;var c=p.s.c,v=c[id]||'';c[id]=v===''?'y':v==='y'?'n':'';if(!c[id])delete c[id];hsv();honRender()};
window.xhJb=function(i,v){var p=people()[i];if(p){p.s.jb=v;hsv()}};
window.xhKet=function(i,v){var p=people()[i];if(p){p.s.ket=v;hsv()}};
window.xhJn=function(i,v){var p=people()[i];if(p){p.s.j=v;hsv();honRender()}};
window.xhAdd=function(){var e=$('x_hn'),n=(e&&e.value||'').trim().toUpperCase();if(!n)return toast_('Isi nama penerima dulu');if(people().some(function(p){return p.n===n}))return toast_('Nama sudah ada di daftar');H.man.push(n);hsv();honRender()};
window.xhDel=function(i){var p=people()[i];if(!p)return;H.man=H.man.filter(function(n){return n!==p.n});delete H.p[p.n];hsv();honRender()};
window.xcSet=function(i,k,v,silent){H.crit[i][k]=v;hsv();if(!silent)honRender()};
window.xcAdd=function(){var e=$('x_cn'),t=(e&&e.value||'').trim();if(!t)return toast_('Tulis syaratnya dulu');H.crit.push({id:'u'+Date.now().toString(36),t:t,j:'all',w:1,on:1});hsv();honRender()};
window.xcDel=function(i){var c=H.crit[i];if(!c)return;H.crit.splice(i,1);hsv();honRender()};
window.xcReset=function(){if(!confirm('Kembalikan daftar syarat ke bawaan? Syarat tambahan Anda akan hilang (hasil centang tidak dihapus).'))return;H.crit=JSON.parse(JSON.stringify(DEF_CRIT));hsv();honRender()};

/* ---------- aksi umum ---------- */
function renderAll(v){if(v==='mon')monRender();else if(v==='rvr')rvrRender();else if(v==='inv')invRender();else if(v==='hon')honRender()}
window.xSet=function(k,v,view){S[k]=v;if(k==='yr'||k==='kib'||k==='invAll'){}sv();renderAll(view)};
window.xPc=function(k,v){if(window.pcSet)window.pcSet(k,v);monRender()};
window.xPagu=function(v){S.pagu=+String(v||'').replace(/\D/g,'')||0;sv();monRenderKeep()};
function monRenderKeep(){var a=document.activeElement,id=a&&a.id,pos=a&&a.selectionStart;monRender();if(id){var n=$(id);if(n){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}}}
window.xQ=function(v){S.q=v;sv();var a=$('x_rvr');var pos=v.length;rvrRender();var i=a.querySelector('input[oninput^="xQ"]');if(i){i.focus();i.setSelectionRange(pos,pos)}};
window.xOv=function(k,v){if(v==='auto')delete S.ov[k];else S.ov[k]=v;sv();monRender()};
var PGSZ={mon:'@page{size:A4 portrait;margin:10mm}',rvr:'@page{size:330mm 215mm;margin:8mm}',inv:'@page{size:330mm 215mm;margin:8mm}',hon:'@page{size:330mm 215mm;margin:8mm}'};
window.xPrint=function(v){var pg=$('pg');if(pg)pg.textContent=PGSZ[v]||PGSZ.rvr;var cl='xprint';try{pvSync()}catch(e){}document.body.classList.add(cl);document.body.classList.add('x-'+v);
 var done=function(){document.body.classList.remove(cl);window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);setTimeout(function(){window.print()},200)};
function xlsSave(name,sheet,aoa,widths,numCols){if(!window.XLSX)return toast_('Library Excel belum termuat, periksa koneksi internet');
 try{var ws=XLSX.utils.aoa_to_sheet(aoa),rg=XLSX.utils.decode_range(ws['!ref']);for(var r=0;r<=rg.e.r;r++)for(var c=0;c<=rg.e.c;c++){var x=ws[XLSX.utils.encode_cell({r:r,c:c})];if(x&&typeof x.v==='number'&&(!numCols||numCols.indexOf(c)>-1))x.z='#,##0'}
  ws['!cols']=widths.map(function(w){return{wch:w}});var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,sheet);XLSX.writeFile(wb,name);toast_('File Excel dibuat')}catch(e){toast_('Export gagal: '+e.message)}}
window.xXls=function(v){
 if(v==='mon'){var D=monCalc();if(!D.B.rows.length)return toast_('Belum ada data BKU');
  var a=[['MONITOR KEPATUHAN BATAS PERSENTASE JUKNIS BOSP'],[schoolName(D.B)],['NPSN: '+(npsn(D.B)||'-')],['Tahun '+D.y+' • Realisasi s.d. '+(D.pos?BL[D.pos-1]:'-')],['Dasar aturan: '+D.L.ds],['Pagu dipakai',D.pg.v],[],['Kategori','Aturan','Batas (Rp)','Rencana RKAS','Realisasi BKU','Sisa / Selisih','% dari batas','Status','Keterangan']];
  D.cards.forEach(function(c){a.push([c.name,(c.kind==='max'?'Maks. ':'Min. ')+c.pct+'%',Math.round(c.limit),D.Rk.has?Math.round(c.plan):'',Math.round(c.real),Math.round(c.kind==='max'?c.limit-c.real:c.real-c.limit),c.limit?Math.round(c.real/c.limit*1000)/10+'%':'',PILL[c.kind][c.st],c.msg])});
  a.push(['Total belanja','','','',Math.round(D.tot)]);xlsSave('Monitor_Batas_Juknis_BOSP.xlsx','Monitor Juknis',a,[26,14,18,18,18,18,12,16,70],[2,3,4,5]);return}
 if(v==='rvr'){var C=rvrCalc();if(!C.L.length)return toast_('Belum ada data');
  var a=[['RKAS vs REALISASI BELANJA PER TRIWULAN'],[schoolName(C.B)],['Tahun '+C.y],[],['Triwulan','Rencana RKAS','Realisasi BKU','Sisa / Selisih','% Serapan']],tp=0,tr=0;
  C.T.forEach(function(t,i){tp+=t.p;tr+=t.r;a.push([TWL[i],Math.round(t.p),Math.round(t.r),Math.round(t.p-t.r),t.p?Math.round(t.r/t.p*1000)/10+'%':''])});a.push(['TOTAL',Math.round(tp),Math.round(tr),Math.round(tp-tr),tp?Math.round(tr/tp*1000)/10+'%':''],[],
   ['Kode Rekening','Uraian','TW1 Rencana','TW1 Realisasi','TW2 Rencana','TW2 Realisasi','TW3 Rencana','TW3 Realisasi','TW4 Rencana','TW4 Realisasi','Total Rencana','Total Realisasi','%','Catatan']);
  C.L.forEach(function(c){var P=0,Rr=0,row=[c.k,c.ur];for(var t=0;t<4;t++){P+=c.plan[t];Rr+=c.real[t];row.push(Math.round(c.plan[t]),Math.round(c.real[t]))}row.push(Math.round(P),Math.round(Rr),P?Math.round(Rr/P*1000)/10+'%':'',!c.inP&&c.inR?'di luar RKAS':(Rr>P+0.5?'melebihi RKAS':''));a.push(row)});
  xlsSave('RKAS_vs_Realisasi_Triwulan.xlsx','RKAS vs Realisasi',a,[22,50,15,15,15,15,15,15,15,15,16,16,8,16],[1,2,3,4,5,6,7,8,9,10,11]);return}
 if(v==='inv'){window.xXlsInv();return}
 if(v==='hon'){var P=people();if(!P.length)return toast_('Belum ada daftar penerima');var act=H.crit.filter(function(c){return c.on});
  var a=[['DAFTAR PERIKSA KELAYAKAN PENERIMA HONOR — DANA BOSP'],[schoolName(bku())||''],['Dasar: '+lim().ds+' (verifikasi dengan juknis tahun berjalan)'],[],['No','Nama','Jabatan','Jenis'].concat(act.map(function(c){return c.t+(c.w?'':' (catatan)')})).concat(['Honor / bln','Status','Catatan'])];
  P.forEach(function(p,i){var s=p.s,st=status(p);a.push([i+1,p.n,s.jb||'',s.j==='guru'?'Guru':'Tendik'].concat(act.map(function(c){if(!(c.j==='all'||c.j===s.j))return'—';var v=s.c[c.id];return v==='y'?'✔':v==='n'?'✖':'belum dicek'})).concat([p.hon||'',st.l.replace(/^[^ ]+ /,''),s.ket||'']))});
  xlsSave('Cek_Kelayakan_Honor_BOSP.xlsx','Kelayakan Honor',a,[5,30,22,9].concat(act.map(function(){return 18})).concat([14,18,30]),[act.length+4]);return}}

/* ---------- navigasi ---------- */
var XV={mon:'v-mon',rvr:'v-rvr',inv:'v-inv',hon:'v-hon'},XT={mon:['🚦','Monitor Batas Juknis','Realisasi BKU vs batas persentase juknis'],rvr:['📊','RKAS vs Realisasi','Rencana RKAS dibanding realisasi BKU per triwulan'],inv:['🗃️','Buku Inventaris','Kartu Inventaris Barang & Jasa, KIB-B & KIB-E otomatis dari BKU'],hon:['✅','Cek Kelayakan Honor','Daftar periksa syarat penerima honor']};
var BASE=['v-home','v-work','v-si','v-rkas','v-bku','v-sp3b','v-adm','v-cov','v-kaldik','v-kalk'],prev=window.go;
Object.keys(XT).forEach(function(k){try{if(typeof VT!=='undefined')VT[k]=XT[k]}catch(e){}});
window.go=function(v){
 if(XV[v]){try{view=v}catch(e){}
  document.body.classList.remove('home','siview','rkasview','bkuview','sp3bview','admview','covview','kdview','kkview','xprint','x-mon','x-rvr','x-inv','x-hon');document.body.classList.add('xview');
  BASE.concat(Object.keys(XV).map(function(k){return XV[k]})).forEach(function(i){var e=$(i);if(e)e.classList.add('hide')});
  document.querySelectorAll('.nav[data-v]').forEach(function(n){n.classList.toggle('on',n.dataset.v===v)});
  var w=$(XV[v]);w.classList.remove('hide','fade');void w.offsetWidth;w.classList.add('fade');
  var pg=$('pg');if(pg)pg.textContent=PGSZ[v];renderAll(v);window.scrollTo(0,0);if(typeof uiSave==='function')uiSave();return}
 Object.keys(XV).forEach(function(k){var e=$(XV[k]);if(e)e.classList.add('hide')});document.body.classList.remove('xview','xprint','x-mon','x-rvr','x-inv','x-hon');
 return prev.apply(this,arguments)};
window.xRender=renderAll;
})();
