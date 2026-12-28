// Local recognition for the Android port of MMM-WhisperGPT.
window.installJarvis=function(module){
 let model,loading,ctx,source,stream,processor,recognizer,session=0,armed=0,busy=false
 const wake=module.config.picovoiceWord.toLowerCase()
 const asset=file=>new URL(module.file(file),location.href).href
 const status=text=>module.sendNotification("JARVIS_STATUS",{text,active:!!ctx})
 const load=()=>{
  if(!loading)loading=(async()=>{
   if(!window.Vosk)await new Promise((ok,fail)=>{
    const s=document.createElement("script");s.src=asset("vosk.js");s.onload=ok;s.onerror=fail;document.head.append(s)
   })
   model=await Vosk.createModel(asset("voice.tar.gz"),-1)
   return model
  })().catch(e=>{loading=null;throw e})
  return loading
 }
 const stop=()=>{
  session++;armed=0;busy=false
  stream?.getTracks().forEach(t=>t.stop())
  processor?.disconnect();source?.disconnect();recognizer?.remove();ctx?.close()
  processor=source=stream=recognizer=ctx=null
  window.speechSynthesis?.cancel()
  status("")
 }
 const respond=text=>{
  status(text)
  if(window.speechSynthesis){
   const speech=new SpeechSynthesisUtterance(text)
   speech.lang="en-US";speechSynthesis.speak(speech)
  }
 }
 async function question(id){
  busy=true
  try{
   if(!window.MediaRecorder||!MediaRecorder.isTypeSupported("audio/webm"))throw Error()
   const headers={"X-Jarvis":"1"}
   const info=await fetch("/mirror-voice",{method:"POST",headers}).then(r=>r.json())
   if(id!==session)return
   if(!info.enabled){respond("GPT is not connected. Try weather, time, news or subway.");return}
   if(!confirm("Send your next eight seconds of audio to OpenAI for transcription and a GPT reply? API charges may apply."))return
   const rec=new MediaRecorder(stream,{mimeType:"audio/webm"})
   status("Ask now · recording 8 seconds")
   const audio=await new Promise((ok,fail)=>{
    rec.ondataavailable=e=>ok(e.data);rec.onerror=fail;rec.start()
    setTimeout(()=>{if(rec.state==="recording")rec.stop()},8000)
   })
   if(id!==session)return
   status("Waiting for GPT…")
   const r=await fetch("/mirror-voice",{method:"POST",headers,body:audio})
   if(!r.ok)throw Error()
   const {answer}=await r.json()
   if(id===session)respond(answer)
  }catch{if(id===session)status("Could not get a GPT reply. Check voice setup.")}
  finally{if(id===session)busy=false}
 }
 function hear(text,id){
  if(id!==session||busy||window.speechSynthesis?.speaking)return
  const parts=text.toLowerCase().trim().split(/\s+/)
  if(parts[0]===wake){
   module.socketNotificationReceived("KEYWORD_DETECTED",module.config.picovoiceWord)
   parts.shift()
   if(!parts.length){armed=Date.now()+8000;status("Listening for a command…");setTimeout(()=>{if(id===session&&armed&&Date.now()>=armed)status("Say Jarvis")},8100);return}
  }else if(Date.now()>armed)return
  armed=0
  const command=parts.join(" ")
  if(command==="stop listening"){stop();return}
  if(command==="ask"){question(id);return}
  module.sendNotification("JARVIS_COMMAND",command)
 }
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&ctx)stop()})
 return async action=>{
  if(action.reply){respond(action.reply);return}
  if(action==="stop"||ctx){stop();return}
  const id=++session
  try{
   if(action==="check"){
    status("Checking speech model…")
    await load()
    if(id===session)status("Local voice model ready")
    return
   }
   ctx=new AudioContext({sampleRate:16000})
   status("Starting Jarvis…")
   const mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}})
   if(id!==session){mic.getTracks().forEach(t=>t.stop());return}
   stream=mic
   await load()
   if(id!==session)return
   const phrases=["jarvis","weather","forecast","subway","bus","home","time","what time is it","news","next headline","previous headline","ask","stop listening","[unk]"]
   recognizer=new model.KaldiRecognizer(ctx.sampleRate,JSON.stringify(phrases))
   recognizer.on("result",m=>{if(m.result?.text)hear(m.result.text,id)})
   source=ctx.createMediaStreamSource(stream)
   processor=ctx.createScriptProcessor(4096,1,1)
   processor.onaudioprocess=e=>{if(id===session&&!busy)recognizer.acceptWaveform(e.inputBuffer)}
   source.connect(processor);processor.connect(ctx.destination)
   stream.getAudioTracks()[0].onended=()=>{if(id===session)stop()}
   await ctx.resume()
   if(id===session)status("Say Jarvis")
  }catch(e){
   if(id!==session)return
   stop()
   status(e.name==="NotAllowedError"?"Microphone permission needed":"Voice unavailable · check microphone and model")
  }
 }
}
