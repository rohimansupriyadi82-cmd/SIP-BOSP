/* ===== Kunci 4 menu dokumen (SP3B, SPTJM, Realisasi, Buku_Kas) ===== */
(function(){
var SALT='SIPBOSP::',DEF_HASH='eef75fc67929b737945441b89d20e03e5e2adb349af41ed6bb3a8056e64cb220',LSK='bosp_pw_hash',SSK='bosp_dk_ok';
function sha256(m){var K=[],i,j;function r(x,n){return(x>>>n)|(x<<(32-n))}
 var p=2,c=0;while(c<64){var pr=1;for(j=2;j*j<=p;j++)if(p%j==0){pr=0;break}if(pr){K[c++]=(Math.pow(p,1/3)*4294967296)|0}p++}
 var H=[],q=2;c=0;while(c<8){var pr2=1;for(j=2;j*j<=q;j++)if(q%j==0){pr2=0;break}if(pr2){H[c++]=(Math.pow(q,.5)*4294967296)|0}q++}
 var b=unescape(encodeURIComponent(m)),l=b.length,w=[];
 for(i=0;i<l;i++)w[i>>2]|=b.charCodeAt(i)<<(24-(i%4)*8);
 w[l>>2]|=0x80<<(24-(l%4)*8);w[(((l+8)>>6)+1)*16-1]=l*8;
 for(var o=0;o<w.length;o+=16){var a=H.slice(0),W=[];
  for(i=0;i<64;i++){if(i<16)W[i]=w[o+i]|0;else{var s0=r(W[i-15],7)^r(W[i-15],18)^(W[i-15]>>>3),s1=r(W[i-2],17)^r(W[i-2],19)^(W[i-2]>>>10);W[i]=(W[i-16]+s0+W[i-7]+s1)|0}
   var S1=r(a[4],6)^r(a[4],11)^r(a[4],25),ch=(a[4]&a[5])^(~a[4]&a[6]),t1=(a[7]+S1+ch+K[i]+W[i])|0,S0=r(a[0],2)^r(a[0],13)^r(a[0],22),mj=(a[0]&a[1])^(a[0]&a[2])^(a[1]&a[2]),t2=(S0+mj)|0;
   a=[(t1+t2)|0,a[0],a[1],a[2],(a[3]+t1)|0,a[4],a[5],a[6]]}
  for(i=0;i<8;i++)H[i]=(H[i]+a[i])|0}
 return H.map(function(x){return('00000000'+(x>>>0).toString(16)).slice(-8)}).join('')}
function hs(pw){return sha256(SALT+pw)}
function cur(){try{return localStorage.getItem(LSK)||DEF_HASH}catch(e){return DEF_HASH}}
function isOn(){try{return sessionStorage.getItem(SSK)==='1'}catch(e){return window.__dkok===true}}
function setOn(v){try{v?sessionStorage.setItem(SSK,'1'):sessionStorage.removeItem(SSK)}catch(e){}window.__dkok=v;ui()}
function ui(){var t=document.getElementById('sp3_tabs');if(t)t.classList.toggle('unl',isOn())}
var mode='open',cb=null,fails=0,until=0;
function $$(i){return document.getElementById(i)}
function show(m,fn){mode=m;cb=fn||null;var o=m==='open';$$('pw_t').textContent=o?'🔒 Menu Terkunci':'🔑 Ganti Password';
 $$('pw_s').innerHTML=o?'<div class="pw-note">🙏 <b>Mohon maaf,</b> untuk membuka menu <b>SP3B, SPTJM, Realisasi &amp; Buku_Kas</b> silakan <b>izin ke admin terlebih dahulu</b>.</div>Jika sudah mendapat izin, masukkan sandi dari admin di bawah ini.':'Masukkan password baru (minimal 4 karakter). Berlaku untuk browser ini.';
 $$('pw_i1').placeholder=o?'Password':'Password baru';$$('pw_i2').style.display=o?'none':'block';$$('pw_i1').value='';$$('pw_i2').value='';$$('pw_er').textContent='';
 $$('pw_ok').textContent=o?'🔓 Buka':'💾 Simpan';$$('pw_dlg').style.display='flex';setTimeout(function(){$$('pw_i1').focus()},50)}
window.pwClose=function(){$$('pw_dlg').style.display='none';cb=null};
window.pwOk=function(){var v=$$('pw_i1').value,er=$$('pw_er');
 if(mode==='open'){var now=Date.now();if(now<until){er.textContent='Terlalu banyak percobaan. Coba lagi dalam '+Math.ceil((until-now)/1000)+' detik.';return}
  if(hs(v)===cur()){fails=0;setOn(true);var f=cb;pwClose();if(f)f()}
  else{fails++;$$('pw_i1').value='';if(fails>=5){until=Date.now()+30000;fails=0;er.textContent='Password salah 5x. Tunggu 30 detik.'}else er.textContent='Password salah.'}}
 else{if(v.length<4){er.textContent='Minimal 4 karakter.';return}if(v!==$$('pw_i2').value){er.textContent='Pengulangan password tidak sama.';return}
  try{localStorage.setItem(LSK,hs(v))}catch(e){er.textContent='Gagal menyimpan password.';return}pwClose();if(window.toast)toast('Password berhasil diganti')}};
window.dkGuard=function(k){if(isOn())return dkTab(k);show('open',function(){dkTab(k)})};
window.pwLock=function(){setOn(false);try{if($$('v-sp3b').classList.contains('dkon'))rk3Tab(0)}catch(e){}if(window.toast)toast('Menu dokumen dikunci kembali')};
window.pwOpen=function(){if(isOn())return;show('open')};
window.pwChange=function(){if(!isOn())return show('open');show('chg')};
document.addEventListener('keydown',function(e){if(!$$('pw_dlg')||$$('pw_dlg').style.display!=='flex')return;if(e.key==='Enter')pwOk();if(e.key==='Escape')pwClose()});
ui();
})();

/* ===== Kalkulator: alokasi persentase buku, honor & pemeliharaan ===== */
(function(){
var PK='bosp_kalk_pct_v1',st={st:'N',bk:10,hn:20,hs:40,pm:20,ds:'Permendikdasmen No. 8 Tahun 2026'};
function cl(v,d){v=+v;return isFinite(v)&&v>=0&&v<=100?v:d}
try{var x=JSON.parse(localStorage.getItem(PK)||'null');if(x){st.st=x.st==='S'?'S':'N';st.bk=x.bk===5?5:10;st.hn=cl(x.hn,20);st.hs=cl(x.hs,40);st.pm=cl(x.pm,20);if(typeof x.ds==='string')st.ds=x.ds}}catch(e){}
function save(){try{localStorage.setItem(PK,JSON.stringify(st))}catch(e){}}
var MN={TK:9,SD:60,SMP:60,SMA:60};
function rp(n){return 'Rp '+Math.round(n).toLocaleString('id-ID')}
function g$(i){return document.getElementById(i)}
function KCd(){try{return JSON.parse(localStorage.getItem('bosp_kalk_v1')||'null')}catch(e){return null}}
function pagu(){var K=KCd();if(!K)return{p:0,t1:50};
 var p=0;if(K.mode==='A')p=+K.pagu||0;else(K.rows||[]).forEach(function(r){var m=K.khusus?MN[r.j]:0;p+=Math.max(+r.n||0,m)*((K.sat||{})[r.j]||0)});
 return{p:p,t1:K.t1==null?50:+K.t1}}
function calc(){var g=pagu(),P=g.p,hp=st.st==='N'?st.hn:st.hs,bp=st.bk,mp=st.pm,t1=g.t1;
 function cells(v){var y=Math.round(v),a=Math.round(v*t1/100);return{y:y,a:a,b:y-a,s:Math.round(v/2),m:Math.round(v/12)}}
 var c0=cells(P),cB=cells(P*bp/100),cH=cells(P*hp/100),cM=cells(P*mp/100);
 var cS={};['y','a','b','s','m'].forEach(function(k){cS[k]=c0[k]-cB[k]-cH[k]-cM[k]});
 return{P:P,t1:t1,hp:hp,bp:bp,mp:mp,rows:[
  {l:'Pagu BOSP',pc:'100%',c:c0},
  {l:'Buku / perpustakaan (minimal)',pc:bp+'%',c:cB},
  {l:'Honor (maksimal, '+(st.st==='N'?'negeri':'swasta')+')',pc:hp+'%',c:cH},
  {l:'Pemeliharaan sarpras (maksimal)',pc:mp+'%',c:cM},
  {l:'Sisa untuk belanja lainnya',pc:(100-bp-hp-mp)+'%',c:cS,tf:1}]}}
function render(){if(busy)return;var t=g$('kk_pc_t');if(!t)return;
 g$('kk_pc_st').value=st.st;g$('kk_pc_bk').value=String(st.bk);
 g$('kk_pc_st').options[0].text='Negeri — honor '+st.hn+'%';g$('kk_pc_st').options[1].text='Swasta — honor '+st.hs+'%';
 var f=function(i,v){var e=g$(i);if(e&&document.activeElement!==e)e.value=v};f('kk_pc_hn',st.hn);f('kk_pc_hs',st.hs);f('kk_pc_pm',st.pm);f('kk_pc_ds',st.ds);
 var d=calc();
 g$('kk_pc_s').textContent=(st.st==='N'?'Sekolah Negeri':'Sekolah Swasta')+' • Buku '+d.bp+'% • Honor '+d.hp+'% • Pemeliharaan '+d.mp+'%';
 if(!d.P){t.innerHTML='<div style="padding:12px 16px;color:#5a6f99">Isi pagu atau jumlah siswa terlebih dahulu, perhitungan persentase akan muncul otomatis.</div>';g$('kk_pc_hd').innerHTML='';return}
 var h='<table class="sp-t"><tr><th>Uraian</th><th>Persen</th><th>Setahun</th><th>Tahap I ('+d.t1+'%)</th><th>Tahap II ('+(100-d.t1)+'%)</th><th>6 Bulan</th><th>Per Bulan</th></tr>',ft='';
 d.rows.forEach(function(r,i){var c=r.c,w='<tr><td>'+r.l+'</td><td class="n">'+r.pc+'</td><td class="n"><b>'+rp(c.y)+'</b></td><td class="n">'+rp(c.a)+'</td><td class="n">'+rp(c.b)+'</td><td class="n">'+rp(c.s)+'</td><td class="n">'+rp(c.m)+'</td></tr>';if(r.tf)ft=w;else h+=w});
 t.innerHTML=h+'<tfoot>'+ft+'</tfoot></table><div class="kk-nt" style="margin:8px 12px 12px">Dasar: '+esc(st.ds)+'. Buku = alokasi minimal; honor &amp; pemeliharaan = batas maksimal dari total pagu setahun. 6 Bulan = 1 semester (setengah pagu), Per Bulan = pagu ÷ 12. Pastikan sesuai juknis yang berlaku pada tahun anggaran berjalan.</div>';
 var K=KCd()||{};g$('kk_pc_hd').innerHTML='<b style="font-size:15px">ALOKASI PERSENTASE PENGGUNAAN DANA BOSP</b><br>'+esc(K.sek||'')+(K.np?' • NPSN '+esc(K.np):'')+'<br>Status: '+(st.st==='N'?'Negeri':'Swasta')+' • Pagu setahun: '+rp(d.P)+'<br>Dasar aturan: '+esc(st.ds)+'<br>Dicetak: '+new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 var k=g$('kk_st');if(k){busy=true;if(ob)ob.disconnect();var l=k.children[5];
  if(l&&l.querySelector('small')&&!l.hasAttribute('data-pc')){l.querySelector('small').textContent='Alokasi Buku ('+d.bp+'%)';l.querySelector('b').textContent=rp(d.rows[1].c.y)}
  if(!k.querySelector('[data-pc]')){[['Maks. Honor ('+d.hp+'%)',d.rows[2].c.y],['Maks. Pemeliharaan ('+d.mp+'%)',d.rows[3].c.y]].forEach(function(q){var e=document.createElement('div');e.className='st';e.setAttribute('data-pc','1');e.innerHTML='<small>'+q[0]+'</small><b>'+rp(q[1])+'</b>';k.appendChild(e)})}
  attach();busy=false}}
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var busy=false,ob=null;
function attach(){var k=g$('kk_st');if(!k)return;if(!ob)ob=new MutationObserver(function(){setTimeout(render,0)});ob.observe(k,{childList:true})}
function refresh(){var k=g$('kk_st');if(k)k.querySelectorAll('[data-pc]').forEach(function(e){e.remove()});render()}
window.pcSet=function(k,v){st[k]=v;save();refresh()};
window.pcNum=function(k,v){if(v==='')return;st[k]=cl(v,st[k]);save();refresh()};
window.pcTxt=function(v){st.ds=v;save();refresh()};
window.pcXls=function(){try{var d=calc();if(!d.P){if(window.toast)toast('Isi pagu atau jumlah siswa dulu');return}
 var K=KCd()||{},a=[['ALOKASI PERSENTASE PENGGUNAAN DANA BOSP'],[K.sek||''],['NPSN: '+(K.np||'-')],['Status sekolah: '+(st.st==='N'?'Negeri':'Swasta')],['Dasar aturan: '+st.ds],[],
  ['Uraian','Persen','Setahun','Tahap I ('+d.t1+'%)','Tahap II ('+(100-d.t1)+'%)','6 Bulan (1 Semester)','Per Bulan']];
 d.rows.forEach(function(r){a.push([r.l,r.pc,r.c.y,r.c.a,r.c.b,r.c.s,r.c.m])});
 a.push([],['Catatan: buku = alokasi minimal; honor & pemeliharaan = batas maksimal dari total pagu setahun. Pastikan sesuai juknis tahun berjalan.']);
 var ws=XLSX.utils.aoa_to_sheet(a),rg=XLSX.utils.decode_range(ws['!ref']);
 for(var R=6;R<=rg.e.r;R++)for(var C=2;C<=6;C++){var c=ws[XLSX.utils.encode_cell({r:R,c:C})];if(c&&typeof c.v==='number')c.z='#,##0'}
 ws['!cols']=[{wch:40},{wch:9},{wch:18},{wch:18},{wch:18},{wch:20},{wch:18}];
 var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Alokasi Persentase');XLSX.writeFile(wb,'Alokasi_Persentase_BOSP.xlsx');if(window.toast)toast('File Excel dibuat')}catch(e){if(window.toast)toast('Export gagal: '+e.message)}};
window.pcPdf=function(){var d=calc();if(!d.P){if(window.toast)toast('Isi pagu atau jumlah siswa dulu');return}
 var old=document.title,done=function(){document.body.classList.remove('pcprint');document.title=old;window.removeEventListener('afterprint',done)};
 document.body.classList.add('pcprint');document.title='Alokasi_Persentase_BOSP';window.addEventListener('afterprint',done);
 if(window.toast)toast('Pada jendela cetak, pilih "Simpan sebagai PDF"');setTimeout(function(){window.print()},300)};
window.pcInfo=function(){return{d:calc(),st:st}};
attach();render();
})();
