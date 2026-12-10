const $ = s => document.querySelector(s);
const esc = v => String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url = u => /^https:\/\//.test(u) ? esc(u) : '';
let D = {set:{},berita:[],pengumuman:[],agenda:[],guru:[],galeri:[]}, A = null, token = sessionStorage.token, tab = 'PPDB', muat = !localStorage.publik;
try { D = JSON.parse(localStorage.publik) || D; } catch(e){}

function toast(m){ $('#toast').textContent=m; clearTimeout(toast.t); toast.t=setTimeout(()=>$('#toast').textContent='',3500); }
async function api(action,data){
  const r = await (await fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,data,token})})).json();
  if (!r.success){ if(r.message==='SESI_HABIS') keluar(); if(r.message==='SESI_PESERTA'){ keluarPeserta(); r.message='Sesi habis, silakan masuk lagi'; } throw Error(r.message); }
  return r.data;
}
let sesi = sessionStorage.sesi, saya = null;
function keluarPeserta(){ sesi=saya=null; delete sessionStorage.sesi; render(); }
async function muatSaya(){ if(!sesi) return; try{ saya=await api('saya',{sesi}); if(page()==='peserta') render(); }catch(e){ toast(e.message); } }
function keluar(){ token=A=null; sessionStorage.clear(); render(); }

const PAGES = {beranda:'Beranda',profil:'Profil',akademik:'Akademik',kesiswaan:'Kesiswaan',berita:'Berita',pengumuman:'Pengumuman',galeri:'Galeri',ppdb:'PPDB Online',peserta:'Akun PPDB',kontak:'Kontak',admin:'Login'};
const card = (x,judul,isi,img) => `<article class="card">${url(img)?`<img loading="lazy" alt="${esc(judul)}" src="${url(img)}">`:''}<h3>${esc(judul)}</h3>${esc(isi)}</article>`;
const list = (a,f) => a.length ? `<div class="grid">${a.map(f).join('')}</div>` : muat ? '<div class="skel" aria-label="Memuat"></div>' : '<p>Belum ada data.</p>';
const tgl = t => /^\d{4}-\d\d-\d\d$/.test(t) ? new Date(t+'T00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}) : t;
const berita = a => list(a,x=>`<article class="card news">${url(x.gambar)?`<img loading="lazy" alt="" src="${url(x.gambar)}">`:''}<div class="meta"><span>${esc(x.kategori||'Berita')}</span> ${esc(tgl(x.tanggal))}</div><h3>${esc(x.judul)}</h3>${esc(x.isi)}</article>`);
const umum = a => a.length ? `<div class="rows">${a.map(x=>`<article class="card"><div class="meta">${esc(tgl(x.tanggal))}</div><h3>${esc(x.judul)}</h3>${esc(x.isi)}${url(x.lampiran)?`\n<a href="${url(x.lampiran)}" target="_blank" rel="noopener">Unduh lampiran</a>`:''}</article>`).join('')}</div>` : list(a);
const kepala = (j,h) => `<div class="head"><h2>${j}</h2><a href="#${h}">Lihat semua</a></div>`;
const teks = (...k) => k.map(([key,j])=>`<h2>${j}</h2><div class="card">${esc(D.set[key]||'Belum diisi.')}</div>`).join('');
const inp = (n,l,t='text') => `<label>${l}<input name="${n}" type="${t}" required></label>`;

// Menu isian teks halaman (disimpan di sheet Pengaturan)
const pasang = t => t.split(',').map(x=>x.split(':'));
const MENU = {
  Profil:pasang('sambutan:Sambutan Kepala Madrasah,sejarah:Sejarah,identitas:Identitas,visi:Visi,misi:Misi,tujuan:Tujuan,struktur:Struktur Organisasi,fasilitas:Fasilitas,hero_gambar:Gambar Beranda (tautan https; kosongkan untuk ilustrasi),stat_siswa:Jumlah Peserta Didik,stat_guru:Jumlah Guru,stat_ekskul:Jumlah Ekstrakurikuler,stat_lulusan:Lulusan Lanjut Kuliah,testimoni:Testimoni Alumni'),
  Akademik:pasang('kurikulum:Kurikulum,jadwal:Jadwal,kalender:Kalender Pendidikan,program_unggulan:Program Unggulan,prestasi_akademik:Prestasi Akademik'),
  Kesiswaan:pasang('osim:OSIM,ekstrakurikuler:Ekstrakurikuler,kegiatan:Kegiatan,prestasi_siswa:Prestasi Siswa,tata_tertib:Tata Tertib'),
  'Persyaratan dan Jadwal':pasang('ppdb_info:Persyaratan Pendaftaran,ppdb_jadwal:Jadwal PPDB'),
  Kontak:pasang('alamat:Alamat,kontak:WhatsApp & Email')
};
const PILIH = {status:['terbit','draf','terjadwal'],aktif:['ya','tidak'],unggulan:['tidak','ya'],tampil_publik:['ya','tidak']};
const URUT = ['Persyaratan dan Jadwal','Profil','Akademik','Kesiswaan','Berita','Pengumuman','Galeri','Kontak'];
const nilai = k => A.Pengaturan.rows.find(r=>r.id===k)?.nilai ?? '';
function kolom(c){
  const l = {id:'',isi:'Isi',url:'Tautan foto (https)',gambar:'Tautan gambar (https)',lampiran:'Tautan lampiran (https)',berlaku:'Berlaku sampai'}[c] ?? c.replace('_',' ').replace(/^./,x=>x.toUpperCase());
  if(c==='id') return tab==='Pengaturan' ? '<label>Kunci<input name="id" required></label>' : '<input type="hidden" name="id">';
  if(PILIH[c] && !(tab==='PPDB')) return `<label>${l}<select name="${c}">${PILIH[c].map(o=>`<option>${o}</option>`).join('')}</select></label>`;
  if(['isi','deskripsi','nilai'].includes(c)) return `<label>${l}<textarea name="${c}" rows="5" maxlength="4900"></textarea></label>`;
  if(['url','gambar','foto'].includes(c)) return `<label>${l}<input name="${c}"></label><label>Atau unggah foto<input type="file" accept="image/*" data-unggah="${c}"></label>`;
  const tgl = ['tanggal','berlaku','tgl_lahir'].includes(c);
  return `<label>${l}<input name="${c}" type="${tgl?'date':'text'}" ${c==='tanggal'?`required value="${new Date().toLocaleDateString('sv')}"`:''} ${c==='judul'?'required':''}></label>`;
}
const IC = {home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',user:'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9c0-4 4-6 8-6s8 2 8 6',form:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',bell:'M6 17V10a6 6 0 0112 0v7zm-2 0h16M10 21h4',news:'M4 5h16v14H4zM8 9h8M8 13h8',phone:'M4 5h16v14H4zM4 6l8 7 8-7'};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const angka = () => { const a=[['stat_siswa','Peserta didik'],['stat_guru','Guru dan tenaga pendidik'],['stat_ekskul','Ekstrakurikuler'],['stat_lulusan','Lulusan lanjut kuliah']].filter(([k])=>D.set[k]); return a.length?`<div class="angka">${a.map(([k,l])=>`<div class="card"><b>${esc(D.set[k])}</b>${l}</div>`).join('')}</div>`:''; };
const bila = (k,j) => D.set[k] ? teks([k,j]) : '';
// Ilustrasi vektor, bukan foto gedung asli
const jendela = (x,y) => `<path d="M${x} ${y+42}v-28a13 13 0 0126 0v28z" fill="#0F4C3A" stroke="#C89D3C" stroke-width="3"/>`;
const pohon = x => `<path d="M${x-4} 330v-50h8v50z" fill="#6b4a2b"/><circle cx="${x}" cy="265" r="30" fill="#2f7d4f"/>`;
const MADRASAH = `<svg class="gambar" viewBox="0 0 520 360" role="img" aria-label="Ilustrasi gedung madrasah"><rect width="520" height="360" rx="20" fill="#cfeaf2"/><circle cx="440" cy="60" r="28" fill="#FECE67"/><path d="M0 320h520v20a20 20 0 01-20 20H20a20 20 0 01-20-20z" fill="#6fa86f"/><path d="M60 180h400v145H60z" fill="#fbf6e9"/><path d="M45 182l35-35h360l35 35z" fill="#0F4C3A"/><path d="M190 120h140v205H190z" fill="#fffdf6"/><path d="M205 122c0-45 40-50 55-75 15 25 55 30 55 75z" fill="#1d6b50"/><path d="M260 47V25" stroke="#C89D3C" stroke-width="4"/><circle cx="260" cy="23" r="6" fill="#C89D3C"/><rect x="198" y="135" width="124" height="26" rx="4" fill="#003426"/><text x="260" y="152" font-size="11" font-weight="bold" text-anchor="middle" fill="#fff">MA SIROJUL ATHFAL</text>${[80,125,370,415].map(x=>jendela(x,200)+jendela(x,260)).join('')}${[215,247,279].map(x=>jendela(x,180)).join('')}<path d="M232 325v-55a28 28 0 0156 0v55z" fill="#795900"/><path d="M222 325h76l10 35h-96z" fill="#e8dfc8"/>${pohon(35)}${pohon(488)}<path d="M160 325V190" stroke="#555" stroke-width="3"/><path d="M161 190h24v8h-24z" fill="#c62828"/><path d="M161 198h24v8h-24z" fill="#fff"/></svg>`;
const gambarHero = () => url(D.set.hero_gambar) ? `<img class="gambar" alt="Gedung madrasah" src="${url(D.set.hero_gambar)}">` : MADRASAH;
const VIEW = {
  peserta:()=>{
    if(!sesi) return `<form data-a="masuk"><h2>Masuk Akun PPDB</h2>${inp('id','Nomor pendaftaran')}${inp('sandi','Kata sandi','password')}<button>Masuk</button><a href="#ppdb">Belum mendaftar? Isi formulir</a><small>Lupa kata sandi? Hubungi panitia.</small></form>`;
    if(!saya) return '<p>Memuat data…</p>';
    const buka = saya.status==='Menunggu Verifikasi';
    const isi = (n,l,t='text') => `<label>${l}<input name="${n}" type="${t}" value="${esc(saya[n])}" required ${buka?'':'disabled'}></label>`;
    return `<div class="card"><h3>${esc(saya.nama)}</h3>Nomor: ${esc(saya.id)}\nStatus: <b>${esc(saya.status)}</b>${buka?'':'\nData sudah diverifikasi dan tidak bisa diubah.'}</div><h2>Data Saya</h2><form data-a="ubah">${isi('nama','Nama calon siswa')}${isi('nik','NIK (16 digit)')}${isi('tgl_lahir','Tanggal lahir','date')}${isi('asal_sekolah','Asal sekolah')}${isi('nama_wali','Nama wali')}${isi('hp','No. WA wali','tel')}${buka?[['kk','Kartu Keluarga'],['foto','Pas foto'],['ijazah','Ijazah atau SKL']].map(([n,l])=>`<label>${l} (${saya.ada[n]?'sudah diunggah, pilih untuk mengganti':'belum ada'})<input type="file" name="${n}" accept=".pdf,.jpg,.jpeg,.png"></label>`).join('')+'<button>Simpan Perubahan</button>':''}</form><p><button data-do="keluarPeserta">Keluar</button></p>`;
  },
  beranda:()=>`<section class="hero"><div><h1>Mewujudkan Generasi Islami, Cerdas, Berakhlak Mulia, dan Berprestasi</h1><a class="btn" href="#ppdb">Daftar Sekarang</a> <a class="btn alt" href="#profil">Lihat Profil</a></div>${gambarHero()}</section><div class="quick"><a href="#ppdb">${ic('form')}Daftar PPDB<small>Isi formulir dan cek status</small></a><a href="#pengumuman">${ic('bell')}Pengumuman<small>Informasi resmi madrasah</small></a><a href="#kontak">${ic('phone')}Hubungi kami<small>Kirim pertanyaan</small></a></div>${angka()}${teks(['sambutan','Sambutan Kepala Madrasah'])}${bila('sejarah','Sejarah Singkat')}${bila('program_unggulan','Program Unggulan')}<div class="duo"><div>${teks(['visi','Visi'])}</div><div>${teks(['misi','Misi'])}</div></div>${kepala('Berita Terbaru','berita')}${berita(D.berita.slice(0,3))}<div class="duo"><div>${kepala('Pengumuman','pengumuman')}${umum(D.pengumuman.slice(0,3))}</div><div><h2>Agenda</h2>${list(D.agenda,x=>card(x,x.judul,tgl(x.tanggal)+'\n'+x.lokasi))}</div></div>${D.galeri.length?kepala('Galeri','galeri')+`<div class="grid">${D.galeri.slice(0,4).map(x=>`<a class="foto" href="#galeri"><img loading="lazy" alt="${esc(x.judul)}" src="${url(x.url)}"><span>${esc(x.judul)}</span></a>`).join('')}</div>`:''}${bila('testimoni','Testimoni Alumni')}`,
  profil:()=>`${teks(['sejarah','Sejarah'],['identitas','Identitas'])}<div class="tiga">${['visi:Visi','misi:Misi','tujuan:Tujuan'].map(x=>`<div>${teks(x.split(':'))}</div>`).join('')}</div><div class="duo"><div>${teks(['struktur','Struktur Organisasi'])}</div><div>${teks(['fasilitas','Fasilitas'])}</div></div><h2>Guru dan Tenaga Pendidik</h2>${list(D.guru,x=>`<article class="card guru">${url(x.foto)?`<img loading="lazy" alt="" src="${url(x.foto)}">`:`<i>${ic('user')}</i>`}<h3>${esc(x.nama)}</h3>${esc(x.jabatan)}\n${esc(x.mapel)}</article>`)}`,
  akademik:()=>`<div class="info">${teks(['kurikulum','Kurikulum'],['jadwal','Jadwal'],['kalender','Kalender Pendidikan'],['program_unggulan','Program Unggulan'],['prestasi_akademik','Prestasi Akademik'])}</div>`,
  kesiswaan:()=>`<div class="info">${teks(['osim','OSIM'],['ekstrakurikuler','Ekstrakurikuler'],['kegiatan','Kegiatan'],['prestasi_siswa','Prestasi Siswa'],['tata_tertib','Tata Tertib'])}</div>`,
  berita:()=>`<input id="cari" placeholder="Cari berita" aria-label="Cari berita"><div id="hasil">${berita(D.berita)}</div>`,
  pengumuman:()=>umum(D.pengumuman),
  galeri:()=>`<div class="chips">${['',...new Set(D.galeri.map(x=>x.kategori).filter(Boolean))].map(k=>`<button data-kat="${esc(k)}">${esc(k||'Semua')}</button>`).join('')}</div>${list(D.galeri,x=>`<a class="foto" data-k="${esc(x.kategori)}" href="${url(x.url)}" target="_blank" rel="noopener"><img loading="lazy" alt="${esc(x.judul)}" src="${url(x.url)}"><span>${esc(x.judul)}</span></a>`)}`,
  ppdb:()=>`${teks(['ppdb_info','Persyaratan Pendaftaran'],['ppdb_jadwal','Jadwal PPDB'])}<div class="ppdb"><div><h2>Formulir Pendaftaran</h2><form data-a="daftar"><h3>1. Data calon siswa</h3><a href="#peserta">Sudah mendaftar? Masuk ke akun</a>${inp('nama','Nama calon siswa')}${inp('nik','NIK (16 digit)')}${inp('tgl_lahir','Tanggal lahir','date')}${inp('asal_sekolah','Asal sekolah')}${inp('sandi','Buat kata sandi akun (min. 8 karakter)','password')}<h3>2. Data orang tua atau wali</h3>${inp('nama_wali','Nama wali')}${inp('hp','No. WA wali','tel')}<h3>3. Berkas (PDF/JPG/PNG, maks. 2 MB)</h3>${[['kk','Kartu Keluarga',1],['foto','Pas foto',1],['ijazah','Ijazah atau SKL (opsional)']].map(([n,l,w])=>`<label>${l}<input type="file" name="${n}" accept=".pdf,.jpg,.jpeg,.png" ${w?'required':''}></label>`).join('')}<label><input type="checkbox" name="izin"> Bersedia menerima notifikasi WhatsApp</label><button>Kirim Pendaftaran</button></form></div><div><h2>Cek Status</h2><form data-a="cek">${inp('id','Nomor pendaftaran')}${inp('tgl_lahir','Tanggal lahir','date')}<button>Cek</button></form><div id="bukti"></div></div></div>`,
  kontak:()=>`<div class="duo"><div>${teks(['alamat','Alamat'],['kontak','WhatsApp & Email'])}</div><div><h2>Kirim Pesan</h2><form data-a="pesan">${inp('nama','Nama')}${inp('kontak','WA / Email')}<label>Pesan<textarea name="isi" rows="6" required></textarea></label><button>Kirim Pesan</button></form></div></div>`,
  admin:()=>{
    if(!token) return `<div class="login"><div><b>MA Sirojul Athfal Cinagara</b><h1>Dashboard Admin</h1><p>Kelola informasi madrasah dan pendaftaran peserta didik baru.</p></div><form data-a="login"><h2>Login Admin</h2>${inp('user','Username')}${inp('pass','Password','password')}<button>Masuk</button><a href="#beranda">Kembali ke website</a></form></div>`;
    if(!A) return '<p>Memuat data…</p>';
    const {cols,rows} = A[MENU[tab]?'Pengaturan':tab];
    const n=(s,f=()=>true)=>A[s].rows.filter(f).length;
    const stat=[['Pengunjung',A.Statistik.rows.reduce((t,r)=>t+Number(r.jumlah_pengunjung),0),'#7c2d12'],['Pendaftar',n('PPDB'),'#5b3fd6'],['Menunggu',n('PPDB',r=>r.status==='Menunggu Verifikasi'),'#b45309'],['Diterima',n('PPDB',r=>r.status==='Diterima'),'#15803d'],['Siswa',n('Siswa'),'#1d4ed8'],['Pesan',n('Pesan'),'#be185d'],['Antrean WA',n('AntrianNotif',r=>r.status==='Antri'),'#0f766e']];
    return `<div class="adm"><nav class="side"><b>MA Sirojul Athfal</b><a href="#beranda">Lihat website</a>${[...URUT,...Object.keys(A).filter(k=>!URUT.includes(k))].map(k=>`<button data-tab="${k}" class="${k===tab?'on':''}">${k.replace('_',' ')}</button>`).join('')}<button data-do="backup">Backup</button><button data-do="logout">Keluar</button></nav><div class="isi"><div class="stats">${stat.map(([l,v,w])=>`<div><i style="background:${w}1f;color:${w}">${ic('user')}</i>${l}<b>${v}</b></div>`).join('')}</div>${tab==='Statistik'?`<div class="card chart"><h3>Pengunjung 7 hari terakhir tercatat</h3>${rows.slice(-7).map(r=>`<div><span>${esc(r.tanggal)}</span><meter max="${Math.max(1,...rows.slice(-7).map(x=>+x.jumlah_pengunjung))}" value="${+r.jumlah_pengunjung}"></meter><b>${+r.jumlah_pengunjung}</b></div>`).join('')}</div>`:''}${tab==='PPDB'?`<div class="card chart"><h3>Status pendaftaran</h3>${['Menunggu Verifikasi','Diterima','Ditolak'].map(k=>`<div><span>${k}</span><meter min="0" max="${n('PPDB')||1}" value="${n('PPDB',r=>r.status===k)}"></meter><b>${n('PPDB',r=>r.status===k)}</b></div>`).join('')}</div>`:''}<h2>${tab.replace('_',' ')}</h2>
    ${MENU[tab] ? `<form data-a="teks">${MENU[tab].map(([k,l])=>`<label>${l}<textarea name="${k}" rows="4" maxlength="4900">\n${esc(nilai(k))}</textarea></label>${k==='hero_gambar'?'<label>Unggah gambar beranda<input type="file" accept="image/*" data-unggah="hero_gambar"></label>':''}`).join('')}<button>Simpan ${tab}</button></form></div></div>` : `
    ${tab==='CRM_Kontak'?'<form data-a="blast"><textarea name="pesan" required placeholder="Pesan blast, gunakan {nama}"></textarea><button>Antrekan Blast WA</button></form>':''}
    ${['PPDB','AntrianNotif','Statistik'].includes(tab)?'':`<form data-a="simpan">${cols.map(kolom).join('')}<button>Simpan</button></form>`}
    ${tab==='Siswa'?`<div class="angka">${Object.entries(rows.reduce((o,r)=>(o[r.kelas||'Tanpa kelas']=(o[r.kelas||'Tanpa kelas']||0)+1,o),{})).map(([k,v])=>`<div class="card"><b>${v}</b>${esc(k)}</div>`).join('')}</div>`:''}<div class="alat"><input id="saring" placeholder="Cari di tabel" aria-label="Cari di tabel">${['Siswa','PPDB'].includes(tab)?'<button data-do="ekspor">Ekspor Excel</button>':''}${tab==='PPDB'?'<button data-do="pdf">Laporan PDF</button>':''}${tab==='Siswa'?'<label>Impor Excel (kolom: nama, nisn, kelas, jk, tgl_lahir, kontak)<input type="file" id="impor" accept=".xlsx,.xls,.csv"></label>':''}</div><div class="scroll"><table><tr>${cols.map(c=>`<th>${c}</th>`).join('')}<th>Aksi</th></tr>${rows.map((r,i)=>`<tr>${cols.map(c=>`<td>${url(r[c])?`<a href="${url(r[c])}" target="_blank" rel="noopener">Buka</a>`:esc(String(r[c]??'').slice(0,60))}</td>`).join('')}<td>${tab==='PPDB'?['Diterima','Ditolak'].map(s=>`<button data-status="${s}" data-i="${i}">${s}</button>`).join(' ')+` <button data-reset="${esc(r.id)}">Reset sandi</button>`:['AntrianNotif','Statistik'].includes(tab)?'':`<button data-edit="${i}">Ubah</button> <button data-del="${i}">Hapus</button>`}</td></tr>`).join('')}</table></div></div></div>`}`;
  }
};
// Pustaka Excel baru dimuat saat dipakai
const muatXlsx = () => window.XLSX ? Promise.resolve() : new Promise((ok,gagal)=>{
  const el=document.createElement('script'); el.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; el.onload=ok; el.onerror=()=>gagal(Error('Gagal memuat pustaka Excel')); document.head.append(el);
});
async function ekspor(){
  await muatXlsx();
  const b=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(b,XLSX.utils.json_to_sheet(A[tab].rows,{header:A[tab].cols}),tab); XLSX.writeFile(b,tab+'.xlsx');
}
const baca = f => new Promise((ok,gagal)=>{ const r=new FileReader(); r.onload=()=>ok({type:f.type,b64:r.result.split(',')[1]}); r.onerror=()=>gagal(Error('Berkas tidak terbaca')); r.readAsDataURL(f); });
// Foto diperkecil dulu agar cepat diunggah
async function kecilkan(f){
  const img=await createImageBitmap(f), s=Math.min(1,1600/Math.max(img.width,img.height)), c=document.createElement('canvas');
  c.width=img.width*s; c.height=img.height*s; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(img,0,0,c.width,c.height);
  return {type:'image/jpeg',b64:c.toDataURL('image/jpeg',.82).split(',')[1]};
}
function laporan(){
  const kol=['id','nama','asal_sekolah','nama_wali','hp','status','tanggal'];
  let el=$('#cetak'); if(!el){ el=document.createElement('div'); el.id='cetak'; document.body.append(el); }
  el.innerHTML=`<h2>Laporan PPDB MA Sirojul Athfal Cinagara</h2><p>Dicetak ${new Date().toLocaleDateString('id-ID')}. Jumlah pendaftar: ${A.PPDB.rows.length}</p><table><tr>${kol.map(k=>`<th>${k.replace('_',' ')}</th>`).join('')}</tr>${A.PPDB.rows.map(r=>`<tr>${kol.map(k=>`<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</table>`;
  document.body.classList.add('cetak'); print();
}
addEventListener('afterprint',()=>document.body.classList.remove('cetak'));
document.addEventListener('change',async e=>{
  const el=e.target, f=el.files?.[0];
  if(!f || !(el.dataset.unggah || el.id==='impor')) return;
  el.disabled=true; toast('Memproses…');
  try{
    if(el.dataset.unggah){
      el.form.elements[el.dataset.unggah].value=await api('unggah',{file:await kecilkan(f)});
      toast('Foto terunggah, klik Simpan');
    } else {
      await muatXlsx();
      const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true});
      const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{raw:false,dateNF:'yyyy-mm-dd',defval:''})
        .map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k.trim().toLowerCase(),v])));
      let n=0;
      for(let i=0;i<rows.length;i+=200) n+=await api('impor',{rows:rows.slice(i,i+200)});
      await muatAdmin(); toast(`${n} siswa ditambahkan, ${rows.length-n} dilewati`);
    }
  }catch(err){ toast(err.message); }
  el.disabled=false;
});
// Satu kunjungan per browser per hari
const hari=new Date().toLocaleDateString('sv');
if(localStorage.kunjung!==hari) api('kunjung').then(()=>localStorage.kunjung=hari).catch(()=>{});
function page(){ const p=location.hash.slice(1); return VIEW[p]?p:'beranda'; }
function render(){
  const p = page();
  $('#nav').innerHTML = Object.entries(PAGES).map(([k,v])=>`<a href="#${k}" class="${k===p?'on':''}">${v}</a>`).join('');
  $('#bawah').innerHTML = [['beranda','home','Beranda'],['profil','user','Profil'],['ppdb','form','PPDB'],['berita','news','Berita'],['kontak','phone','Kontak']].map(([h,i,l])=>`<a href="#${h}" class="${h===p?'on':''}">${ic(i)}${l}</a>`).join('');
  $('footer').innerHTML = `<b>MA Sirojul Athfal Cinagara</b><p>${esc(D.set.alamat||'')}</p><p>${esc(D.set.kontak||'')}</p>`;
  document.body.classList.toggle('lebar', p==='admin' && !!token);
  const sub={profil:'Mengenal madrasah kami',akademik:'Kurikulum, jadwal, dan program belajar',kesiswaan:'Organisasi, kegiatan, dan tata tertib',berita:'Kabar terbaru dari madrasah',pengumuman:'Informasi resmi madrasah',galeri:'Dokumentasi kegiatan',ppdb:'Penerimaan peserta didik baru',kontak:'Alamat dan cara menghubungi kami'}[p];
  $('#app').innerHTML = (sub?`<div class="banner"><h1>${PAGES[p]}</h1><p>${sub}</p></div>`:'') + VIEW[p]();
}
async function muatAdmin(){ if(!token) return; try{ A=await api('semua'); if(page()==='admin') render(); }catch(e){ toast(e.message); } }

document.addEventListener('input',e=>{
  if(e.target.id==='saring') document.querySelectorAll('.scroll tr').forEach((tr,i)=>tr.hidden=i>0 && !tr.textContent.toLowerCase().includes(e.target.value.toLowerCase())); if(e.target.id==='cari') $('#hasil').innerHTML=berita(D.berita.filter(x=>(x.judul+x.isi).toLowerCase().includes(e.target.value.toLowerCase()))); });
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target, a=f.dataset.a, d=Object.fromEntries(new FormData(f)), b=f.querySelector('button');
  b.disabled=true; toast('Mengirim…');
  try{
    for(const [k,v] of Object.entries(d)) if(v instanceof File){
      if(!v.size){ delete d[k]; continue; }
      if(v.size>2*1024*1024) throw Error('Ukuran berkas maksimal 2 MB');
      d[k]=await baca(v);
    }
    if(a==='login'){ token=await api(a,d); sessionStorage.token=token; render(); await muatAdmin(); }
    else if(a==='teks'){
      let n=0;
      for(const [k,v] of Object.entries(d)){
        const isi=v.replace(/\r\n/g,'\n');
        if(isi===nilai(k).replace(/\r\n/g,'\n')) continue; // hanya kirim yang berubah
        await api('simpan',{sheet:'Pengaturan',row:{id:k,nilai:isi}}); n++;
        const r=A.Pengaturan.rows.find(x=>x.id===k);
        r ? r.nilai=isi : A.Pengaturan.rows.push({id:k,nilai:isi});
      }
      if(n) muatPublik();
    }
    else if(a==='simpan'){ if(!d.id) delete d.id; const t=tab, id=await api(a,{sheet:t,row:d}), rows=A[t].rows, i=rows.findIndex(r=>r.id===id);
      const baru=Object.fromEntries(A[t].cols.map(c=>[c,c==='id'?id:(d[c]??'')]));
      i<0 ? rows.push(baru) : rows[i]=baru; render(); muatPublik(); }
    else if(a==='masuk'){ sesi=await api(a,d); sessionStorage.sesi=sesi; saya=null; render(); await muatSaya(); }
    else if(a==='ubah'){ saya=await api(a,{...d,sesi}); render(); }
    else {
      const r=await api(a,d);
      if(a==='daftar'||a==='cek') $('#bukti').innerHTML=`<div class="card"><h3>Bukti Pendaftaran</h3>Nomor: <b>${esc(r.id)}</b>\nNama: ${esc(r.nama)}\nStatus: ${esc(r.status)}\nSimpan nomor ini untuk masuk di menu Akun PPDB.\n<button onclick="print()">Cetak / Simpan PDF</button></div>`;
      f.reset();
    }
    toast('Berhasil');
  }catch(err){ toast(err.message); }
  b.disabled=false;
});
// Aksi admin: tampilan diubah dulu, dibatalkan bila server gagal
async function optimis(ubah,action,data){
  const lama=structuredClone(A); ubah(); render();
  try{ await api(action,data); toast('Tersimpan'); muatPublik(); }catch(e){ if(token){A=lama; render();} toast(e.message); }
}
document.addEventListener('click',async e=>{
  const x=e.target.dataset;
  if(x.kat!==undefined) document.querySelectorAll('.foto').forEach(f=>f.hidden=!!x.kat && f.dataset.k!==x.kat);
  if(x.tab){ tab=x.tab; render(); }
  if(x.edit) for(const [k,v] of Object.entries(A[tab].rows[x.edit])) { const el=$(`form[data-a=simpan] [name="${k}"]`); if(!el) continue;
    if(el.type==='date' && v && !/^\d{4}-\d\d-\d\d$/.test(v)) el.type='text';
    if(el.tagName==='SELECT' && ![...el.options].some(o=>o.value===v)) el.add(new Option(v||'(kosong)',v));
    el.value=v; }
  if(x.edit) scrollTo(0,0);
  if(x.del && confirm('Hapus data ini?')) optimis(()=>A[tab].rows.splice(x.del,1),'hapus',{sheet:tab,id:A[tab].rows[x.del].id});
  if(x.status){ const r=A.PPDB.rows[x.i]; optimis(()=>A.PPDB.rows[x.i].status=x.status,'status',{id:r.id,status:x.status}); }
  if(x.do==='ekspor') ekspor().catch(err=>toast(err.message));
  if(x.do==='pdf') laporan();
  if(x.do==='keluarPeserta') keluarPeserta();
  if(x.reset && confirm('Buat kata sandi baru untuk '+x.reset+'?')) try{ prompt('Salin dan kirim ke peserta:', await api('resetsandi',{id:x.reset})); }catch(err){ toast(err.message); }
  if(x.do==='backup') try{ await api('backup'); toast('Backup dibuat'); }catch(err){ toast(err.message); }
  if(x.do==='logout'){ api('logout').catch(()=>{}); keluar(); }
});
addEventListener('hashchange',()=>{ render(); scrollTo(0,0); });
render(); muatAdmin(); muatSaya();
muatPublik();
// Tampil dari cache dulu, lalu segarkan di belakang layar
function muatPublik(){ fetch(GAS_URL).then(r=>r.json()).then(r=>{
  if(!r.success) return;
  muat=false; D=r.data; localStorage.publik=JSON.stringify(D);
  if(page()!=='admin' && !document.activeElement.closest('form,#cari')) render();
}).catch(()=>(muat=false,toast('Offline: menampilkan data tersimpan'))); }
