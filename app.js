const $ = s => document.querySelector(s);
const esc = v => String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url = u => /^https:\/\//.test(u) ? esc(u) : '';
let D = {set:{},berita:[],pengumuman:[],agenda:[],guru:[],galeri:[]}, A = null, token = sessionStorage.token, tab = 'PPDB', muat = !localStorage.publik;
try { D = JSON.parse(localStorage.publik) || D; } catch(e){}

function toast(m){ $('#toast').textContent=m; clearTimeout(toast.t); toast.t=setTimeout(()=>$('#toast').textContent='',3500); }
async function api(action,data){
  const r = await (await fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,data,token})})).json();
  if (!r.success){ if(r.message==='SESI_HABIS') keluar(); throw Error(r.message); }
  return r.data;
}
function keluar(){ token=A=null; sessionStorage.clear(); render(); }

const PAGES = {beranda:'Beranda',profil:'Profil',akademik:'Akademik',kesiswaan:'Kesiswaan',berita:'Berita',pengumuman:'Pengumuman',galeri:'Galeri',ppdb:'PPDB Online',kontak:'Kontak',admin:'Login'};
const card = (x,judul,isi,img) => `<article class="card">${url(img)?`<img loading="lazy" alt="${esc(judul)}" src="${url(img)}">`:''}<h3>${esc(judul)}</h3>${esc(isi)}</article>`;
const list = (a,f) => a.length ? `<div class="grid">${a.map(f).join('')}</div>` : muat ? '<div class="skel" aria-label="Memuat"></div>' : '<p>Belum ada data.</p>';
const berita = a => list(a,x=>card(x,x.judul,x.tanggal+' · '+x.kategori+'\n'+x.isi,x.gambar));
const umum = a => list(a,x=>`<article class="card"><h3>${esc(x.judul)}</h3>${esc(x.isi)} ${url(x.lampiran)?`<a href="${url(x.lampiran)}" target="_blank" rel="noopener">Lampiran PDF</a>`:''}</article>`);
const teks = (...k) => k.map(([key,j])=>`<h2>${j}</h2><div class="card">${esc(D.set[key]||'Belum diisi.')}</div>`).join('');
const inp = (n,l,t='text') => `<label>${l}<input name="${n}" type="${t}" required></label>`;

// Menu isian teks halaman (disimpan di sheet Pengaturan)
const pasang = t => t.split(',').map(x=>x.split(':'));
const MENU = {
  Profil:pasang('sambutan:Sambutan Kepala Madrasah,sejarah:Sejarah,identitas:Identitas,visi:Visi,misi:Misi,tujuan:Tujuan,struktur:Struktur Organisasi,fasilitas:Fasilitas'),
  Akademik:pasang('kurikulum:Kurikulum,jadwal:Jadwal,kalender:Kalender Pendidikan,program_unggulan:Program Unggulan,prestasi_akademik:Prestasi Akademik'),
  Kesiswaan:pasang('osim:OSIM,ekstrakurikuler:Ekstrakurikuler,kegiatan:Kegiatan,prestasi_siswa:Prestasi Siswa,tata_tertib:Tata Tertib'),
  Kontak:pasang('alamat:Alamat,kontak:WhatsApp & Email')
};
const PILIH = {status:['terbit','draf','terjadwal'],aktif:['ya','tidak'],unggulan:['tidak','ya'],tampil_publik:['ya','tidak']};
const URUT = ['Profil','Akademik','Kesiswaan','Berita','Pengumuman','Galeri','Kontak'];
const nilai = k => A.Pengaturan.rows.find(r=>r.id===k)?.nilai ?? '';
function kolom(c){
  const l = {id:'',isi:'Isi',url:'Tautan foto (https)',gambar:'Tautan gambar (https)',lampiran:'Tautan lampiran (https)',berlaku:'Berlaku sampai'}[c] ?? c.replace('_',' ').replace(/^./,x=>x.toUpperCase());
  if(c==='id') return tab==='Pengaturan' ? '<label>Kunci<input name="id" required></label>' : '<input type="hidden" name="id">';
  if(PILIH[c] && !(tab==='PPDB')) return `<label>${l}<select name="${c}">${PILIH[c].map(o=>`<option>${o}</option>`).join('')}</select></label>`;
  if(['isi','deskripsi','nilai'].includes(c)) return `<label>${l}<textarea name="${c}" rows="5" maxlength="4900"></textarea></label>`;
  const tgl = ['tanggal','berlaku','tgl_lahir'].includes(c);
  return `<label>${l}<input name="${c}" type="${tgl?'date':'text'}" ${c==='tanggal'?`required value="${new Date().toLocaleDateString('sv')}"`:''} ${c==='judul'?'required':''}></label>`;
}
const VIEW = {
  beranda:()=>`<section class="hero"><h1>Mewujudkan Generasi Islami, Cerdas, Berakhlak Mulia, dan Berprestasi</h1><a class="btn" href="#ppdb">Daftar Sekarang</a> <a class="btn alt" href="#profil">Lihat Profil</a></section><div class="quick"><a href="#ppdb">Daftar PPDB<small>Isi formulir dan cek status</small></a><a href="#pengumuman">Pengumuman<small>Informasi resmi madrasah</small></a><a href="#kontak">Hubungi kami<small>Kirim pertanyaan</small></a></div>${teks(['sambutan','Sambutan Kepala Madrasah'],['visi','Visi'],['misi','Misi'])}<h2>Berita Terbaru</h2>${berita(D.berita.slice(0,3))}<h2>Pengumuman</h2>${umum(D.pengumuman.slice(0,3))}<h2>Agenda</h2>${list(D.agenda,x=>card(x,x.judul,x.tanggal+' · '+x.lokasi))}`,
  profil:()=>teks(['sejarah','Sejarah'],['identitas','Identitas'],['visi','Visi'],['misi','Misi'],['tujuan','Tujuan'],['struktur','Struktur Organisasi'],['fasilitas','Fasilitas'])+`<h2>Guru</h2>${list(D.guru,x=>card(x,x.nama,x.jabatan+' · '+x.mapel,x.foto))}`,
  akademik:()=>teks(['kurikulum','Kurikulum'],['jadwal','Jadwal'],['kalender','Kalender Pendidikan'],['program_unggulan','Program Unggulan'],['prestasi_akademik','Prestasi Akademik']),
  kesiswaan:()=>teks(['osim','OSIM'],['ekstrakurikuler','Ekstrakurikuler'],['kegiatan','Kegiatan'],['prestasi_siswa','Prestasi Siswa'],['tata_tertib','Tata Tertib']),
  berita:()=>`<h2>Berita</h2><input id="cari" placeholder="Cari berita" aria-label="Cari berita"><div id="hasil">${berita(D.berita)}</div>`,
  pengumuman:()=>`<h2>Pengumuman</h2>${umum(D.pengumuman)}`,
  galeri:()=>`<h2>Galeri</h2>${list(D.galeri,x=>`<a class="card" href="${url(x.url)}" target="_blank" rel="noopener"><img loading="lazy" alt="${esc(x.judul)}" src="${url(x.url)}">${esc(x.judul)} · ${esc(x.kategori)}</a>`)}`,
  ppdb:()=>`<h2>PPDB Online</h2>${teks(['ppdb_info','Persyaratan & Jadwal'])}<h2>Formulir</h2><form data-a="daftar">${inp('nama','Nama calon siswa')}${inp('nik','NIK (16 digit)')}${inp('tgl_lahir','Tanggal lahir','date')}${inp('asal_sekolah','Asal sekolah')}${inp('nama_wali','Nama wali')}${inp('hp','No. WA wali','tel')}<label><input type="checkbox" name="izin"> Bersedia menerima notifikasi WhatsApp</label><button>Kirim Pendaftaran</button></form><h2>Cek Status</h2><form data-a="cek">${inp('id','Nomor pendaftaran')}${inp('tgl_lahir','Tanggal lahir','date')}<button>Cek</button></form><div id="bukti"></div>`,
  kontak:()=>`${teks(['alamat','Alamat'],['kontak','WhatsApp & Email'])}<h2>Kirim Pesan</h2><form data-a="pesan">${inp('nama','Nama')}${inp('kontak','WA / Email')}<label>Pesan<textarea name="isi" required></textarea></label><button>Kirim</button></form>`,
  admin:()=>{
    if(!token) return `<h2>Login Admin</h2><form data-a="login">${inp('user','Username')}${inp('pass','Password','password')}<button>Masuk</button></form>`;
    if(!A) return '<p>Memuat data…</p>';
    const {cols,rows} = A[MENU[tab]?'Pengaturan':tab];
    const n=(s,f=()=>true)=>A[s].rows.filter(f).length;
    const stat=[['Pendaftar',n('PPDB'),'#5b3fd6'],['Menunggu',n('PPDB',r=>r.status==='Menunggu Verifikasi'),'#b45309'],['Diterima',n('PPDB',r=>r.status==='Diterima'),'#15803d'],['Siswa',n('Siswa'),'#1d4ed8'],['Pesan',n('Pesan'),'#be185d'],['Antrean WA',n('AntrianNotif',r=>r.status==='Antri'),'#0f766e']];
    return `<div class="adm"><nav class="side">${[...URUT,...Object.keys(A).filter(k=>!URUT.includes(k))].map(k=>`<button data-tab="${k}" class="${k===tab?'on':''}">${k.replace('_',' ')}</button>`).join('')}<button data-do="backup">Backup</button><button data-do="logout">Keluar</button></nav><div class="isi"><div class="stats">${stat.map(([l,v,w])=>`<div style="background:${w}">${l}<b>${v}</b></div>`).join('')}</div><h2>${tab.replace('_',' ')}</h2>
    ${MENU[tab] ? `<form data-a="teks">${MENU[tab].map(([k,l])=>`<label>${l}<textarea name="${k}" rows="4" maxlength="4900">\n${esc(nilai(k))}</textarea></label>`).join('')}<button>Simpan ${tab}</button></form></div></div>` : `
    ${tab==='CRM_Kontak'?'<form data-a="blast"><textarea name="pesan" required placeholder="Pesan blast, gunakan {nama}"></textarea><button>Antrekan Blast WA</button></form>':''}
    ${['PPDB','AntrianNotif'].includes(tab)?'':`<form data-a="simpan">${cols.map(kolom).join('')}<button>Simpan</button></form>`}
    <div class="scroll"><table><tr>${cols.map(c=>`<th>${c}</th>`).join('')}<th>Aksi</th></tr>${rows.map((r,i)=>`<tr>${cols.map(c=>`<td>${esc(r[c].slice(0,60))}</td>`).join('')}<td>${tab==='PPDB'?['Diterima','Ditolak'].map(s=>`<button data-status="${s}" data-i="${i}">${s}</button>`).join(' '):tab==='AntrianNotif'?'':`<button data-edit="${i}">Ubah</button> <button data-del="${i}">Hapus</button>`}</td></tr>`).join('')}</table></div></div></div>`}`;
  }
};
function page(){ const p=location.hash.slice(1); return VIEW[p]?p:'beranda'; }
function render(){
  const p = page();
  $('#nav').innerHTML = Object.entries(PAGES).map(([k,v])=>`<a href="#${k}" class="${k===p?'on':''}">${v}</a>`).join('');
  document.body.classList.toggle('lebar', p==='admin' && !!token);
  $('#app').innerHTML = VIEW[p]();
}
async function muatAdmin(){ if(!token) return; try{ A=await api('semua'); if(page()==='admin') render(); }catch(e){ toast(e.message); } }

document.addEventListener('input',e=>{ if(e.target.id==='cari') $('#hasil').innerHTML=berita(D.berita.filter(x=>(x.judul+x.isi).toLowerCase().includes(e.target.value.toLowerCase()))); });
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target, a=f.dataset.a, d=Object.fromEntries(new FormData(f)), b=f.querySelector('button');
  b.disabled=true; toast('Mengirim…');
  try{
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
    else {
      const r=await api(a,d);
      if(a==='daftar'||a==='cek') $('#bukti').innerHTML=`<div class="card"><h3>Bukti Pendaftaran</h3>Nomor: <b>${esc(r.id)}</b>\nNama: ${esc(r.nama)}\nStatus: ${esc(r.status)}\n<button onclick="print()">Cetak / Simpan PDF</button></div>`;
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
  if(x.tab){ tab=x.tab; render(); }
  if(x.edit) for(const [k,v] of Object.entries(A[tab].rows[x.edit])) { const el=$(`form[data-a=simpan] [name="${k}"]`); if(!el) continue;
    if(el.type==='date' && v && !/^\d{4}-\d\d-\d\d$/.test(v)) el.type='text';
    if(el.tagName==='SELECT' && ![...el.options].some(o=>o.value===v)) el.add(new Option(v||'(kosong)',v));
    el.value=v; }
  if(x.edit) scrollTo(0,0);
  if(x.del && confirm('Hapus data ini?')) optimis(()=>A[tab].rows.splice(x.del,1),'hapus',{sheet:tab,id:A[tab].rows[x.del].id});
  if(x.status){ const r=A.PPDB.rows[x.i]; optimis(()=>A.PPDB.rows[x.i].status=x.status,'status',{id:r.id,status:x.status}); }
  if(x.do==='backup') try{ await api('backup'); toast('Backup dibuat'); }catch(err){ toast(err.message); }
  if(x.do==='logout'){ api('logout').catch(()=>{}); keluar(); }
});
addEventListener('hashchange',()=>{ render(); scrollTo(0,0); });
render(); muatAdmin();
muatPublik();
// Tampil dari cache dulu, lalu segarkan di belakang layar
function muatPublik(){ fetch(GAS_URL).then(r=>r.json()).then(r=>{
  if(!r.success) return;
  muat=false; D=r.data; localStorage.publik=JSON.stringify(D);
  if(page()!=='admin' && !document.activeElement.closest('form,#cari')) render();
}).catch(()=>(muat=false,toast('Offline: menampilkan data tersimpan'))); }
