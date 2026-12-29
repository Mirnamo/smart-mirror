const path=require("node:path")
const Feed=require(require.resolve("gtfs-realtime-bindings",{paths:["..","../.."].map(p=>path.resolve(__dirname,p,"MMM-MTA-SubwayAlerts"))})).transit_realtime.FeedMessage
const endpoint="https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs"
let cache,loading
async function fetchSubway(){
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error("Feed unavailable")
  const feed=Feed.decode(new Uint8Array(await response.arrayBuffer()))
  const stamp=Number(feed.header.timestamp)
  if(!stamp||Math.abs(Date.now()/1000-stamp)>180)throw Error("Feed out of date")
  const trips=[]
  for(const {tripUpdate:update} of feed.entity){
    if(!update||[3,7].includes(update.trip.scheduleRelationship))continue
    const line=update.trip.routeId
    if(!/^[67]X?$/.test(line))continue
    for(const stop of update.stopTimeUpdate){
      if(!stop.stopId||[1,2].includes(stop.scheduleRelationship))continue
      const time=Number(stop.departure?.time||stop.arrival?.time)
      if(time>=stamp-15&&time<stamp+5400)trips.push({line,time,stop:stop.stopId})
    }
  }
  return {stamp,trips:trips.sort((a,b)=>a.time-b.time)}
}
module.exports=async function subway(){
  if(cache&&Date.now()-cache.loaded<20000)return cache
  if(!loading)loading=Promise.all([fetchSubway().catch(()=>({})),buses().catch(()=>({}))]).then(([data,bus])=>cache={...data,bus,loaded:Date.now()}).finally(()=>loading=null)
  return loading
}

async function buses(){
  const cfg=require(path.join(require("node:os").homedir(),"connections.json"))
  const results={}
  await Promise.all(cfg.PublicTransit.journey.directions.flatMap(d=>d.legs).map(async ([line,,,,id])=>{
    if(!id||!/^\d+$/.test(id))return
    const key=line+"-"+id
    try{
      const url=new URL("https://bustime.mta.info/api/siri/stop-monitoring.json")
      url.search=new URLSearchParams({version:"2",MonitoringRef:id,key:cfg.BusTime.key})
      const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(8000)})
      if(!res.ok)throw Error()
      const service=(await res.json()).Siri.ServiceDelivery
      const delivery=service.StopMonitoringDelivery[0]
      const stamp=Date.parse(service.ResponseTimestamp)/1000
      if(delivery.ErrorCondition||!stamp||Math.abs(Date.now()/1000-stamp)>180)throw Error()
      const times=(delivery.MonitoredStopVisit||[]).map(v=>v.MonitoredVehicleJourney)
        .filter(j=>j.LineRef==="MTA NYCT_"+line)
        .map(j=>Date.parse(j.MonitoredCall.ExpectedDepartureTime||j.MonitoredCall.ExpectedArrivalTime)/1000)
        .filter(t=>t>=stamp-15).sort((a,b)=>a-b)
      results[key]={stamp,times}
    }catch{results[key]=null}
  }))
  return results
}

let spotPending,spotCache
async function spotFetch(stops,request=fetch){
 const routes={15:"A",26:"B",50:"K",56:"M"}
 const result={}
 await Promise.all(Object.entries(stops).map(async ([key,id])=>{
  try{
   if(!Number.isInteger(id))throw Error()
   const r=await request("https://dutchesscounty.etaspot.net/service.php?service=get_stop_etas&stopID="+id,{redirect:"error",signal:AbortSignal.timeout(8000)})
   const stamp=Date.parse(r.headers.get("date"))
   if(!r.ok||!stamp||Math.abs(Date.now()-stamp)>90000)throw Error()
   const stop=(await r.json()).get_stop_etas.find(s=>Number(s.id)===id)
   result[key]=stop.enRoute.filter(x=>Number(x.stopID)===id&&routes[x.routeID]&&Number(x.track)===3&&x.equipmentID&&Number.isFinite(x.minutes)&&x.minutes>=0)
    .map(x=>({line:routes[x.routeID],at:stamp+x.minutes*60000})).sort((a,b)=>a.at-b.at)
  }catch{result[key]=null}
 }))
 return {stamp:Date.now(),result}
}
module.exports.spotFetch=spotFetch
module.exports.spot=async()=>{
 if(spotCache&&Date.now()-spotCache.stamp<20000)return spotCache
 if(!spotPending){
  const stops=require(path.join(require("node:os").homedir(),"connections.json")).SpotStops
  spotPending=spotFetch(stops).then(data=>spotCache=data).finally(()=>spotPending=null)
 }
 return spotPending
}
