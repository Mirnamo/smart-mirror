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
  if(!loading)loading=fetchSubway().then(data=>cache={...data,loaded:Date.now()}).finally(()=>loading=null)
  return loading
}
