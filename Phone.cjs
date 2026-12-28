const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const ip=process.argv[2],port=18769,base='http://'+ip+':'+port
const net=Object.values(require('os').networkInterfaces()).flat().find(n=>n.address===ip)
if(!net||! /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))throw Error('Connect to private Wi-Fi')
const subnet=new (require('net').BlockList)()
subnet.addSubnet(ip,+net.cidr.split('/')[1])
let session,tailIP
const tailscale=path.join(process.env.ProgramFiles,"Tailscale","tailscale.exe")
const cli=(...args)=>require("node:util").promisify(require("node:child_process").execFile)(tailscale,args,{windowsHide:true,timeout:7000}).then(r=>r.stdout)
async function ensurePrivateNotes(){
 const address=(await cli("ip","-4")).trim()
 if(!/^100\.\d+\.\d+\.\d+$/.test(address))throw Error()
 const config=JSON.parse(await cli("serve","status","--json"))||{}
 const entry=config.TCP?.["18770"]
 if(entry&&!["127.0.0.1:18770","localhost:18770"].includes(entry.TCPForward))throw Error()
 if(Object.entries(config.AllowFunnel||{}).some(([k,v])=>v&&k.endsWith(":18770")))throw Error()
 if(!entry)await cli("serve","--bg","--tcp=18770","tcp://127.0.0.1:18770")
 tailIP=address
}
function remoteAddress(){
 const adapter=Object.entries(require("node:os").networkInterfaces()).find(([name])=>name.toLowerCase().includes("tailscale"))
 return adapter?.[1]?.find(n=>n.family==="IPv4")?.address||tailIP
}
let live={},pending
const ready=from=>live.from===from&&Date.now()-live.time<7000
const notes=require("./Notes.cjs")(base,path.join(process.env.LOCALAPPDATA,"SmartMirror"),remoteAddress,handleApp)
const send=(r,status,data={})=>{r.writeHead(status,{'Content-Type':'application/json'});r.end(JSON.stringify(data))}
function serve(local){
 return http.createServer(async(q,r)=>{
 r.setHeader('Cache-Control','no-store')
 r.setHeader('X-Content-Type-Options','nosniff')
 r.setHeader('Referrer-Policy','no-referrer')
 const fail=(code=403)=>send(r,code)
 const peer=q.socket.remoteAddress
 const origin='http://localhost:8080'
 if(q.headers.host!==(local?'localhost:18769':ip+':18769'))return fail()
 if(local){
 if(q.headers.origin===origin)r.setHeader('Access-Control-Allow-Origin',origin)
 if(q.method==='OPTIONS'){r.setHeader('Access-Control-Allow-Headers','X-Mirror');return send(r,200)}
 if(!q.url.startsWith('/video?')&&(q.headers.origin!==origin||q.headers['x-mirror']!=='pair'))return fail()
 }else{
 if(!subnet.check(peer)||q.headers.origin&&q.headers.origin!==base)return fail()
 if(q.url==='/'&&q.method==='GET'){
 r.setHeader('Content-Type','text/html; charset=utf-8');r.setHeader('X-Frame-Options','DENY')
 return r.end(fs.readFileSync(path.join(__dirname,'Phone.html')))
 }
 }
 try{
 const url=new URL(q.url,'http://localhost'),route=url.pathname
 if(route==="/notes"||route.startsWith("/notes/")){
   if(local&&route==="/notes/pair"&&url.searchParams.has("away")){
     try{await ensurePrivateNotes()}catch{return fail(503)}
     q.url=route
   }
   return notes(q,r,local)
 }
 if(local&&route==="/remote"&&q.method==="POST"){
   if(!(Number(q.headers["content-length"])<4096))return fail(400)
   let raw="";q.setEncoding("utf8");for await(const c of q)raw+=c
   const {from,pages,playing}=JSON.parse(raw)
   live={from,pages,playing,time:Date.now()}
   if(!pending||pending.from!==from||pending.expires<Date.now()||!pages.includes(pending.page))return send(r,200)
   const {id,page,media,action}=pending
   if(!media)pending=null
   return send(r,200,{id,page,action,media:!!media})
 }
 if(local&&route==='/pair' &&q.method==='POST'){
 const page=Number(url.searchParams.get('page'))
 if(![7,8,10,11].includes(page))return fail()
 session={page,key:crypto.randomBytes(20).toString('hex'),end:Date.now()+600000}
 if(pending?.media&&pending.id===url.searchParams.get("command")&&pending.page===page&&ready(pending.from)&&pending.expires>Date.now()){
   Object.assign(session,pending.media);pending=null
 }
 return send(r,200,{url:base+'/#'+session.key,key:session.key})
 }
 const s=session
 if(!s||Date.now()>s.end||s.key!==(local?url.searchParams.get('key'):q.headers['x-pair']))return fail()
 if(local){
 if(route==='/close'){session=null;return send(r,200)}
 if(route==='/status')return send(r,200,{version:s.version,screen:s.screen,youtube:s.youtube})
 if(route==='/video'&&s.video){
 const range=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'')
 const start=range?Number(range[1]):0,end=Math.min(Number(range?.[2]||s.video.length-1),s.video.length-1)
 if(start>end)return fail(416)
 const h={'Content-Type':s.type,'Accept-Ranges':'bytes','Content-Length':end-start+1}
 if(range)h['Content-Range']='bytes '+start+'-'+end+'/'+s.video.length
 r.writeHead(range?206:200,h);return r.end(s.video.subarray(start,end+1))
 }
 return fail()
 }
 if(q.method==='POST'&&q.headers.origin!==base)return fail()
 return await service(q,r,s,url,route,peer,()=>send(r,200))
 }catch{fail(502)}
 }).listen(port,local?'127.0.0.1':ip)
}
setInterval(()=>{if(session&&Date.now()>session.end)session=null},10000)
serve(true);serve(false)


async function service(q,r,s,url,route,peer,done){
 const fail=(code=403)=>send(r,code)
 if(route==='/info')return send(r,200,{page:s.page})

 if(s.page===10&&route==='/upload'&&q.method==='POST'){
 const type=q.headers['content-type']
 if(!['video/mp4','video/quicktime','video/webm'].includes(type)||s.busy||!(+q.headers['content-length']<=150*1024*1024))return fail(413)
 s.busy=true
 try{
 const chunks=[]
 for await(const chunk of q)chunks.push(chunk)
 const video=Buffer.concat(chunks)
 if(video.toString('ascii',4,8)!=='ftyp'&&video.toString('hex',0,4)!=='1a45dfa3')return fail(415)
 s.video=video;s.type=type;s.version=Date.now()
 return done()
 }finally{s.busy=false}
 }
 if(s.page===11&&route==='/youtube'&&q.method==='POST'){
 const id=url.searchParams.get('id')
 if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id))return fail(400)
 s.youtube=id;delete s.screen;s.version=Date.now();return done()
 }
 if(s.page===11&&route==='/screen'&&q.method==='POST'){
 const p=Number(url.searchParams.get('port'))
 if(!Number.isInteger(p)||p<1||p>65535||peer===ip)return fail(400)
 delete s.youtube;s.screen='http://'+peer+':'+p+'/';s.version=Date.now();return done()
 }
 if(![7,8].includes(s.page))return fail()
 const shopping=s.page===7
 const api=shopping?'http://127.0.0.1:18802/api/':'http://127.0.0.1:18503/api/'
 if(route==='/list'&&q.method==='GET'){
 const resp=await fetch(api+(shopping?'state':'tasks'))
 const data=await resp.json()
 return send(r,200,(shopping?data.items:data).filter(t=>!t.deleted&&!t.done).map(t=>({id:t.id,text:shopping?t.text:t.name})))
 }
 if(q.method!=='POST'||!['/add','/edit','/done','/remove'].includes(route)||!(+q.headers['content-length']<2048))return fail()
 let raw='';q.setEncoding('utf8');for await(const c of q)raw+=c
 const {id,text}=JSON.parse(raw)
 if(route!=='/add'&&!/^[\w-]{1,100}$/.test(String(id||'')))return fail(400)
 if(['/edit','/add'].includes(route)&&(!text?.trim()||text.length>150))return fail(400)
 let target=api+(shopping?'items':'tasks')+(route==='/add'?'':'/'+id)
 let method=route==='/add'?'POST':route==='/remove'?'DELETE':'PUT'
 let body=shopping?{text}:{name:text}
 if(route==='/done'){
 body={done:true}
 if(shopping){method='POST';target+='/complete'}
 }
 const response=await fetch(target,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 send(r,response.ok?200:422)

}
function command(from,page,media){
 pending={id:crypto.randomUUID(),from,page,media,expires:Date.now()+15000}
}
async function handleApp(q,r,device){
 const {from,to}=device
 if(q.url==="/app/me")return send(r,200,{from,to,ready:ready(from),playing:ready(from)&&!!live.playing,pages:ready(from)?live.pages:[]})
 const url=new URL(q.url,"http://localhost")
 const page=Number(url.searchParams.get("page"))
 if(q.method==="POST"&&["/app/play","/app/pause"].includes(q.url)){
   if(!ready(from)||![10,11].includes(live.playing)||pending?.media)return send(r,409)
   command(from,live.playing);pending.action=q.url.slice(5);return send(r,200)
 }
 if(q.method==="POST"&&url.pathname==="/app/show"){
   if(!ready(from)||!live.pages.includes(page))return send(r,409)
   command(from,page);return send(r,200)
 }
 if(![7,8,10,11].includes(page)||!url.pathname.startsWith("/app/api/"))return send(r,400)
 const route=url.pathname.slice(8)
 if(route==="/screen")return send(r,403)
 const media=[10,11].includes(page)
 if(media&&route!=="/info"&&(!ready(from)||!live.pages.includes(page)))return send(r,409)
 const item={page}
 return service(q,r,item,url,route,null,()=>{
   if(!ready(from)||!live.pages.includes(page))return send(r,409)
   command(from,page,item);send(r,200)
 })
}
setInterval(()=>{if(pending&&pending.expires<Date.now())pending=null},3000)
