/* ===== Kalkulator: Honor per Pegawai ===== */
(function(){
var HK='bosp_honor_pg_v1',H={n:3,ov:0,rows:[]};
try{var x=JSON.parse(localStorage.getItem(HK)||'null');if(x&&Array.isArray(x.rows)){H.rows=x.rows.map(function(r){return{nm:String(r.nm||''),jb:String(r.jb||''),w:(+r.w>0?+r.w:1)}});H.ov=+x.ov>0?+x.ov:0}}catch(e){}
if(!H.rows.length)H.rows=[{nm:'',jb:'',w:1},{nm:'',jb:'',w:1},{nm:'',jb:'',w:1}];H.n=H.rows.length;
function g$(i){return document.getElementById(i)}
function rp(n){return 'Rp '+Math.round(n).toLocaleString('id-ID')}
function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function save(){try{localStorage.setItem(HK,JSON.stringify({rows:H.rows,ov:H.ov}))}catch(e){}}
function toast_(m){if(window.toast)toast(m)}
function info(){var I=window.pcInfo?window.pcInfo():null;if(!I)return{P:0,max:0,hp:20,stt:'N'};return{P:I.d.P,max:I.d.rows[2].c.y,hp:I.d.hp,stt:I.st.st}}
function calc(){var I=info(),F=H.ov>0?H.ov:I.max,W=0;H.rows.forEach(function(r){W+=r.w});
 var out=H.rows.map(function(r){var y=W>0?Math.floor(F*r.w/W):0;return{y:y,s:Math.floor(y/2),b:Math.floor(y/12),pc:W>0?r.w/W*100:0}});
 var sum=0;out.forEach(function(o){sum+=o.y});return{I:I,F:F,W:W,out:out,sum:sum,sisa:F-sum}}
function build(){var h='<table class="sp-t hp-tb"><tr><th style="width:40px">No</th><th>Nama Pegawai</th><th>Jabatan / Mapel</th><th style="width:90px">Bobot</th><th>% Bagian</th><th>Per Bulan</th><th>6 Bulan</th><th>Setahun</th><th class="hp-np" style="width:40px"></th></tr>';
 H.rows.forEach(function(r,i){h+='<tr><td class="c">'+(i+1)+'</td><td><input value="'+esc(r.nm)+'" placeholder="nama pegawai" oninput="hpRow('+i+',\'nm\',this.value)"></td><td><input value="'+esc(r.jb)+'" placeholder="mis. Guru Kelas" oninput="hpRow('+i+',\'jb\',this.value)"></td><td><input type="number" min="0.1" step="0.1" value="'+r.w+'" oninput="hpRow('+i+',\'w\',this.value)"></td><td class="n" id="hp_p'+i+'"></td><td class="n" id="hp_b'+i+'"></td><td class="n" id="hp_s'+i+'"></td><td class="n" id="hp_y'+i+'"></td><td class="hp-np">'+(H.rows.length>1?'<button class="del" onclick="hpDel('+i+')">✕</button>':'')+'</td></tr>'});
 h+='<tfoot><tr><td colspan="3">TOTAL / SISA PEMBULATAN</td><td class="n" id="hp_tw"></td><td class="n" id="hp_tp"></td><td class="n" id="hp_tb"></td><td class="n" id="hp_ts"></td><td class="n" id="hp_ty"></td><td class="hp-np"></td></tr></tfoot></table>';
 g$('kkh_t').innerHTML=h}
function upd(){var d=calc(),I=d.I,n=H.rows.length;
 d.out.forEach(function(o,i){var set=function(id,v){var e=g$(id);if(e)e.textContent=v};set('hp_p'+i,o.pc.toFixed(1).replace('.',',')+'%');set('hp_b'+i,rp(o.b));set('hp_s'+i,rp(o.s));set('hp_y'+i,rp(o.y))});
 var sb=0,ss=0;d.out.forEach(function(o){sb+=o.b;ss+=o.s});
 var set=function(id,v){var e=g$(id);if(e)e.textContent=v};set('hp_tw',String(Math.round(d.W*100)/100).replace('.',','));set('hp_tp','100%');set('hp_tb',rp(sb));set('hp_ts',rp(ss));set('hp_ty',rp(d.sum)+(d.sisa?'  (sisa '+rp(d.sisa)+')':''));
 var avg=n?Math.floor(d.F/n/12):0;
 g$('kkh_st2').innerHTML=[['Anggaran Honor Setahun',rp(d.F)],['Batas Maks. Honor ('+I.hp+'%)',rp(I.max)],['Jumlah Pegawai',n+' orang'],['Rata-rata / Orang / Bulan',rp(avg)],['Honor Total / Bulan',rp(Math.floor(d.F/12))]].map(function(q){return '<div class="st"><small>'+q[0]+'</small><b>'+q[1]+'</b></div>'}).join('');
 var wn=g$('kkh_wn');
 if(!d.F)wn.innerHTML='<span style="color:#b45309;font-weight:700">⚠ Pagu belum diisi. Isi pagu/jumlah siswa di tab “Kalkulator Pagu &amp; Persentase”, atau ketik anggaran honor setahun di kolom di atas.</span>';
 else if(d.F>I.max&&I.max>0)wn.innerHTML='<span style="color:#dc2626;font-weight:700">⚠ Anggaran honor melebihi batas maksimal juknis ('+I.hp+'% dari pagu = '+rp(I.max)+').</span>';
 else wn.innerHTML=I.P?'Sumber: pagu '+rp(I.P)+' × '+I.hp+'% (honor '+(I.stt==='N'?'negeri':'swasta')+').':'';
 g$('kkh_s').textContent=(I.stt==='N'?'Sekolah Negeri':'Sekolah Swasta')+' • '+n+' pegawai';
 var K=null;try{K=JSON.parse(localStorage.getItem('bosp_kalk_v1')||'null')}catch(e){}K=K||{};
 g$('kkh_hd').innerHTML='<b style="font-size:15px">PERHITUNGAN HONOR PER PEGAWAI — DANA BOSP</b><br>'+esc(K.sek||'')+(K.np?' • NPSN '+esc(K.np):'')+'<br>Status: '+(I.stt==='N'?'Negeri':'Swasta')+' • Anggaran honor setahun: '+rp(d.F)+'<br>Dicetak: '+new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 return d}
function render(){var I=info();g$('kkh_st').value=I.stt;g$('kkh_st').options[0].text='Negeri — honor maks. '+(window.pcInfo?window.pcInfo().st.hn:20)+'%';g$('kkh_st').options[1].text='Swasta — honor maks. '+(window.pcInfo?window.pcInfo().st.hs:40)+'%';
 var a=g$('kkh_n');if(a&&document.activeElement!==a)a.value=H.rows.length;var o=g$('kkh_ov');if(o&&document.activeElement!==o)o.value=H.ov?Math.round(H.ov).toLocaleString('id-ID'):'';
 if(o)o.placeholder=I.max?'otomatis: '+rp(I.max):'otomatis dari pagu';build();upd()}
window.hpRender=render;
window.hpRow=function(i,k,v){if(k==='w'){v=+v;if(!(v>0))v=0.0001}H.rows[i][k]=v;save();upd()};
window.hpN=function(v){v=Math.max(1,Math.min(200,Math.floor(+v||0)));if(!v)return;while(H.rows.length<v)H.rows.push({nm:'',jb:'',w:1});H.rows.length=v;save();build();upd()};
window.hpAdd=function(){H.rows.push({nm:'',jb:'',w:1});save();render()};
window.hpDel=function(i){if(H.rows.length>1){H.rows.splice(i,1);save();render()}};
window.hpOv=function(v){H.ov=+String(v||'').replace(/\D/g,'')||0;save();upd()};
window.hpMax=function(){H.ov=0;save();render();toast_('Memakai batas maksimal honor dari pagu')};
window.kkhTab=function(n){var s=g$('v-kalk');s.classList.toggle('kkh-on',!!n);g$('kkh_t0').classList.toggle('on',!n);g$('kkh_t1').classList.toggle('on',!!n);if(n)render();window.scrollTo(0,0)};
window.hpXls=function(){try{var d=calc();if(!d.F){toast_('Isi pagu atau anggaran honor dulu');return}
 var K=null;try{K=JSON.parse(localStorage.getItem('bosp_kalk_v1')||'null')}catch(e){}K=K||{};
 var a=[['PERHITUNGAN HONOR PER PEGAWAI — DANA BOSP'],[K.sek||''],['NPSN: '+(K.np||'-')],['Status sekolah: '+(d.I.stt==='N'?'Negeri':'Swasta')],['Anggaran honor setahun',d.F],['Batas maksimal honor ('+d.I.hp+'%)',d.I.max],[],
  ['No','Nama Pegawai','Jabatan / Mapel','Bobot','% Bagian','Per Bulan','6 Bulan','Setahun']];
 H.rows.forEach(function(r,i){var o=d.out[i];a.push([i+1,r.nm,r.jb,r.w,Math.round(o.pc*10)/10/100,o.b,o.s,o.y])});
 var sb=0,ss=0;d.out.forEach(function(o){sb+=o.b;ss+=o.s});a.push(['','TOTAL','',d.W,1,sb,ss,d.sum]);a.push(['','Sisa pembulatan','','','','','',d.sisa]);
 a.push([],['Catatan: honor hanya untuk guru/tenaga kependidikan non-ASN yang memenuhi syarat juknis. Nilai dibulatkan ke bawah.']);
 var ws=XLSX.utils.aoa_to_sheet(a),rg=XLSX.utils.decode_range(ws['!ref']);
 for(var R=4;R<=rg.e.r;R++)for(var C=1;C<=7;C++){var c=ws[XLSX.utils.encode_cell({r:R,c:C})];if(c&&typeof c.v==='number'){if(C===4&&R>=8)c.z='0.0%';else if(C>=5||R<=5)c.z='#,##0'}}
 ws['!cols']=[{wch:6},{wch:30},{wch:24},{wch:8},{wch:10},{wch:16},{wch:16},{wch:18}];
 var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Honor per Pegawai');XLSX.writeFile(wb,'Honor_per_Pegawai_BOSP.xlsx');toast_('File Excel dibuat')}catch(e){toast_('Export gagal: '+e.message)}};
window.hpPdf=function(){var d=calc();if(!d.F){toast_('Isi pagu atau anggaran honor dulu');return}
 var old=document.title,done=function(){document.body.classList.remove('hpprint');document.title=old;window.removeEventListener('afterprint',done)};
 document.body.classList.add('hpprint');document.title='Honor_per_Pegawai_BOSP';window.addEventListener('afterprint',done);
 toast_('Pada jendela cetak, pilih "Simpan sebagai PDF"');setTimeout(function(){window.print()},300)};
var k=g$('kk_st');if(k)new MutationObserver(function(){if(g$('v-kalk').classList.contains('kkh-on'))setTimeout(upd,0)}).observe(k,{childList:true});
render();
})();
