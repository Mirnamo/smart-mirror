function transitBoard(mod){
 const board=document.createElement("div")
 board.className="trainBoard"
 const add=(parent,tag,text,cls="")=>{
   const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
 }
 const now=Date.now()/1000,data=mod.arrivals
 const live=data?.stamp&&Math.abs(now-data.stamp)<180
 const clock=seconds=>new Date(seconds*1000).toLocaleTimeString("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"})
 add(board,"style",`
 .trainBoard{max-width:820px;margin:auto;color:#f4f7ff;font:clamp(17px,2.7vw,22px)/1.4 system-ui;text-align:left}
 .trainBoard h2{font:500 1.5em/1.3 system-ui;margin:0 0 8px;text-transform:none}
 .trainBoard small{display:block;color:#a7bdd1;font:400 .84em/1.5 system-ui}
 .trainBoard section{background:linear-gradient(125deg,#17212d,#0b1016);border:1px solid #ffffff26;border-radius:22px;padding:12px 18px;margin:10px 0}
 .trainBoard h3{font:600 1.1em/1.4 system-ui;margin:0;color:#bce1ff;text-transform:none}
 .trainBoard .leg{display:flex;align-items:center;gap:14px;padding:5px 0;border-bottom:1px solid #ffffff1c}
 .trainBoard .leg:last-child{border:0;padding-bottom:0}
 .trainBoard .line{border-radius:50%;display:grid;place-items:center;min-width:2em;height:2em;color:white;background:#9837ae}
 .trainBoard .line6{background:#087a51}
 .trainBoard .bus{background:#185698;border-radius:10px;padding:0 6px;font-size:.86em}
 .trainBoard .times{margin-top:4px;color:#f2d296;font-variant-numeric:tabular-nums;font-size:.93em}
 .trainBoard a{color:#bce1ff;text-decoration:underline;display:block;padding:12px 0;pointer-events:auto}
 `)
 if(mod.config.localSchedule&&mod.rider!=="metro"){
   if(mod.rider!=="local")return board
   const s=mod.config.localSchedule
   add(board,"h2",s.title)
   const eta=spotView(mod)
   const panel=add(board,"section","")
   add(panel,"h3","SPOT · Live stop estimates"+(mod.spot?.stamp?" · "+clock(mod.spot.stamp/1000):""))
   for(const [id,label] of [["north",s.out.split(" / ")[0]],["south",s.out.split(" North")[0]+" South"],["hub","Hub · all directions"],["work",s.work],["back",s.back]]){
     const row=add(panel,"div","","leg")
     row.style.justifyContent="space-between"
     add(row,"small",label)
     add(row,"small",eta(id,2),"times")
   }
   add(panel,"small","Times at each stop are independent. Check the scheduled connections below.")
   add(board,"small","Dutchess County · Scheduled times · 5 min minimum at "+s.hub)
   localTrips(s).forEach((rows,i)=>{
     const section=add(board,"section","")
     add(section,"h3",i?"Home from "+s.back:"Work from "+s.out)
     if(!rows.length)add(section,"small","No scheduled connection found in the next 10 days")
     for(const [day,a,b,c] of rows){
       const row=add(section,"div","","leg"),info=add(row,"div","")
       const pair=r=>rideTime(r[2])+" / "+rideTime(r[4])
       add(info,"div",day+" · "+a[1]+" "+(i?rideTime(a[2]):pair(a))+" → Hub "+rideTime(a[3]))
       add(info,"small",b[1]+" "+rideTime(b[2])+" → "+(i?s.connector+" "+rideTime(b[3]):s.work+" "+rideTime(b[3])))
       if(c)add(info,"small","M loop → "+s.out+" "+pair(c))
     }
   })
   add(board,"small","Stop times only. Allow extra time to walk to campus. Confirm holiday service with Dutchess County.")
   return board
 }
 add(board,"h2",mod.config.journey.title)
 add(board,"small",live?"MTA · Subway feed · Updated "+clock(data.stamp):data?"Live train times unavailable · Retrying":"Checking MTA departures…")
 for(const trip of mod.config.journey.directions){
   const section=add(board,"section","")
   add(section,"h3",trip.title)
   for(const [line,stop,place,direction,id] of trip.legs){
     const row=add(section,"div","","leg")
     add(row,"b",line,"line "+(stop?"line"+line:"bus"))
     const info=add(row,"div","")
     add(info,"div",place)
     add(info,"small",direction)
     if(id){
       const bus=data?.bus?.[line+"-"+id]
       const fresh=bus&&Math.abs(now-bus.stamp)<180
       const times=fresh?bus.times.filter(t=>t>now-10).slice(0,3).map(t=>{
         const mins=Math.floor((t-now)/60)
         return mins<1?"Due":mins+" min"
       }):[]
       add(info,"div",times.join(" · ")||(fresh?"No predictions yet":data?"Bus times unavailable":"Checking…"),"times")
     }else if(stop&&live){
       const trains=data.trips.filter(t=>t.stop===stop&&t.line[0]===line&&t.time>now-10).slice(0,3)
       add(info,"div",trains.map(t=>{
         const mins=Math.floor((t.time-now)/60)
         return (mins<1?"Due":mins+" min")+(t.line.endsWith("X")?" express":"")
       }).join("   ·   ")||"No predictions yet","times")
     }
   }
 }
 add(board,"small","Times are from now at each stop. Allow time to transfer.")
 const links=add(board,"div","");links.style.cssText="display:flex;gap:24px"
 for(const line of new Set(mod.config.journey.directions.flatMap(d=>d.legs.filter(l=>!l[1]).map(l=>l[0])))){
 const link=add(links,"a",line+" arrivals ↗")
 link.href="https://bustime.mta.info/?search="+encodeURIComponent(line);link.target="_blank";link.rel="noopener noreferrer"
 }
 return board
}

function localTrips(s,date=new Date()){
 const ny=new Date(date.toLocaleString("en-US",{timeZone:"America/New_York"}))
 const min=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
 const result=[[],[]]
 for(let day=0;day<10&&result.some(a=>a.length<3);day++){
  const d=new Date(ny);d.setDate(d.getDate()+day)
  const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("")
  const label=day===0?"Today":day===1?"Tomorrow":d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})
  const [m,out,back,loop]=s.legs.map(rows=>rows.filter(([id])=>{
   const c=s.cal[id]
   return s.ex[id+":"+key]??(c&&key>=c[0]&&key<=c[1]&&c[2][d.getDay()]==="1")
  }))
  const now=day?0:ny.getHours()*60+ny.getMinutes()
  for(const a of m){
   if(min(a[2])<now)continue
   const b=out.filter(r=>min(r[2])>=min(a[3])+5).sort((x,y)=>min(x[3])-min(y[3]))[0]
   if(b)result[0].push([label,a,b])
  }
  for(const b of loop){
   const a=back.filter(r=>min(r[2])>=now&&min(r[3])+5<=min(b[2])).at(-1)
   const c=m.find(r=>r[2]>=b[3])
   if(a&&c)result[1].push([label,a,b,c])
  }
 }
 return result.map(a=>a.slice(0,3))
}
function rideTime(t){return (Number(t.slice(0,2))%12||12)+t.slice(2)+(Number(t.slice(0,2))<12?" am":" pm")}
function paintCommute(mod){
 const card=document.querySelector("#mirrorWelcome .rideHome")
 if(!card)return
 const {journey,localSchedule:s}=mod.config
 if(mod.rider==="local"){
  const eta=spotView(mod)
  card.textContent=s.title+" · SPOT ›"
  card.append("\nNorth · "+eta("north",1)+"\nTo hub · "+eta("back",2))
  localTrips(s).forEach((rows,i)=>{
   const next=rows[0]
   card.append("\n"+(i?"Home":"Work")+" schedule · "+(next?next[0]+" "+next[1][1]+" "+rideTime(next[1][2]):"No connection"))
  })
 }else if(mod.rider==="metro"){
  card.textContent=journey.title+" · Live departures ›"
  const d=mod.arrivals,now=Date.now()/1000
  journey.directions.forEach((trip,i)=>{
   const parts=trip.legs.map(([line,stop,,,id])=>{
    const source=id?d?.bus?.[line+"-"+id]:d
    const time=Math.abs(now-source?.stamp)<180&&(id?source.times:source.trips.filter(t=>t.stop===stop&&t.line[0]===line).map(t=>t.time)).find(t=>t>=now-10)
    return line+" "+(time?time-now<60?"Due":Math.floor((time-now)/60)+"m":"—")
   })
   card.append("\n"+(i?"Home":"Work")+"   "+parts.join("  ·  "))
  })
 }else card.textContent=""
}

function spotView(mod){
 const data=mod.spot,now=Date.now()
 const results=data&&Math.abs(now-data.stamp)<90000?data.result:{}
 return (key,count=3)=>{
  const rows=results[key]
  if(!rows)return data?"Unavailable":"Checking…"
  return rows.filter(x=>x.at>now-60000).slice(0,count).map(x=>{
   const m=Math.round((x.at-now)/60000)
   return x.line+" "+(m<1?"Due":m+" min")
  }).join(" · ")||"No live estimate"
 }
}
