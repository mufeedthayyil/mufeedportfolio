const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),article=$('article'),admin=location.pathname.replace(/\/$/,'')==='/adminpanel'
let works=[],filter=null
function theme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('#theme').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>')+'</svg>'
 localStorage.theme=dark?'dark':'light'
}
theme(localStorage.theme==='dark')
$('#theme').onclick=()=>theme(localStorage.theme!=='dark')
$('#burst').setAttribute('points',Array.from({length:40},(_,i)=>{
 const r=i%2?82:111,t=i*Math.PI/20
 return [160+r*Math.cos(t),125+r*Math.sin(t)]
}).join(' '))
function popup(html){
 article.innerHTML=html
 dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
$('#about').onclick=()=>popup('<h2>About me</h2><p>I’m Mufeed, an independent graphic designer. I build visual identities and bring them to life across packaging, posters, and digital media.</p><button class="pill">Let’s talk</button>')|| (article.querySelector('button').onclick=talk)
function talk(){popup('<h2>Let’s talk</h2><p>Have a project in mind? Send me a brief and your timeline.</p><a class="pill" href="mailto:hello@mufeed.design">hello@mufeed.design</a>')}
$('#contact').onclick=talk
function button(parent,text,action,cls=''){
 const b=document.createElement('button')
 b.textContent=text;b.className=cls;b.onclick=action;parent.append(b)
 return b
}
function render(){
 const filters=$('#filters'),grid=$('#gallery')
 filters.replaceChildren();grid.replaceChildren()
 for(const c of [null,...new Set(works.map(w=>w.category))]){
 button(filters,c||'All',()=>{filter=c;render()},filter===c?'active':'').setAttribute('aria-pressed',filter===c)
 }
 if(!works.length)grid.textContent=admin?'Upload your first design.':'New work coming soon.'
 for(const w of works.filter(w=>!filter||w.category===filter)){
 const box=document.createElement('div')
 grid.append(box)
 const card=button(box,'',()=>popup(card.innerHTML),'card')
 card.innerHTML='<figure><img alt=""></figure><strong></strong><small></small>'
 card.querySelector('img').src='/image/'+w.id
 card.querySelector('strong').textContent=w.title
 card.querySelector('small').textContent=w.category
 if(admin){
 const actions=document.createElement('div')
 actions.className='actions';box.append(actions)
 button(actions,'Edit',()=>edit(w))
 button(actions,'Delete',()=>{
 popup('<h2>Delete design?</h2><p></p><div class="actions"></div><output></output>')
 article.querySelector('p').textContent='Permanently remove “'+w.title+'”?'
 const row=article.querySelector('div')
 button(row,'Cancel',()=>dialog.close())
 button(row,'Delete',e=>save(e.target,w.id,null),'pill')
 },'danger')
 }
 }
}
async function load(){
 try{
 works=await (await fetch('/api/work')).json()
 render();$('#work').hidden=false
 }catch{ $('#work').hidden=false;$('#gallery').textContent='Could not load designs. Refresh to retry.' }
}
function edit(w={}){
 popup('<form><h2>'+(w.id?'Edit':'Add')+' design</h2><label>Title<input name="title" maxlength="80" required></label><label>Category<input list="types" name="category" maxlength="32" required></label><datalist id="types"></datalist><label>Image '+(w.id?'(optional)':'')+'<input type="file" name="image" accept="image/jpeg,image/webp,image/png,image/avif"></label>Up to 10 MB · JPG, PNG, WebP or AVIF<output></output><button class="pill">Save design</button></form>')
 const f=article.querySelector('form')
 for(const c of new Set(works.map(w=>w.category)))$('#types').append(new Option(c,c))
 f.elements.title.value=w.title||''
 f.elements.category.value=w.category||''
 f.elements.image.required=!w.id
 f.onsubmit=e=>{e.preventDefault();save(e.submitter,w.id,new FormData(f))}
}
const request=(url,method='POST',body)=>fetch('/api/'+url,{method,body,headers:{'X-Portfolio':'1',...(typeof body==='string'?{'Content-Type':'application/json'}:{})}})
async function save(b,id,data){
 b.disabled=true
 try{
 const res=await request('work'+(id?'/'+id:''),data?'POST':'DELETE',data)
 if(res.status===401)return location.reload()
 if(!res.ok)throw Error()
 dialog.close();await load()
 }catch{article.querySelector('output').textContent='Request failed. Check your fields, file size and connection.'}
 finally{b.disabled=false}
}
async function start(){
 if(!admin){main.hidden=false;return load()}
 document.body.className='admin'
 document.title='Admin · Mufeed'
 main.innerHTML=''
 if(!(await fetch('/api/session')).ok){
 main.innerHTML='<form class="login"><h2>Admin login</h2><label>Password<input type="password" autocomplete="current-password" required></label><button class="pill">Log in</button><output></output></form>'
 main.hidden=false
 $('form').onsubmit=async e=>{
 e.preventDefault()
 try{
 const r=await request('login','POST',JSON.stringify({password:$('input').value}))
 if(r.ok)return location.reload()
 $('output').textContent=r.status===429?'Too many attempts. Try again in 10 minutes.':'Incorrect password.'
 }catch{$('output').textContent='Connection failed. Try again.'}
 }
 return
 }
 main.hidden=false
 button($('header'),'Log out',async()=>{await request('logout');location.reload()})
 button(main,'+ Add design',()=>edit(),'pill')
 await load()
}
start()
