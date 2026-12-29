// Run inside the suite checkout directory after ConfigureModules.cjs.
const fs=require("fs"),path=require("path")
const base=require(path.resolve("../configured.js"))
const names=["Meteo","RAIN-MAP","KitchenTimer","MyPrayerTimes","NeedList","Chores","MyGCalendar","VideoPlayer","RemoteYoutube","PublicTransit","MyCommute","NotionCalendar","HomeConnect2"]
const cfg=n=>base.modules.find(x=>x.module===n).config
const {latitude:lat,longitude:lon}=cfg("MMM-OneCallWeather")
base.modules=base.modules.filter(x=>x.module!=="MMM-OneCallWeather")
const pages=cfg("MMM-pages")
pages.modules[1]=["MMM-Meteo"]
pages.modules.push(...names.slice(1).map(n=>["MMM-"+n]))
pages.fixed.push("MMM-Modulebar","MMM-Remote-Control","MMM-MotionDetector","MMM-Face-Recognition-SMAI")
const options={
 Meteo:{lat,lon,days:7,label:"New York City · Now"},
 "RAIN-MAP":{mapPositions:[{lat,lng:lon,zoom:7,loops:1}],markers:[{lat,lng:lon,color:"red"}],mapHeight:"53vh",mapWidth:"88vw",defaultZoomLevel:7},
 MyPrayerTimes:{mptLat:lat,mptLon:lon,mptMethod:2,showImsak:false,showMidnight:false},
 KitchenTimer:{timertext:["1m","5m","10m","20m"],timersecs:[60,300,600,1200],playButtonSound:false},
 Chores:{useAI:false,showCoinsOnMirror:false,showLevelOnMirror:false},
 NeedList:{maxWidth:"100%"},
 MyGCalendar:{backgroundColor:"#102124",calendars:[]},
 VideoPlayer:{playerWidth:520,playerHeight:300}
}
const privateFile="../connections.json"
const connections=fs.existsSync(privateFile)?JSON.parse(fs.readFileSync(privateFile)):{}
if(connections.PublicTransit?.journey)connections.PublicTransit.journeyPage=12
for(const n of names){
 const needs=["PublicTransit","MyCommute","NotionCalendar","HomeConnect2"].includes(n)
 base.modules.push({module:"MMM-"+n,position:n==="NotionCalendar"?undefined:"top_center",disabled:needs&&!connections[n],config:n==="NotionCalendar"?{}:{...options[n],...connections[n]}})
}
if(connections.NotionCalendar){
 const {token,dataSourceId}=connections.NotionCalendar
 if(!token||!dataSourceId)throw Error("Missing Notion token or dataSourceId")
 pages.modules[14].push("notionAgenda")
 base.modules.push({module:"calendar",classes:"notionAgenda",position:"top_center",header:"Notion",config:{
  broadcastEvents:false,calendars:[{url:"http://localhost:8080/MMM-NotionCalendar.ics"}]
 }})
}
base.modules.push({module:"MMM-Remote-Control",config:{secureEndpoints:true,showModuleApiMenu:false}},
 {module:"MMM-Modulebar",position:"fullscreen_above",config:{buttons:{},showBorder:false}},
 {module:"MMM-MotionDetector",config:{controlDisplay:false,captureIntervalTime:800}},
 {module:"MMM-Face-Recognition-SMAI"})
fs.writeFileSync("../suite-config.js","let config="+JSON.stringify(base,null,2)+";\nif(typeof module!=='undefined')module.exports=config;\n")
function patch(name,fn,file="MMM-"+name+".js"){
 const p="MMM-"+name+"/"+file
 const src=require("child_process").execFileSync("git",["show","HEAD:"+p.split("/")[1]],{cwd:"MMM-"+name,encoding:"utf8",maxBuffer:5000000})
 fs.writeFileSync(p,fn(src))
}
patch("Meteo",s=>{
 const en={"Ciel dégagé":"Clear","Plutôt dégagé":"Mostly clear","Nuageux":"Partly cloudy","Couvert":"Overcast","Brouillard":"Fog","Bruine":"Drizzle","Forte pluie":"Heavy rain","Pluie":"Rain","Neige":"Snow","Averses":"Showers","Orage":"Thunderstorms","ressenti":"feels like","· vent":"· wind","prochains jours":"day forecast","fr-FR":"en-US","Météo…":"Loading forecast…"}
 for(const [k,v] of Object.entries(en))s=s.replaceAll(k,v)
 return s.replace("temperature_2m,apparent","temperature_2m,relative_humidity_2m,apparent").replace("daily: 'weather_code","hourly:'temperature_2m',timeformat:'unixtime',daily: 'weather_code").replace("this.weather = weather;",`
      const c=weather.current
      this.sendNotification("MIRROR_FORECAST",{current:{temp:c.temperature_2m,feels_like:c.apparent_temperature,humidity:c.relative_humidity_2m},hours:weather.hourly.time.map((dt,i)=>({dt,temp:weather.hourly.temperature_2m[i]})).filter(h=>h.dt>=c.time).slice(0,6)})
      weather.daily.time=weather.daily.time.map(t=>new Date((t+weather.utc_offset_seconds)*1000).toISOString().slice(0,10))
      this.weather = weather;`).replace("Log.error('[MMM-Meteo]", "this.sendNotification('MIRROR_WEATHER_ERROR');Log.error('[MMM-Meteo]")
})
patch("Modulebar",s=>s.replace("var hidden = true;",`if(data.mirrorPage!==undefined){
 const b=document.createElement("button");b.type="button";b.textContent=data.title;b.dataset.page=data.mirrorPage
 b.onclick=()=>self.sendNotification("MIRROR_BAR",data.mirrorPage)
 return b
}
var hidden = true;`))
patch("NeedList",s=>s.replace("app.listen(port, ()","app.listen(port, '127.0.0.1', ()"),"node_helper.js")
patch("NotionCalendar",s=>s.replace("} = req.query;",'} = require(require("path").join(require("os").homedir(),"connections.json")).NotionCalendar;'),"node_helper.js")
require("./InstallTransit.cjs")(patch)
patch("Chores",s=>s.replace("shouldShowTask(task) {","shouldShowTask(task) {\n    if (!task.date) return !task.done;"))
patch("Chores",s=>s.replaceAll("0.0.0.0","127.0.0.1"),"node_helper.js")
patch("MyPrayerTimes",s=>s.replace(' + new Date() + ', ' + new Date().toLocaleDateString("en-GB").replaceAll("/","-") + '))
patch("VideoPlayer",s=>s.replace('self.sendSocketNotification("INITIATE");','').replace('videoElement.controls = false;',`videoElement.controls=true
 const pick=document.createElement("input");pick.type="file";pick.accept="video/*"
 pick.onchange=()=>{if(!pick.files.length)return;URL.revokeObjectURL(videoElement.src);videoElement.src=URL.createObjectURL(pick.files[0])}
 wrapper.append(pick)`).replace("videoElement.autoplay = true","videoElement.autoplay = false"))
patch("VideoPlayer",()=> 'module.exports=require("node_helper").create({start(){}})',"node_helper.js")
patch("RemoteYoutube",s=>s.replace('wrapper.id = "youtube-player"','const host=document.createElement("div");host.id="youtube-player";this.config.hideDelay=0').replace('controls: this.config.showControl','controls: 1').replace('Log.error(`[${this.name}] Cannot start without at least one playlist.`)','').replace('return wrapper',`const input=document.createElement("input");input.placeholder="YouTube playlist ID or link"
 const btn=document.createElement("button");btn.textContent="Load playlist"
 btn.onclick=()=>{let id=input.value.trim();try{id=new URL(id).searchParams.get("list")}catch{}
 if(!id||!/^[a-zA-Z0-9_-]{10,100}$/.test(id)){input.setCustomValidity("Enter a playlist ID");input.reportValidity();return}
 input.setCustomValidity("");this.config.playlists=[{playlistId:id}];this.config.showControl=true
 if(this.playerIsReady)this.player.cuePlaylist({listType:"playlist",list:id})
 else if(window.YT?.Player)this.onYouTubeIframeAPIReady()
 else this.loadYouTubeIframeAPI()}
 wrapper.append(input,btn,host);return wrapper`))
patch("MotionDetector",s=>s.replace("start: function () {",`start:function(){this.active=false},
 notificationReceived:function(n,on){
 if(n!=="MIRROR_MOTION"||this.active===on)return
 this.active=on
 if(on)this.startMirrorCamera();else DiffCamEngine.stop()
 },
 startMirrorCamera:function(){`).replace("DiffCamEngine.start();","if(this.active)DiffCamEngine.start();else DiffCamEngine.stop();").replace("this.error = error;","this.active=false;this.sendNotification('MOTION_FAILED');this.error = error;"))
patch("Face-Recognition-SMAI",s=>s.slice(0,s.indexOf("start: function"))+`start:function(){
 window.smaiDescribe=async frame=>{
 const img=await new Promise(resolve=>frame.toBlob(resolve,"image/jpeg",.9))
 const r=await fetch("/smai/frame",{method:"POST",headers:{"X-Mirror":"SMAI"},body:img,signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error("SMAI unavailable")
 return r.json()
 }
}
})`)
fs.copyFileSync(path.join(__dirname,"SmaiHelper.cjs"),"MMM-Face-Recognition-SMAI/node_helper.js")
