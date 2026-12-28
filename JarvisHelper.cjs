// Optional private server configuration. Nothing is sent without an explicit request.
const fs=require("fs"), path=require("path"), express=require("express")
module.exports=require("node_helper").create({
 start(){
  let settings={}
  try{settings=JSON.parse(fs.readFileSync(path.join(process.env.HOME,".mirror-voice.json"),"utf8"))}catch{}
  const enabled=Boolean(settings.apiKey&&settings.model)
  let busy=false
  this.expressApp.post("/mirror-voice", (req,res,next)=>{
   if(req.headers.origin!=="http://localhost:8080"||req.headers.host!=="localhost:8080"||req.headers["x-jarvis"]!=="1")return res.sendStatus(403)
   res.setHeader("Cache-Control","no-store")
   if(!req.is("audio/webm"))return res.json({enabled})
   if(!enabled||busy)return res.sendStatus(409)
   next()
  },express.raw({type:"audio/webm",limit:"800kb"}),async(req,res)=>{
   if(busy||!req.body?.length)return res.sendStatus(409)
   busy=true
   const headers={Authorization:"Bearer "+settings.apiKey}
   try{
    const form=new FormData()
    form.append("file",new Blob([req.body],{type:"audio/webm"}),"question.webm")
    form.append("model",settings.transcriber||"gpt-transcribe")
    const ask=async(endpoint,body,h)=>{
     const r=await fetch("https://api.openai.com/v1/"+endpoint,{method:"POST",body,headers:h,signal:AbortSignal.timeout(25000)})
     if(!r.ok)throw Error("Request failed")
     return r.json()
    }
    const question=await ask("audio/transcriptions",form,headers)
    if(!question.text?.trim())return res.json({answer:"I didn't hear a question."})
    const result=await ask("responses",JSON.stringify({model:settings.model,input:question.text,store:false,
     instructions:"Answer aloud in two short sentences. You cannot operate devices or see the user.",max_output_tokens:500}),
     {...headers,"Content-Type":"application/json"})
    const answer=result.output?.flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text
    if(!answer)throw Error()
    res.json({answer})
   }catch{res.status(502).json({error:"Voice service unavailable."})}
   finally{busy=false}
  })
 }
})
