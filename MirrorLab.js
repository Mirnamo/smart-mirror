Module.register("MirrorLab", {
  getScripts() { return [this.file("qrcode.js"),this.file("Studio.js")] },
  defaults: { name: "Owner" },
  start() {
    this.key = "MirrorLab.family.v1"
    this.family = []
    try {
      const saved = JSON.parse(localStorage.getItem(this.key))
      if (Array.isArray(saved)) this.family = saved.filter(n => typeof n === "string" && n.trim())
      if (!this.family.length && !localStorage.getItem("MirrorLab.partnerAdded")) {
        this.family = ["Partner"]
        localStorage.setItem(this.key, JSON.stringify(this.family))
        localStorage.setItem("MirrorLab.partnerAdded","1")
      }
    } catch {}
    this.active = "Guest"
    this.sequence = 0
  },
  notificationReceived(event, payload) {
    if(event==="MIRROR_BAR")this.choosePage?.(payload)
    if(event==="MOTION_DETECTED")this.motionSeen?.()
    if(event==="MOTION_FAILED")this.motionFailed?.()
    if(event==="ARTICLE_NEXT"||event==="ARTICLE_PREVIOUS")this.refreshHeadline?.()
    if(event==="GESTURE")this.movePage?.(payload.gesture)
    if(event==="JARVIS_STATUS")this.voiceStatus?.(payload)
    if(event==="JARVIS_COMMAND")this.voiceCommand?.(payload)
    if(event==="NEW_PAGE")this.pageChanged?.(payload)
    if(event==="MIRROR_FORECAST"){this.forecast=payload;this.paintForecast?.()}
    if(event==="MIRROR_WEATHER_ERROR"&&!this.forecast)this.paintForecast?.(true)
    if (event === "MIRROR_PERSON_DETECTED") {
      clearTimeout(this.departure)
      this.departure = null
      this.onArrival?.()
    }
    if (event === "MIRROR_FACE_RESULT") this.finishScan?.(payload)
    if (event === "MIRROR_PERSON_LEFT" && !this.departure) {
      this.departure = setTimeout(() => {
        this.departure = null
        this.logout?.()
      }, 6000)
    }
  },
  getDom() {
    const root = document.createElement("div")
    root.id = "mirrorWelcome"
    root.innerHTML = `
      <style>
        #mirrorWelcome {position:fixed; inset:0; z-index:1000; pointer-events:none; font:20px/1.35 sans-serif;color:#f9f6ec;text-align:center}
        #mirrorWelcome button {pointer-events:auto; font:500 19px sans-serif; min-height:52px; padding:0 24px; border-radius:40px; background:black; border:1px solid #45605d; color:#d7eee7}
        #mirrorWelcome button:active {opacity:.7}
        #mirrorWelcome .cover {position:absolute; inset:0;pointer-events:auto;background:radial-gradient(ellipse at 50% 29%,#123435 0%,#040e11 35%,black 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:auto}
        #mirrorWelcome [hidden] {display:none!important}
        #mirrorWelcome .date {font-size:16px;text-transform:uppercase;letter-spacing:3px;color:#bee0d7}
        #mirrorWelcome time {font:200 clamp(44px,9vh,96px)/1.3 Roboto,sans-serif}
        #mirrorWelcome svg {height:25vh;margin:3vh 0;max-width:90%}
        #mirrorWelcome .hello {font:normal clamp(32px,6.7vw,72px)/1.2 serif}
        #mirrorWelcome .name {font:italic clamp(42px,9vw,90px)/1.2 serif;color:#f4d798}
        #mirrorWelcome .enter {margin:7vh 0 12px;background:#b9ebde;color:#081d1c;min-width:270px;height:64px}
        #mirrorWelcome .switch {border:none;background:none}
        #mirrorWelcome .picker {position:absolute;inset:0;pointer-events:auto;overflow:auto;background:radial-gradient(ellipse at top,#123435,black 75%)}
        #mirrorWelcome .sheet {max-width:520px;margin:auto;padding:12vh 6vw 40px}
        #mirrorWelcome .sheet h1 {font:normal 42px serif; text-transform:none;margin:15px 0 32px;color:ivory}
        #mirrorWelcome .choices {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        #mirrorWelcome .choices button {border-radius:22px;padding:18px 8px;background:#091819;overflow-wrap:anywhere}
        #mirrorWelcome .choices button[aria-pressed=true] {border-color:#b9ebde;background:#173534}
        #mirrorWelcome .choices span {display:grid;place-items:center;width:64px;height:64px;border:1px solid #c5aa73;border-radius:50%;margin:0 auto 10px;color:#f4d798;font:italic 36px serif}
        #mirrorWelcome .sheet button {margin-top:12px}
        #mirrorWelcome .sheet input {background:#061314;color:white;padding:15px;border:1px solid #bee0d7;border-radius:12px;font:22px sans-serif;width:90%}
        #mirrorWelcome .sheet small {display:block;margin-top:20px;color:#bee0d7}
        #mirrorWelcome .name,#mirrorWelcome nav button {overflow-wrap:anywhere;max-width:90vw}
        #mirrorWelcome .cover {justify-content:safe center}
        #mirrorWelcome nav {position:absolute;bottom:12vh;left:0;right:0;display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
        #mirrorWelcome nav button {padding:0 13px;font-size:17px}
      </style>
      <nav><button>Welcome</button><button>Photo test</button></nav>
      <div class="cover">
        <div class="date"></div><time></time>
        <svg viewBox="0 0 300 220" aria-hidden="true" fill="none" stroke="#eacb8e">
          <circle cx="150" cy="110" r="96" opacity=".25"/>
          <ellipse cx="150" cy="110" rx="142" ry="63" transform="rotate(-22 150 110)" opacity=".42"/>
          <path fill="#ffdea0" d="M56 37l3 10 10 3-10 3-3 10-3-10-10-3 10-3zM241 142l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>
          <circle cx="217" cy="41" r="4" fill="#ffdea0"/>
          <g class="day" stroke-width="3" stroke-linecap="round">
            <path d="M85 121h130m-109 13h88m-67 13h46M108 121a42 42 0 0 1 84 0M150 55v12m-47 7 9 9m76 0 9-9m-109 29 11 3m102 0 11-3"/>
          </g>
          <path class="night" fill="#ffdea0" d="M165 54a57 57 0 1 0 41 80 50 50 0 0 1-41-80Z"/>
        </svg>
        <div class="hello"></div><div class="name"></div>
        <button class="enter">Open dashboard　→</button>
        <button class="switch">Switch profile</button>
        <button class="faces">Face setup</button>
      </div>
      <div class="picker" hidden>
        <div class="sheet">
          <div class="date">Family profiles</div>
          <h1>Who’s here?</h1>
          <div class="choices"></div>
          <form hidden>
            <input aria-label="First name" placeholder="First name" maxlength="20" autocomplete="off" required>
            <button class="enter">Save profile</button>
          </form>
          <small role="alert"></small>
          <button class="manage">Manage profiles</button>
          <button class="back">Back</button>
        </div>
      </div>`
    const el = selector => root.querySelector(selector)
    const [profileButton,photoButton]=el("nav").children
    const cover = el(".cover")
    const lab = this.photoPanel()
    root.append(lab)
    lab.hidden = true
    const render = () => {
      const now = new Date(), h = now.getHours()
      const night = h < 6 || h >= 18
      el(".night").style.display = night ? "" : "none"
      el(".day").style.display = night ? "none" : ""
      el(".date").textContent = now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})
      el("time").textContent = now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",hour12:!prefs.fullDay})
      el(".hello").textContent = this.scan ? "Checking for a match…" : prefs.greeting || "Good " + (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening") + ","
      el(".name").textContent = this.scan ? "" : this.active
      el(".enter").hidden = !!this.scan
      signIn.hidden = !!this.scan || !enrolled().length
      el(".switch").textContent = this.scan ? "Choose manually" : "Switch profile"
      glass(profileButton,"Profile",this.active+" · Welcome")
      studio.tick()
    }
    const picker = el(".picker"), choices = el(".choices"), form = el("form")
    const input = el("input"), message = el("small"), manage = el(".manage")
    const names = () => [this.config.name, ...this.family, "Guest"]
    const cancelScan = () => {
      clearTimeout(this.scanTimer)
      this.scan = null
    }
    cancelScan()
    const select = name => {
      misses = 0
      cancelScan()
      this.active = name
      studio.close()
      settings.hidden = true
      applyPreferences()
      notes.close()
      picker.hidden = true
      render()
    }
    const save = family => {
      try { localStorage.setItem(this.key, JSON.stringify(family)) }
      catch { message.textContent = "Couldn’t save. Enable local storage and try again."; return false }
      this.family = family
      return true
    }
    const show = (mode = "pick") => {
      if (watching) stop()
      cancelScan()
      picker.hidden = false
      picker.scrollTop = 0
      const adding = mode === "add", editing = mode === "edit"
      el("h1").textContent = adding ? "Add a profile" : editing ? "Remove a profile" : "Who’s here?"
      form.hidden = !adding
      manage.hidden = mode !== "pick" || !this.family.length
      message.textContent = adding ? "Names are stored in this browser." : ""
      el(".back").onclick = () => mode === "pick" ? select(this.active) : show()
      choices.replaceChildren()
      if (adding) { input.value = ""; input.focus(); return }
      const tile = (initial, label, action) => {
        const button = document.createElement("button")
        const icon = document.createElement("span")
        icon.textContent = initial
        icon.setAttribute("aria-hidden","true")
        button.append(icon,label)
        button.onclick = action
        choices.append(button)
        return button
      }
      for (const name of editing ? this.family : names()) {
        if (!editing) {
          const button = tile(Array.from(name)[0].toUpperCase(),name,()=>select(name))
          button.setAttribute("aria-pressed", String(name === this.active))
        } else tile("−",name,()=>{
          choices.replaceChildren()
          el("h1").textContent = "Remove " + name + "?"
          tile("−","Remove",()=>{
            if (!notes.removeInbox(name)) { message.textContent = "Could not remove inbox."; return }
            localStorage.removeItem(faceKey(name))
            localStorage.removeItem(prefKey(name))
            toolbar.remove(name)
            studio.remove(name)
            if (!save(this.family.filter(n => n !== name))) return
            if (this.active === name) this.active = this.config.name
            render()
            show()
          })
          tile("×","Cancel",()=>show("edit"))
        })
      }
      if (!editing) tile("+","Add profile",()=>show("add"))
    }
    form.onsubmit = event => {
      event.preventDefault()
      const name = input.value.trim().replace(/\s+/g," ")
      if (!name || names().some(n => n.toLowerCase() === name.toLowerCase())) {
        message.textContent = "Enter a unique first name."
        return
      }
      if (save([...this.family,name])) select(name)
    }
    manage.onclick = () => show("edit")
    el(".switch").onclick = () => { if (watching) stop(); show() }
    this.resetWelcome = () => {
      this.present = false
      cover.hidden = false
      lab.hidden = true
      select("Guest")
    }
    this.finishScan = result => {
      if (!this.scan || result?.id !== this.scan) return
      stop()
      if (result.matched === true && names().includes(result.name) && result.name !== "Guest") {
        select(result.name)
        cover.hidden = true
      } else {
        show()
        message.textContent = "Couldn’t confirm a match. Choose a profile or use Guest."
      }
    }
    this.beginScan = () => {
      if (this.present || !picker.hidden) return
      this.resetWelcome()
      this.present = true
      const id = this.scan = ++this.sequence
      render()
      this.scanTimer = setTimeout(() => this.finishScan({id}), 12000)
      this.sendNotification("MIRROR_SCAN_REQUEST", {id})
    }
    const faceKey = name => "MirrorLab.smai.v1." + name
    const setup = document.createElement("div")
    setup.className = "picker"
    setup.hidden = true
    setup.innerHTML = `<div class="sheet" style="padding-top:5vh">
      <div class="date">Family profiles</div><h1>Face setup</h1>
      <select aria-label="Choose a family member" style="font:22px sans-serif;padding:12px;border-radius:12px"></select>
      <small class="record"></small>
      <video muted autoplay playsinline style="display:block;margin:12px auto;width:100%;max-height:26vh;transform:scaleX(-1)"></video>
      <div role="status"></div>
      <small>Enroll only yourself. This browser stores a face template, not photos. Anyone using the mirror can switch profiles.</small>
      <button class="previewFace">Start camera</button>
      <button class="captureFace">Save my face</button>
      <button class="forget">Delete face</button><br>
      <button class="watch">Start recognition</button>
      <button class="done">Back</button></div>`
    root.append(setup)
    const video = el("video"), list = el("select"), info = el('[role="status"]')
    let generation = 0, stream, watching = false, busy = false, models
    let misses = 0, checking = false, periodic = false, interval, watchdog
    const toggle = document.createElement("button")
    const glyphs={
      Home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
      Weather:'M6 9a5 5 0 1 1 9-2M4 4l1 1M10 1v2M1 10h2M6 20a4 4 0 0 1 0-8 6 6 0 0 1 11.5 1A3.5 3.5 0 1 1 18 20Z',
      Subway:'M5 14V6Q5 3 9 3h6q4 0 4 3v8q0 4-4 4H9q-4 0-4-4ZM5 11h14M12 3v8M9 18l-3 3m9-3 3 3M9 14.5h.1m5.8 0h.1',
      Bus:'M4 18V6Q4 3 8 3h8q4 0 4 3v12ZM4 7h16M4 13h16M2 8v4m20-4v4M7 16h2m6 0h2M6 19v2m12-2v2',
      Menu:'M3 5h18M3 12h18M3 19h18',
      Mic:'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v3m-4 0h8',
      Camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
      radar:'M19 9a8 8 0 1 1-5-5M15 13a4 4 0 1 1-4-4M11 13 21 3M11 13h.1',
      timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM9 2h6M12 2v4M18 8l2-2M12 14l3-4',
      prayer:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 2l1.2 3.8L22 7l-3.8 1.2L17 12l-1.2-3.8L12 7l3.8-1.2Z',
      needs:'M2 4h3l3 12h11l3-9H6M11 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0ZM19 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
      chores:'M9 5H6Q4 5 4 7v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9ZM8 14l3 3 5-6',
      gcal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4M17 3v4M3 10h18M8 14h1m4 0h2m-7 3h1m4 0h2',
      video:'M3 4h18v16H3ZM10 9l5 3-5 3ZM6 4v16M18 4v16M3 9h3m12 0h3M3 15h3m12 0h3',
      youtube:'M6 5h12q4 0 4 4v6q0 4-4 4H6q-4 0-4-4V9q0-4 4-4ZM10 9l5 3-5 3Z',
      transit:'M3 5h12M3 10h8M3 15h5M21 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM15 12v3l2 1',
      commute:'M3 17v-5l3-7h12l3 7v5H3ZM4 11h16M6 14h2m8 0h2M5 17v3m14-3v3',
      notion:'M4 3h16v18H4ZM9 17V7l6 10V7',
      appliances:'M3 11l9-8 9 8M5 10v11h14V10M10 13v3m4-3v3M9 16h6q0 3-3 3t-3-3',
      remote:'M9 3h6q2 0 2 2v14q0 2-2 2H9q-2 0-2-2V5q0-2 2-2ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM10 15h.1m3.8 0h.1M10 18h.1m3.8 0h.1',
      Profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1',
      Photo:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 9v1m6-1v1m-6 4q3 3 6 0',
      Notes:'M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6M9 15l1-4 9-9 3 3-9 9ZM17 4l3 3',
      Settings:'M10 2h4l.6 2.8 2 .9 2.5-1.4 2 3.5-2.1 2v4.4l2.1 2-2 3.5-2.5-1.4-2 .9L14 22h-4l-.6-2.8-2-.9-2.5 1.4-2-3.5 2.1-2V9.8l-2.1-2 2-3.5 2.5 1.4 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
      Logout:'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5',
      Phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4M11 19h2',
      Retry:'M4 10a8 8 0 1 1 1 7M4 4v6h6'
    }
    function glass(b,key,label){
      if(b.title===label&&b.dataset.icon===key)return
      b.dataset.icon=key
      b.classList.add("glassKey")
      b.title=label;b.setAttribute("aria-label",label)
      b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[key]+'"/></svg>'
    }
    toggle.className="motionKey"
    root.append(toggle)
    const labelChecks = () => {
      glass(toggle,"Camera",!periodic?"Enable motion camera":checking?"Checking · Pause":"Pause motion camera")
      toggle.setAttribute("aria-pressed",String(periodic))
    }
    labelChecks()
    const stop = () => {
      clearTimeout(watchdog)
      checking = false
      labelChecks()
      generation++
      watching = busy = false
      stream?.getTracks().forEach(t => t.stop())
      video.srcObject = stream = null
      video.hidden = true
      el(".faces").textContent = "Face setup"

      cancelScan()
    }
    const logout = document.createElement("button")
    glass(logout,"Logout","Log out")
    el("nav").className="glassRail"
    el("nav").setAttribute("aria-label","Profile controls")
    glass(photoButton,"Photo","Photo test")
    logout.onclick = () => this.logout()
    el("nav").append(logout)
    const signIn = document.createElement("button")
    signIn.textContent = "Face sign-in"
    signIn.onclick = () => startCamera(true)
    cover.insertBefore(signIn, el(".switch"))
    signIn.hidden = true
    this.stopCamera?.()
    this.stopCamera = stop
    const members = () => names().filter(n => n !== "Guest")
    const notes = createMirrorNotes(root, () => this.active, members, glass)
    const prefKey = name => "MirrorLab.preferences.v1." + name
    const options = {
      fullDay:"24-hour clock", date:"Welcome date", art:"Sun and moon",
      clock:"Clock", calendar:"Calendar",
      compliments:"Compliments", preview:"Show drawings on dashboard",
      photo:"Photo test button"
    }
    const modules={
      pages:"Page navigation", borders:"Seasonal borders", weather:"Meteo weather",
      subway:"MTA subway alerts", bus:"MTA bus alerts",
      gestures:"Swipe gestures",jarvis:"Jarvis voice controls",newsfeed:"News headlines"
    }
    const extra=["Rain radar","Kitchen timer","Prayer times","Need list","Chores","Google calendar","Video player","YouTube","Transit departures","My commute","Notion calendar","Home Connect"]
    const external=["MMM-PublicTransit","MMM-MyCommute","MMM-NotionCalendar","MMM-HomeConnect2"]
    const connected=external.map(name=>config.modules.some(m=>m.module===name&&!m.disabled))
    const ids=["","weather","subway","bus","radar","timer","prayer","needs","chores","gcal","video","youtube","transit","commute","notion","appliances"]
    extra.forEach((title,n)=>modules[ids[n+4]]=title)
    const defaults = {greeting:"",accent:"#f4d798",fullDay:false,date:true,art:true,
      ...Object.fromEntries(ids.slice(4).map(id=>[id,true])),
      pages:true,borders:true,subway:true,bus:true,gestures:true,jarvis:true,
      clock:true,calendar:true,weather:true,compliments:true,newsfeed:true,preview:true,photo:true}
    let prefs
    const settings = document.createElement("div")
    settings.className = "picker preferences"
    settings.hidden = true
    settings.innerHTML = `<style>
      #mirrorWelcome .preferences {z-index:4;text-align:left}
      #mirrorWelcome .preferences .sheet {padding:5vh 6vw 110px}
      #mirrorWelcome .preferences h1 {font-size:34px;margin-bottom:16px;overflow-wrap:anywhere}
      #mirrorWelcome .preferences label {display:flex;gap:12px;align-items:center;justify-content:space-between;min-height:49px;border-bottom:1px solid #233739;font-size:18px}
      #mirrorWelcome .preferences input[type=checkbox] {width:23px;height:23px;accent-color:#b9ebde}
      #mirrorWelcome .moduleChoices {margin:16px 0 26px;background:#0b191c;border:1px solid #294645;border-radius:18px;padding:14px 20px}
      #mirrorWelcome .moduleChoices h2 {margin:0;font:600 21px sans-serif;color:#b9ebde;text-transform:none;letter-spacing:0}
      #mirrorWelcome .moduleChoices p {font:15px/1.4 sans-serif;color:#b4ccca;margin:8px 0}
      #mirrorWelcome .moduleChoices label {cursor:pointer}
      #mirrorWelcome .moduleChoices label:last-child {border:0}
      #mirrorWelcome .moduleChoices input[type=checkbox] {appearance:none;flex:none;width:46px;height:26px;background:#415051;border-radius:20px;padding:3px;margin:0;cursor:pointer}
      #mirrorWelcome .moduleChoices input:checked {background:#a5ebda}
      #mirrorWelcome .moduleChoices input:before {content:"";display:block;width:20px;height:20px;border-radius:50%;background:white}
      #mirrorWelcome .moduleChoices input:checked:before {transform:translateX(20px);background:#092320}
      #mirrorWelcome .preferences input[type=text] {width:100%;box-sizing:border-box;font-size:18px;margin:6px 0}
      #mirrorWelcome .preferences select {font:18px sans-serif;background:#142929;color:white;padding:6px;border-radius:8px}
      #mirrorWelcome .prefActions {position:fixed;bottom:0;left:0;right:0;background:#040c0e;display:flex;justify-content:center;gap:8px;padding:12px 0}
      #mirrorWelcome .prefActions button {padding:0 15px;font-size:17px}
      #mirrorWelcome .prefActions .savePrefs {background:#b9ebde;color:#092320}
      #mirrorWelcome .hello {overflow-wrap:anywhere;max-width:92%}
      #mirrorWelcome.noPreview .inkNote {display:none}
      body.hasMirrorNote.hideInk .module.compliments {visibility:visible}
    </style>
    <div class="sheet"><div class="date">Profile settings</div><h1></h1>
    <section class="moduleChoices"><h2>Dashboard modules</h2>
    <p>Choose what appears on this profile. Tap Save to apply.</p></section>
    <label for="mirrorGreeting">Greeting before your name</label>
    <input id="mirrorGreeting" type="text" maxlength="32" placeholder="Automatic by time of day">
    <label>Accent color<select><option value="#f4d798">Gold</option><option value="#b9ebde">Mint</option><option value="#ffc1d8">Rose</option><option value="#c8b9ff">Lavender</option><option value="#a9d7ff">Sky</option></select></label>
    <div class="fields"></div><small role="alert"></small></div>
    <div class="prefActions"><button class="resetPrefs">Defaults</button><button class="cancelPrefs">Cancel</button><button class="savePrefs">Save</button></div>`
    root.append(settings)
    const field = s => settings.querySelector(s)
    const moduleFields=field(".moduleChoices")
    for(const [id,title] of Object.entries(modules)){
      const label=document.createElement("label")
      label.innerHTML=title+'<input type="checkbox" role="switch" name="'+id+'">'
      moduleFields.append(label)
    }
    const updateHint=()=>{
      moduleFields.querySelector("p").textContent=field('[name="pages"]').checked
        ?"Choose what appears on this profile. Tap Save to apply."
        :"Home only. Transit tabs need navigation. Tap Save to apply."
    }
    moduleFields.onchange=updateHint
    for (const [id,title] of Object.entries(options)) {
      if(id==="clock") field(".fields").insertAdjacentHTML("beforeend",'<small class="date">Dashboard</small>')
      const label=document.createElement("label")
      label.innerHTML=title+'<input type="checkbox" name="'+id+'">'
      field(".fields").append(label)
    }
    const style = document.createElement("style")
    root.append(style)
    const gear = document.createElement("button")
    glass(gear,"Settings","Settings")
    el("nav").insertBefore(gear,logout)
    this.disposeStudio?.()
    const studio=window.mirrorStudio(root,settings,()=>this.active,glass)
    glass(profileButton,"Profile",this.active+" · Welcome")
    const toolbar=setupMirrorToolbar(el("nav"),()=>this.active)
    this.refreshHeadline=()=>setTimeout(()=>studio.tick(),400)
    const tabs=document.createElement("div")
    tabs.className="pageTabs"
    const summary=document.createElement("button")
    summary.className="cityWeather"
    summary.textContent="New York City · Weather"
    const hours=document.createElement("div")
    hours.className="hourStrip"
    const routeCfg=config.modules.find(m=>m.module==="MMM-PublicTransit")?.config
    const rider=()=>this.active===this.config.name?"local":this.active===routeCfg?.partner?"metro":""
    const allowed=i=>i===0||Boolean(prefs?.pages&&prefs[ids[i]]&&(i<12||connected[i-12])&&(i!==12||!routeCfg?.localSchedule||rider()))
    const ride=document.createElement("button")
    ride.className="rideHome"
    ride.hidden=true
    ride.style.cssText="white-space:pre-line;width:min(100%,680px);padding:8px 4px;color:#e8f3ff;background:#101a25ed;border:1px solid #ffffff33;border-radius:18px;font:500 clamp(13px,2.55vw,21px)/1.45 system-ui;font-variant-numeric:tabular-nums;pointer-events:auto"
    el(".musicDock").prepend(ride)
    ride.onclick=()=>go(12)
    const syncRide=()=>{
      ride.dataset.rider=cover.hidden&&routeCfg?.localSchedule&&allowed(12)?rider():""
      ride.hidden=!ride.dataset.rider
      root.classList.toggle("withRide",!ride.hidden)
      window.dispatchEvent(new Event("ride-change"))
    }
    const menu=document.createElement("section")
    menu.className="suiteMenu";menu.hidden=true
    const more=document.createElement("button")
    glass(more,"Menu","More pages")
    const showMenu=open=>{menu.hidden=!open;more.setAttribute("aria-expanded",String(open))}
    showMenu(false)
    more.onclick=()=>showMenu(menu.hidden)
    const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)")
    MM.getModules().withClass("MMM-pages").enumerate(m=>{m.config.animationTime=reduceMotion.matches?0:60})
    const go=this.choosePage=i=>{
      showMenu(false)
      if(!el(".inkApp").hidden)notes.close()
      this.sendNotification("PAGE_SELECT",allowed(i)?i:0)
    }
    summary.onclick=()=>go(1)
    root.addEventListener("mirror-weather",()=>go(1))
    let bar
    MM.getModules().withClass("MMM-Modulebar").enumerate(m=>{bar=m})
    const pageButtons=["Home","Weather","Subway","Bus",...extra].map((title,i)=>{
      const b=bar?.createButton(bar,i,{mirrorPage:i,title})||document.createElement("button")
      glass(b,i<4?title:ids[i],title)
      if(!bar)b.onclick=()=>go(i)
      ;(i<4?tabs:menu).append(b)
      return b
    })
    tabs.append(more)
    const link=(target,label,url)=>{
      const a=document.createElement("a");a.href=url;a.textContent=label;a.target="_blank";a.rel="noopener";target.append(a);return a
    }
    glass(link(menu,"Remote control","/remote.html"),"remote","Remote control")
    const manageList=link(root,"","")
    manageList.className="manageList";manageList.hidden=true
    const setupText=["Transit API key and stop IDs","Google Directions key and route","Notion integration and database","Home Connect client ID and pairing"]
    extra.slice(8).forEach((title,k)=>{
      if(connected[k])return
      const input=field('[name="'+ids[k+12]+'"]')
      input.disabled=true;input.parentElement.firstChild.textContent=title+" · setup needed"
      const hint=document.createElement("small");hint.textContent=setupText[k];input.parentElement.after(hint)
    })
    cover.before(tabs,summary,hours,menu,manageList)
    this.paintForecast=error=>{
      if(error){summary.textContent="Forecast unavailable · retrying";return}
      if(!this.forecast)return
      const {current:c,hours:rows}=this.forecast
      const value=Math.round(c.temp)+"°C · Feels "+Math.round(c.feels_like)+"° · "+c.humidity+"% humidity"
      root.dataset.forecast=value
      document.body.style.setProperty("--humidity",JSON.stringify(" · Humidity "+c.humidity+"%"))
      summary.textContent=value
      hours.replaceChildren()
      for(const h of rows){
        const item=document.createElement("div")
        item.textContent=new Date(h.dt*1000).toLocaleTimeString("en-US",{hour:"numeric"})+"\n"+Math.round(h.temp)+"°"
        hours.append(item)
      }
    }
    this.paintForecast()
    const phone=document.createElement("section")
    phone.className="phoneCard";phone.hidden=true;cover.before(phone)
    new ResizeObserver(()=>document.body.style.setProperty("--pair-height",phone.offsetHeight+"px")).observe(phone)
    let currentPair,epoch=0,poll
    const bridge=(route,options={})=>fetch("http://localhost:18769/"+route,{headers:{"X-Mirror":"pair"},...options})
    function disconnect(){
      epoch++;clearInterval(poll)
      if(currentPair)bridge("close?key="+currentPair,{keepalive:true}).catch(()=>{})
      currentPair=null;phone.hidden=true;phone.replaceChildren()
    }
    window.addEventListener("pagehide",disconnect)
    let mediaCommand=null,remoteBusy=false,lastCommand=""
    async function checkRemote(){
      if(remoteBusy||document.hidden||!root.isConnected)return
      remoteBusy=true
      const unlocked=()=>cover.hidden&&settings.hidden&&el(".stTools").hidden&&lab.hidden&&el(".inkApp").hidden&&picker.hidden&&this.active!=="Guest"
      const from=unlocked()?this.active:null
      const pages=from?[0,1,2,3,4,5,6,7,8,10,11].filter(allowed):[]
      try{
        const player=phone.querySelector("video,iframe[title]")
        const playing=player?this.lastPage:null
        const result=await bridge("remote",{method:"POST",body:JSON.stringify({from,pages,playing}),signal:AbortSignal.timeout(4000)})
        const cmd=await result.json()
        if(!cmd.id||cmd.id===lastCommand||!unlocked()||this.active!==from||!pages.includes(cmd.page))return
        lastCommand=cmd.id
        if(cmd.action){
          if(!player?.isConnected||this.lastPage!==cmd.page)return
          if(player.tagName==="VIDEO"){
            if(cmd.action==="pause")player.pause()
            else await player.play()
          }else player.contentWindow.postMessage(JSON.stringify({event:"command",func:cmd.action==="play"?"playVideo":"pauseVideo",args:[]}),"https://www.youtube.com")
          return
        }
        if(cmd.media)mediaCommand={id:cmd.id,page:cmd.page}
        if(cmd.page===this.lastPage){showMenu(false);if(cmd.media)pair(cmd.page)}
        else go(cmd.page)
      }catch{}finally{remoteBusy=false}
    }
    const remoteTimer=setInterval(checkRemote,350)
    async function pair(i){
      disconnect()
      if(![7,8,10,11].includes(i)||!cover.hidden)return
      const generation=epoch
      phone.hidden=false
      const image=document.createElement("img"),copy=document.createElement("div"),title=document.createElement("strong"),note=document.createElement("p"),refresh=document.createElement("button")
      title.textContent=({7:"Shopping list",8:"Family chores",10:"Send a video",11:"YouTube on the mirror"})[i]
      refresh.textContent="New code";refresh.onclick=()=>pair(i)
      note.textContent="Connecting…";copy.append(title,note,refresh);phone.append(image,copy)
      try{
        const extraQuery=mediaCommand?.page===i?"&command="+encodeURIComponent(mediaCommand.id):""
        mediaCommand=null
        const info=await (await bridge("pair?page="+i+extraQuery,{method:"POST"})).json()
        if(epoch!==generation)return
        if(!info.key)throw Error()
        currentPair=info.key
        const qr=window.qrcode(0,"M");qr.addData(info.url);qr.make()
        image.src=qr.createDataURL(7);image.alt="Scan with your phone"
        note.textContent="Scan on the same Wi-Fi to "+(i===11?"send a YouTube video with sound. Tap Play here.":i===10?"upload a video up to 150 MB.":"edit from your phone.")+" Code lasts 10 minutes."
        let version=0
        poll=setInterval(async()=>{
          if(generation!==epoch)return
          try{
            const response=await bridge("status?key="+info.key)
            if(!response.ok)throw Error()
            const status=await response.json()
            if(generation!==epoch||!status.version||status.version===version)return
            version=status.version
            const media=document.createElement(i===10?"video":"iframe")
            phone.querySelector("video,iframe")?.remove()
            copy.querySelector("a")?.remove()
            const youtube=i===11&&/^[a-zA-Z0-9_-]{11}$/.test(status.youtube||"")
            if(i===10){
              media.controls=true;media.autoplay=true;media.playsInline=true
              media.onerror=()=>note.textContent="Video format unavailable. Try H.264 MP4."
              media.src="http://localhost:18769/video?key="+info.key+"&v="+version
            }else if(youtube){
              media.title="YouTube video"
              media.allow="encrypted-media; fullscreen; picture-in-picture"
              media.allowFullscreen=true
              media.referrerPolicy="strict-origin-when-cross-origin"
              media.src="https://www.youtube.com/embed/"+status.youtube+"?playsinline=1&enablejsapi=1&origin="+encodeURIComponent(location.origin)
              link(copy,"Open in YouTube on this emulator ↗","https://www.youtube.com/watch?v="+status.youtube)
            }else{
              media.sandbox="allow-scripts";media.referrerPolicy="no-referrer";media.src=status.screen
            }
            image.hidden=true;note.textContent=youtube?"Tap Play here. Pause playback on your phone.":"Leave this page to disconnect.";refresh.textContent="Disconnect"
            phone.append(media)
          }catch{
            if(generation!==epoch)return
            clearInterval(poll);image.hidden=true;phone.querySelector("video,iframe")?.remove()
            note.textContent="Session ended. Tap New code to reconnect.";refresh.textContent="New code"
          }
        },2000)
      }catch{if(epoch===generation)note.textContent="Phone service unavailable. Check laptop Wi-Fi and restart Start-Phone.ps1."}
    }
    this.pageChanged=i=>{
      if(!allowed(i)){go(0);return}
      document.body.dataset.mirrorPage=String(i)
      document.querySelector(".region.top.center")?.scrollTo(0,0)
      pageButtons.forEach((b,n)=>b.setAttribute("aria-pressed",String(i===n)))
      more.setAttribute("aria-pressed",String(i>=4))
      document.querySelectorAll(".MMM-VideoPlayer video").forEach(v=>{if(i!==10)v.pause()})
      if(i!==11&&this.lastPage===11)this.sendNotification("MMM_REMOTEYOUTUBE_PAUSE")
      toolbar.cancel()
      const previous=this.lastPage
      this.lastPage=i
      manageList.hidden=i!==9
      manageList.href="https://calendar.google.com"
      manageList.textContent="Open Google Calendar ↗"
      pair(i)
      if(previous!==undefined&&previous!==i&&cover.hidden&&!reduceMotion.matches){
        const offset=i>previous?7:-7
        document.querySelectorAll(".region.top.center,#mirrorWelcome :is(.stBoard,.hourStrip,.phoneCard,.manageList,.musicDock,.cityWeather)").forEach(node=>{
          if(!node.getClientRects().length)return
          node.getAnimations().filter(a=>a.id==="mirror-page-in").forEach(a=>a.cancel())
          node.animate([{opacity:.35,translate:offset+"px 0"},{opacity:1,translate:"0 0"}],{id:"mirror-page-in",duration:60,easing:"cubic-bezier(.22,.75,.25,1)"})
        })
      }
      if(i===4)setTimeout(()=>window.dispatchEvent(new Event("resize")),120)
    }
    this.pageChanged(0)
    const voiceButton=document.createElement("button")
    voiceButton.className="jarvisSwitch"
    glass(voiceButton,"Mic","Start Jarvis")
    const voiceInfo=document.createElement("div")
    voiceInfo.className="jarvisInfo"
    voiceInfo.setAttribute("role","status")
    voiceInfo.hidden=true
    const rail=document.createElement("div")
    rail.className="glassRail";rail.setAttribute("role","group");rail.setAttribute("aria-label","Mirror controls")
    cover.before(rail,voiceInfo)
    rail.append(voiceButton,tabs)
    let voiceActive=false,noticeTimer,swipe
    const voice=action=>this.sendNotification("JARVIS_ACTION",action)
    const eligible=()=>cover.hidden&&this.active!=="Guest"&&settings.hidden&&el(".stTools").hidden&&lab.hidden&&!document.hidden
    this.voiceStatus=({text,active})=>{
      voiceActive=active
      glass(voiceButton,"Mic",active?"Stop microphone":"Start Jarvis")
      voiceButton.setAttribute("aria-pressed",String(active))
      clearTimeout(noticeTimer)
      voiceInfo.hidden=!text
      voiceInfo.textContent=text
      noticeTimer=setTimeout(()=>voiceInfo.hidden=true,5000)
    }
    voiceButton.onclick=()=>{
      if(voiceActive){voice("stop");return}
      if(eligible()&&prefs.jarvis&&confirm("Start local microphone listening? Say “Jarvis, weather”, “Jarvis, news” or “Jarvis, time”. Tap Stop mic to finish. “Jarvis, ask” requires separate GPT setup and confirmation."))voice("listen")
    }
    const check=document.createElement("button")
    check.textContent="Check voice model"
    check.style.cssText="font-size:15px;margin:10px 0;min-height:40px"
    check.onclick=()=>{if(!voiceActive)voice("check")}
    moduleFields.after(check)
    this.voiceCommand=command=>{
      if(!eligible()||!prefs.jarvis||!voiceActive)return
      const reply=text=>voice({reply:text})
      const page=({home:0,weather:1,forecast:1,subway:2,bus:3})[command]
      if(Number.isInteger(page)){
        if(!allowed(page))return reply("This page is turned off in Settings.")
        go(page)
        return reply(page===1?root.dataset.forecast||"Loading forecast":["Home","","Subway alerts","Bus alerts"][page])
      }
      if(command==="time"||command==="what time is it")return reply(new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}))
      if(["news","next headline","previous headline"].includes(command)&&prefs.newsfeed){
        go(0)
        if(command!=="news")this.sendNotification(command.startsWith("next")?"ARTICLE_NEXT":"ARTICLE_PREVIOUS")
        setTimeout(()=>{if(eligible()&&voiceActive)reply(document.querySelector(".MMM-anotherNewsFeed .newsfeed-title")?.textContent.trim()||"Waiting for headlines.")},500)
        return
      }
      reply("Try weather, time, news, home, bus or subway.")
    }
    this.movePage=dir=>{
      if(!prefs.gestures||!eligible())return
      const pages=ids.map((_,i)=>i).filter(allowed)
      const here=pages.indexOf(Number(document.body.dataset.mirrorPage))
      if(pages.length>1)go(pages[(here+(dir==="LEFT"?1:-1)+pages.length)%pages.length])
    }
    const begin=e=>{
      swipe=null
      if(!eligible()||!prefs.gestures||!menu.hidden||e.touches.length!==1||e.target.closest("input,select,textarea,canvas,video,.leaflet-container,.inkApp,.musicDock,.pageTabs,.picker,.jarvisSwitch"))return
      const t=e.touches[0]
      swipe={x:t.clientX,y:t.clientY,news:!!e.target.closest(".MMM-anotherNewsFeed,.newsWidget")}
    }
    const finish=e=>{
      const s=swipe;swipe=null
      if(!s||!eligible()||e.touches.length)return
      const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y
      if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.8)
        this.sendNotification("MIRROR_SWIPE",{direction:dx<0?"LEFT":"RIGHT",news:s.news})
    }
    document.addEventListener("touchstart",begin,{passive:true})
    document.addEventListener("touchend",finish,{passive:true})
    const resetPage=()=>{
      syncRide()
      document.body.classList.toggle("atWelcome",!cover.hidden)
      rail.hidden=!cover.hidden
      if(cover.hidden)rail.insertBefore(toggle,tabs)
      else root.append(toggle)
      if(!cover.hidden&&voiceActive)voice("stop")
      if(!cover.hidden&&document.body.dataset.mirrorPage!=="0")go(0)
    }
    const pageWatch=new MutationObserver(resetPage)
    pageWatch.observe(cover,{attributes:true,attributeFilter:["hidden"]})
    resetPage()
    this.disposeStudio=()=>{
      toolbar.dispose();clearInterval(remoteTimer);notes.dispose();pageWatch.disconnect();studio.dispose();clearTimeout(noticeTimer)
      document.removeEventListener("touchstart",begin);document.removeEventListener("touchend",finish)
      if(voiceActive)voice("stop")
    }
    const applyPreferences = () => {
      prefs={...defaults}
      try { Object.assign(prefs,JSON.parse(localStorage.getItem(prefKey(this.active)))) } catch {}
      gear.hidden=this.active==="Guest"
      el(".cover .date").hidden=!prefs.date
      el(".cover svg").style.display=prefs.art?"":"none"
      el(".name").style.color=prefs.accent
      el(".cover svg").style.stroke=prefs.accent
      el(".cover .enter").style.background=prefs.accent===defaults.accent?"#b9ebde":prefs.accent
      photoButton.hidden=!prefs.photo
      toolbar.restore()
      root.classList.toggle("noPreview",!prefs.preview)
      document.body.classList.toggle("hideInk",!prefs.preview)
      document.body.classList.toggle("hideSeasonalBorders",!prefs.borders)
      voiceButton.hidden=!prefs.jarvis||this.active==="Guest"
      if(voiceActive)voice("stop")
      showMenu(false)
      pageButtons.forEach((b,i)=>b.hidden=!allowed(i))
      tabs.hidden=!prefs.pages
      root.classList.toggle("homeOnly",tabs.hidden)
      document.body.classList.toggle("mirrorHomeOnly",tabs.hidden)
      if(!allowed(Number(document.body.dataset.mirrorPage)))go(0)
      style.textContent=["clock","calendar","weather","compliments","newsfeed"].filter(id=>!prefs[id])
        .map(id=>".module."+(id==="newsfeed"?"MMM-anotherNewsFeed":id==="calendar"?"calendar:not(.notionAgenda)":id)+"{display:none!important}").join("\n")
      MM.getModules().withClass("clock").enumerate(m=>{
        m.config.timeFormat=prefs.fullDay?24:12
        m.config.showPeriod=true
        m.updateDom(0)
      })
      studio.apply(prefs)
      syncRide()
      summary.hidden=!prefs.weather
      summary.disabled=!prefs.pages
    }
    const fill = values => {
      studio.fill(values)
      field("#mirrorGreeting").value=values.greeting
      field("select").value=values.accent
      for(const id of Object.keys({...options,...modules})){
        const input=field('[name="'+id+'"]')
        input.checked=!input.disabled&&values[id]
      }
      updateHint()
      field("[role=alert]").textContent=""
    }
    gear.onclick=()=>{
      if(voiceActive)voice("stop")
      lab.hidden=true
      field("h1").textContent=this.active
      fill(prefs)
      settings.hidden=false
      settings.scrollTop=0
    }
    field(".resetPrefs").onclick=()=>fill(defaults)
    field(".cancelPrefs").onclick=()=>{settings.hidden=true}
    field(".savePrefs").onclick=()=>{
      const next={greeting:field("#mirrorGreeting").value.trim(),accent:field("select").value}
      if(!studio.collect(next))return
      for(const id of Object.keys({...options,...modules}))next[id]=field('[name="'+id+'"]').checked
      try { localStorage.setItem(prefKey(this.active),JSON.stringify(next)) }
      catch { field("[role=alert]").textContent="Storage full. Changes were not saved."; return }
      settings.hidden=true
      applyPreferences()
      render()
    }
    applyPreferences()
    const enrolled = () => members().filter(n => localStorage.getItem(faceKey(n)))
    const refresh = () => {
      const saved = enrolled().includes(list.value)
      el(".record").textContent = saved ? "Face saved on this device" : "No face saved"
      el(".forget").hidden = !saved
      el(".forget").textContent = "Delete face"
      el(".captureFace").hidden = !stream || saved
      el(".previewFace").hidden = !!stream || saved
      el(".watch").hidden = !enrolled().length
    }
    const openSetup = () => {
      stop()
      render()
      list.replaceChildren(...members().map(n => new Option(n,n)))
      if (members().includes(this.active)) list.value = this.active
      setup.hidden = false
      info.textContent = "Camera off"
      refresh()
    }
    list.onchange = () => { stop(); info.textContent = "Camera off"; refresh() }
    el(".done").onclick = () => { stop(); setup.hidden = true; render() }
    el(".forget").onclick = e => {
      if (e.target.textContent === "Delete face") { e.target.textContent = "Confirm deletion"; return }
      localStorage.removeItem(faceKey(list.value))
      info.textContent = "Face deleted"
      refresh()
    }
    const describe = () => {
      const frame=document.createElement("canvas")
      frame.width=video.videoWidth;frame.height=video.videoHeight
      frame.getContext("2d").drawImage(video,0,0)
      return window.smaiDescribe(frame)
    }
    const detect=describe
    const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
    const rank = vector => enrolled().map(name => ({
      name, distance:distance(vector,JSON.parse(localStorage.getItem(faceKey(name))))
    })).sort((a,b)=>a.distance-b.distance)
    const fail = () => {
      stop()
      setup.hidden = true
      this.resetWelcome()
      show()
      message.textContent = "Camera or face model unavailable. Choose a profile manually."
    }
    const monitor = async token => {
      const id = this.scan
      let attempts = 0
      while (generation === token && this.scan === id) {
        const results = await describe()
        if (generation !== token || this.scan !== id) return
        if (results.length) {
          const [best,next] = results.length === 1 ? rank(results[0].descriptor) : []
          const matched = !!best && best.distance < .5 && (!next || next.distance-best.distance > .07)
            if (!matched && results.length === 1 && ++attempts < 3) {
              await new Promise(resolve => setTimeout(resolve,400))
              continue
            }
          this.finishScan({id,matched,name:best?.name})
          return
        }
        await new Promise(resolve => setTimeout(resolve,350))
      }
    }
    const pauseChecks = () => {
      this.sendNotification("MIRROR_MOTION",false)
      periodic = false
      clearInterval(interval)
      if (checking) stop()
      misses = 0
      labelChecks()
    }
    const unavailable = () => {
      pauseChecks()
      glass(toggle,"Retry","Camera unavailable · Retry")
    }
    const sample = async token => {
      const standby = !cover.hidden && this.active === "Guest"
      const frame = document.createElement("canvas")
      frame.width = video.videoWidth
      frame.height = video.videoHeight
      frame.getContext("2d").drawImage(video,0,0)
      stream.getTracks().forEach(t => t.stop())
      video.srcObject = stream = null
      const results = await window.smaiDescribe(frame)
      if (generation !== token) return
      stop()
      if (standby) {
        if (!results.length) return
        const [best,next] = results.length === 1 ? rank(results[0].descriptor) : []
        this.present = false
        this.beginScan()
        this.finishScan({id:this.scan,matched:!!best && best.distance < .5 && (!next || next.distance-best.distance > .07),name:best?.name})
      } else {
        misses = results.length ? 0 : misses+1
        if (misses >= 3) this.logout()
        labelChecks()
      }
    }
    let lastMotion=0
    this.motionFailed=unavailable
    this.motionSeen=()=>{
      if(!periodic||document.hidden)return
      lastMotion=Date.now()
      if(this.active==="Guest"&&!cover.hidden&&picker.hidden&&lab.hidden&&setup.hidden&&!watching&&!checking&&!this.scan&&enrolled().length){
        this.sendNotification("MIRROR_MOTION",false)
        startCamera("presence")
      }
    }
    const tick = () => {
      if(!periodic)return
      const ready=!document.hidden&&picker.hidden&&lab.hidden&&setup.hidden&&!watching&&!checking&&!this.scan
      this.sendNotification("MIRROR_MOTION",ready)
      if(this.active!=="Guest"&&Date.now()-lastMotion>60000)this.logout()
    }
    root.addEventListener("pointerdown",()=>{lastMotion=Date.now()},true)
    document.addEventListener("visibilitychange",tick)
    toggle.onclick = () => {
      if (periodic) return pauseChecks()
      periodic = true
      labelChecks()
      lastMotion=Date.now(); tick(); interval = setInterval(tick,2000)
    }
    root.addEventListener("pointerdown", e => { if (checking && e.target !== toggle) stop() },true)
    const startCamera = async auto => {
      this.sendNotification("MIRROR_MOTION",false)
      stop()
      const token = generation
      checking = auto === "presence"
      if (checking) {
        labelChecks()
        watchdog = setTimeout(unavailable,12000)
      } else if (auto) {
        setup.hidden = true
        watching = true
        this.present = false
        this.beginScan()
        el(".faces").textContent = "Stop camera"
      }
      info.textContent = "Starting camera…"
      try {
        const media = await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:640,height:480},audio:false})
        if (token !== generation) { media.getTracks().forEach(t => t.stop()); return }
        stream = media
        stream.getVideoTracks()[0].onended = () => { if (generation === token) checking ? unavailable() : fail() }
        video.hidden = false
        video.srcObject = stream
        await video.play()
        if (checking) {
          await new Promise(resolve => setTimeout(resolve,600))
          if (generation === token) await sample(token)
          return
        }
        if (!auto) {
          refresh()
          while (generation === token) {
            if (!busy) {
              const faces = await detect()
              if (generation !== token) return
              if (!busy) info.textContent = faces.length === 1 ? "One face detected. Ready to save." :
                faces.length ? "Please have only one person in view." : "Looking for a face…"
            }
            await new Promise(resolve => setTimeout(resolve,800))
          }
          return
        }
        await monitor(token)
      } catch { models = null; if (token === generation) checking ? unavailable() : fail() }
    }
    el(".previewFace").onclick = () => startCamera(false)
    el(".watch").onclick = () => startCamera(true)
    el(".faces").onclick = () => watching ? this.resetCamera() : openSetup()
    this.logout = this.resetCamera = () => {
      disconnect()
      clearTimeout(this.departure)
      this.departure = null
      stop()
      setup.hidden = true
      this.resetWelcome()
    }
    this.onArrival = () => {
      if (!document.hidden && !this.present && !watching && cover.hidden === false && picker.hidden && setup.hidden && this.active === "Guest" && enrolled().length) startCamera(true)
    }
    el(".captureFace").onclick = async () => {
      if (busy || !stream) return
      busy = true
      const token = generation
      info.textContent = "Checking face…"
      try {
        const results = await describe()
        if (token !== generation) return
        if (results.length !== 1) { info.textContent = "Show one face and try again."; return }
        const vector = results[0].descriptor
        if (rank(vector)[0]?.distance < .5) { info.textContent = "This face already has a profile."; return }
        localStorage.setItem(faceKey(list.value),JSON.stringify(Array.from(vector)))
        stop()
        info.textContent = "Saved. Start recognition when ready."
        refresh()
      } catch { if (token === generation) info.textContent = "Couldn’t save. Check camera and browser storage." }
      finally { if (token === generation) busy = false }
    }
    el(".enter").onclick = () => { this.present = true; cover.hidden = true }
    profileButton.onclick = () => { notes.close(); lab.hidden = true; cover.hidden = false; render() }
    photoButton.onclick = () => { lab.hidden = !lab.hidden }
    this.cleanupCamera?.()
    const leave = () => { if (document.hidden) { pauseChecks(); this.resetCamera() } }
    document.addEventListener("visibilitychange",leave)
    this.cleanupCamera = () => { pauseChecks(); document.removeEventListener("visibilitychange",leave) }
    clearInterval(this.timer)
    this.timer = setInterval(render, 10000)
    render()
    notes.close()
    return root
  },
  photoPanel() {
    const panel = document.createElement("section")
    panel.style.cssText = "position:fixed;left:4vw;right:4vw;bottom:4vh;background:#10181f;border:1px solid #394953;border-radius:24px;padding:20px;color:white;font:22px/1.4 sans-serif;text-align:center;pointer-events:auto;z-index:1000"
    panel.innerHTML = '<small style="color:#83dfcb">MIRROR LAB　/　ANDROID</small><h2>Guest</h2><div>Tap a profile or test photos</div>'
    const title = panel.querySelector("h2")
    const status = panel.querySelector("div")
    panel.style.bottom = "21vh"
    title.textContent = "Photo test"
    status.textContent = "Compare three sample photos"
    for (const label of ["Close","Test photos"]) {
      const btn = document.createElement("button")
      btn.textContent = label
      btn.style.cssText = "color:#071212!important;background:#bef6ed;border:0;border-radius:30px;padding:14px 20px;margin:15px 5px 0;font:20px sans-serif"
      btn.onclick = async () => {
        if (label === "Close") { panel.hidden = true; return }
        title.textContent = label
        const buttons = panel.querySelectorAll("button")
        buttons.forEach(b => b.disabled = true)
        try {
          const vectors = []
          for (const name of ["obama","obama2","biden"]) {
            status.textContent = "Reading photo " + (vectors.length+1) + " of 3"
            const img=new Image()
            img.src=this.file(name+".jpg")
            await img.decode()
            const frame=document.createElement("canvas")
            const scale=Math.min(1,640/img.width,480/img.height)
            frame.width=img.width*scale;frame.height=img.height*scale
            frame.getContext("2d").drawImage(img,0,0,frame.width,frame.height)
            const [result]=await window.smaiDescribe(frame)
            if (!result) throw Error("No face in "+name)
            vectors.push(result.descriptor)
          }
          const [a,b,c] = vectors
          const dist=v=>Math.hypot(...a.map((x,i)=>x-v[i]))
          const same=dist(b),other=dist(c)
          title.textContent = same < .5 && other >= .5 ? "Both checks passed" : "Check results"
          status.textContent = "Same person " + same.toFixed(3) + "  ·  Different person " + other.toFixed(3) + "  ·  Cutoff 0.50"
        } catch(e) { status.textContent = String(e) }
        finally { buttons.forEach(b => b.disabled = false) }
      }
      panel.append(btn)
    }
    return panel
  }
})




function setupMirrorToolbar(nav,profile){
  const buttons=[...nav.children]
  const key=name=>"MirrorLab.toolbar.v1."+name
  const hint=document.createElement("div")
  hint.className="toolbarHint"
  hint.setAttribute("role","status")
  hint.hidden=true
  nav.before(hint)
  let drag=null,blockClick=false,hideTimer
  function show(text){
    clearTimeout(hideTimer)
    hint.hidden=false
    hint.textContent=text
  }
  function layout(order){
    order.forEach((button,i)=>button.style.order=String(i))
  }
  function restore(){
    finish(false)
    let saved
    try{saved=JSON.parse(localStorage.getItem(key(profile())))}catch{}
    const order=new Set()
    if(Array.isArray(saved))for(const id of saved){
      const button=buttons.find(b=>b.dataset.icon===id)
      if(button)order.add(button)
    }
    buttons.forEach(b=>order.add(b))
    layout([...order])
  }
  function finish(commit){
    const d=drag
    if(!d)return
    drag=null
    clearTimeout(d.timer)
    if(!d.active)return
    nav.classList.remove("movingIcons")
    d.button.classList.remove("heldIcon")
    d.button.style.removeProperty("transform")
    hint.hidden=true
    if(!commit||profile()!==d.name){layout(d.initial);return}
    try{
      localStorage.setItem(key(d.name),JSON.stringify(d.order.map(b=>b.dataset.icon)))
    }catch{
      layout(d.initial)
      show("Could not save icon positions. Storage is full.")
      hideTimer=setTimeout(()=>hint.hidden=true,3000)
    }
  }
  nav.addEventListener("contextmenu",e=>e.preventDefault())
  nav.addEventListener("click",e=>{
    if(blockClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
  },true)
  nav.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0||drag)return
    blockClick=false
    const button=e.target.closest("button")
    if(!button||!buttons.includes(button))return
    const d=drag={button,id:e.pointerId,x:e.clientX,y:e.clientY,name:profile()}
    button.setPointerCapture(e.pointerId)
    d.timer=setTimeout(()=>{
      if(d!==drag||profile()!==d.name||!button.getClientRects().length)return finish(false)
      d.initial=buttons.slice().sort((a,b)=>Number(a.style.order)-Number(b.style.order))
      d.order=d.initial.slice()
      d.slots=d.initial.flatMap((b,i)=>{
        const rect=b.getBoundingClientRect()
        return rect.width?[{i,center:rect.left+rect.width/2}]:[]
      })
      d.start=d.slots.find(slot=>d.initial[slot.i]===button).center
      d.active=blockClick=true
      nav.classList.add("movingIcons")
      button.classList.add("heldIcon")
      show(button.title+" · Drag to move")
    },450)
  })
  nav.addEventListener("pointermove",e=>{
    const d=drag
    if(!d||d.id!==e.pointerId)return
    if(!d.active){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>10){blockClick=true;finish(false)}
      return
    }
    const x=Math.max(d.slots[0].center,Math.min(d.slots.at(-1).center,d.start+e.clientX-d.x))
    const target=d.slots.reduce((a,b)=>Math.abs(x-a.center)<=Math.abs(x-b.center)?a:b)
    const visible=d.slots.map(slot=>d.order[slot.i])
    const index=visible.indexOf(d.button),next=d.slots.indexOf(target)
    if(index!==next){
      visible.splice(index,1)
      visible.splice(next,0,d.button)
      d.slots.forEach((slot,i)=>d.order[slot.i]=visible[i])
      layout(d.order)
    }
    d.button.style.transform="translate("+ (x-target.center) +"px,-6px) scale(1.08)"
  })
  nav.addEventListener("pointerup",e=>{if(drag?.id===e.pointerId)finish(true)})
  for(const event of ["lostpointercapture","pointercancel"])nav.addEventListener(event,e=>{
    if(drag?.id===e.pointerId)finish(false)
  })
  const cancel=()=>finish(false)
  window.addEventListener("blur",cancel)
  return {restore,cancel,remove:name=>localStorage.removeItem(key(name)),dispose(){
    cancel();clearTimeout(hideTimer);window.removeEventListener("blur",cancel)
  }}
}

function dashboardNoteTimer(preview,current){
  const limit=120000
  const key=name=>"MirrorLab.notePreview.v1."+name
  let state,started=null,checkpoint=0
  function persist(){
    if(!state)return
    try{localStorage.setItem(key(state.name),JSON.stringify(state))}catch{}
    checkpoint=state.elapsed
  }
  function hide(){
    preview.hidden=true
    preview.replaceChildren()
    document.body.classList.remove("hasMirrorNote")
  }
  function pause(){
    if(started===null)return
    state.elapsed=Math.min(limit,state.elapsed+performance.now()-started)
    started=null
    persist()
    if(state.elapsed>=limit)hide()
  }
  function tick(){
    if(!state||preview.hidden)return
    const box=preview.getBoundingClientRect()
    const visible=!document.hidden&&current()===state.name&&document.body.dataset.mirrorPage==="0"&&
      box.width>0&&preview.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))
    if(!visible){pause();return}
    const now=performance.now()
    if(started===null)started=now
    const elapsed=state.elapsed+now-started
    if(elapsed>=limit){pause();return}
    if(elapsed-checkpoint>=10000){state.elapsed=elapsed;started=now;persist()}
  }
  function show(name,note){
    pause()
    hide()
    state=null
    if(!note)return false
    const id=note.id||String(note.time)
    let saved
    try{saved=JSON.parse(localStorage.getItem(key(name)))}catch{}
    if(saved&&saved.time>note.time)return false
    state=saved?.id===id?saved:{name,id,time:note.time,elapsed:0}
    if(state.elapsed>=limit)return false
    persist()
    preview.hidden=false
    document.body.classList.add("hasMirrorNote")
    return true
  }
  const interval=setInterval(tick,500)
  window.addEventListener("pagehide",pause)
  document.addEventListener("visibilitychange",tick)
  return {show,remove:name=>localStorage.removeItem(key(name)),dispose(){
    pause();clearInterval(interval)
    window.removeEventListener("pagehide",pause)
    document.removeEventListener("visibilitychange",tick)
  }}
}

function createMirrorNotes(root, current, members, glass) {
  const key = name => "MirrorLab.ink.v1." + name
  const read = name => {
    try { return JSON.parse(localStorage.getItem(key(name)) || "[]") }
    catch { return [] }
  }
  const save = (name,items) => {
    try { localStorage.setItem(key(name),JSON.stringify(items)); return true }
    catch { return false }
  }
  const launch = document.createElement("button")
  const nav = root.querySelector("nav")
  glass(launch,"Notes","Notes")
  nav.insertBefore(launch,nav.lastChild)
  const phoneLaunch=document.createElement("button")
  glass(phoneLaunch,"Phone","Pair companion")
  nav.insertBefore(phoneLaunch,nav.lastChild)
  const host = document.createElement("div")
  root.insertBefore(host,root.querySelector(".cover"))
  host.innerHTML = `
    <style>
      body.hasMirrorNote .module.compliments {visibility:hidden}
      #mirrorWelcome .inkNote {position:absolute;top:61%;left:44%;transform:translate(-50%,-26%);width:min(50vw,350px);padding:12px;background:#081615;border-color:#5a8580}
      #mirrorWelcome.withRide .inkNote {top:auto;bottom:calc(var(--dock-height,160px) + var(--dock-edge) + 1.5vh);left:56%;transform:none;width:min(36vw,320px)}
      #mirrorWelcome .inkNote img {display:block;width:100%;margin-top:5px}
      #mirrorWelcome .inkApp {position:absolute;inset:0;background:#050e10;pointer-events:auto;overflow:auto;padding:94px 5vw 22px}
      #mirrorWelcome .inkApp section {max-width:660px;margin:auto}
      #mirrorWelcome .inkRow {display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:14px 0}
      #mirrorWelcome .inkApp strong {font:italic 36px serif;color:#ffdda1}
      #mirrorWelcome .inkApp button {font-size:18px;padding:0 18px;background:#0b1c20}
      #mirrorWelcome .inkApp button.primary {background:#b9ebde;color:#092320}
      #mirrorWelcome .inkApp canvas,#mirrorWelcome .inkApp img {width:100%;display:block;aspect-ratio:2/1;background:#081616;border-radius:16px;border:1px solid #345753;box-sizing:border-box}
      #mirrorWelcome .inkApp canvas {touch-action:none;user-select:none}
      #mirrorWelcome .inkApp select {font:20px sans-serif;background:#142929;color:white;padding:10px;border-radius:12px}
      #mirrorWelcome .inkApp button.dot {padding:0;width:44px;min-height:44px;border:4px solid #050e10}
      #mirrorWelcome .inkApp button.dot[aria-pressed=true] {outline:2px solid white}
      #mirrorWelcome .inkApp small {color:#b1cbc5}
      #mirrorWelcome .inkApp article {margin:24px auto;border-top:1px solid #345753}
      #mirrorWelcome .inkApp [role=status] {color:#ffdda1}
    </style>
    <button class="inkNote" hidden></button>
    <div class="inkApp" hidden><section class="notePage">
      <div class="inkRow"><strong>Mirror notes</strong></div>
      <div class="inkRow"><label>To　<select aria-label="Recipient"></select></label><small class="sender"></small></div>
      <details><summary>Notes only</summary><div class="inkRow"><button class="pairAway">Pair phone · Away</button><button class="pairHome">Home Wi-Fi</button></div></details>
      <div class="pairNotes" hidden><img alt="One-time phone pairing code" style="max-width:230px;margin:auto;aspect-ratio:1;image-rendering:pixelated"><p></p></div>
      <canvas width="1000" height="500" aria-label="Draw a message"></canvas>
      <div class="inkRow colors"></div>
      <div class="inkRow"><button class="undo">Undo</button><button class="clear">Clear</button><button class="primary send">Leave note</button></div>
      <div role="status"></div><div class="inbox"></div>
    </section>
    <section class="companionPage" hidden>
      <strong>Pair companion</strong>
      <p class="pairOwner"></p>
      <small>Connect both devices to Tailscale. Scan the code with your phone, then save the page in Safari.</small>
      <div class="inkRow"><label>Send notes to　<select aria-label="Companion note recipient"></select></label></div>
      <div class="inkRow"><button class="primary companion">Show QR code</button><button class="revokeNotes">Unpair phones</button></div>
      <div role="status"></div>
      <div class="pairNotes" hidden><img alt="One-time companion pairing code" style="max-width:280px;margin:auto;aspect-ratio:1;image-rendering:pixelated"><p></p></div>
    </section></div>`
  const q = s => host.querySelector(s)
  const app=q(".inkApp"), preview=q(".inkNote"), canvas=q("canvas"), to=q("select")
  const previewTimer=dashboardNoteTimer(preview,current)
  const ctx=canvas.getContext("2d"), status=q("[role=status]")
  const strokes=[]
  let color="#b9ebde", pointer=null, owner="", cleared=false
  function paint() {
    ctx.clearRect(0,0,1000,500)
    ctx.lineWidth=9
    ctx.lineCap=ctx.lineJoin="round"
    for (const stroke of strokes) {
      ctx.strokeStyle=stroke.color
      ctx.beginPath()
      const [x,y]=stroke.points[0]
      ctx.moveTo(x+.01,y)
      for (const p of stroke.points) ctx.lineTo(...p)
      ctx.stroke()
    }
  }
  function point(e) {
    const box=canvas.getBoundingClientRect()
    strokes.at(-1).points.push([(e.clientX-box.left)*1000/box.width,(e.clientY-box.top)*500/box.height])
    paint()
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null) return
    pointer=e.pointerId
    canvas.setPointerCapture(pointer)
    strokes.push({color,points:[]})
    status.textContent=""
    cleared=false
    point(e)
  }
  canvas.onpointermove=e=>{if(e.pointerId===pointer)point(e)}
  canvas.onpointerup=e=>{if(e.pointerId===pointer){point(e);pointer=null}}
  canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null}
  function clear() { strokes.length=0; pointer=null; cleared=false; paint() }
  q(".undo").onclick=()=>{ strokes.pop();pointer=null;paint() }
  q(".clear").onclick=()=>{
    if(strokes.length && !cleared){cleared=true;status.textContent="Tap Clear again to erase the drawing.";return}
    clear();status.textContent=""
  }
  for(const [name,value] of Object.entries({Mint:color,Gold:"#ffce78",Rose:"#ff8eae",Blue:"#8ecbff",Lilac:"#c8a7ff",White:"#ffffff"})){
    const btn=document.createElement("button")
    btn.className="dot"
    btn.style.background=value
    btn.setAttribute("aria-label",name)
    btn.setAttribute("aria-pressed",String(color===value))
    btn.onclick=()=>{
      color=value
      for(const b of q(".colors").children)b.setAttribute("aria-pressed",String(b===btn))
    }
    q(".colors").append(btn)
  }
  const imageOf=n=>{
    const img=new Image()
    img.alt="Drawing from "+n.from
    img.src=n.png
    return img
  }
  function refresh() {
    const name=current(), items=name==="Guest"?[]:read(name)
    launch.hidden=phoneLaunch.hidden=name==="Guest"
    const unread=items.some(n=>!n.seen)
    launch.classList.toggle("unread",unread)
    glass(launch,"Notes",unread?"Notes · Unread messages":"Notes")
    if(previewTimer.show(name,items[0]))preview.append("From "+items[0].from,imageOf(items[0]))
    const inbox=q(".inbox")
    inbox.replaceChildren()
    if(!items.length)inbox.textContent="Notes left for you will appear here."
    for(const n of items){
      const card=document.createElement("article"), row=document.createElement("div")
      row.className="inkRow"
      const reply=document.createElement("button"), del=document.createElement("button")
      reply.textContent="Reply"
      reply.hidden=!members().includes(n.from)
      reply.onclick=()=>{hideCode();to.value=n.from;app.scrollTop=0;status.textContent="Replying to "+n.from}
      del.textContent="Delete"
      del.onclick=()=>{
        if(del.textContent==="Delete"){del.textContent="Confirm delete";return}
        if(save(name,items.filter(i=>i!==n)))refresh()
        else status.textContent="Could not delete this note."
      }
      row.append("From "+n.from,reply,del)
      const stamp=document.createElement("small")
      stamp.textContent=new Date(n.time).toLocaleString()
      card.append(row,imageOf(n),stamp)
      inbox.append(card)
    }
  }
  const notePage=q(".notePage"),companionPage=q(".companionPage")
  const companionTo=companionPage.querySelector("select"),companionStatus=companionPage.querySelector("[role=status]")
  let expiry,serial=0,pulling=false
  function hideCode(){clearTimeout(expiry);serial++;for(const pairing of host.querySelectorAll(".pairNotes")){pairing.hidden=true;pairing.querySelector("img").removeAttribute("src")}}
  async function noteAPI(action,data={}){
    const r=await fetch("http://localhost:18769/notes/"+action,{method:"POST",headers:{"X-Mirror":"pair"},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
    if(!r.ok)throw Error(r.status===503?"Sign into Tailscale on the laptop and phone, then request a new code.":"Notes service unavailable.")
    return r.json()
  }
  async function pairPhone(away,full=false){
    const page=full?companionPage:notePage
    const status=page.querySelector("[role=status]"),to=page.querySelector("select"),pairing=page.querySelector(".pairNotes")
    if(app.hidden||page.hidden||owner!==current()||!to.value)return
    hideCode()
    const id=serial,recipient=to.value
    status.textContent="Creating a one-time code…"
    try{
      const {url}=await noteAPI(away?"pair?away=1":"pair",{from:owner,to:recipient,away,full})
      if(id!==serial||app.hidden)return
      const qr=window.qrcode(0,"M");qr.addData(url);qr.make()
      pairing.querySelector("img").src=qr.createDataURL(7)
      pairing.querySelector("p").textContent=full?owner+" · Scan in Safari within 5 minutes. This pairs a phone for lists, media, controls and notes to "+recipient+". Keep this code private.":owner+" → "+recipient+" · Scan once within 5 minutes. Bookmark the page after it opens. Pairing lasts 90 days."
      pairing.hidden=false;status.textContent=""
      expiry=setTimeout(hideCode,300000)
    }catch(e){if(id===serial)status.textContent=e.message}
  }
  phoneLaunch.onclick=()=>{
    if(current()==="Guest"||document.body.dataset.mirrorPage!=="0"||!root.querySelector(".cover").hidden)return
    hideCode()
    owner=current()
    const recipients=members().filter(n=>n!==owner)
    companionTo.replaceChildren(...recipients.map(n=>new Option(n,n)))
    q(".pairOwner").textContent="Profile · "+owner
    companionStatus.textContent=recipients.length?"":"Add another family profile to pair for notes."
    q(".companion").disabled=!recipients.length
    notePage.hidden=true;companionPage.hidden=false
    if(root.classList.contains("homeOnly"))root.querySelector(".pageTabs").hidden=false
    app.hidden=false;app.scrollTop=0
  }
  companionTo.onchange=hideCode
  q(".companion").onclick=()=>pairPhone(true,true)
  q(".pairAway").onclick=()=>pairPhone(true)
  q(".pairHome").onclick=()=>pairPhone(false)
  to.addEventListener("change",hideCode)
  q(".revokeNotes").onclick=async()=>{
    const status=companionStatus
    if(!confirm("Revoke companion and Notes access for "+owner+"?"))return
    hideCode()
    try{await noteAPI("revoke",{from:owner});status.textContent="Phones unpaired."}
    catch(e){status.textContent=e.message}
  }
  async function pull(){
    if(pulling||!root.isConnected||document.hidden)return
    pulling=true
    try{
      const incoming=await noteAPI("pull"),ids=[]
      let changed=false
      for(const note of incoming){
        if(!members().includes(note.to)||!members().includes(note.from))continue
        const list=read(note.to)
        if(!list.some(n=>n.id===note.id)){
          if(!save(note.to,[note,...list])){status.textContent="Storage full. Delete old notes to receive more.";continue}
          if(note.to===current())changed=true
        }
        ids.push(note.id)
      }
      if(changed)refresh()
      if(ids.length)await noteAPI("ack",{ids})
    }catch{}finally{pulling=false}
  }
  const syncTimer=setInterval(pull,5000)
  function close(){
    hideCode()
    if(!app.hidden && root.classList.contains("homeOnly"))root.querySelector(".pageTabs").hidden=true

    app.hidden=true
    if(owner!==current() || !root.querySelector(".cover").hidden){clear();owner=""}
    refresh()
  }
  launch.onclick=preview.onclick=()=>{
    hideCode();notePage.hidden=false;companionPage.hidden=true
    if(current()==="Guest")return
    if(root.classList.contains("homeOnly"))root.querySelector(".pageTabs").hidden=false
    owner=current()
    const recipients=members().filter(n=>n!==owner)
    const previous=to.value
    to.replaceChildren(...recipients.map(n=>new Option(n,n)))
    if(recipients.includes(previous))to.value=previous
    q(".sender").textContent="From "+owner
    status.textContent=recipients.length?"":"Add another family profile to leave a note."
    const items=read(owner)
    if(items.some(n=>!n.seen))save(owner,items.map(n=>({...n,seen:true})))
    refresh()
    app.hidden=false
    app.scrollTop=0
  }
  q(".send").onclick=()=>{
    if(owner!==current()||!to.value||owner===to.value||!members().includes(to.value))return
    if(!strokes.length){status.textContent="Draw a note first.";return}
    const note={from:owner,time:Date.now(),png:canvas.toDataURL("image/png"),seen:false}
    if(!save(to.value,[note,...read(to.value)])){
      status.textContent="Storage full. Delete old notes and try again."
      return
    }
    clear()
    status.textContent="Left on "+to.value+"’s dashboard."
  }
  return {close,dispose(){previewTimer.dispose();clearInterval(syncTimer);hideCode()},removeInbox:name=>{try{previewTimer.remove(name);noteAPI("revoke",{from:name,away:true}).catch(()=>{});localStorage.removeItem(key(name));return true}catch{return false}}}
}

