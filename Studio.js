/* Per-profile studio for MirrorLab. All user strings are inserted as text. */
window.mirrorStudio = function(root,settings,current,glass) {
  const make=(tag,parent,text,cls)=>{
    const e=document.createElement(tag)
    if(cls)e.className=cls
    if(text!==undefined)e.textContent=text
    parent.append(e)
    return e
  }
  const button=(p,text,fn)=>{const b=make("button",p,text);b.onclick=fn;return b}
  const row=p=>make("div",p,undefined,"stRow")
  const input=(p,label,type="text",value="")=>{
    const l=make("label",p,label),i=make("input",l)
    i.type=type;i.value=value;i.maxLength=120
    return i
  }
  const choice=(p,label,values)=>{
    const select=make("select",make("label",p,label))
    for(const v of values)select.add(new Option(v,v))
    return select
  }
  const key=n=>"MirrorLab.personal.1."+n
  const date=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")
  const period=()=>{const h=new Date().getHours();return h>=6&&h<18?"Morning":"Night"}
  const migrate=slots=>Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,v.map(x=>x==="Skincare"?"Public transportation":x)]))
  const layouts={
    Morning:["Clock","Weather","Calendar","Reminders","Public transportation","Fitness","News","Compliment"],
    Night:["Clock","Reminders","Public transportation","Calendar","Weather","Fitness","Compliment","News"]
  }
  const themes={
    Minimalist:["#e6ebee","#182128","sans-serif"],
    Elegant:["#f4d798","#184040","serif"],
    Colorful:["#ffbecd","#602b67","sans-serif"],
    Futuristic:["#76fff6","#103e70","monospace"]
  }
  const nav=root.querySelector("nav")
  const strip=document.createElement("div")
  strip.className="nowPlaying"
  strip.hidden=true
  root.insertBefore(strip,nav)
  const info=button(strip,"",()=>open("Apple Music"))
  function coverImage(parent,large=false){
    const img=make("img",parent)
    img.hidden=true
    img.style.cssText=large?"width:min(42vw,240px);aspect-ratio:1;object-fit:cover;border-radius:16px;display:block;margin:18px auto":"float:left;width:64px;height:64px;object-fit:cover;border-radius:10px;margin-right:12px"
    img.onerror=()=>{img.hidden=true}
    return s=>{
      if(!s.art){img.hidden=true;img.removeAttribute("src");return}
      img.alt=(s.album||s.title||"Album")+" cover"
      if(img.getAttribute("src")!==s.art)img.src=s.art
      img.hidden=false
    }
  }
  const dashboardCover=coverImage(info)
  const badge=make("small",info,"APPLE MUSIC")
  const song=make("strong",info)
  const artist=make("span",info)
  const prev=button(strip,"⏮",()=>syncPlayer("previous"))
  const play=button(strip,"▶",()=>syncPlayer(play.dataset.action))
  const nextTrack=button(strip,"⏭",()=>syncPlayer("next"))
  function volumeControls(parent,send){
    const group=make("div",parent,undefined,"musicVolume")
    const down=button(group,"−",()=>send("quieter"))
    const level=make("span",group,"Vol")
    const up=button(group,"+",()=>send("louder"))
    down.setAttribute("aria-label","Lower media volume")
    up.setAttribute("aria-label","Raise media volume")
    return s=>{
      group.hidden=!s.maxVolume
      level.textContent=Math.round(100*s.volume/s.maxVolume)+"%"
      down.disabled=s.volume===0
      up.disabled=s.volume===s.maxVolume
    }
  }
  const showVolume=volumeControls(strip,a=>syncPlayer(a))
  prev.setAttribute("aria-label","Previous track")
  nextTrack.setAttribute("aria-label","Next track")
  let pendingPlayer=false,disposed=false,queuedAction=null,confirmation=null
  const welcome=root.querySelector(".cover")
  async function syncPlayer(action="status"){
    if(disposed||document.hidden||current()==="Guest"||!welcome.hidden||!tools.hidden)return
    if(pendingPlayer){
      if(action!=="status")queuedAction=action
      return
    }
    if(action==="louder"||action==="quieter")confirmation=null
    else if(action!=="status"){
      confirmation={action,title:song.textContent,until:Date.now()+3500}
      badge.textContent="APPLE MUSIC · SENDING…"
    }
    pendingPlayer=true
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),2500)
    try{
      const resp=await fetch("http://127.0.0.1:18765/"+action,{method:"POST",headers:{"X-Mirror":"music"},signal:abort.signal})
      const s=await resp.json()
      if(disposed||current()==="Guest"||!welcome.hidden)return
      showVolume(s)
      dashboardCover(s)
      badge.textContent="APPLE MUSIC  ·  "+(s.demo?"TEST":s.playing?"NOW PLAYING":s.message?"IDLE":"PAUSED")
      if(confirmation){
        const c=confirmation
        const changed=c.action==="play"?s.playing:c.action==="pause"?!s.playing:s.title!==c.title
        if(changed||s.message)confirmation=null
        else badge.textContent=Date.now()<c.until?"APPLE MUSIC · WAITING…":"No change · Check Apple Music"
      }
      song.textContent=s.title||"Open Apple Music"
      artist.textContent=s.message||[s.artist,s.album].filter(Boolean).join(" · ")
      play.textContent=s.playing?"Ⅱ":"▶"
      play.dataset.action=s.playing?"pause":"play"
      play.setAttribute("aria-label",s.playing?"Pause":"Play")
      for(const b of [prev,play,nextTrack])b.hidden=!!s.message
      strip.hidden=false
    }catch{
      dashboardCover({})
      badge.textContent="PLAYER OFFLINE"
      song.textContent="Check Mirror Music"
      artist.textContent="Tap for setup"
      for(const b of [prev,play,nextTrack])b.hidden=true
      strip.hidden=current()==="Guest"||!welcome.hidden
    }
    finally{clearTimeout(timer);pendingPlayer=false}
    if(queuedAction){
      const queued=queuedAction
      queuedAction=null
      syncPlayer(queued)
    }else if(action!=="status")setTimeout(()=>syncPlayer(),400)
  }
  const watcher=new MutationObserver(()=>{strip.hidden=true;syncPlayer();tick()})
  watcher.observe(welcome,{attributes:true,attributeFilter:["hidden"]})
  const playerTimer=setInterval(()=>syncPlayer(),3000)
  const board=document.createElement("div")
  board.className="stBoard"
  root.insertBefore(board,nav)
  root.insertBefore(strip,nav)
  const deck=make("div",board,undefined,"stGrid")
  const dock=make("div",root,undefined,"musicDock")
  nav.before(dock)
  dock.append(strip,nav)
  const classicNews=button(dock,"",()=>open("News"))
  classicNews.className="newsWidget classicNews"
  classicNews.hidden=true
  const dockSize=new ResizeObserver(()=>{
    root.style.setProperty("--dock-height",dock.offsetHeight+"px")
  })
  dockSize.observe(dock)
  const tools=make("div",root,undefined,"stTools")
  tools.hidden=true
  const skin=make("style",root)
  make("style",root,`
    .module.MMM-Modulebar,body.atWelcome .suiteMenu,body.atWelcome .manageList {display:none!important}
    #mirrorWelcome .suiteMenu {position:absolute;top:95px;left:50%;transform:translateX(-50%);width:min(88vw,366px);box-sizing:border-box;max-height:68vh;overflow:auto;pointer-events:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;background:linear-gradient(140deg,#20252eea,#090c10f5);backdrop-filter:blur(20px);padding:16px;border:1px solid #ffffff35;border-radius:28px;box-shadow:inset 0 1px #fff2,0 12px 42px #000a;z-index:3}
    #mirrorWelcome .suiteMenu[hidden],#mirrorWelcome .suiteMenu button[hidden]{display:none!important}
    #mirrorWelcome .manageList {color:var(--tone,#beece5);font:18px/48px sans-serif;text-align:center}
    #mirrorWelcome .manageList {position:absolute;top:92px;left:10%;width:80%;pointer-events:auto}
    body[data-mirror-page="9"] .region.top.center {top:150px!important}
    .region.top.center .MMM-Meteo .MET {width:100%;max-width:820px;margin:auto;text-align:center;gap:22px;font-size:clamp(18px,3vw,26px)}
    .MMM-Meteo .MET_now {justify-content:center;margin:12px auto}
    .MMM-Meteo .MET_label {justify-content:center;color:#a9e7de;opacity:1}
    .MMM-Meteo .MET_label::after {display:none}
    .MMM-Meteo .MET_day {grid-template-columns:14% 12% 10% 1fr 10%;gap:2%;min-height:clamp(42px,6vh,72px);border-bottom:1px solid #213335;padding:0 3%}
    .MMM-Meteo .MET_dayName,.MMM-Meteo .MET_min {opacity:.85}
    .MMM-Meteo .MET_max {text-align:right}
    .MMM-Meteo .MET_days,.MMM-MyPrayerTimes table {background:linear-gradient(135deg,#0c2022,#091115);border:1px solid #273f42;border-radius:22px;padding:18px 3%;box-sizing:border-box}
    .MMM-MyPrayerTimes .wrapper {max-width:none!important;width:100%}
    .MMM-MyPrayerTimes .module-content::before {content:"Prayer times";display:block;text-align:center;font:300 clamp(28px,5vw,42px)/1.5 system-ui;margin:3vh auto;color:#d4f7ef}
    .MMM-MyPrayerTimes .module-content table {margin:auto;width:100%!important;max-width:820px;table-layout:fixed;border-spacing:0;border-collapse:separate}
    .MMM-MyPrayerTimes .module-content table td {width:33.33%!important;font:400 clamp(16px,3.4vw,28px)/1.4 system-ui;color:#d9e9e9;text-align:left;padding:clamp(12px,2.4vh,30px) 1%;border-bottom:1px solid #243739}
    .MMM-MyPrayerTimes .module-content table tr:last-child td {border:0}
    .MMM-MyPrayerTimes .module-content table td:nth-child(2) {text-align:center;color:#a9f1dc;font-weight:600;font-variant-numeric:tabular-nums}
    .MMM-MyPrayerTimes .module-content table td:last-child {text-align:right;direction:rtl}
    #mirrorWelcome .phoneCard:not([hidden]) {position:absolute;inset:105px 5% auto;max-height:calc(100vh - 140px);overflow:auto;display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:18px;padding:16px;background:#0c1b20;border:1px solid #30474c;border-radius:22px;text-align:left;pointer-events:auto;font:18px/1.4 system-ui}
    #mirrorWelcome .phoneCard img {width:min(29vw,200px);border-radius:10px;image-rendering:pixelated}
    #mirrorWelcome .phoneCard div {flex:1;min-width:120px}
    #mirrorWelcome .phoneCard strong {font-size:clamp(18px,3.5vw,28px);color:#c4f5ee}
    #mirrorWelcome .phoneCard p {margin:8px 0;font-size:clamp(14px,2.5vw,18px);color:#cfdfdf}
    #mirrorWelcome .phoneCard :is(video,iframe) {border:0;width:100%;height:52vh;background:black}
    body:is([data-mirror-page="7"],[data-mirror-page="8"]) .region.top.center {top:calc(132px + var(--pair-height,240px))!important}
    body:is([data-mirror-page="10"],[data-mirror-page="11"]) .region.top.center {display:none!important}
    .MMM-MyGCalendar :is(.gcal-month-title,.gcal-day-number,.gcal-day-month-tag) {color:#edfafa!important}
    .MMM-MyGCalendar .gcal-today {background:#24515b!important}
    .MMM-MyGCalendar .gcal-today .gcal-day-number {background:#1569bd!important}
    :is(.MMM-NeedList,.MMM-Chores) .module-content * {color:#e0edec!important;opacity:1!important}
    :is(.MMM-RemoteYoutube,.MMM-VideoPlayer) :is(input,button,input::file-selector-button) {box-sizing:border-box;max-width:100%;font:18px sans-serif;color:white;background:#142529;border:1px solid #547575;border-radius:12px;min-height:48px;padding:10px;margin:6px 0}
    .region.top.center .MMM-Chores {padding:0;box-sizing:border-box}
    .MMM-Chores .module-content ul.normal:has(input[type=checkbox]) {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:0;margin:0;width:100%}
    .MMM-Chores .module-content ul.normal li:has(input[type=checkbox]) {display:flex;align-items:center;gap:14px;min-height:72px;min-width:0;padding:15px 18px;margin:0;box-sizing:border-box;border:1px solid #294447;background:linear-gradient(120deg,#102529,#0a171a);border-radius:16px;font:500 clamp(18px,3vw,26px)/1.4 system-ui;text-align:left;overflow-wrap:anywhere}
    .MMM-Chores li input[type=checkbox] {flex:none;width:24px;height:24px;transform:none;margin:0!important;accent-color:#9bd7ca;cursor:pointer;color-scheme:dark}
    @media(max-width:490px){.MMM-Chores .module-content ul.normal:has(input[type=checkbox]) {grid-template-columns:1fr}}
    #mirrorWelcome .phoneCard a {color:#aff1e0;display:block;padding:9px 0}
    body[data-mirror-page="11"] #mirrorWelcome .phoneCard:not([hidden]) {
      background:#000;border:0;border-radius:0;padding:0;box-sizing:border-box;gap:14px;
    }
    body[data-mirror-page="11"] #mirrorWelcome .phoneCard strong {color:#fff}
    body[data-mirror-page="11"] #mirrorWelcome .phoneCard :is(p,a) {color:#b9b9be}
    body[data-mirror-page="11"] #mirrorWelcome .phoneCard button {
      color:#eee;background:#151515;border:1px solid #414141;box-shadow:none;min-height:44px;
    }
    body[data-mirror-page="11"] #mirrorWelcome .phoneCard:has(iframe[title]) {
      left:0;right:0;gap:8px;max-height:calc(100vh - 110px);flex-direction:column;flex-wrap:nowrap;
    }
    #mirrorWelcome .phoneCard iframe[title] {
      order:-1;flex:none;aspect-ratio:16/9;height:auto;max-height:calc(100vh - 185px);
    }
    #mirrorWelcome .phoneCard:has(iframe[title]) div {
      display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
      width:90%;font-size:clamp(14px,2.4vw,17px);padding:4px 0 12px;
    }
    #mirrorWelcome .phoneCard:has(iframe[title]) :is(strong,p) {display:none}
    #mirrorWelcome .phoneCard:has(iframe[title]) a {order:-1;text-decoration:none}
    .MMM-NeedList .mmm-needlist-wrapper {width:100%!important;max-width:none!important}
    .MMM-NeedList .mmm-needlist-header {display:none}
    .MMM-NeedList ul.mmm-needlist-items {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:0;margin:0;list-style:none}
    .MMM-NeedList li.mmm-needlist-item {display:flex;align-items:center;gap:14px;padding:15px 18px;min-height:66px;box-sizing:border-box;border-radius:16px;background:linear-gradient(120deg,#102529,#0a171a);border:1px solid #294447}
    .MMM-NeedList li.mmm-needlist-item::before {content:"";flex:none;width:18px;height:18px;border:2px solid #9bd7ca;border-radius:6px}
    .MMM-NeedList .mmm-needlist-item .needlist-text {font:500 clamp(18px,3vw,26px)/1.4 system-ui;overflow-wrap:anywhere;text-shadow:none;text-align:left}
    @media(max-width:490px){.MMM-NeedList ul.mmm-needlist-items {grid-template-columns:1fr}}
    .MMM-VideoPlayer video {display:block;max-width:100%;margin:18px auto}
    .MMM-RemoteYoutube input {width:min(420px,100%);margin-right:12px}
    #mirrorWelcome .pageTabs {position:absolute;top:38px;left:5%;width:90%;display:flex;justify-content:center;gap:5px}
    body.customBoard :is(.module.clock,.module.calendar:not(.notionAgenda),.module.compliments,.module.MMM-anotherNewsFeed),
    body.atWelcome :is(.module.clock,.module.calendar,.module.compliments,.module.MMM-anotherNewsFeed) {display:none!important}
    #mirrorWelcome .jarvisSwitch {position:absolute;top:5px;left:5%;font-size:14px;padding:0 12px;min-height:40px}
    #mirrorWelcome .jarvisSwitch[aria-pressed=true]{color:#081b15;background:#a5ebda}
    #mirrorWelcome .jarvisInfo{position:absolute;z-index:8;top:95px;left:10%;width:80%;box-sizing:border-box;background:#102a2a;color:white;border:1px solid #7ab6ab;border-radius:14px;font-size:18px;padding:14px;pointer-events:none}
    #mirrorWelcome .newsWidget,.module.MMM-anotherNewsFeed{touch-action:pan-y}
    .module.MMM-anotherNewsFeed {display:none!important}
    #mirrorWelcome .musicDock .classicNews {width:min(100%,850px);height:clamp(85px,12vh,145px);border:0;padding:0;background:none;text-align:left;border-radius:0}
    #mirrorWelcome .classicNews b {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;font:400 17px/1.2 sans-serif}
    #mirrorWelcome .newsStory {position:relative;display:flex;align-items:center;gap:10px;text-align:left;isolation:isolate;overflow:hidden;border-radius:8px;height:100%}
    #mirrorWelcome .newsStory img {width:clamp(52px,11vw,92px);height:min(100%,88px);border-radius:8px;object-fit:cover;flex:none}
    #mirrorWelcome .newsStory b {min-width:0;font-size:clamp(14px,var(--sz),19px);line-height:1.2}
    #mirrorWelcome .newsStory.Magazine {flex-direction:column;align-items:stretch;gap:4px}
    #mirrorWelcome .newsStory.Magazine img {width:100%;flex:1;min-height:24px;height:0}
    #mirrorWelcome .newsStory.Magazine b {-webkit-line-clamp:2;font-size:15px}
    #mirrorWelcome .newsStory.Cinematic {align-items:flex-end}
    #mirrorWelcome .newsStory.Cinematic img {position:absolute;inset:0;width:100%;height:100%;z-index:-1}
    #mirrorWelcome .newsStory.Cinematic b {color:white;padding:22px 9px 7px;width:100%;background:linear-gradient(transparent,#000b 25%,#000e);font-size:16px}
    #mirrorWelcome .stGrid button.newsWidget {display:flex;flex-direction:column;justify-content:center;align-items:stretch}
    #mirrorWelcome .newsWidget .newsStory {min-height:0}
    #mirrorWelcome .stGrid .newsStory:not(.Cinematic):not(.Magazine) {height:auto;max-height:100%}
    #mirrorWelcome .pageTabs button {min-height:44px;flex:1;max-width:135px;padding:0 2px;font-size:clamp(13px,2.6vw,17px);background:#091315}
    #mirrorWelcome .pageTabs button[aria-pressed=true] {background:var(--tone,#beece5);color:#071212}
    #mirrorWelcome .glassRail {position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:clamp(3px,1.15vw,12px);width:min(96%,660px);padding:7px;box-sizing:border-box;border-radius:26px;background:linear-gradient(125deg,#fff1,#8295b00d);border:1px solid #ffffff24;box-shadow:inset 0 1px #ffffff18,0 6px 20px #0004;backdrop-filter:blur(16px)}
    #mirrorWelcome .glassRail .pageTabs {display:contents}
    #mirrorWelcome .glassRail,#mirrorWelcome .suiteMenu,#mirrorWelcome .glassKey {touch-action:manipulation}
    #mirrorWelcome .suiteMenu .glassKey,#mirrorWelcome .glassRail button.glassKey,#mirrorWelcome button.motionKey {position:static;display:grid;place-items:center;min-width:0;min-height:46px;height:clamp(46px,7vw,58px);flex:1;max-width:86px;padding:0;border-radius:18px;color:#e6edf6;border:1px solid #ffffff36;background:linear-gradient(150deg,#ffffff24,#ffffff08 60%,#ffffff12);box-shadow:inset 0 1px 1px #ffffff33,0 3px 6px #0004;transition:background-color .22s,color .22s,scale .18s}
    #mirrorWelcome > button.motionKey {position:absolute;left:50%;top:6px;transform:translateX(-50%);width:52px}
    #mirrorWelcome .glassKey svg {width:clamp(21px,3.6vw,29px);height:auto;margin:0;pointer-events:none;filter:drop-shadow(0 1px 2px #0004)}
    #mirrorWelcome .suiteMenu .glassKey[aria-pressed=true],#mirrorWelcome .glassRail .glassKey:is([aria-pressed=true],[aria-expanded=true]),#mirrorWelcome button.motionKey[aria-pressed=true] {background-color:#a9d9ff;color:#0b2034;border-color:#eaf7ff;box-shadow:inset 0 2px 3px #fffc,0 0 14px #9ed4ff38}
    #mirrorWelcome .suiteMenu .glassKey {width:100%;max-width:none;height:clamp(60px,10vh,84px);box-sizing:border-box;cursor:pointer}
    #mirrorWelcome .suiteMenu .glassKey svg {width:clamp(26px,5vw,33px)}
    #mirrorWelcome .suiteMenu .glassKey:focus-visible {outline:2px solid white;outline-offset:2px}
    #mirrorWelcome .suiteMenu .glassKey:active,#mirrorWelcome .glassRail button.glassKey:active {scale:.93}
    #mirrorWelcome .glassRail button:focus-visible {outline:2px solid white;outline-offset:2px}
    @media(prefers-reduced-motion:no-preference){#mirrorWelcome .suiteMenu:not([hidden]){animation:mirrorMenuIn 50ms ease-out}}
    @keyframes mirrorMenuIn {from{opacity:0;translate:0 -4px}to{opacity:1;translate:0 0}}
    #mirrorWelcome .stBoard .stGrid {top:100px}
    #mirrorWelcome.homeOnly .stBoard .stGrid {top:max(42px,6%)}
    body.hideSeasonalBorders .module.MMM-SeasonalBorders {display:none!important}
    body.mirrorHomeOnly[data-mirror-page="0"] .region.top.left {margin-top:0}
    #mirrorWelcome.homeOnly .cityWeather {top:60px}
    #mirrorWelcome .cityWeather {position:absolute;right:5%;top:112px;width:39%;font-size:18px;padding:14px;border-radius:20px}
    #mirrorWelcome .stBoard:not([hidden])~.cityWeather, #mirrorWelcome .hourStrip {display:none}
    body[data-mirror-page]:not([data-mirror-page="0"]) #mirrorWelcome :is(.musicDock,.stBoard,.cityWeather,.inkNote) {display:none!important}
    body[data-mirror-page="1"] #mirrorWelcome .hourStrip {position:absolute;top:104px;left:5%;width:90%;display:flex;justify-content:space-around;white-space:pre-line;color:#bdebe1;font:500 clamp(13px,3vw,19px)/1.6 sans-serif}
    body[data-mirror-page="0"] .region.top.left {margin-top:52px}
    body[data-mirror-page="0"] .region.top.center {display:none}
    body[data-mirror-page]:not([data-mirror-page="0"]) .region.top.center {
      position:fixed;inset:108px 5vw 4vh;transform:none;width:auto;overflow:auto;pointer-events:auto;scrollbar-width:thin
    }
    body[data-mirror-page="1"] .region.top.center {top:184px!important}
    .region.top.center .container {width:100%}
    .region.top.center .module {width:100%;text-align:left}
    .region.top.center .module header {color:#bceee3;letter-spacing:2px;padding-bottom:10px}
    .MMM-OneCallWeather table {margin:auto;width:100%;font:clamp(14px,3vw,23px)/1.4 sans-serif}
    .MMM-OneCallWeather td.current {text-align:center;padding:4px 0}
    .MMM-OneCallWeather td.current .light {display:flex;align-items:center;justify-content:center;gap:16px}
    .MMM-OneCallWeather .current img.weathericon {transform:none!important;float:none!important}
    .MMM-OneCallWeather td.current .medium::after {content:" km/h";font-size:16px}
    .MMM-OneCallWeather td.current .dimmed {color:#bfd2d0}
    .MMM-OneCallWeather td.current .dimmed .dimmed::after {content:var(--humidity)}
    .MMM-OneCallWeather tr.colored td {padding:clamp(6px,1.2vh,18px) 0;border-top:1px solid #ffffff29;vertical-align:middle}
    .MMM-OneCallWeather tr.colored .max-temp {color:#ffdbac}
    .MMM-OneCallWeather tr.colored .min-temp {color:#acdfff}
    .MMM-OneCallWeather tr.colored .rain {color:#a2cfcb;font-size:.8em}
    .MMM-OneCallWeather tr.colored td:nth-child(6){color:#d4e2e1!important}
    .MMM-OneCallWeather tr.colored td:nth-child(6)::after{content:" km/h";font-size:.66em}
    .MMM-OneCallWeather tr.colored td:nth-child(5) img {position:static!important;margin:0!important;max-width:34px}
    .region.top.center :is(.alert-item,.mta-alert){margin:0 0 15px;padding:16px;border-radius:14px;background:#0e191c;border:1px solid #284144}
    .region.top.center :is(.alert-description,.mta-alert-description){font:17px/1.45 sans-serif;color:#bac9cb;white-space:normal}
    .region.top.center :is(.alert-title,.mta-alert-header){font:600 20px/1.35 sans-serif;color:#fff}
    .module.MMM-SeasonalBorders {position:fixed;inset:0;z-index:1100;pointer-events:none}
  `)
  make("style",root,`
    #mirrorWelcome .stBoard {position:absolute;inset:0;background:black;overflow:hidden;color:var(--text)}
    #mirrorWelcome .stBoard:before,#mirrorWelcome .cover:before {content:"";position:absolute;inset:0;background:var(--wall);background-size:cover;background-position:center;pointer-events:none;z-index:-1}
    #mirrorWelcome .stBoard,#mirrorWelcome .cover {isolation:isolate}
    @keyframes mirrorAurora {0%{background-position:0% 20%}100%{background-position:100% 80%}}
    #mirrorWelcome.motion .stBoard:before,#mirrorWelcome.motion .cover:before {background-size:240% 220%;animation:mirrorAurora 12s ease-in-out infinite alternate}
    @media(prefers-reduced-motion:reduce){#mirrorWelcome.motion .stBoard:before,#mirrorWelcome.motion .cover:before{animation:none}}
    #mirrorWelcome .stGrid {position:absolute;inset:6% 5% calc(var(--dock-height,160px) + var(--dock-edge) + 2vh);display:grid;grid-template:repeat(4,minmax(106px,1fr))/repeat(2,minmax(0,1fr));gap:1.5vh 4vw;overflow:auto;pointer-events:auto;scrollbar-width:thin}
    #mirrorWelcome .stGrid button {border:none;border-radius:0;text-align:left;border-top:1px solid #ffffff38;background:transparent;padding:1vh 0;overflow:hidden;color:inherit;font:var(--sz)/1.28 var(--face);white-space:pre-line;overflow-wrap:anywhere;min-height:0}
    #mirrorWelcome .stGrid button.rideHome {width:100%!important;background:transparent!important;border:0!important;border-top:1px solid #ffffff38!important;border-radius:0!important;padding:1vh 0!important;font:clamp(13px,2.18vw,22px)/1.55 var(--face)!important;color:inherit!important}
    #mirrorWelcome .stGrid .rideHome::before {content:"Public transportation";display:block;color:var(--tone);text-transform:uppercase;font:500 14px sans-serif;letter-spacing:2px;margin-bottom:8px}
    #mirrorWelcome .stGrid button.rightColumn{text-align:right}
    #mirrorWelcome .stGrid span {display:block;color:var(--tone);text-transform:uppercase;font:500 14px sans-serif;letter-spacing:2px;margin-bottom:8px}
    #mirrorWelcome .stGrid b {font-weight:400;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
    #mirrorWelcome .stGrid em {display:block;font:300 min(6.2vw,calc(var(--sz) * 2.3)) var(--face);letter-spacing:-1px}
    #mirrorWelcome .stGrid button:active {border-color:var(--tone)}
    #mirrorWelcome .stGrid button:disabled {opacity:1}
    #mirrorWelcome .stBoard[data-theme=Futuristic] button {border-color:#62dcd9;box-shadow:inset 0 9px 24px -20px cyan}
    #mirrorWelcome .stBoard[data-theme=Minimalist] button {border:0}
    #mirrorWelcome .stBoard[data-theme=Colorful] button:nth-child(3n) span {color:#99f8ff}
    #mirrorWelcome .stBoard[data-theme=Colorful] button:nth-child(3n+1) span {color:#ffdd86}
    #mirrorWelcome .stTools {position:absolute;inset:0;background:linear-gradient(155deg,#132f32,#04090c 55%);overflow:auto;pointer-events:auto;z-index:5;text-align:left;padding:5vh 7vw;font:20px/1.45 sans-serif}
    #mirrorWelcome .stTools h2 {color:#ffdf9f;font:34px serif;text-transform:none;letter-spacing:0;margin:0}
    #mirrorWelcome .stTools button,#mirrorWelcome .editor button {padding:0 14px;border-radius:16px;font-size:17px}
    #mirrorWelcome .stRow {display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between;margin:12px 0}
    #mirrorWelcome .stTools label {display:block;color:#b3cac6;margin:14px 0}
    #mirrorWelcome .stTools input,#mirrorWelcome .stTools select {display:block;margin-top:6px;background:#071316;border:1px solid #547775;color:white;border-radius:12px;padding:14px;font:19px sans-serif;width:100%;box-sizing:border-box}
    #mirrorWelcome .stTools a {color:#a2f4df;display:block;padding:16px 0}
    #mirrorWelcome .stTools .stRow span {flex:1;overflow-wrap:anywhere}
    #mirrorWelcome .stTiles,#mirrorWelcome .editor {display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
    #mirrorWelcome .stTiles button {min-height:82px;background:#14292d;color:#c5f7eb;font-size:20px}
    #mirrorWelcome .editor button {touch-action:none;margin:0;user-select:none}
    #mirrorWelcome .editor .moving {outline:2px solid #ffde97;color:#ffde97}
    #mirrorWelcome .preferences details {border-top:1px solid #436261;margin-top:14px;padding:10px 0}
    #mirrorWelcome .preferences summary {color:#b9ebde;padding:8px 0;cursor:pointer}
    #mirrorWelcome .preferences input[type=file]{width:65%;font-size:15px}
    #mirrorWelcome .preferences input[type=color]{width:68px;height:42px;padding:2px}
    #mirrorWelcome .preferences input[type=range]{width:52%;padding:0}
    #mirrorWelcome .preferences select {max-width:59%}
    #mirrorWelcome .prefActions {z-index:1}
    #mirrorWelcome .musicDock {position:absolute;inset:auto 5% var(--dock-edge);display:flex;flex-direction:column;align-items:center;gap:clamp(8px,1.5vh,18px)}
    #mirrorWelcome .musicDock nav.glassRail {position:static;transform:none;width:min(100%,600px);flex-wrap:nowrap;gap:clamp(4px,1vw,10px)}
    #mirrorWelcome .musicDock nav.glassRail button.glassKey {touch-action:none;user-select:none;-webkit-touch-callout:none;cursor:grab}
    #mirrorWelcome .musicDock nav.movingIcons button.glassKey:not(.heldIcon) {opacity:.65}
    #mirrorWelcome .musicDock nav.movingIcons button.heldIcon {position:relative;z-index:2;scale:1;transform:translateY(-6px) scale(1.08);opacity:1;background-color:#addaff;color:#102235;box-shadow:0 5px 22px #81bbff60;cursor:grabbing}
    #mirrorWelcome .musicDock .toolbarHint {position:absolute;bottom:86px;background:#111a24;color:#e6f3ff;border:1px solid #ffffff33;border-radius:18px;padding:8px 15px;font:16px system-ui;pointer-events:none;z-index:3}
    #mirrorWelcome .musicDock nav button.unread {position:relative}
    #mirrorWelcome .musicDock nav button.unread::after {content:"";position:absolute;right:10%;top:10%;width:9px;height:9px;border-radius:50%;background:#a9d9ff;box-shadow:0 0 7px #a9d9ff88}
    #mirrorWelcome .nowPlaying {box-sizing:border-box;width:min(100%,850px);display:flex;align-items:center;justify-content:center;gap:clamp(3px,.7vw,9px);padding:10px 12px;border:1px solid var(--player-border);border-radius:20px;background:var(--player-base);pointer-events:auto}
    #mirrorWelcome .nowPlaying button {padding:0;width:clamp(44px,7.4vw,60px);min-height:0;height:clamp(44px,7.4vw,60px);flex:none;border:0;background:transparent;color:#f4f7fa;font-size:22px;touch-action:manipulation}
    #mirrorWelcome .nowPlaying button:active {background:#35605b}
    #mirrorWelcome .musicVolume {display:flex;align-items:center;justify-content:center;gap:5px}
    #mirrorWelcome .musicVolume button {flex:none;width:48px;padding:0;font-size:25px}
    #mirrorWelcome .musicVolume button:disabled {opacity:.45}
    #mirrorWelcome .musicVolume span {min-width:46px;text-align:center;font-size:16px}
    #mirrorWelcome .nowPlaying .musicVolume {gap:2px;margin-left:4px;border-left:1px solid #ffffff26}
    #mirrorWelcome .nowPlaying .musicVolume button {width:44px}
    #mirrorWelcome .nowPlaying>button:first-child {flex:1;min-width:0;text-align:left;height:68px;overflow:hidden}
    #mirrorWelcome .nowPlaying>button:nth-child(3) {background:var(--player-accent);color:#10151c}
    @media(max-width:620px){
      #mirrorWelcome .nowPlaying {flex-wrap:wrap;padding:8px;column-gap:1px}
      #mirrorWelcome .nowPlaying>button:first-child {flex-basis:100%}
      #mirrorWelcome .nowPlaying .musicVolume {margin-left:0;gap:0}
      #mirrorWelcome .nowPlaying .musicVolume span {min-width:39px;font-size:14px}
      #mirrorWelcome .musicDock nav button {padding:0 8px;font-size:14px;min-height:44px}
    }
    #mirrorWelcome .nowPlaying button>* {display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #mirrorWelcome .nowPlaying small {font:11px sans-serif;letter-spacing:1px;color:var(--player-accent)}
    #mirrorWelcome .nowPlaying strong {font:500 22px sans-serif;color:white;margin:4px 0}
    #mirrorWelcome .nowPlaying span {font:16px sans-serif;color:#c0d0cf}
    #mirrorWelcome nav button {font-size:16px;padding:0 11px}
  `)
  const group=make("div",settings)
  settings.querySelector(".fields").before(group)
  const section=title=>{const d=make("details",group);make("summary",d,title);return d}
  const look=section("Theme, background & type")
  const newsStyle=choice(group,"News picture style",["Thumbnail","Magazine","Cinematic"])
  const theme=choice(look,"Theme",Object.keys(themes))
  const wall=choice(look,"Background",["Black","Gradient","Animated","Photo"])
  const file=input(look,"Photo","file");file.accept="image/*"
  const photoStatus=make("small",look)
  const font=choice(look,"Typeface",["Theme default","sans-serif","serif","monospace","cursive"])
  const size=input(look,"Text size","range");size.min=16;size.max=30
  const color=input(look,"Text color","color")
  const layout=section("Morning & night • arrange widgets")
  const mode=choice(layout,"Dashboard",["Automatic","Morning","Night","Classic"])
  const edit=choice(layout,"Editing",["Morning","Night"])
  make("small",layout,"Morning starts at 6 AM, night at 6 PM. Drag one tile onto another to swap them. Classic uses the original dashboard.")
  const editor=make("div",layout,undefined,"editor")
  const voice=section("Assistant & accounts")
  const assistant=choice(voice,"Assistant",["Local readout","Gemini","Alexa","Off"])
  const lang=choice(voice,"Readout language",["en-US","en-GB","es-ES","fr-FR","ar-EG"])
  const rate=input(voice,"Speech speed","range");rate.min=.6;rate.max=1.6;rate.step=.1
  const provider=choice(voice,"Calendar",["Local only","Google","Outlook","iCloud"])
  const account=input(voice,"Account label")
  make("small",voice,"External services use this browser’s signed-in session. Labels do not isolate accounts. Never enter a password here.")
  let p={},data={},draft,photo,loading=false,version=0,drag=null
  const clone=x=>JSON.parse(JSON.stringify(x))
  function drawEditor(){
    editor.replaceChildren()
    const order=draft[edit.value]
    order.forEach((name,i)=>{
      const b=make("button",editor,name)
      b.onpointerdown=e=>{drag=i;b.setPointerCapture(e.pointerId);b.classList.add("moving")}
      b.onpointercancel=()=>{drag=null;b.classList.remove("moving")}
      b.onpointerup=e=>{
        const target=document.elementFromPoint(e.clientX,e.clientY)
        const j=Array.from(editor.children).indexOf(target)
        if(j>=0&&drag!==null){const tmp=order[j];order[j]=order[drag];order[drag]=tmp}
        drag=null;drawEditor()
      }
    })
  }
  edit.onchange=drawEditor
  theme.onchange=()=>{settings.querySelector("select").value={"Minimalist":"#a9d7ff",Elegant:"#f4d798",Colorful:"#ffc1d8",Futuristic:"#b9ebde"}[theme.value];font.value="Theme default";wall.value=theme.value==="Minimalist"?"Black":"Gradient"}
  file.onchange=async()=>{
    if(!file.files.length)return
    const ticket=++version
    loading=true
    try {
      const img=await createImageBitmap(file.files[0])
      if(ticket!==version){img.close();return}
      const canvas=document.createElement("canvas"),scale=Math.min(1,1000/Math.max(img.width,img.height))
      canvas.width=img.width*scale;canvas.height=img.height*scale
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height)
      img.close();photo=canvas.toDataURL("image/jpeg",.74);wall.value="Photo";photoStatus.textContent="Photo ready. Tap Save."
    } catch {photoStatus.textContent="Choose a readable JPG or PNG."}
    finally {if(ticket===version)loading=false}
  }
  const controls={theme,wall,font,size,color,mode,assistant,lang,rate,provider,account,newsStyle}
  const initial={newsStyle:"Thumbnail",theme:"Elegant",wall:"Gradient",font:"Theme default",size:20,color:"#faf7ef",mode:"Automatic",assistant:"Local readout",lang:"en-US",rate:1,provider:"Local only",account:""}
  function fill(v){
    version++;loading=false
    group.querySelectorAll("details").forEach(d=>d.open=false)
    for(const [k,c] of Object.entries(controls))c.value=v[k]??initial[k]
    draft=migrate(v.layouts||layouts);edit.value=period();drawEditor()
    file.value="";photo=v.photoData||"";photoStatus.textContent=photo?"Photo stored locally":""
  }
  function collect(v){
    if(loading||wall.value==="Photo"&&!photo){look.open=true;photoStatus.textContent=loading?"Wait for the photo to finish loading.":"Choose a photo first.";look.scrollIntoView();return false}
    for(const [k,c] of Object.entries(controls))v[k]=c.value
    v.layouts=draft;v.photoData=v.wall==="Photo"?photo:""
    return true
  }
  const appNames=["Calendar","Reminders","Fitness","Apple Music"]
  const read=()=>{try{return JSON.parse(localStorage.getItem(key(current())))||{}}catch{return {}}}
  function persist(next){
    try{localStorage.setItem(key(current()),JSON.stringify(next));data=next;tick();return true}
    catch {alert("Storage full. Free space before saving.");return false}
  }
  const list=n=>data[n]||[]
  const nextMeeting=button(dock,"",()=>open("Calendar"))
  dock.prepend(nextMeeting)
  nextMeeting.hidden=true
  nextMeeting.style.cssText="width:min(100%,850px);pointer-events:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:#081515;color:#b9ebde"
  let meetings=[],calendarVersion=0,calendarPanel=null
  const meetingText=m=>new Date(m.start).toLocaleString(undefined,{weekday:"short",hour:"numeric",minute:"2-digit"})+" · "+(data.showTitles&&m.title||"Busy")
  async function calendarRead(path){
    const r=await fetch("http://127.0.0.1:18765/"+path,{method:"POST",headers:{"X-Mirror":"music"},signal:AbortSignal.timeout(12000)})
    const result=await r.json()
    if(result.message)throw Error(result.message)
    return result.rows
  }
  async function refreshCalendar(){
    const id=++calendarVersion,owner=current(),panel=calendarPanel
    const valid=()=>!disposed&&id===calendarVersion&&owner===current()
    if(owner==="Guest"||(!panel&&!list("sources").length))return
    const paint=t=>{if(panel&&tools.contains(panel)){panel.replaceChildren();make("p",panel,t)}}
    paint("Checking Android calendars…")
    try{
      const calendars=await calendarRead("calendars")
      if(!valid())return
      const sourceKey=c=>JSON.stringify([c.id,c.account,c.name])
      const chosen=calendars.filter(c=>list("sources").includes(sourceKey(c)))
      const groups=await Promise.all(chosen.map(c=>calendarRead("events-"+c.id)))
      if(!valid())return
      meetings=groups.flat().sort((a,b)=>a.start-b.start)
      tick()
      if(!panel||!tools.contains(panel))return
      paint(!calendars.length?"No synced calendars found. Enable calendar sync in Outlook or Google on Android.":"Select calendars for "+owner+". Anyone who selects this profile can view its meetings.")
      for(const c of calendars){
        const k=sourceKey(c),active=chosen.includes(c)
        button(row(panel),(active?"✓ ":"+ ")+c.name+" · "+c.account,()=>{
          const sources=active?list("sources").filter(x=>x!==k):[...list("sources"),k]
          if(persist({...data,sources})){meetings=[];tick();refreshCalendar()}
        })
      }
      if(chosen.length){
        button(row(panel),data.showTitles?"Hide meeting titles":"Show meeting titles",()=>{
          if(persist({...data,showTitles:!data.showTitles}))refreshCalendar()
        })
        make("h3",panel,"Next 7 days")
        if(!meetings.length)make("p",panel,"No upcoming timed meetings.")
        for(const m of meetings)make("p",panel,meetingText(m))
      }
    }catch(e){
      if(!valid())return
      meetings=[];tick()
      paint(e.message.startsWith("Open Mirror")||e.message.startsWith("Calendar unavailable")?e.message:"Check Mirror Music and its notification access, then refresh.")
    }
  }
  const calendarTimer=setInterval(refreshCalendar,300000)
  const stamp=()=>date()+"T"+new Date().toTimeString().slice(0,5)
  const upcoming=n=>list(n).filter(x=>!x.done&&(n!=="Calendar"||x.when.slice(0,10)>=date())).sort((a,b)=>a.when.localeCompare(b.when))
  const short=x=>x?x.when.replace(date()+"T","").replace("T"," ")+"  "+x.title:""
  function content(name){
    const now=new Date()
    switch(name){
      case "Clock":return now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",hour12:!p.fullDay})+"\n"+now.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})
      case "Weather":return root.dataset.forecast||"View forecast"
      case "Compliment":return document.querySelector(".module.compliments .module-content")?.innerText.trim()||"Welcome, "+current()
      case "News":return document.querySelector(".MMM-anotherNewsFeed .newsfeed-title")?.textContent.trim()||"Waiting for headlines"
      case "Fitness":return list(name).filter(x=>x.when===date()).reduce((a,x)=>a+x.minutes,0)+" min today"
      case "Calendar":return meetings.length?meetingText(meetings[0]):short(upcoming(name)[0])||"No upcoming events"
      case "Reminders":return short(upcoming(name)[0])||"All caught up"
    }
  }
  const visible={Clock:"clock",Calendar:"calendar",Weather:"weather",News:"newsfeed",Compliment:"compliments"}
  function drawNews(parent){
    const headline=document.querySelector(".MMM-anotherNewsFeed .newsfeed-title")
    const title=headline?.textContent.trim()||"Waiting for headlines"
    const background=headline?.closest(".container")?.querySelector(".newsfeed-image")?.style.backgroundImage
    const url=background?.match(/^url\(["']?(https?:\/\/.*?)["']?\)$/)?.[1]
    const story=make("div",parent,undefined,"newsStory")
    if(url){
      const img=make("img",story)
      img.alt=""
      img.referrerPolicy="no-referrer"
      story.classList.add(p.newsStyle||"Thumbnail")
      img.onerror=()=>{img.remove();story.className="newsStory"}
      img.src=url
    }
    make("b",story,title)
  }
  function tick(){
    meetings=meetings.filter(m=>m.end>Date.now())
    nextMeeting.hidden=!board.hidden||!welcome.hidden||!p.calendar||current()==="Guest"||!meetings.length
    nextMeeting.textContent=nextMeeting.hidden?"":"Calendar · "+meetingText(meetings[0])
    classicNews.hidden=!board.hidden||!p.newsfeed||!welcome.hidden||document.body.dataset.mirrorPage!=="0"
    classicNews.replaceChildren()
    if(!classicNews.hidden)drawNews(classicNews)
    const ride=root.querySelector(".rideHome")
    if(board.hidden||!p.layouts){
      if(ride&&ride.parentElement!==dock)dock.prepend(ride)
      return
    }
    const order=p.layouts[p.mode==="Automatic"?period():p.mode]
    deck.replaceChildren()
    order.forEach((name,i)=>{
      if(name==="Public transportation"&&ride){
        ride.style.gridArea=(1+Math.floor(i/2))+" / "+(1+i%2)
        ride.classList.toggle("rightColumn",i%2===1)
        deck.append(ride)
        return
      }
      if(visible[name]&&!p[visible[name]])return
      const b=button(deck,"",()=>name==="Weather"?root.dispatchEvent(new Event("mirror-weather")):open(name))
      if(name==="News")b.classList.add("newsWidget")
      if(name==="Weather"&&!p.pages)b.disabled=true
      b.style.gridArea=(1+Math.floor(i/2))+" / "+(1+i%2)
      b.classList.toggle("rightColumn",i%2===1)
      make("span",b,name)
      if(name==="News"){drawNews(b);return}
      const value=content(name)
      if(name==="Clock"||name==="Weather"&&value.length<12){
        const [main,sub]=value.split("\n")
        make("em",b,main)
        make("b",b,sub||document.querySelector(".module.weather header")?.textContent||"")
      }else make("b",b,value)
    })
  }
  function apply(values){
    p={...initial,...values}
    if(p.layouts)p.layouts=migrate(p.layouts)
    data=read()
    meetings=[]
    refreshCalendar()
    board.hidden=current()==="Guest"||!p.layouts||p.mode==="Classic"
    document.body.classList.toggle("customBoard",!board.hidden)
    strip.hidden=true
    root.style.setProperty("--dock-edge","max(2vh,env(safe-area-inset-bottom))")
    board.dataset.theme=p.theme
    const [tone,base,family]=themes[p.theme]||themes.Elegant
    dock.style.setProperty("--player-accent",p.layouts?tone:"#b9ebde")
    const [surface,edge]={
      Minimalist:["#0e1317","#374249"],Elegant:["#0e2424","#696040"],
      Colorful:["#31182d","#935677"],Futuristic:["#082132","#297a81"]
    }[p.theme]||["#081515","#325451"]
    dock.style.setProperty("--player-base",surface)
    dock.style.setProperty("--player-border",edge)
    const vars={"--tone":p.accent||tone,"--text":p.color,"--sz":p.size+"px","--face":p.font==="Theme default"?family:p.font,
      "--wall":p.wall==="Black"?"#000":p.wall==="Photo"&&p.photoData?"linear-gradient(#0008,#000b),url("+p.photoData+")":"radial-gradient(ellipse at 20% 5%,"+base+",transparent 62%),linear-gradient(145deg,#010306 53%,"+base+")"}
    for(const [k,v] of Object.entries(vars))root.style.setProperty(k,v)
    root.classList.toggle("motion",p.wall==="Animated")
    skin.textContent=p.layouts?`
      #mirrorWelcome .cover .hello,#mirrorWelcome .cover time,#mirrorWelcome .cover .name {font-family:var(--face)}
      #mirrorWelcome .cover .hello,#mirrorWelcome .cover time {color:var(--text)}
      #mirrorWelcome .cover .hello {font-size:min(8vw,calc(var(--sz) * 2.1))}
      #mirrorWelcome .cover .date {color:var(--tone)}
      #mirrorWelcome .stGrid button {text-shadow:0 1px 5px black}
      #mirrorWelcome .inkNote {top:50%;left:50%;transform:translate(-50%,-50%)}
      #mirrorWelcome .stBoard {--theme-tone:${tone}}
      `:""
    tick()
  }
  const link=(label,url,parent=tools)=>{
    const a=make("a",parent,label)
    a.href=url;a.target="_blank";a.rel="noopener noreferrer"
    a.onclick=e=>{
      const win=window.open(url,"_blank")
      e.preventDefault()
      if(win)win.opener=null
      else {const box=input(tools,"Open in your browser","text",url);box.readOnly=true;box.select()}
    }
  }
  const say=text=>make("p",tools,text)
  let poll
  const close=()=>{calendarPanel=null;clearTimeout(poll);tools.hidden=true;tools.classList.remove("playerView");tools.replaceChildren();window.speechSynthesis?.cancel()}
  function open(name){
    close()
    tools.hidden=false;tools.scrollTop=0
    const header=row(tools)
    make("h2",header,name||"Personal apps")
    if(name)button(header,"Apps",()=>open())
    button(header,"Dashboard",close)
    make("small",tools,current()+"   ·   "+period())
    if(!name){
      const tiles=make("div",tools,undefined,"stTiles")
      for(const title of appNames) button(tiles,title,()=>open(title))
      say("Saved locally on this mirror. Anyone who selects your profile can view your entries.")
      return
    }
    if(name==="Apple Music"){
      tools.replaceChildren()
      tools.classList.add("playerView")
      make("style",tools,`
        #mirrorWelcome .stTools.playerView{padding:0;background:#091014;overscroll-behavior:contain;scroll-behavior:smooth}
        #mirrorWelcome .playerView .playerTop{position:sticky;top:0;z-index:2;height:9vh;min-height:52px;display:flex;align-items:center;justify-content:space-between;background:#080e12ed;padding:0 5vw}
        #mirrorWelcome .playerView .playerTop strong{font:600 15px sans-serif;letter-spacing:3px}
        #mirrorWelcome .playerView .playerTop button{border:none;background:none;font-size:18px;color:#cbede5}
        #mirrorWelcome .playerView .stage{min-height:calc(100% - max(52px,9vh));box-sizing:border-box;isolation:isolate;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;background:linear-gradient(150deg,#234341,#0b1017 80%)}
        #mirrorWelcome .playerView .stage:before{content:"";position:absolute;inset:-12%;background:var(--art) center/cover;filter:blur(50px) brightness(.42);z-index:-2}
        #mirrorWelcome .playerView .stage:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent,#05090cf5);z-index:-1}
        #mirrorWelcome .sleeve{width:min(76vw,41vh);aspect-ratio:1;border-radius:5%;overflow:hidden;box-shadow:0 22px 52px #0008;background:radial-gradient(circle,#122126 3%,#83b6a9 3.5% 15%,transparent 16% 48%,#102125 49%),repeating-radial-gradient(circle,#12191f 0 3px,#263437 4px);position:relative}
        #mirrorWelcome .sleeve img{width:100%!important;height:100%;margin:0!important;border-radius:0!important}
        #mirrorWelcome .playerView .stage h2{font:600 clamp(26px,4.8vw,46px)/1.15 sans-serif;color:white;letter-spacing:-.8px}
        #mirrorWelcome .trackCopy{width:86%;overflow-wrap:anywhere}
        #mirrorWelcome .trackCopy div{margin-top:8px;font-size:clamp(16px,2.7vw,24px);color:#d6dedf}
        #mirrorWelcome .playerView .transport{display:flex;align-items:center;gap:6vw}
        #mirrorWelcome .playerView .transport button{display:grid;place-items:center;background:none;border:0;padding:0;width:64px;height:64px}
        #mirrorWelcome .playerView .transport button:nth-child(2){color:#091014;background:white;border-radius:50%;width:clamp(64px,9vh,96px);height:clamp(64px,9vh,96px)}
        #mirrorWelcome .playerView .transport svg{height:34px;margin:0;width:34px;fill:currentColor}
        #mirrorWelcome .playerView .transport button:disabled{opacity:.45}
        #mirrorWelcome .playerView .stage .musicVolume{gap:24px}
        #mirrorWelcome .playerView .stage .musicVolume button{border-radius:50%;background:#ffffff0f}
        #mirrorWelcome .playerView .stage .scrollHint{color:#a8d7ce;background:none;border:none;font-size:16px;letter-spacing:1px}
        #mirrorWelcome .playerView .musicLinks{padding:4vh 8vw 8vh;scroll-margin-top:9vh;min-height:85vh}
      `)
      const top=make("div",tools,undefined,"playerTop")
      button(top,"⌄  Dashboard",close)
      make("strong",top,"APPLE MUSIC")
      button(top,"Apps",()=>open())
      const stage=make("section",tools,undefined,"stage")
      const panelCover=coverImage(make("div",stage,undefined,"sleeve"),true)
      const copy=make("div",stage,undefined,"trackCopy")
      const titleLine=make("h2",copy,"Connecting…")
      const details=make("div",copy)
      const bar=make("div",stage,undefined,"transport")
      function icon(btn,label,path){
        btn.setAttribute("aria-label",label)
        btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
      }
      const previous=button(bar,"",()=>update("previous"))
      icon(previous,"Previous","M4 4h3v16H4zM20 4v16L8 12z")
      let playing=false, pending=false
      const toggle=button(bar,"Play",()=>update(playing?"pause":"play"))
      icon(toggle,"Play","M6 3v18l15-9z")
      const next=button(bar,"Next",()=>update("next"))
      icon(next,"Next","M17 4h3v16h-3zM4 4v16l12-8z")
      const panelVolume=volumeControls(stage,a=>update(a))
      button(stage,"QR code & favorites  ↓",()=>links.scrollIntoView({behavior:"smooth"})).className="scrollHint"
      const links=make("section",tools,undefined,"musicLinks")
      make("h2",links,"Listen on iPhone")
      const enable=value=>[previous,toggle,next].forEach(b=>b.disabled=!value)
      const update=async(action="status")=>{
        if(pending||!tools.contains(bar))return
        clearTimeout(poll)
        pending=true
        const abort=new AbortController()
        const timer=setTimeout(()=>abort.abort(),3000)
        try{
          const r=await fetch("http://127.0.0.1:18765/"+action,{method:"POST",headers:{"X-Mirror":"music"},signal:abort.signal})
          const s=await r.json()
          panelVolume(s)
          panelCover(s)
          if(s.art)stage.style.setProperty("--art","url("+s.art+")")
          else stage.style.removeProperty("--art")
          titleLine.textContent=s.title||"Apple Music"
          details.textContent=s.message||[s.demo?"Demo":null,s.artist,s.album].filter(Boolean).join(" · ")
          playing=s.playing
          icon(toggle,playing?"Pause":"Play",playing?"M5 4h5v16H5zM14 4h5v16h-5z":"M6 3v18l15-9z")
          enable(!s.message)
        }catch{
          panelCover({})
          titleLine.textContent="Player offline"
          details.textContent="Open Mirror Music on Android and check notification access. You can still use the iPhone links below."
          enable(false)
        }finally{
          pending=false
          clearTimeout(timer)
          if(tools.contains(bar))poll=setTimeout(()=>update(),action==="status"?3000:350)
        }
      }
      enable(false)
      update()
      make("small",links,"Controls use the tablet’s active Apple Music account across all profiles.")
      make("p",links,"Scan to open Apple Music or a saved favorite on your phone.")
      const favorites=data.appleMusic||[]
      const picked=choice(links,"QR destination",["Apple Music home",...favorites.map(x=>x.title)])
      const tile=make("div",links)
      tile.style.textAlign="center"
      function display(){
        tile.replaceChildren()
        const item=favorites[picked.selectedIndex-1]
        const href=item?.url||"https://music.apple.com/"
        const qr=window.qrcode(0,"M")
        qr.addData(href);qr.make()
        const image=make("img",tile)
        image.alt="Scan to open "+picked.value
        image.src=qr.createDataURL(6)
        image.style.cssText="width:min(31vh,75vw);image-rendering:pixelated"
        if(item)button(row(tile),"Remove favorite",()=>{
          if(persist({...data,appleMusic:favorites.filter(x=>x!==item)}))open(name)
        })
      }
      picked.selectedIndex=favorites.length
      picked.onchange=display
      display()
      const title=input(links,"Favorite name"),url=input(links,"Apple Music share link","url")
      url.maxLength=600
      const msg=make("small",links)
      button(links,"Save favorite",()=>{
        let u
        try {u=new URL(url.value.trim())} catch {}
        if(!u||u.origin!=="https://music.apple.com"||u.username||u.password||u.href.length>600||u.pathname==="/"){
          msg.textContent="Paste a music.apple.com playlist, song or album link.";return
        }
        const label=title.value.trim()
        if(!label||favorites.some(x=>x.title===label)){msg.textContent="Choose a unique name.";return}
        if(persist({...data,appleMusic:[...favorites,{title:label,url:u.href}]}))open(name)
      })
      make("p",links,"Favorites stay with this mirror profile. The mirror browser shares one sign-in across profiles.")
      link("Open Apple Music on the mirror ↗","https://music.apple.com/",links)
      return
    }
    if(name==="Assistant"){
      const text=["Clock","Calendar","Reminders","Fitness"].filter(n=>!visible[n]||p[visible[n]]).map(n=>n+". "+content(n)).join(". ")
      say(text)
      button(tools,"Read aloud",()=>{
        if(!window.speechSynthesis){say("Speech is unavailable in this browser.");return}
        const u=new SpeechSynthesisUtterance(text)
        u.lang=p.lang;u.rate=Number(p.rate)
        u.onerror=()=>{if(!tools.hidden)say("Speech unavailable. Check the device voice settings.")}
        speechSynthesis.speak(u)
      })
      if(p.assistant==="Gemini")link("Open Gemini ↗","https://gemini.google.com/app")
      if(p.assistant==="Alexa")link("Open Alexa ↗","https://alexa.amazon.com/")
      return
    }
    if(!appNames.includes(name)){
      say(content(name))
      if(name==="Weather")for(const mod of document.querySelectorAll(".module.weather"))say(mod.innerText)
      return
    }
    const fitness=name==="Fitness", cal=name==="Calendar"
    if(cal){
      say("Personal calendar · "+(p.account||current()))
      const urls={Google:"https://calendar.google.com/",Outlook:"https://outlook.live.com/calendar/",iCloud:"https://www.icloud.com/calendar/"}
      if(urls[p.provider])link("Open "+p.provider+" calendar ↗",urls[p.provider])
      make("small",tools,"In Outlook for Android, enable Sync calendars. The mirror reads timed meetings from selected Android calendars every five minutes.")
      button(row(tools),"Refresh calendars",refreshCalendar)
      calendarPanel=make("section",tools)
      refreshCalendar()
      make("h3",tools,"Local events · saved on this mirror only")
    }
    if(name==="Reminders")say("Due items appear here and on your dashboard. No background alarms.")
    if(fitness)say(content(name))
    const title=input(tools,fitness?"Activity":cal?"Event":"Reminder")
    const when=input(tools,fitness?"Minutes":"Date and time",fitness?"number":"datetime-local",fitness?"20":stamp())
    const add=button(tools,"Add",()=>{
      if(!title.value.trim()||when&&!when.value||fitness&&(!Number.isInteger(+when.value)||+when.value<1||+when.value>1440)){
        error.textContent="Enter a title and valid details.";return
      }
      const id=groupName()
      const item={title:title.value.trim(),when:fitness?date():when?.value||"",done:false}
      if(fitness)item.minutes=+when.value
      if(persist({...data,[id]:[...list(id),item]})){title.value="";error.textContent="";draw()}
    })
    add.style.color="#b9ebde"
    const error=say(""),entries=make("div",tools)
    const groupName=()=>name
    function draw(){
      entries.replaceChildren()
      const id=groupName()
      const sorted=[...list(id)]
      sorted.sort((a,b)=>a.when.localeCompare(b.when)*(fitness?-1:1))
      for(const item of sorted){
        const line=row(entries)
        const done=item.done
        const label=make("span",line,fitness?item.when+" · "+item.title+" · "+item.minutes+" min":short(item))
        if(done)label.style.textDecoration="line-through"
        if(!cal&&!fitness)button(line,done?"Undo":"Done",()=>{
          const items=list(id).map(x=>x===item?{...x,done:!done}:x)
          if(persist({...data,[id]:items}))draw()
        })
        const del=button(line,"Delete",()=>{
          if(del.textContent==="Delete"){del.textContent="Confirm";return}
          if(persist({...data,[id]:list(id).filter(x=>x!==item)}))draw()
        })
      }
      if(fitness)tools.querySelector("p").textContent=content(name)
    }
    draw()
  }
  return {apply,fill,collect,tick,close,dispose:()=>{disposed=true;dockSize.disconnect();watcher.disconnect();clearInterval(playerTimer);clearInterval(calendarTimer);close()},remove:n=>localStorage.removeItem(key(n))}
}



