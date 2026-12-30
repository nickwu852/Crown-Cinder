import {strict as assert} from 'node:assert'
import {newHome,seed,launch,read,traceClips} from './launch.mjs'
import {fresh,ranks,badges} from '../domain/kingdoms.mjs'
import {chatItem} from '../domain/play.mjs'
import {fixture} from './fixtures.mjs'

async function beforeTitle({page,shot}){
  const credit=page.locator('#prologue')
  assert.match(await credit.innerText(),/Stockfish 19/i)
  assert.match(await credit.innerText(),/Fishtest volunteers/)
  assert.equal(await page.locator('.welcome').count(),0)
  assert.deepEqual(await credit.evaluate(el=>[getComputedStyle(el).backgroundColor,
    getComputedStyle(el.querySelector('h1')).color]),['rgb(0, 0, 0)','rgb(255, 255, 255)'])
  await traceClips(page)
  await shot('stockfish-credit')
  // Let this copy advance by itself. launch() tests the skip button elsewhere.
}
const home=newHome(),profile=fresh()
profile.rating=profile.peak=985
const {g}=fixture('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1',{db:profile,color:'b',world:2})
const oldAnswer=('On the second move, your knight could return from f6 to g8. Consider how that changes control of the middle. ').repeat(9)+'End of the saved lesson.'
g.chat.push(chatItem('self','An older question',7),chatItem('coach',oldAnswer,7))
seed(home,profile)
const {app,page,click,control,wait,shot,move,dimensions,verify}=await launch(home,false,beforeTitle)
try{
  await page.waitForFunction(()=>window.clips[0]?.loop&&window.audio.state==='running')
  assert.equal(await page.getAttribute('body','data-world'),'4')
  const clips=()=>page.evaluate(()=>window.clips)
  assert.equal((await clips()).length,1)
  await click('music')
  await page.waitForFunction(()=>window.clips[0].ended)
  assert.equal(read(home).settings.music,false)
  assert.equal(read(home).settings.sound,true)
  await click('music')
  await page.waitForFunction(()=>window.clips.length===2)
  await click('settings')
  await page.locator('#volume').press('Home')
  assert.equal(read(home).settings.volume,0)
  await click('close')
  assert.equal(await control('music').getAttribute('aria-pressed'),'false')
  await click('music')
  assert.equal(read(home).settings.volume,40)
  await page.waitForFunction(()=>window.clips.length===3)
  await click('lobby')
  await page.waitForFunction(()=>window.clips.length===4)
  await click('journey')
  assert.equal(await control('sheet').count(),7)
  assert.equal(await page.locator('.armour button:disabled').count(),5)
  assert.equal(await page.locator('.armour button:disabled b').first().innerText(),'Unknown')
  assert.match(await page.locator('.armour button:disabled .sprite').first().evaluate(el=>getComputedStyle(el).filter),/brightness\(0\)/)
  const all=await page.locator('.badges').innerText()
  for(const [id,name,desc] of badges.filter(b=>['ash','elite'].includes(b[0]))){
    assert.ok(all.includes(name),id)
    assert.ok(!all.includes(desc),id)
  }
  assert.equal(await page.getByText('Secret achievement',{exact:true}).count(),2)
  await page.locator('.armour').scrollIntoViewIfNeeded()
  await shot('unlocks')
  await click('sheet',0)
  const img=page.locator('.sheet-frame img')
  await img.evaluate(el=>el.decode())
  assert.ok(await img.evaluate(el=>el.naturalWidth>1000))
  await shot('apprentice')
  await click('zoom')
  await wait('.sheet-frame.zoomed')
  await page.locator('.zoom-label').click()
  await page.keyboard.press('ArrowRight')
  await img.evaluate(el=>el.decode())
  assert.equal(await page.locator('#dialog-title').innerText(),ranks[1].name)
  assert.equal(await control('browse','1').isDisabled(),true)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#dialog-title').innerText(),ranks[1].name)
  await click('close')
  await click('lobby')
  await click('resume')
  await wait('.actor.ready canvas')
  // Record at animation start. A slow driver can take longer to deliver
  // a screenshot than the banner's entire time on screen.
  await page.evaluate(()=>{
    window.banners=[]
    const box=document.getElementById('achievements')
    box.addEventListener('animationstart',event=>{
      const {x,y}=box.getBoundingClientRect()
      window.banners.push({effect:event.animationName,label:event.target.querySelector('b')?.textContent,
        right:x>innerWidth*.65,top:y<innerHeight*.1})
    })
  })
  await move('f6g8')
  await wait('.end-card')
  assert.match(await page.locator('.end-card').innerText(),/Threefold repetition/i)
  assert.equal(await page.locator('.actor[data-action-state=draw]').count(),2)
  await page.waitForFunction(()=>window.banners.length)
  assert.deepEqual(await page.evaluate(()=>window.banners[0]),
    {effect:'slide-award',label:'First steps',right:true,top:true})
  await page.waitForFunction(()=>window.clips.some(c=>!c.loop))
  await shot('draw')
  await click('encore')
  await page.waitForFunction(()=>window.clips.filter(c=>!c.loop).length===2)
  const cues=(await clips()).filter(c=>!c.loop)
  assert.ok(cues.every(c=>Math.abs(c.seconds-3.8)<.05))
  assert.equal(cues[0].code,cues[1].code)
  await click('review')
  await wait('.takeaway')
  await page.waitForFunction(()=>window.clips.at(-1).loop)
  await page.keyboard.press('3')
  assert.match(await page.locator('.speech').innerText(),/same position occurred three times/)
  assert.equal(await page.locator('input,textarea,.bubble').count(),0)
  await dimensions(960,640)
  await click('tab','journal')
  await page.locator('.journal-entry').filter({hasText:'An older question'}).click()
  await wait('.page-turn')
  assert.equal(await page.locator('#board .arrow').count(),0)
  assert.match(await page.locator('.review-title').innerText(),/Ng1/)
  const speech=page.locator('.speech p')
  const pages=[]
  for(let i=0;i<30;i++){
    pages.push(await speech.innerText())
    assert.ok(await page.locator('.speech').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
    if(!i)await shot('reading-small')
    if(await page.locator('.page-turn button').last().isDisabled())break
    await page.keyboard.press('PageDown')
  }
  assert.equal(pages.join(' '),oldAnswer)
  await page.keyboard.press('PageUp')
  assert.equal(await speech.innerText(),pages.at(-2))
  await page.keyboard.press('Escape')
  await dimensions(1460,930)
  await click('back')
  // Arrival at the play hall may still be decoding the observatory track.
  await page.waitForFunction(code=>window.clips.at(-1).code===code,(await clips())[3].code)
  for(const i of [0,1,2,3]){
    const count=(await clips()).length
    await click('world',i)
    await page.waitForFunction(n=>window.clips.length>n,count)
  }
  const tracks=(await clips()).filter(c=>c.loop)
  assert.equal(new Set(tracks.map(c=>c.code)).size,5)
  assert.ok(tracks.every(c=>Math.abs(c.seconds-96)<.05))
  assert.ok((await clips()).every(c=>c.energy>.01&&c.channels===2))
  await click('settings')
  await click('setting','sound')
  await click('setting','motion')
  await click('close')
  await click('color','w')
  await click('play')
  await wait('.actor.ready canvas')
  assert.equal(await page.locator('body.still').count(),1)
  const frame=()=>page.locator('.actor.player canvas').evaluate(el=>el.toDataURL())
  const a=await frame()
  await page.waitForTimeout(230)
  assert.ok(a===await frame())
  assert.equal(read(home).settings.sound,false)
  assert.equal(read(home).settings.music,true)
  verify()
  console.log('Automatic credit, five looped tracks, draw and encore, awards, hidden ranks and badges, sheets, Journal pages, volume and still mode passed')
}finally{await app.close()}
