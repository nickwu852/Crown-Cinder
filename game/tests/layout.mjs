import {strict as assert} from 'node:assert'
import {launch,newHome,seed} from './launch.mjs'
import {fresh} from '../domain/kingdoms.mjs'
const db=fresh(),home=newHome()
db.settings.motion=false
db.peak=1900
seed(home,db)
const {app,page,click,move,square,wait,control,shot,dimensions,verify}=await launch(home)
const sizes=[[960,640],[1024,768],[1280,720],[1366,768],[1460,930],[1600,900],[1920,1080],[1920,800]]
const problems=[]
const geometry=async name=>{
  const issues=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector)?.getBoundingClientRect()
    const bad=[]
    const pair=(a,b)=>{
      const r=rect(a),q=rect(b)
      if(!r||!q)return
      const x=Math.min(q.right,r.right)-Math.max(q.left,r.left)
      const y=Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)
      if(x>2&&y>2)bad.push(a+' touches '+b+' by '+Math.round(Math.min(x,y)))
    }
    pair('.actor.enemy .sprite','.wordmark')
    pair('.actor.player .sprite','.wordmark')
    pair('.plaque.enemy','.dock')
    pair('.plaque.player','.dock')
    pair('.table','.flank.left')
    pair('.table','.flank.right')
    pair('.table','.live')
    pair('.board-frame','.topbar')
    pair('.board-frame','.chat-panel')
    pair('.board-frame','.reading')
    pair('.replies','.speech')
    pair('.replies','.chapters')
    pair('.board-frame','.challenge')
    pair('.topbar','.review-title')
    pair('.topbar','.table')
    pair('.title-foot','.welcome-actions')
    pair('.actor.player .sprite','.table')
    pair('.actor.enemy .sprite','.table')
    const b=rect('#board')
    if(b&&Math.abs(b.width-b.height)>1)bad.push('Non-square board')
    for(const selector of ['.sheet-frame','.sheet-footer','.reading','.trace-move','.reply','.grimoire','.chapters button','.speech','.book-heading','.table','.chat-panel','.review-table','.flank','.actor .sprite','.rival','.setup','.segment button','.plaque','.dock','.hint-options button','.topbar','.chips','.battle-buttons']){
      for(const el of document.querySelectorAll(selector)){
        const r=el.getBoundingClientRect()
        if(r.left< -1||r.top< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)bad.push('Clipped '+selector)
        if(el.scrollWidth>el.clientWidth+2)bad.push('Overflow '+selector)
      }
    }
    return [...new Set(bad)]
  })
  if(issues.length)problems.push([name,...issues])
}
async function checkScreens(name,shots=[]){
  for(const [w,h] of sizes){
    await dimensions(w,h)
    await geometry(name+w+'x'+h)
    if(shots.includes(w)&&h!==800)await shot(name+w)
  }
}
try{
  await checkScreens('start',[960,1366])
  await click('lobby')
  await click('journey')
  await click('sheet',0)
  for(let i=0;i<7;i++){
    await page.locator('.sheet-frame img').evaluate(el=>el.decode())
    assert.ok(await page.locator('.sheet-frame img').evaluate(el=>el.naturalWidth>1000))
    if(i<6)await click('browse',1)
  }
  await dimensions(960,640)
  await geometry('sheets960')
  await click('close')
  await click('lobby')
  await click('world',1)
  await shot('citadel')
  await click('world',2)
  await shot('observatory')
  await click('world',3)
  await checkScreens('ash',[960,1280,1366,1920])
  await click('mode','practice')
  await click('play')
  await checkScreens('battle',[960,1280,1366])
  await click('coach')
  await checkScreens('sidebar',[960,1280])
  await click('coach')
  await click('resign')
  await click('lessons')
  await click('outline')
  await click('drill','pass')
  await click('hint')
  await wait('.hint-options button')
  await checkScreens('lesson',[960,1366])
  await move('e5d6')
  await wait('.verdict.right')
  assert.equal(await square('d5').locator('.piece').count(),0)
  await click('back')
  await click('lobby')
  await click('world',0)
  await click('play')
  await move('e2e4')
  await page.locator('.status').filter({hasText:'Your move'}).waitFor()
  await click('resign')
  await click('confirm-resign')
  await click('review')
  await wait('.takeaway')
  await checkScreens('review',[960,1366])
  await page.keyboard.press('2')
  await wait('.trace-move')
  await checkScreens('reply',[960,1366])
  const win=await app.browserWindow(page)
  await win.evaluate(w=>w.setContentSize(905,570))
  await page.waitForFunction(()=>innerWidth>=959&&innerHeight>=639&&innerWidth<=1120)
  await geometry('scaled')
  verify()
  console.log('Layout issues',JSON.stringify(problems))
  assert.equal(problems.length,0)
}finally{await app.close()}
