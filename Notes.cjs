const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),http=require("node:http")
const token=()=>crypto.randomBytes(24).toString("hex")
const digest=s=>crypto.createHash("sha256").update(s).digest("hex")
module.exports=function notes(base,dir,remoteIP,companion){
 const file=path.join(dir,"phone-notes.json")
 const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{devices:[],pending:[]}
 const codes=new Map()
 function save(next){
   fs.writeFileSync(file+".tmp",JSON.stringify(next),{mode:0o600})
   fs.renameSync(file+".tmp",file);Object.assign(state,next)
 }
 async function respond(req,res,local,remote=false){
   const send=(code,value={})=>{res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(value))}
   try{
     const route=req.url
     if(!local&&route==="/notes"&&req.method==="GET"){
       res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer"})
       return res.end(fs.readFileSync(path.join(__dirname,"Notes.html")))
     }
     if(req.method!=="POST"||!(+req.headers["content-length"]<=400000))return send(400)
     let raw="";req.setEncoding("utf8");for await(const chunk of req)raw+=chunk
     const {from,to,code,png,ids,away,full}=JSON.parse(raw)
     if(local){
       if(route==="/notes/pull")return send(200,state.pending.slice(0,4))
       if(route==="/notes/ack"&&Array.isArray(ids)){
         save({...state,pending:state.pending.filter(n=>!ids.includes(n.id))});return send(200)
       }
       if(typeof from!=="string"||!from||from==="Guest")return send(400)
       for(const [k,v] of codes)if(v.end<Date.now()||v.from===from||(route==="/notes/revoke"&&away&&v.to===from))codes.delete(k)
       if(route==="/notes/revoke"){
         save({...state,devices:state.devices.filter(d=>d.from!==from&&(!away||d.to!==from)),pending:away?state.pending.filter(n=>n.from!==from&&n.to!==from):state.pending})
         return send(200)
       }
       if(route!=="/notes/pair"||typeof to!=="string"||!to||to===from||to==="Guest")return send(400)
       const k=token(),remoteHost=remoteIP()
       if(away&&!remoteHost)return send(503)
       if(full&&!away)return send(400)
       codes.set(k,{from,to,full:!!full,remote:!!away,end:Date.now()+300000})
       return send(200,{url:(away?"http://"+remoteHost+":18770":base)+(full?"/app#":"/notes#")+k})
     }
     if(req.headers.origin!==(remote?"http://"+remoteIP()+":18770":base))return send(403)
     if(route==="/notes/claim"||route==="/app/claim"){
       const v=codes.get(code)
       if(!v||!!v.full!==(route==="/app/claim")||v.end<Date.now()||v.remote!==remote)return send(403)
       codes.delete(code)
       const key=token(),device={from:v.from,to:v.to,hash:digest(key),remote,full:!!v.full,end:v.full?Number.MAX_SAFE_INTEGER:Date.now()+90*86400000}
       save({...state,devices:[...state.devices.filter(d=>d.end>Date.now()&&!(d.from===v.from&&d.remote===remote&&!!d.full===!!v.full&&d.to===v.to)),device]})
       if(v.full){
         cookie(res,key)
         return send(200,{from:v.from,to:v.to})
       }
       return send(200,{key,from:v.from,to:v.to})
     }
     const hash=digest(req.companionKey||req.headers["x-notes"]||"")
     const device=state.devices.find(d=>d.hash===hash&&d.remote===remote&&d.end>Date.now())
     if(!device)return send(403)
     const {from:sender,to:recipient}=device
     if(route==="/notes/info")return send(200,{from:sender,to:recipient})
     if(route!=="/notes/send"||typeof png!=="string"||!/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(png))return send(400)
     const bytes=Buffer.from(png.split(",")[1],"base64")
     if(bytes.length<32||bytes.toString("hex",0,8)!=="89504e470d0a1a0a"||bytes.readUInt32BE(16)!==1000||bytes.readUInt32BE(20)!==500)return send(400)
     if(state.pending.length>=40)return send(429)
     save({...state,pending:[...state.pending,{from:sender,to:recipient,id:token(),png,time:Date.now(),seen:false}]})
     send(200)
   }catch{send(500)}
 }
 function cookie(res,key){
   res.setHeader("Set-Cookie","mirror_device="+key+"; Path=/app; HttpOnly; SameSite=Strict; Max-Age="+(key?34560000:0))
 }
 http.createServer(async(req,res)=>{
   const address=remoteIP()
   const deny=(code=403)=>{res.writeHead(code);res.end()}
   if(!address||req.headers.host!==address+":18770")return deny()
   if(/^\/notes(?:\/|$)/.test(req.url))return respond(req,res,false,true)
   try{
     if(!/^\/app(?:\/|$)/.test(req.url))return deny()
     res.setHeader("Cache-Control","no-store")
     res.setHeader("X-Frame-Options","SAMEORIGIN")
     res.setHeader("Referrer-Policy","no-referrer")
     res.setHeader("X-Content-Type-Options","nosniff")
     const pathname=req.url.split("?")[0]
     if(req.method==="GET"&&["/app","/app/notes","/app/phone"].includes(pathname)){
       const file=pathname==="/app"?"Companion.html":pathname==="/app/notes"?"Notes.html":"Phone.html"
       res.setHeader("Content-Type","text/html; charset=utf-8")
       if(file==="Companion.html")res.setHeader("X-Frame-Options","DENY")
       return res.end(fs.readFileSync(path.join(__dirname,file)))
     }
     if(req.method!=="GET"&&req.headers.origin!=="http://"+req.headers.host)return deny()
     if(req.url==="/app/claim")return respond(req,res,false,true)
     const key=(req.headers.cookie||"").match(/(?:^|; *)mirror_device=([a-f0-9]{48})(?:;|$)/)?.[1]
     const device=key&&state.devices.find(d=>d.full&&d.remote&&d.hash===digest(key))
     if(!device)return deny()
     if(req.url==="/app/disconnect"&&req.method==="POST"){
       save({...state,devices:state.devices.filter(d=>d!==device)})
       cookie(res,"");return res.end("{}")
     }
     if(req.url==="/app/me")cookie(res,key)
     if(["/app/notes/info","/app/notes/send"].includes(req.url)){
       req.url=req.url.slice(4);req.companionKey=key
       return respond(req,res,false,true)
     }
     return await companion(req,res,device)
   }catch{deny(500)}
 }).listen(18770,"127.0.0.1")
 return respond
}
