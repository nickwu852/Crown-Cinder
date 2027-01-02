// Non-musical effects for the visible action. The result score is independent.
// A single filtered noise buffer supplies rushing air, armour and impacts.
import {eclipseTime} from './cues.mjs'
let noise
export function performanceEffects(ac,bus,plan,start){
  if(!noise||noise.sampleRate!==ac.sampleRate){
    noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.98),ac.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  const sources=[]
  const sweep=(offset,duration,attack,from,to,volume,pan=0,end=pan)=>{
    const src=ac.createBufferSource(),filter=ac.createBiquadFilter()
    const out=ac.createGain(),side=ac.createStereoPanner()
    const t=start+offset
    src.buffer=noise
    filter.type='bandpass'
    filter.Q.value=.93
    filter.frequency.setValueAtTime(from,t)
    filter.frequency.exponentialRampToValueAtTime(to,t+duration)
    out.gain.setValueAtTime(.0001,t)
    out.gain.linearRampToValueAtTime(volume,t+attack)
    out.gain.exponentialRampToValueAtTime(.0001,t+duration)
    side.pan.setValueAtTime(pan,t)
    side.pan.linearRampToValueAtTime(end,t+duration)
    src.connect(filter).connect(out).connect(side).connect(bus)
    src.start(t,Math.random()*(.97-duration),duration)
    src.onended=()=>{src.disconnect();filter.disconnect();out.disconnect();side.disconnect()}
    sources.push(src)
  }
  const {draw,impact,winner,alt}=plan
  const side=winner<7?-.55:.55
  function thud(t,weight,pan){
    sweep(t,.48,.017,161,49,1.15*weight,pan)
    sweep(t,.13,.003,1121,214,.24*weight,pan)
  }
  if(draw){
    for(const i of [-1,1])sweep(.72,.89,.57,525,2430,.065,.59*i,0)
    sweep(1.48,.57,.02,3083,1455,.086)
    sweep(2.22,.63,.19,1543,437,.11)
  }else{
    sweep(.33,.76,.37,221,1274,.125,side)
    if(winner===10){
      sweep(1.04,.5,.17,1400,114,.392,side,.18)
      thud(1.41,.45,side)
      const burst=eclipseTime(plan)
      sweep(1.45,burst-1.45,.17,580,2273,.145,side,0)
      thud(burst,.54,0)
      for(let i=0;i<5;i++)sweep(burst+.22+.19*i,.56,.32,1974,231,.078,.56,-.48)
      sweep(burst+.17,.81,.62,631,143,.54,0,-.56)
      if(alt)for(let i=0;i<3;i++)thud(impact+.15+i*.17,.41,-.27+i*.27)
      thud(3.72,.6,side)
    }else if([1,3,8].includes(winner)){
      thud(1.23,.56,side)
      thud(1.88,.42,0)
    }else if([0,2,4,7].includes(winner)){
      sweep(1.03,.58,.21,2176,270,.24,side,0)
      sweep(1.65,.5,.18,1650,395,.16,side,0)
    }else{
      sweep(.79,.95,.49,227,2343,.074,side,0)
      sweep(1.52,.64,.16,3483,591,.09)
    }
    if(winner!==10)sweep(impact-.76,.88,.6,1429,307,.167,0,-side)
    thud(impact,winner===10?1.14:.8,-side)
    sweep(impact+.03,.87,.058,541,90,.43,-side)
    sweep(impact+.11,.72,.035,2669,961,.055,-side*.69)
  }
  return time=>{for(const src of sources)src.stop(time)}
}
