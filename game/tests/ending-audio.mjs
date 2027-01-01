import {strict as assert} from 'node:assert'
import {launch,newHome,seed,read,traceClips} from './launch.mjs'
import {fresh} from '../domain/kingdoms.mjs'
import {fixture} from './fixtures.mjs'

// Exercise the renderer with a late decode and an interrupted output
// device. The operating system’s volume and playback settings are untouched.
const home=newHome(),db=fresh()
db.settings.music=false
fixture('e4 c5 Nf3 d6',{db,world:3})
seed(home,db)
const {app,page,click,wait,verify}=await launch(home)
try{
  await click('lobby')
  await wait('.actor.ready canvas')
  const original=read(home)
  await traceClips(page)
  // Both previews request the same pending buffer. When decoding finally
  // completes, neither obsolete cue should play over the silent fallback.
  await page.evaluate(()=>{
    const decode=AudioContext.prototype.decodeAudioData
    const pending=[]
    window.finishAudio=()=>{
      AudioContext.prototype.decodeAudioData=decode
      for(const release of pending)release()
      return pending.length
    }
    AudioContext.prototype.decodeAudioData=async function(...args){
      await new Promise(resolve=>pending.push(resolve))
      return decode.apply(this,args)
    }
  })
  await click('theatre')
  await wait('dialog.film[open]')
  await page.waitForFunction(()=>Number(document.querySelector('.film-track i').style.transform.slice(7,-1))>.13)
  await click('film-take')
  await page.waitForFunction(()=>Number(document.querySelector('.film-track i').style.transform.slice(7,-1))>.14)
  assert.equal(await page.evaluate(()=>window.finishAudio()),1)
  await wait('dialog.film[data-status=finished]')
  assert.equal(await page.evaluate(()=>window.clips.length),0)
  // A prepared replay can still use the track. Interrupt only its clock.
  await click('film-replay')
  await page.waitForFunction(()=>window.clips.length>0&&window.audio.state==='running'&&Number(document.querySelector('.film-track i').style.transform.slice(7,-1))>.17)
  await page.evaluate(()=>window.audio.suspend())
  await wait('dialog.film[data-status=finished]')
  assert.equal(await page.evaluate(()=>window.clips.length),1)
  await page.evaluate(()=>window.audio.resume())
  await page.waitForFunction(()=>window.clips.every(c=>c.ended))
  await click('film-exit')
  assert.deepEqual(read(home),original)
  // The post-game path must still unlock the result and Merlin’s review.
  await click('resume')
  await wait('#board')
  await click('resign')
  await click('confirm-resign')
  await wait('dialog.film[open]')
  await page.waitForFunction(()=>window.clips.length>1&&window.audio.state==='running'&&Number(document.querySelector('.film-track i').style.transform.slice(7,-1))>.17)
  await page.evaluate(()=>window.audio.suspend())
  await wait('.end-card')
  const end=read(home)
  assert.equal(end.rated,1)
  assert.equal(end.games[0].id,original.active.id)
  await page.evaluate(()=>window.audio.resume())
  await page.waitForFunction(()=>window.clips.every(c=>c.ended))
  await click('review')
  await wait('.takeaway')
  verify()
  console.log('Late decode across two takes, early cue cancellation, suspended audio, rated result and review passed.')
}finally{await app.close()}
