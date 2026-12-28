const express=require("express")
module.exports=require("node_helper").create({
 start(){
  this.expressApp.post("/smai/frame",express.raw({type:"image/jpeg",limit:"900kb"}),async(req,res)=>{
    if(req.headers.host!=="localhost:8080"||req.headers.origin!=="http://localhost:8080"||req.headers["x-mirror"]!=="SMAI"||!req.body?.length)return res.sendStatus(403)
    try{
      const r=await fetch("http://127.0.0.1:18768/frame",{method:"POST",body:req.body,headers:{"X-Mirror":"SMAI"},signal:AbortSignal.timeout(8000)})
      if(!r.ok)throw Error()
      res.set("Cache-Control","no-store").json(await r.json())
    }catch{res.sendStatus(503)}
  })
 }
})
