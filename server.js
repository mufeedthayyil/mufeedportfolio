const express=require('express'), crypto=require('node:crypto'), fs=require('node:fs'), sharp=require('sharp')
const {DatabaseSync}=require('node:sqlite')
const app=express(), dir=process.env.DATA_DIR||'data'
fs.mkdirSync(dir,{recursive:true,mode:0o700})
const db=new DatabaseSync(dir+'/portfolio.db')
if(!db.prepare("SELECT name FROM sqlite_master WHERE name='work'").get()){
 db.exec('BEGIN; CREATE TABLE work(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT, category TEXT,image BLOB);')
 const samples=[['Air Max','Posters'],['Forma','Branding'],['Auréa','Packaging'],['Structure','Posters'],['Terrain','Branding'],['Atelier','Packaging']]
 samples.reverse().forEach(([title,type],i)=>db.prepare('INSERT INTO work(title,category,image) VALUES(?,?,?)').run(title,type,fs.readFileSync('samples/'+(6-i)+'.webp')))
 db.exec('COMMIT')
}
const keyfile=dir+'/admin-password'
if(!process.env.ADMIN_PASSWORD&&!fs.existsSync(keyfile))fs.writeFileSync(keyfile,crypto.randomBytes(18).toString('base64url'),{mode:0o600})
const hash=s=>crypto.createHash('sha256').update(s).digest()
const password=hash(process.env.ADMIN_PASSWORD||fs.readFileSync(keyfile,'utf8').trim())
const sessions=new Map()
setInterval(()=>{for(const [id,end] of sessions)if(end<Date.now())sessions.delete(id)},600000).unref()
const cookie={httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/'}
app.use((req,res,next)=>{
 res.set({'Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'})
 if(req.method!=='GET'&&req.get('X-Portfolio')!=='1')return res.sendStatus(403)
 req.sid=req.headers.cookie?.match(/(?:^|; *)sid=([^;]+)/)?.[1]
 next()
})
app.use(express.static('public'))
app.get('/adminpanel',(req,res)=>res.set('X-Robots-Tag','noindex').sendFile(__dirname+'/public/index.html'))
app.get('/api/work',(req,res)=>res.json(db.prepare('SELECT id,title,category FROM work ORDER BY id DESC').all()))
app.get('/image/:id',(req,res)=>{
 const row=db.prepare('SELECT image FROM work WHERE id=?').get(req.params.id)
 if(!row)return res.sendStatus(404)
 res.type('webp').send(Buffer.from(row.image))
})
app.post('/api/login',require('express-rate-limit').rateLimit({windowMs:600000,limit:10,skipSuccessfulRequests:true}),express.json(),(req,res)=>{
 if(typeof req.body?.password!=='string'||!crypto.timingSafeEqual(password,hash(req.body.password)))return res.sendStatus(401)
 const id=crypto.randomBytes(32).toString('hex')
 sessions.set(id,Date.now()+28800000)
 res.cookie('sid',id,{...cookie,maxAge:28800000}).sendStatus(204)
})
app.use('/api',(req,res,next)=>sessions.get(req.sid)>Date.now()?next():res.sendStatus(401))
app.get('/api/session',(req,res)=>res.sendStatus(204))
app.post('/api/logout',(req,res)=>{sessions.delete(req.sid);res.clearCookie('sid',cookie).sendStatus(204)})
app.delete('/api/work/:id',(req,res)=>res.sendStatus(db.prepare('DELETE FROM work WHERE id=?').run(req.params.id).changes?204:404))
const upload=require('multer')({limits:{fileSize:10000000,fields:2,files:1}})
app.post(['/api/work','/api/work/:id'],upload.single('image'),async(req,res)=>{
 const title=String(req.body.title||'').trim(),category=String(req.body.category||'').trim(),id=req.params.id
 if(!title||title.length>80||!category||category.length>32||(!id&&!req.file))return res.sendStatus(400)
 let image=null
 if(req.file){
 const input=sharp(req.file.buffer,{limitInputPixels:40000000})
 if(!['png','jpeg','webp','avif','heif'].includes((await input.metadata()).format))return res.sendStatus(400)
 image=await input.rotate().resize(2500,2500,{fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer()
 }
 if(!id)db.prepare('INSERT INTO work(title,category,image) VALUES(?,?,?)').run(title,category,image)
 else if(!db.prepare('UPDATE work SET title=?,category=?,image=coalesce(?,image) WHERE id=?').run(title,category,image,id).changes)return res.sendStatus(404)
 res.sendStatus(204)
})
app.use((err,req,res,next)=>res.status(400).send('Check your image format and size.'))
app.listen(process.env.PORT||3000)
