const fs=require('node:fs'),path=require('node:path')
module.exports=function install(patch){
 const read=file=>fs.readFileSync(path.join(__dirname,file),"utf8")
 const folder="MMM-PublicTransit/"
 fs.copyFileSync(path.join(__dirname,"TransitFeed.cjs"),folder+"TransitFeed.cjs")
 patch("PublicTransit",s=>read("TransitBoard.js")+"\n"+s
 .replace("  start() {",`  start() {
    if(this.config.journey){
      this.requestTrains=()=>this.sendSocketNotification("NYC_TRAINS",{})
      this.syncRide=()=>{
        const card=document.querySelector("#mirrorWelcome .rideHome")
        this.rider=card?.dataset.rider
        clearInterval(this.trainTimer)
        const tick=()=>{
          paintCommute(this)
          if(this.rider==="metro")this.requestTrains()
          else if(this.rider==="local"){
            this.updateDom(0)
            this.sendSocketNotification("SPOT_REQUEST",{})
          }
          else this.updateDom(0)
        }
        tick()
        if(this.rider)this.trainTimer=setInterval(tick,30000)
      }
      if(this.config.localSchedule)window.addEventListener("ride-change",this.syncRide)
      return
    }`)
 .replace("  notificationReceived(notification, payload) {},",`  notificationReceived(notification, payload) {
    if(!this.requestTrains||notification!=="NEW_PAGE")return
    if(this.config.localSchedule)return this.syncRide()
    clearInterval(this.trainTimer)
    if(payload===this.config.journeyPage){
      this.requestTrains()
      this.trainTimer=setInterval(this.requestTrains,30000)
    }
  },`)
 .replace('if (notification === "UPDATE_BUS_SCHEDULE")',`if(notification==="SPOT_DATA"){
      this.spot=payload
      if(this.rider==="local"){paintCommute(this);this.updateDom(0)}
      return
    }
    if(notification==="NYC_TIMES"&&this.config.journey){
      this.arrivals=payload;paintCommute(this);this.updateDom(0);return
    }
    if (notification === "UPDATE_BUS_SCHEDULE")`)
 .replace("  getDom() {","  getDom() {\\n    if(this.config.journey)return transitBoard(this)".replace("\\n","\n")))
 patch("PublicTransit",s=>s.replace("    if (!payload.activeHours)",`    if(notification==="SPOT_REQUEST"){
      try{this.sendSocketNotification("SPOT_DATA",await require("./TransitFeed.cjs").spot())}
      catch{this.sendSocketNotification("SPOT_DATA",{stamp:0,result:{}})}
      return
    }
    if(notification==="NYC_TRAINS"){
      try{this.sendSocketNotification("NYC_TIMES",await require("./TransitFeed.cjs")())}
      catch{this.sendSocketNotification("NYC_TIMES",{error:true})}
      return
    }
    if (!payload.activeHours)`),"node_helper.js")
}
