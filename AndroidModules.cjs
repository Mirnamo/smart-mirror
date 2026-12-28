// Stage Android-compatible copies, keeping upstream checkouts intact.
const fs=require("fs"),path=require("path")
const stage="android-extras/"
for (const name of ["MMM-Gestures","MMM-WhisperGPT","MMM-Ambience"]){
 const dest=stage+name+"/"
 fs.mkdirSync(dest,{recursive:true})
 for(const f of fs.readdirSync(name)){
  if(![name+".js",name+".css","LICENSE","LICENSE.txt","translations"].includes(f)&&
     !(name==="MMM-Ambience"&&/^(backgrounds-draw|border-chooser|lake-draw|layer-clock|overlays-draw|seasons-draw|visitors-draw)\.js$/.test(f)))continue
  fs.cpSync(name+"/"+f,dest+f,{recursive:true})
 }
 const entry=dest+name+".js"
 let s=fs.readFileSync(entry,"utf8")
 if(name==="MMM-Ambience"){
  // The identical global drawing libraries already load from SeasonalBorders.
  s=s.replace('"borders-calendar.js", "border-chooser.js", "borders-draw.js",','"border-chooser.js",')
 }
 if(name==="MMM-Gestures"){
  s=s.replace("this.sendSocketNotification('INIT');","")
   .replace(/if\s*\(notification == 'ALL_MODULES_STARTED'\)[\s\S]*?\n\s*},\s*\/\/ Override socket/, "if(notification==='MIRROR_SWIPE')this.socketNotificationReceived('TOUCH',payload);\n  },\n  // Override socket")
   .replace("withClass('newsfeed')","withClass('MMM-anotherNewsFeed')")
   .replace('this.sendNotification(notification);','if(senderIsNews) this.sendNotification(notification);')
   .replace("this.sendNotification('GESTURE', {gesture:payload});","const senderIsNews=payload.news;payload=payload.direction;if(!senderIsNews){this.sendNotification('GESTURE',{gesture:payload});return;}")
 }
 if(name==="MMM-WhisperGPT"){
  s=s.slice(0,s.indexOf("    const defaultConfig"))+
    "    this.voice=window.installJarvis(this);\n  },\n  notificationReceived(event,payload){if(event==='JARVIS_ACTION')this.voice(payload)},\n"+
    s.slice(s.indexOf("  getDom:"))
  s=s.replace("return [];","return [this.file('Jarvis.js')];")
  fs.copyFileSync(path.join(__dirname,"Jarvis.js"),dest+"Jarvis.js")
  fs.copyFileSync(path.join(__dirname,"JarvisHelper.cjs"),dest+"node_helper.js")
  fs.copyFileSync("jarvis-local/node_modules/vosk-browser/dist/vosk.js",dest+"vosk.js")
  fs.copyFileSync("jarvis-local/voice.tar.gz",dest+"voice.tar.gz")
 }
 if(name==="MMM-Gestures"&&!s.includes("MIRROR_SWIPE"))throw Error("Gesture integration missing")
 fs.writeFileSync(entry,s)
}
