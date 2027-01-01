import {performanceEffects} from './cast/foley.mjs'

// All clips live in resources/app/score. Web Audio loops on the sample
// boundary, and the music clock never depends on the animation frame rate.
export const soundtrack=[
  ['wood','Acorn & Thistle',90],['citadel','Above the Clouds',100],
  ['stars','The Queen’s Orrery',80],['ash','Embers at Rest',90],
  ['library','By Lanternlight',90]
]
const outcomes=['win','draw','loss']
let context,music,duck,fx,active,requested=null,wanted=null,reading=false,serial=0
let prefs={sound:false,music:false,volume:0},volumeKey='',cue
const shortClips=new Map()
const fade=(param,target,time)=>{
  const start=context.currentTime
  param.cancelAndHoldAtTime(start)
  param.linearRampToValueAtTime(target,start+time)
}
function init(){
  if(context)return context
  const ac=context=new AudioContext({latencyHint:'interactive',sampleRate:48000})
  music=ac.createGain()
  duck=ac.createGain()
  fx=ac.createGain()
  music.connect(duck).connect(ac.destination)
  fx.connect(ac.destination)
  music.gain.value=0
  duck.gain.value=1
  fx.gain.value=prefs.sound?1:0
  const resume=()=>{
    if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{})
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)ac.suspend().catch(()=>{})
    else resume()
  })
  document.addEventListener('pointerdown',resume)
  document.addEventListener('keydown',resume)
  resume()
  return ac
}
async function load(id){
  const data=await window.cinder.score(id)
  return context.decodeAudioData(data)
}
function retire(seconds){
  if(!active)return
  const {node,gain}=active
  active=null
  fade(gain.gain,0,seconds)
  node.stop(context.currentTime+seconds+.01)
}
async function playMusic(){
  // Coalesce rapid realm changes. Only the playing and incoming loop need
  // decoded buffers. Previous tracks are released after their fade.
  if(reading)return
  reading=true
  try{
    while(wanted&&wanted!==active?.id){
      const id=wanted
      const buffer=await load(id)
      if(id!==wanted)continue
      const node=context.createBufferSource(),gain=context.createGain()
      node.buffer=buffer
      node.loop=true
      node.connect(gain).connect(music)
      gain.gain.value=0
      node.onended=()=>{node.disconnect();gain.disconnect()}
      const switching=!!active
      retire(.95)
      active={id,gain,node}
      node.start()
      fade(gain.gain,1,switching?1.1:.55)
    }
  }catch(error){
    retire(.2)
    requested=null
    console.warn('Music unavailable',error.message)
  }finally{reading=false}
}
function getCue(id){
  if(!shortClips.has(id))shortClips.set(id,load(id).catch(()=>{shortClips.delete(id);return null}))
  return shortClips.get(id)
}
export function mix(settings,scenery,inMatch=false){
  try{
    prefs=settings
    if(!context&&!prefs.sound&&!prefs.music)return
    init()
    const volume=Math.min(100,Math.max(0,Number(prefs.volume)||0))/100
    const key=[prefs.sound,prefs.music,volume].join('/')
    if(key!==volumeKey){
      fade(fx.gain,prefs.sound?1:0,.045)
      fade(music.gain,prefs.music?volume:0,.1)
      volumeKey=key
      if(!prefs.sound)stopResult()
    }
    const id=prefs.music&&volume>0?soundtrack[scenery][0]:null
    if(id!==requested){
      requested=wanted=id
      if(id)playMusic()
      else retire(.12)
    }
    if(inMatch&&prefs.sound)outcomes.forEach(getCue)
  }catch{ /* A missing output device must never interrupt play. */ }
}
export function stopResult(){
  serial++
  if(!cue)return
  const {node,gain,stopEffects}=cue
  cue=null
  fade(gain.gain,0,.15)
  node.stop(context.currentTime+.17)
  stopEffects?.(context.currentTime+.17)
  fade(duck.gain,1,.45)
}
// Keep the picture on the same clock as the sting and the impacts.
// A replacement or skipped take invalidates the previous clock.
export async function resultCue(id,plan){
  if(!prefs.sound||!outcomes.includes(id)||!context)return
  try{
    stopResult()
    const stamp=serial,buffer=await getCue(id)
    if(!buffer||stamp!==serial||!prefs.sound)return
    const node=context.createBufferSource(),gain=context.createGain()
    const now=context.currentTime
    node.buffer=buffer
    node.connect(gain).connect(fx)
    gain.gain.value=.75
    cue={node,gain}
    node.onended=()=>{node.disconnect();gain.disconnect();if(cue?.node===node)cue=null}
    fade(duck.gain,.2,.08)
    duck.gain.setValueAtTime(.2,now+buffer.duration*.61)
    duck.gain.linearRampToValueAtTime(1,now+buffer.duration)
    const downbeat=now+.04
    node.start(downbeat)
    if(plan)cue.stopEffects=performanceEffects(context,gain,plan,downbeat)
    return ()=>serial===stamp&&context.state==='running'?context.currentTime-downbeat:null
  }catch{ /* The score is optional. */ }
}

// Short wooden clicks from a filtered noise burst.
function tap(offset,frequency,volume){
  const ac=context,t=ac.currentTime+offset
  const src=ac.createBufferSource()
  const data=ac.createBuffer(1,Math.floor(ac.sampleRate*.112),ac.sampleRate)
  const samples=data.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  src.buffer=data
  const filter=ac.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=frequency
  filter.Q.value=2.1
  const envelope=ac.createGain()
  envelope.gain.setValueAtTime(.001,t)
  envelope.gain.exponentialRampToValueAtTime(volume,t+.002)
  envelope.gain.exponentialRampToValueAtTime(.001,t+.093)
  src.connect(filter).connect(envelope).connect(fx)
  src.start(t)
}
export function sound(action){
  if(!prefs.sound)return
  try{
    init()
    if(action==='capture')tap(0,420,.58)
    tap(action==='capture'?.055:0,action==='piece'?820:1250,action==='click'?.13:.34)
    if(action==='check')tap(.11,1770,.25)
  }catch{ /* Muted or unavailable audio should not block play. */ }
}
