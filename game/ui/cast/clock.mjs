// The picture and the scheduled cues share Web Audio time. A busy renderer
// may drop a frame, but cannot accumulate drift. A silent or stalled device
// must never hold the result card hostage. Wall time takes over from the last
// displayed pose without making the action jump backwards.
export function playbackClock(start,readAudio,onStall){
  let stamp=start,seconds=0
  function read(now){
    const elapsed=Math.max(0,now-stamp)/1000
    if(readAudio){
      const sound=readAudio()
      if(Number.isFinite(sound)&&sound>seconds){
        stamp=now
        return seconds=sound
      }
      if(elapsed<.25)return seconds
      readAudio=null
      onStall?.()
    }
    stamp=Math.max(now,stamp)
    return seconds+=elapsed
  }
  return {read,resume(now){stamp=now}}
}
