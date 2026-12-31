import assert from 'node:assert/strict'
import {launch,newHome,seed,read} from './launch.mjs'
import {fixture,stalemateStudy,threatenedKnight} from './fixtures.mjs'
import {fresh} from '../domain/kingdoms.mjs'
import {resign} from '../domain/play.mjs'
const home=newHome()
const db=fresh()
function study(line,ply,idea){
 const {g}=fixture(line,{db})
 if(!g.result)resign(db,g)
 g.review=[{ply,bestLine:[idea],best:idea,played:g.moves[ply].san,reply:g.moves[ply+1]?[g.moves[ply+1].san]:[],topic:'Piece safety',loss:.5,grade:'Blunder',text:'Compare both moves.'}]
 db.reviewed.push(g.id)
 return g
}
const g=study(stalemateStudy,66,'Ng2')
const attack=study(threatenedKnight,6,'Ng2')
db.settings.music=false
db.settings.sound=false
db.settings.motion=true
// Earlier versions have no caption setting. They should get the new default.
delete db.settings.autoExplain
seed(home,db)
const {app,page,click,control,move,square,wait,dimensions,shot,verify}=await launch(home)

const step=page.locator('.cue-bar')
const board=page.locator('#board')
const current=page.locator('.cue-bar .spoken')
const first=()=>page.locator('.chapter-position').innerText()
const arrow=(from,to)=>page.locator('.cue-link[data-from='+from+'][data-to='+to+']')
const typed=()=>page.locator('.cue-text>span:not(.read)').count()
const before=()=>page.locator('.guided').getAttribute('data-position')
const dimensionsToCheck=[[900,565],[960,640],[1024,768],[1366,768],[1440,900],[1772,907],[1920,1080],[1920,800]]
async function bounds(){
  const issues=await page.evaluate(()=>{
    const problems=[]
    const find=s=>document.querySelector(s)
    const rect=s=>find(s)?.getBoundingClientRect()
    for(const el of document.querySelectorAll('.cue-bar,.cue-body,.cue-tools,.review-title,.reading,.guided-actions,.path-choice,.book-heading,.chapter-position,.detail-switch,.brief,.cue-tools button')){
      const box=el.getBoundingClientRect()
      if(box.right>innerWidth+1||box.x< -1||box.bottom>innerHeight+1||box.top< -1||
        el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)problems.push([el.className,el.textContent])
    }
    if(rect('.cue-text')?.bottom>rect('.cue-tools')?.top+.5)problems.push('caption overlaps controls')
    if(rect('.review-table').right>rect('.reading').left)problems.push('reading area covers the board')
    if(rect('.board-frame').bottom>=rect('.cue-bar').top)problems.push('caption covers board')
    for(const c of document.querySelectorAll('.cue-box i')){
      const label=c.getBoundingClientRect()
      const at=document.querySelector('#board').getBoundingClientRect()
      if(label.x<at.x-2||label.right>at.right+2||label.top<at.top-2||label.bottom>at.bottom+2)
        problems.push('clipped coordinate '+c.textContent)
    }
    return problems
  })
  assert.deepEqual(issues,[])
}
async function open(game){
  await click('review',game.id)
  await click('guided','key')
  await wait('.guided.focused .cue-bar')
}

try{
  await dimensions(1440,900)
  await click('lobby')
  await click('games')
  await open(g)
  await wait('[data-speaking=running]')
  await click('cue-toggle')
  await wait('[data-speaking=paused]')
  assert.equal(await typed(),0,'Pause leaves the whole thought readable')
  assert.equal(await page.locator('.guided .explanation,.guided .chapters,.outlook,.review-controls').count(),0)
  assert.equal(await control('guide-hint').count(),0)
  await click('cue-skip')
  await wait('[data-speaking=done]')
  assert.match(await current.textContent(),/stalemate.*draw/)
  assert.equal(await square('g1').locator('.type-r').count(),1)
  assert.match(await first(),/1 \/ 1/)
  await shot('spotlight-stalemate')

  // Start the alternative with no pause. Observe actual partial words,
  // an in-flight SVG and the diagram transition in a single render.
  await step.locator('[data-action=guide-route]').click()
  await page.waitForFunction(()=>{
    const path=document.querySelector('.cue-link[data-from=c1] .shaft')
    const scale=path?.transform.baseVal.consolidate()?.matrix.a
    return scale>0&&scale<1&&document.querySelector('.cue-text>span:not(.read)')!==null
  })
  await click('cue-toggle')
  assert.equal(await before(),'before')
  assert.equal(await typed(),0)
  assert.equal(await arrow('g5','h4').count(),0)
  assert.equal(await arrow('c1','g5').count(),1)
  assert.equal(await square('h4').locator('.type-n').count(),1)
  assert.equal(await square('g2').locator('.piece').count(),0)
  assert.match(await current.textContent(),/pinned/)
  assert.match(await board.getAttribute('aria-label'),/White/)
  for(const [w,h] of dimensionsToCheck){
    await dimensions(w,h)
    await bounds()
    if([960,1772].includes(w))await shot('spotlight-pin-'+w)
  }
  await dimensions(1440,900)
  const pos=await board.boundingBox()
  await page.keyboard.press('d')
  await wait('.thought')
  assert.match(await page.locator('.thought').innerText(),/only one legal reply/)
  assert.deepEqual(await board.boundingBox(),pos)
  assert.equal(await page.locator('.cue-box,.cue-bar').count(),0)
  await page.keyboard.press('Escape')
  await wait('[data-speaking=paused]')
  await click('cue-next')
  assert.equal(await arrow('h4','g6').count(),1)
  await page.keyboard.press('f')
  assert.equal(await step.getAttribute('data-page'),'1')
  assert.equal(await page.locator('.square').first().getAttribute('data-square'),'h1')
  assert.match(await arrow('h4','g6').getAttribute('transform'),/translate\(0\.5,3\.5\)/)
  await page.keyboard.press('f')
  await click('cue-next')
  assert.equal(await before(),'after')
  assert.equal(await square('g2').locator('.type-n').count(),1)
  assert.match(await board.getAttribute('aria-label'),/Black/)
  assert.equal(await arrow('h4','g2').count(),1)
  assert.equal(await square('g6').locator('.cue-box').count(),1)
  await shot('spotlight-knight')
  await click('cue-next')
  assert.equal(await arrow('h6','g6').count(),1)
  assert.equal(await square('h6').locator('.type-k').count(),1)
  assert.equal(await control('cue-next').count(),0)
  assert.equal(await read(home).guided?.length||0,0)
  await click('cue-toggle')
  await wait('[data-speaking=running]')
  await click('settings')
  await wait('[data-speaking=paused]')
  assert.equal(await control('setting','autoExplain').getAttribute('aria-pressed'),'true')
  await click('setting','autoExplain')
  await click('close')
  await wait('[data-speaking=manual]')
  assert.equal(await typed(),0)
  assert.equal(await read(home).settings.autoExplain,false)
  await click('cue-skip')
  await click('guide-seek','next')
  await wait('[data-speaking=manual]')
  assert.equal(await square('g6').locator('.type-k').count(),1)
  assert.equal(await arrow('g6','f7').count(),1)
  await click('cue-skip')
  assert.equal(await step.locator('[data-action=guide-start]:visible').count(),1)
  assert.equal(await typed(),0)
  await click('guide-start')
  await wait('.cue-bar.resting')
  assert.equal(await control('guide-hint').getAttribute('aria-pressed'),'false')
  assert.equal(await page.locator('.cue-box,.cue-ink,.hint-move,.link-arrow,.cue-text').count(),0)
  assert.deepEqual(await board.boundingBox(),pos)
  assert.deepEqual(read(home).guided[0].trail,['h4g2','h6g6'])
  await shot('spotlight-practice')
  await move('f7g7')
  await wait('.cue-bar.resting')
  assert.equal(read(home).guided[0].trail[2],'f7g7')
  assert.equal(await control('guide-hint').getAttribute('aria-pressed'),'false')
  await click('back')
  await click('back')

  await open(attack)
  await click('guide-route','alternative')
  await wait('.cue-link.tone-threat')
  assert.equal(await arrow('g5','h4').count(),1)
  assert.equal(await square('h4').locator('.type-n').count(),1)
  assert.match(await current.textContent(),/pawn.*g5.*knight.*h4/)
  await shot('spotlight-attack')
  await click('cue-next')
  assert.equal(await arrow('h4','g2').count(),1)
  await click('cue-next')
  assert.equal(await square('g2').locator('.type-n').count(),1)
  await click('cue-page','0')
  assert.equal(await square('h4').locator('.type-n').count(),1)
  await click('settings')
  await click('setting','autoExplain')
  await click('close')
  await click('guide-route','alternative')
  await wait('[data-speaking=running]')
  await page.waitForFunction(()=>document.querySelector('.cue-bar')?.dataset.page==='1'&&document.querySelector('.travelling')!==null)
  await page.locator('[data-speaking=done]').waitFor({timeout:25000})
  assert.match(await current.textContent(),/safe from capture/)
  assert.match(await first(),/1 \//)
  assert.equal(await page.locator('.travelling').count(),0)
  await click('cue-toggle')
  await wait('[data-speaking=running]')
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('guide-route','alternative')
  await wait('[data-speaking=manual]')
  assert.equal(await typed(),0)
  await click('back')
  assert.equal(await page.locator('.cue-ink,.cue-text,.cue-box').count(),0)
  const saved=read(home)
  assert.equal(saved.rating,db.rating)
  assert.deepEqual(saved.games.map(g=>g.moves),JSON.parse(JSON.stringify(db.games.map(g=>g.moves))))
  assert.equal(saved.guided.length,1)
  verify()
  console.log('Caption timing, arrows, eight layouts, flip, pause, skip, replay, keyboard, manual and reduced motion, live takeover and profile safety passed.')
}finally{await app.close()}
