// Run from the add-ons directory with original.js copied from the local mirror.
const fs=require("fs"),path=require("path")
const config=require(path.resolve("original.js"))
const old=config.modules.find(m=>m.module==="weather")
const {lat,lon}=old.config
config.modules=config.modules.filter(m=>m.module!=="weather")
const news=config.modules.find(m=>m.module==="newsfeed")
news.module="MMM-anotherNewsFeed"
news.config={...news.config,showImage:false,animationSpeed:450}
config.modules.push(
 {module:"MMM-pages",config:{modules:[["clock","calendar","compliments",news.module],["MMM-OneCallWeather"],["MMM-MTA-SubwayAlerts"],["MMM-MTA-BusAlerts"]],fixed:["MirrorLab","MMM-SeasonalBorders","MMM-Ambience","MMM-Gestures","MMM-WhisperGPT","alert","updatenotification","MMM-pages"],animationTime:150}},
 {module:"MMM-SeasonalBorders",position:"fullscreen_above",config:{lat,lon,holidays:["usa"],brightness:.52,renderScale:.5,maxFps:10}},
 {module:"MMM-Ambience",position:"fullscreen_below",config:{lat,lon,layers:["background","overlay"],quality:"light",snowflakes:48,maxFps:10,backgroundBrightness:0.65,renderScale:0.5}},
 {module:"MMM-Ambience",position:"fullscreen_above"},
 {module:"MMM-Gestures"},
 {module:"MMM-WhisperGPT",config:{picovoiceWord:"JARVIS"}},
 {module:"MMM-OneCallWeather",position:"top_center",header:"New York City · Open-Meteo",config:{latitude:lat,longitude:lon,units:"metric",windUnits:"kmph",maxDailiesToShow:7,fade:false,scale:true,layout:"vertical",showRainAmount:true}},
 {module:"MMM-MTA-SubwayAlerts",position:"top_center",config:{maxAlerts:20,fade:false,animationSpeed:200}},
 {module:"MMM-MTA-BusAlerts",position:"top_center",config:{maxAlerts:20,animationSpeed:200}}
)
fs.writeFileSync("configured.js","let config = "+JSON.stringify(config,null,2)+";\nif(typeof module!=='undefined')module.exports=config;\n")
const dir="MMM-OneCallWeather/"
fs.copyFileSync(path.join(__dirname,"OpenMeteo.cjs"),dir+"OpenMeteo.cjs")
function edit(file,from,to){
 const s=fs.readFileSync(dir+file,"utf8")
 if(s.includes(to))return
 if(!s.includes(from))throw Error("Unexpected module version: "+file)
 fs.writeFileSync(dir+file,s.replace(from,to))
}
edit("node_helper.js",'const self = this;',`if (!config.apikey) {
        require("./OpenMeteo.cjs")(config).then(data=>this.sendSocketNotification("OPENWEATHER_ONECALL_DATA",data))
          .catch(err=>{Log.error("[Mirror weather] "+err.message);this.sendSocketNotification("MIRROR_WEATHER_ERROR",{})});
        return;
      }
      const self = this;`)
edit("MMM-OneCallWeather.js","data = payload;",`data = payload;
      this.sendNotification("MIRROR_FORECAST", {current:payload.current,hours:payload.hourly.slice(0,6)});`)
edit("MMM-OneCallWeather.js","// Log.debug(\"got some data back\");",'if(notification==="MIRROR_WEATHER_ERROR"){this.scheduleUpdate(120000);this.sendNotification("MIRROR_WEATHER_ERROR");}')
