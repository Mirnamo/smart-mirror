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
