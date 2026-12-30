// Short, non-musical wooden taps made from a filtered noise burst.
let context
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
  src.connect(filter).connect(envelope).connect(ac.destination)
  src.start(t)
}
export function sound(action){
  try{
    context??=new AudioContext()
    if(context.state==='suspended')context.resume().catch(()=>{})
    if(action==='capture')tap(0,420,.58)
    tap(action==='capture'?.055:0,action==='piece'?820:1250,action==='click'?.13:.34)
    if(action==='check')tap(.11,1770,.25)
  }catch{ /* Muted or unavailable audio should not block play. */ }
}
