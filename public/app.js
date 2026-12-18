const $ = q => document.querySelector(q)
const dialog = $('dialog'), form = $('form'), content = $('#content')
let user, items = [], loans = [], timer, revision = 0
const admin = () => user?.role === 'admin'
const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date())
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date = d => new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const button = (label,action,id='',style='') => `<button class="${style}" data-action="${action}" data-id="${id}">${label}</button>`
const tag = (label,color='') => `<span class="tag ${color}">${label}</span>`
const states = {pending:'Menunggu', approved:'Disetujui', rejected:'Ditolak', returned:'Dikembalikan', late:'Terlambat'}
const statusOf = l => l.status==='approved' && l.end_date<today() ? 'late' : l.status
function notify(message){
  clearTimeout(timer)
  $('#toast').textContent=message
  $('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,3500)
}
async function api(path,method='GET',body){
  const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(res.status===204) return
  const data=await res.json()
  if(!res.ok){
    if(res.status===401 && path!=='login'){
      user=null
      if(path==='me')return null
      dialog.close()
      go('katalog')
    }
    throw Error(data.error || 'Permintaan gagal.')
  }
  return data
}
function go(page){
  if(location.hash==='#'+page) render()
  else location.hash=page
}
async function render(){
  const version=++revision
  const history=location.hash==='#riwayat'
  dialog.close()
  $('nav').innerHTML=`<a class="${history?'':'active'}" href="#katalog">Katalog Barang</a><a class="${history?'active':''}" href="#riwayat">${admin()?'Dashboard Admin':'Pinjaman Saya'}</a>`
  $('#account').innerHTML=user?`<span>${esc(user.name)}</span>`+button('Keluar','logout','','secondary'):button('Masuk &nbsp; →','login')
  $('#hero').hidden=history
  $('#toolbar').innerHTML=''
  content.innerHTML='Memuat…'
  try{
    if(history && !user){
      content.innerHTML='<div class="empty">Masuk untuk melihat pinjaman Anda.<br><br>'+button('Masuk','login')+'</div>'
      return
    }
    const result=await api(history?'loans':'catalog')
    if(version!==revision)return
    if(history){
      loans=result
      $('#toolbar').innerHTML=`<h2>${admin()?'Dashboard Admin':'Pinjaman Saya'}</h2><div class="tools"><select id="filter" aria-label="Status"><option value="">Semua status</option>${Object.entries(states).map(([key,label])=>`<option value="${key}">${label} (${loans.filter(l=>statusOf(l)===key).length})</option>`).join('')}</select><a class="button" href="#katalog">${admin()?'Kelola barang':'Cari barang'}</a></div>`
      $('#filter').onchange=showLoans
      showLoans()
    }else{
      items=result
      $('#toolbar').innerHTML=`<h2>Katalog Barang</h2><div class="tools"><input id="search" type="search" aria-label="Cari barang" placeholder="Cari barang…"><select id="filter" aria-label="Ketersediaan"><option value="">Semua status</option><option value="yes">Tersedia</option><option value="no">Tidak tersedia</option></select>${admin()?button('+ Tambah barang','new'):''}</div>`
      $('#search').oninput=$('#filter').onchange=showItems
      showItems()
    }
  }catch(e){content.innerHTML=`<div class="empty">${esc(e.message)} ${button('Muat ulang','refresh')}</div>`}
}
function showItems(){
  const q=$('#search').value.trim().toLowerCase(), filter=$('#filter').value
  const list=items.filter(i=>i.name.toLowerCase().includes(q)&&(!filter||(filter==='yes')===(i.available>0)))
  content.innerHTML=list.length?'<div class="grid">'+list.map(i=>`<article>
    ${art(i.name,i.id)}${i.available?tag('Tersedia'):tag('Tidak tersedia','red')}</div>
    <div class="info"><h3>${esc(i.name)}</h3><p>${i.available} dari ${i.stock} unit tersedia hari ini</p>
    <div class="row">${admin()?button('Edit','edit',i.id,'secondary')+button('Hapus','remove',i.id,'danger'):i.stock?button(i.available?'Pinjam':'Cek tanggal lain','borrow',i.id):'<button disabled>Stok kosong</button>'}</div></div></article>`).join('')+'</div>':'<div class="empty">Tidak ada barang yang sesuai.</div>'
}
function showLoans(){
  const value=$('#filter').value
  content.innerHTML=loans.filter(l=>!value||statusOf(l)===value).map(l=>{
    const s=statusOf(l)
    let actions=''
    if(s==='pending') actions=admin()?button('Tolak','rejected',l.id,'danger')+button('Setujui','approved',l.id):button('Ubah','revise',l.id,'secondary')+button('Batalkan','cancel',l.id,'danger')
    if(admin() && l.status==='approved' && l.start_date<=today()) actions=button('Catat pengembalian','returned',l.id)
    return `<div class="entry row"><div>${tag(states[s],({late:'red',pending:'amber',rejected:'red',returned:'gray'})[s])}
    <h3>${esc(l.item_name)} · ${l.quantity} unit</h3><p>#${l.id} ${admin()?'· '+esc(l.borrower):''} · ${date(l.start_date)} – ${date(l.end_date)}</p>
    ${l.returned_at?'<p>Dikembalikan '+new Date(l.returned_at.replace(' ','T')+'Z').toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB</p>':''}</div><div class="tools">${actions}</div></div>`
  }).join('')||'<div class="empty">Belum ada pinjaman untuk ditampilkan.</div>'
}
function modal(title,fields,label,save){
  form.innerHTML=`<h2>${esc(title)}</h2>${fields}<p id="error" role="alert"></p><button type="submit">${label}</button>`
  form.onsubmit=async e=>{
    e.preventDefault()
    const submit=form.querySelector('button')
    submit.disabled=true
    try{
      const data=Object.fromEntries(new FormData(form))
      const done=await save(data)
      dialog.close()
      if(done)done()
      else {notify('Perubahan tersimpan.');render()}
    }catch(error){$('#error').textContent=error.message}
    finally{submit.disabled=false}
  }
  dialog.showModal()
}
function login(item){
  modal('Masuk ke PinjamUKM',`<p>Gunakan akun anggota atau pengurus UKM.</p>
    <label>Email<input name="email" type="email" placeholder="nama@ukm.test" autocomplete="username" required></label>
    <label>Kata sandi<input name="password" type="password" autocomplete="current-password" required></label>`,'Masuk',async data=>{
      user=await api('login','POST',data)
      sessionStorage.setItem('active','1')
      return ()=>{
        if(admin())go('riwayat')
        else{render();if(item)borrow(item)}
      }
    })
}
function borrow(item,loan){
  const start=loan?.start_date>=today()?loan.start_date:today()
  modal((loan?'Ubah pinjaman · ':'Pinjam ')+item.name,`
    <div class="row"><label>Tanggal mulai<input required type="date" name="start_date" min="${today()}" value="${start}"></label>
    <label>Tanggal selesai<input required type="date" name="end_date" min="${start}" value="${loan?.end_date>=start?loan.end_date:start}"></label></div>
    <label>Jumlah unit<input type="number" name="quantity" min="1" max="${item.stock}" value="${loan?.quantity||1}" required></label><p id="availability"></p>`,
    loan?'Simpan perubahan':'Ajukan pinjaman',async data=>{
      await api(loan?'loans/'+loan.id:'loans',loan?'PUT':'POST',{...data,item_id:item.id,quantity:Number(data.quantity)})
      return ()=>{notify(loan?'Pengajuan diperbarui.':'Pengajuan menunggu persetujuan pengurus.');go('riwayat')}
    })
  const {start_date:a,end_date:b}=form.elements
  let serial=0
  a.onchange=b.onchange=async()=>{
    const seq=++serial
    b.min=a.value
    if(b.value<a.value)b.value=a.value
    const note=$('#availability')
    if(!a.value||!b.value)return
    if(loan){note.textContent='Stok diperiksa kembali saat perubahan disimpan.';return}
    note.textContent='Memeriksa stok…'
    try{
      const result=await api(`items/${item.id}?start_date=${a.value}&end_date=${b.value}`)
      if(seq===serial)note.textContent=result.available+' unit tersedia untuk tanggal ini.'
    }catch(e){note.textContent=e.message}
  }
  a.onchange()
}
document.addEventListener('click',async event=>{
  const target=event.target.closest('[data-action]')
  if(!target)return
  const {action,id}=target.dataset
  const item=items.find(i=>i.id===Number(id)),loan=loans.find(l=>l.id===Number(id))
  try{
    if(action==='refresh')return render()
    if(action==='login')return login()
    if(action==='logout'){
      await api('logout','POST')
      sessionStorage.removeItem('active')
      user=null
      loans=[]
      return go('katalog')
    }
    if(action==='borrow')return user?borrow(item):login(item)
    if(action==='revise')return borrow(await api('items/'+loan.item_id),loan)
    if(action==='new'||action==='edit'){
      return modal(item?'Edit barang':'Tambah barang',`<label>Nama barang<input name="name" required maxlength="100" value="${esc(item?.name||'')}"></label><label>Stok total<input required type="number" name="stock" min="0" max="100000" value="${item?.stock??1}"></label>`,'Simpan',async data=>{
        await api(item?'items/'+id:'items',item?'PUT':'POST',{name:data.name,stock:Number(data.stock)})
      })
    }
    const label={cancel:'Batalkan pengajuan',remove:'Hapus barang',approved:'Setujui pinjaman',rejected:'Tolak pinjaman',returned:'Catat pengembalian'}[action]
    const detail=action==='remove'?item.name:loan.item_name+' · '+loan.quantity+' unit · '+loan.borrower+' · '+date(loan.start_date)+' – '+date(loan.end_date)
    modal(label+'?',`<p>${esc(detail)}</p>`,label,async()=>{
      if(action==='remove')await api('items/'+id,'DELETE')
      else if(action==='cancel')await api('loans/'+id,'DELETE')
      else await api('loans/'+id+'/status','PATCH',{status:action})
    })
  }catch(e){notify(e.message)}
})
$('#close').onclick=()=>dialog.close()
window.onhashchange=render
async function start(){
  if(sessionStorage.getItem('active')||location.hash==='#riwayat'){
    try{user=await api('me')}catch(e){notify(e.message)}
  }
  render()
}
start()
