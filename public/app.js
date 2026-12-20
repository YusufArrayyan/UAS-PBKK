const $ = q => document.querySelector(q)
const dialog = $('dialog'), form = $('form'), content = $('#content')
let user, items = [], loans = [], timer, revision = 0, modalVersion = 0, saving = false
const filters = {search: '', availability: '', status: ''}
const admin = () => user?.role === 'admin'
const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jakarta'}).format(new Date())
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date = d => new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const button = (label,action,id='',style='') => `<button type="button" class="${style}" data-action="${action}" data-id="${id}">${label}</button>`
const tag = (label,color='') => `<span class="tag ${color}">${label}</span>`
const states = {pending:'Menunggu persetujuan', approved:'Disetujui', rejected:'Ditolak', returned:'Dikembalikan', late:'Terlambat'}
const rupiah = value => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value||0)
const statusOf = l => l.status==='approved' && l.end_date<today() ? 'late' : l.status

function notify(message){
  clearTimeout(timer)
  $('#toast').textContent=message
  $('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,6000)
}
async function api(path,method='GET',body){
  let res
  try{
    res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  }catch{throw Error('Tidak dapat terhubung ke server. Periksa koneksi, lalu coba lagi.')}
  if(res.status===204) return
  if(res.status===401 && path!=='login'){
    user=null
    loans=[]
    if(path==='me') return null
    throw Error('Sesi Anda sudah berakhir. Silakan masuk kembali.')
  }
  let data
  try{data=await res.json()}catch{throw Error('Respons server belum dapat dibaca. Silakan coba lagi.')}
  if(!res.ok) throw Error(data.error || 'Permintaan belum berhasil. Silakan coba lagi.')
  return data
}
function go(page){
  if(location.hash==='#'+page) return render()
  location.hash=page
}
async function render(){
  const version=++revision
  const history=location.hash==='#riwayat'
  const tracking=location.hash==='#lacak'
  if(!saving) dialog.close()
  $('nav').innerHTML=`<a ${history||tracking?'':'aria-current="page"'} class="${history||tracking?'':'active'}" href="#katalog">Daftar barang</a><a ${tracking?'aria-current="page"':''} class="${tracking?'active':''}" href="#lacak">Cek status</a>${admin()?`<a ${history?'aria-current="page"':''} class="${history?'active':''}" href="#riwayat">Peminjaman</a>`:''}`
  $('#account').innerHTML=user?`<span class="account-name"><strong>${esc(user.name)}</strong><small>${admin()?'Pengurus UKM':'Anggota UKM'}</small></span>`+button('Keluar','logout','','secondary'):button('Masuk','login')
  $('#hero').hidden=$('#guide').hidden=history||tracking
  $('#toolbar').innerHTML=''
  $('#summary').innerHTML=''
  content.setAttribute('aria-busy','true')
  content.innerHTML='<div class="loading">Memuat data...</div>'
  try{
    if(tracking){
      $('#toolbar').innerHTML=`<div class="toolbar-copy"><span class="section-kicker">STATUS PEMINJAMAN</span><h2>Cek status peminjaman</h2><p>Masukkan kode peminjaman dan nomor HP yang digunakan saat mengajukan.</p></div>`
      content.innerHTML=`<div class="entry tracking-form"><div class="tracking-fields"><label>Kode peminjaman<input id="tracking-code" maxlength="18" placeholder="RBX-2026-000123" required></label><label>Nomor HP<input id="tracking-phone" maxlength="20" placeholder="08xxxxxxxxxx" required></label></div><button type="button" data-action="track" class="button tracking-button">Lacak sekarang</button><div id="tracking-result" aria-live="polite"></div></div>`
      content.setAttribute('aria-busy','false')
      return
    }
    if(history && !admin()){
      content.innerHTML='<div class="empty"><strong>Halaman ini hanya untuk pengurus.</strong><p>Silakan kembali ke daftar barang.</p>'+button('Kembali ke daftar barang','reset','','secondary')+'</div>'
      return
    }
    const result=await api(history?'loans':'catalog')
    if(version!==revision)return
    if(history){
      loans=result
      $('#toolbar').innerHTML=`<div class="toolbar-copy"><span class="section-kicker">PENGELOLAAN UKM</span><h2>Peminjaman dari pihak luar</h2><p>Tinjau pengajuan dan catat barang yang sudah dikembalikan.</p></div><div class="tools"><select id="filter" aria-label="Status peminjaman"><option value="">Semua status</option>${Object.entries(states).map(([key,label])=>`<option value="${key}">${label} (${loans.filter(l=>statusOf(l)===key).length})</option>`).join('')}</select><a class="button" href="#katalog">Daftar barang</a>${button('Muat ulang','refresh','','secondary')}</div>`
      $('#filter').value=filters.status
      $('#filter').onchange=()=>{filters.status=$('#filter').value;showLoans()}
      $('#summary').innerHTML='<div class="summary-grid">'+[['pending','Menunggu persetujuan'],['approved','Sedang dipinjam'],['late','Perlu dikembalikan'],['returned','Sudah kembali']].map(([key,label])=>`<div class="summary-card"><strong>${loans.filter(l=>statusOf(l)===key).length}</strong><span>${label}</span></div>`).join('')+'</div>'
      showLoans()
    }else{
      items=result
      $('#toolbar').innerHTML=`<div class="toolbar-copy"><span class="section-kicker">DAFTAR BARANG</span><h2>Pilih barang yang ingin dipinjam</h2><p>Lihat ketersediaan dan biaya sewa, lalu isi data peminjam serta tanggalnya.</p></div><div class="tools"><input id="search" type="search" aria-label="Cari barang" placeholder="Cari nama barang"><select id="filter" aria-label="Ketersediaan"><option value="">Semua barang</option><option value="yes">Tersedia hari ini</option><option value="no">Tidak tersedia</option></select>${admin()?button('Tambah barang','new'):''}</div>`
      $('#search').value=filters.search
      $('#filter').value=filters.availability
      $('#search').oninput=$('#filter').onchange=()=>{filters.search=$('#search').value;filters.availability=$('#filter').value;showItems()}
      showItems()
    }
  }catch(e){
    if(version!==revision)return
    content.innerHTML=`<div class="empty"><strong>Data belum bisa ditampilkan.</strong><p>${esc(e.message)}</p>${button(user?'Coba lagi':'Masuk',user?'refresh':'login')}</div>`
  }finally{if(version===revision)content.setAttribute('aria-busy','false')}
}
function showItems(){
  const q=filters.search.trim().toLowerCase(), filter=filters.availability
  const list=items.filter(i=>i.name.toLowerCase().includes(q)&&(!filter||(filter==='yes')===(i.available>0)))
  content.innerHTML=`<p class="results-note">${list.length} dari ${items.length} jenis barang</p>`+(list.length?'<div class="grid">'+list.map(i=>`<article>
    ${art(i.name,i.id)}${i.available?tag('Tersedia'):tag('Tidak tersedia','red')}</div>
    <div class="info"><h3>${esc(i.name)}</h3><p><strong>${i.available}</strong> dari ${i.stock} unit tersedia hari ini</p><p>Biaya sewa ${rupiah(i.rental_fee||0)} per unit per hari</p>
    <div class="row">${admin()?button('Catat peminjaman','record',i.id)+button('Edit','edit',i.id,'secondary')+button('Hapus','remove',i.id,'danger'):i.stock?button('Ajukan peminjaman','borrow',i.id):'<button disabled>Stok habis</button>'}</div></div></article>`).join('')+'</div>':'<div class="empty"><strong>Barang tidak ditemukan</strong><p>Ubah kata pencarian atau tampilkan semua barang.</p>'+button('Hapus pencarian','reset','','secondary')+'</div>')
}
function showLoans(){
  const list=loans.filter(l=>!filters.status||statusOf(l)===filters.status)
  content.innerHTML=list.map(l=>{
    const s=statusOf(l)
    let actions=''
    if(admin() && l.status==='pending') actions=button('Tolak','rejected',l.id,'danger')+button('Setujui','approved',l.id)
    if(admin() && l.status==='approved' && l.start_date<=today()) actions=button('Catat pengembalian','returned',l.id)
    return `<div class="entry row"><div>${tag(states[s],({late:'red',returned:'gray'})[s])}
    <h3>${esc(l.item_name)}, ${l.quantity} unit</h3><p><strong>Kode: ${esc(l.tracking_code||'-')}</strong><br>Peminjam: ${esc(l.borrower)}${l.borrower_origin?'<br>Asal instansi: '+esc(l.borrower_origin):''}${l.borrower_contact?'<br>Kontak: '+esc(l.borrower_contact):''}<br>Tanggal: ${date(l.start_date)} sampai ${date(l.end_date)}</p>
    ${s==='late'?'<p>Jadwal telah lewat. Catat pengembalian setelah barang diterima.</p>':''}
    ${l.returned_at?'<p>Dikembalikan '+new Date(l.returned_at.replace(' ','T')+'Z').toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB</p>':''}</div><div class="tools">${actions}</div></div>`
  }).join('')||'<div class="empty"><strong>'+ (filters.status?'Tidak ada catatan dengan status ini.':'Belum ada catatan peminjaman.')+'</strong><p>'+ (filters.status?'Pilih status lain untuk melihat catatan.':'Catat peminjaman pihak luar dari katalog barang.')+'</p><a class="button secondary" href="#katalog">Lihat katalog</a></div>'
}
function modal(title,fields,label,save){
  const version=++modalVersion
  form.innerHTML=`<h2 id="dialog-title">${esc(title)}</h2>${fields}<p id="error" role="alert" tabindex="-1"></p><button type="submit">${label}</button>`
  form.onsubmit=async e=>{
    e.preventDefault()
    if(saving)return
    const submit=form.querySelector('[type="submit"]'), errorBox=$('#error')
    errorBox.textContent=''
    const data=Object.fromEntries(new FormData(form))
    saving=true
    submit.disabled=true
    submit.textContent='Menyimpan...'
    $('#close').disabled=true
    form.querySelectorAll('input').forEach(input=>input.disabled=true)
    let done, success=false
    try{done=await save(data);success=true}
    catch(error){if(version===modalVersion){errorBox.textContent=error.message;errorBox.focus()}}
    finally{
      saving=false
      $('#close').disabled=false
      if(version===modalVersion){
        form.querySelectorAll('input').forEach(input=>input.disabled=false)
        submit.disabled=false
        submit.textContent=label
        form.dispatchEvent(new Event('saveend'))
      }
    }
    if(success && version===modalVersion){dialog.close();if(done)await done();else{notify('Perubahan tersimpan.');await render()}}
  }
  form.onsaveend=null
  dialog.showModal()
}
function showTrackingResult(row){
  const target=$('#tracking-result')
  if(!target){
    go('lacak')
    setTimeout(()=>showTrackingResult(row),100)
    return
  }
  const statusLabel=states[row.status]||row.status
  target.innerHTML=`<div class="tracking-result-card"><span class="section-kicker">STATUS PEMINJAMAN</span><h3>Kode: ${esc(row.tracking_code)}</h3>${tag(statusLabel,row.status==='rejected'?'red':row.status==='late'?'red':'')}<p>Barang: ${esc(row.item_name)}</p><p>Jumlah: ${row.quantity} unit</p><p>Tanggal: ${date(row.start_date)} sampai ${date(row.end_date)}</p><p>Perkiraan biaya: ${rupiah(row.total_fee||0)}</p></div>`
  $('#tracking-code').value=row.tracking_code
}
async function trackPeminjaman(){
  const code=$('#tracking-code').value.trim().toUpperCase()
  const phone=$('#tracking-phone').value.trim()
  const result=$('#tracking-result')
  result.innerHTML='<div class="loading">Memeriksa peminjaman...</div>'
  try{
    const row=await api('public/track','POST',{tracking_code:code,borrower_phone:phone})
    showTrackingResult(row)
  }catch(error){result.innerHTML=`<div class="empty"><strong>Data tidak ditemukan.</strong><p>${esc(error.message)}</p></div>`}
}
function borrowExternal(item){
  let available=null, checking=true
  modal('Ajukan peminjaman '+item.name,`<p>Isi data peminjam dan tanggal yang dibutuhkan. Anda tidak perlu masuk ke akun.</p><label>Nama lengkap<input name="borrower_name" maxlength="100" minlength="3" autocomplete="name" required></label><label>Nomor HP<input name="borrower_phone" maxlength="20" placeholder="08xxxxxxxxxx" autocomplete="tel" required></label><label>Asal instansi<input name="borrower_origin" maxlength="100" minlength="2" placeholder="Contoh: Himpunan Mahasiswa Teknologi" required></label><div class="row"><label>Tanggal mulai<input required type="date" name="start_date" min="${today()}"></label><label>Tanggal selesai<input required type="date" name="end_date" min="${today()}"></label></div><label>Jumlah unit<input type="number" name="quantity" min="1" max="${item.stock}" value="1" aria-describedby="availability" required></label><p id="availability" role="status"></p><p id="rental-cost" class="form-note">Tarif ${rupiah(item.rental_fee||0)} per unit per hari.</p>`,'Ajukan peminjaman',async data=>{
    if(checking) throw Error('Tunggu pengecekan ketersediaan selesai.')
    const row=await api('public/loans','POST',{...data,item_id:item.id,quantity:Number(data.quantity)})
    return ()=>showTrackingResult({
      tracking_code:row.tracking_code,status:row.status,quantity:row.quantity,
      start_date:row.start_date,end_date:row.end_date,total_fee:row.total_fee,
      item_name:row.item_name
    })
  })
  const {start_date:a,end_date:b,quantity:q}=form.elements
  const submit=form.querySelector('[type="submit"]'),note=$('#availability'),cost=$('#rental-cost')
  const syncCost=()=>{
    if(!a.value||!b.value)return
    const days=Math.floor((Date.parse(b.value)-Date.parse(a.value))/86400000)+1
    if(days>0)cost.textContent=`Perkiraan biaya ${rupiah((item.rental_fee||0)*Number(q.value||0)*days)} untuk ${q.value||0} unit selama ${days} hari.`
  }
  const checkAvailability=async()=>{
    b.min=a.value
    if(b.value && b.value<a.value)b.value=a.value
    syncCost()
    if(!a.value||!b.value){checking=true;submit.disabled=true;note.textContent='Pilih tanggal mulai dan selesai.';return}
    checking=true;submit.disabled=true;note.textContent='Memeriksa ketersediaan...'
    try{
      const result=await api(`public/items/${item.id}?start_date=${a.value}&end_date=${b.value}`)
      available=result.available
      q.max=Math.max(1,available)
      q.setCustomValidity(Number(q.value)>available?'Jumlah melebihi '+available+' unit yang tersedia.':'')
      note.textContent=available?`${available} unit tersedia untuk rentang ini.`:'Belum ada unit tersedia untuk rentang ini.'
      if(result.bookings.length){
        note.textContent+=' Jadwal terisi: '+result.bookings.map(x=>`${date(x.start_date)} sampai ${date(x.end_date)} (${x.quantity} unit)`).join(', ')
      }
    }catch(error){available=0;note.textContent=error.message}
    finally{checking=false;submit.disabled=available===0||!q.validity.valid||!form.checkValidity()}
  }
  a.onchange=b.onchange=q.oninput=()=>{syncCost();checkAvailability()}
  a.value=today();b.value=today();checkAvailability()
}
function recordLoan(item){
  let available=item.stock, checking=false
  modal('Catat peminjaman dari pihak luar',`<p>Masukkan data peminjam dan jadwal peminjaman.</p><label>Nama peminjam<input name="borrower_name" maxlength="100" required></label><label>Asal instansi<input name="borrower_origin" maxlength="100" placeholder="Contoh: Himpunan Mahasiswa Teknologi" required></label><label>Kontak peminjam<input name="borrower_contact" maxlength="100" placeholder="Nomor HP atau email"></label><div class="row"><label>Tanggal mulai<input required type="date" name="start_date" value="${today()}"></label><label>Tanggal selesai<input required type="date" name="end_date" value="${today()}"></label></div><label>Jumlah unit<input type="number" name="quantity" min="1" max="${item.stock}" value="1" aria-describedby="availability" required></label><p id="availability" role="status"></p><p class="form-note">Peminjaman akan langsung tercatat sebagai disetujui.</p>`,'Catat peminjaman',async data=>{
    if(checking) throw Error('Tunggu pengecekan stok selesai.')
    await api('loans','POST',{...data,item_id:item.id,quantity:Number(data.quantity)})
    return ()=>{filters.status='';notify('Peminjaman luar berhasil dicatat.');go('riwayat')}
  })
  const {start_date:a,end_date:b,quantity:q}=form.elements
  const submit=form.querySelector('[type="submit"]'),note=$('#availability')
  const checkAvailability=async()=>{
    b.min=a.value
    if(b.value && b.value<a.value)b.value=a.value
    if(!a.value||!b.value)return
    checking=true
    submit.disabled=true
    note.textContent='Memeriksa ketersediaan...'
    try{
      const result=await api(`items/${item.id}?start_date=${a.value}&end_date=${b.value}`)
      available=result.available
      q.max=Math.max(1,available)
      q.setCustomValidity(Number(q.value)>available?'Jumlah melebihi '+available+' unit yang tersedia.':'')
      note.textContent=available?available+' unit tersedia untuk rentang ini.':'Belum ada unit tersedia untuk rentang ini.'
      submit.disabled=available===0
    }catch(e){
      available=0
      submit.disabled=true
      note.textContent=e.message
    }finally{checking=false}
  }
  a.onchange=b.onchange=checkAvailability
  q.oninput=()=>{q.setCustomValidity(available!==null&&Number(q.value)>available?'Jumlah melebihi '+available+' unit yang tersedia.':'');submit.disabled=checking||available===0||!q.validity.valid}
  checkAvailability()
}
function login(){
  modal('Masuk untuk pengurus',`<p>Gunakan akun pengurus untuk mengelola barang dan pengajuan.</p><label>Email<input name="email" type="email" placeholder="Email pengurus" autocomplete="username" required></label><label>Kata sandi<input name="password" type="password" autocomplete="current-password" required></label>`,'Masuk',async data=>{
    user=await api('login','POST',data)
    return async()=>{
      notify('Anda masuk sebagai '+user.name+'.')
      if(admin())go('riwayat')
      else await render()
    }
  })
}
let modalController
function modalSignal(){
  modalController?.abort()
  modalController=new AbortController()
  return modalController.signal
}
document.addEventListener('click',async event=>{
  const target=event.target.closest('[data-action]')
  if(!target||saving)return
  const {action,id}=target.dataset
  const item=items.find(i=>i.id===Number(id)),loan=loans.find(l=>l.id===Number(id))
  try{
    if(action==='refresh')return render()
    if(action==='track')return trackPeminjaman()
    if(action==='reset'){filters.search=filters.availability='';return render()}
    if(action==='login')return login()
    if(action==='logout'){
      target.disabled=true
      try{await api('logout','POST')}catch(e){if(user)throw e}
      user=null;loans=[];filters.status='';notify('Anda sudah keluar.');return go('katalog')
    }
    if(action==='record')return admin()?recordLoan(item):login()
    if(action==='borrow')return borrowExternal(item)
    if(action==='new'||action==='edit')return modal(item?'Edit perlengkapan':'Tambah perlengkapan',`<label>Nama barang<input name="name" required maxlength="100" value="${esc(item?.name||'')}"></label><label>Stok total<input required type="number" name="stock" min="0" max="100000" value="${item?.stock??1}"></label><label>Biaya sewa per unit per hari<input required type="number" name="rental_fee" min="0" max="100000" value="${item?.rental_fee??0}"></label>`,'Simpan barang',async data=>{await api(item?'items/'+id:'items',item?'PUT':'POST',{name:data.name,stock:Number(data.stock),rental_fee:Number(data.rental_fee)})})
    const label={remove:'Hapus barang',approved:'Setujui peminjaman',rejected:'Tolak peminjaman',returned:'Catat pengembalian'}[action]
    if(!label)return
    const detail=action==='remove'?item.name:loan.item_name+', '+loan.quantity+' unit, '+loan.borrower+', '+date(loan.start_date)+' sampai '+date(loan.end_date)
    modal(label+'?',`<p>${esc(detail)}</p><p class="form-note">${action==='remove'?'Barang yang memiliki riwayat peminjaman tidak dapat dihapus.':'Pastikan barang sudah diterima sebelum mencatat pengembalian.'}</p>`,label,async()=>{
      if(action==='remove')await api('items/'+id,'DELETE')
      else await api('loans/'+id+'/status','PATCH',{status:action})
    })
  }catch(e){notify(e.message)}finally{target.disabled=false}
})
$('#close').onclick=()=>{if(!saving)dialog.close()}
dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault()})
dialog.addEventListener('close',()=>{modalController?.abort()})
window.onhashchange=()=>{if(!saving)render()}
async function start(){
  try{user=await api('me')}catch(e){notify(e.message)}
  await render()
}
start()
