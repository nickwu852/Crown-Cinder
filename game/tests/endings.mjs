// Extended packaged-game pass. Each shot goes through Watch endings and a
// completed rated game. No mutation of the game clock or of the saved result.
import assert from 'node:assert/strict'
import {launch,newHome,seed,read} from './launch.mjs'
import {fixture,promotion,endingCase} from './fixtures.mjs'
import {fresh} from '../domain/kingdoms.mjs'
import {performancePlan} from '../ui/cast/performance.mjs'

const selected=process.argv.slice(2).map(Number)
for(let i=0;i<12;i++){
  if(selected.length&&!selected.includes(i))continue
  const {hero,world,mood}=endingCase(i)
  const db=fresh(),home=newHome()
  db.rating=db.peak=1900
  Object.assign(db.settings,{music:false,appearance:hero})
  const opening={win:promotion,loss:'e4 c5 Nf3 d6',draw:'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1'}
  fixture(opening[mood],{db,world,color:mood==='draw'?'b':'w'})
  seed(home,db)
  const {app,click,move,verify,page,wait,shot}=await launch(home)
  try{
    await click('lobby')
    await wait('.actor.ready canvas')
    const before=read(home)
    await page.evaluate(()=>{
      // Observe the real Web Audio schedule alongside the painted frames.
      const start=AudioBufferSourceNode.prototype.start
      window.recordings=[]
      AudioBufferSourceNode.prototype.start=function(...args){
        const result=start.apply(this,args)
        const t=args[0]
        if(this.loop||t==null)return result
        if(this.buffer.duration>1){
          const element=document.querySelector('.film-track i')
          if(!element)return result
          const ac=this.context
          const recording={title:document.querySelector('#performance-title').textContent,
            effects:[],samples:[]}
          window.recordings.push(recording)
          const observer=new MutationObserver(()=>{
            if(!element.isConnected){observer.disconnect();return}
            const x=Number(element.style.transform.slice(7,-1))
            recording.samples.push([x,ac.currentTime-t])
            if(x>=1)observer.disconnect()
          })
          observer.observe(element,{attributes:true,attributeFilter:['style']})
          window.downbeat=t
        }else if(this.buffer.duration>.9)window.recordings.at(-1)?.effects.push(t-window.downbeat)
        return result
      }
    })
    const play=async(preview,take)=>{
      const plan=performancePlan(hero,world,mood,take)
      await wait(`dialog.film[open][data-mood="${mood}"][data-take="${take+1}"]`)
      assert.equal(await page.locator('#performance-title').innerText(),plan.name)
      if(process.env.CAPTURE_ENDINGS){
        await page.waitForFunction(x=>Number(document.querySelector('.film-track i')?.style.transform.slice(7,-1))>x,
          (take?2.01:1.33)/plan.duration)
        await shot('ending-'+(preview?'preview':'match')+'-'+i+'-'+take)
      }
      await wait(preview?'.film[data-status="finished"]':'.end-card')
      const rec=await page.evaluate(()=>window.recordings.at(-1))
      assert.equal(rec?.title,plan.name)
      const beat=plan.draw?1.48:plan.impact
      assert.ok(rec.effects.some(t=>Math.abs(t-beat)<1e-5),'No sound at '+beat)
      const visible=rec.samples.find(([x])=>x*plan.duration>=beat)
      assert.ok(visible&&rec.samples.length>4,'No visible impact')
      // Log device/renderer delay without making audio latency a CI gate.
      const skew=Math.round((visible[1]-visible[0]*plan.duration)*1000)
      console.log(plan.name,preview?'preview':'match',rec.samples.length+' frames',skew+' ms at contact')
    }
    await click('theatre')
    if(mood!=='loss')await click('film-mood',mood)
    await play(true,0)
    await click('film-take')
    await play(true,1)
    await click('film-exit')
    assert.deepEqual(read(home),before)
    await click('resume')
    await wait('#board')
    if(mood==='loss'){
      await click('resign')
      await click('confirm-resign')
    }else await move(mood==='win'?'e7f8r':'f6g8')
    await play(false,0)
    const end=read(home)
    assert.equal(end.games[0].id,before.active.id)
    assert.equal(end.active,null)
    assert.equal(end.rated,1)
    await click('encore')
    await play(false,1)
    // Stockfish can finish its post-game review during the encore.
    // Only its analysis and Merlin’s accompanying text may change.
    function progress(db){
      const {review,chat,...game}=db.games[0]
      return {...db,games:[game,...db.games.slice(1)]}
    }
    assert.deepEqual(progress(read(home)),progress(end))
    verify()
  }finally{await app.close()}
}
