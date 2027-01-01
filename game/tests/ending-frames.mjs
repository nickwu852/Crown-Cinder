// Pixel comparisons at equal scene times, independent of the test PC’s speed.
// Uses the packaged app’s decoded sheets and the current source renderer.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {gameRoot} from '../build/prepare.mjs'
import {launch,newHome,seed} from './launch.mjs'
import {fresh} from '../domain/kingdoms.mjs'
import {endingCase} from './fixtures.mjs'

const selected=process.argv.slice(2).map(Number)
const width=Number(process.env.FRAME_WIDTH||836)
assert.ok(Number.isInteger(width)&&width>=418&&width<=1672)
const bundle=await build({
  stdin:{resolveDir:gameRoot,contents:`
    export {makeRig} from './ui/cast/rig.mjs'
    export {paintItem} from './ui/cast/artifacts.mjs'
    export {weaponPins} from './ui/cast/kinematics.mjs'
    export {performancePlan,frame} from './ui/cast/performance.mjs'
    export {painter} from './ui/cast/scene.mjs'
  `},
  bundle:true,format:'iife',globalName:'motionTest',write:false
})
const home=newHome(),db=fresh()
Object.assign(db.settings,{motion:false,sound:false,music:false})
seed(home,db)
const {app,page,verify}=await launch(home)
try{
  await page.evaluate(bundle.outputFiles[0].text+';window.motionTest=motionTest')
  await page.evaluate(async()=>{
    const v=window.motionTest
    v.cast=await Promise.all(Array.from({length:11},(_,id)=>v.makeRig(id)))
  })
  let frames=0,matches=0
  for(let i=0;i<12;i++){
    if(selected.length&&!selected.includes(i))continue
    for(const take of [0,1]){
      const report=await page.evaluate(({hero,world,mood,take,width})=>{
        const v=window.motionTest,plan=v.performancePlan(hero,world,mood,take)
        const rigs=[v.cast[hero],v.cast[world+7]]
        const stage=()=>{
          const canvas=new OffscreenCanvas(width,Math.round(width*941/1672))
          const ctx=canvas.getContext('2d',{willReadFrequently:true})
          if(!v.paintItem(ctx,1)||!v.paintItem(ctx,4))throw Error('Missing sheet artwork')
          return {render:v.painter(canvas,rigs),pixels:()=>new Uint32Array(
            ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer)}
        }
        const slow=stage(),fast=stage()
        let error=0
        const check=(stage,t)=>{
          const pins=stage.render(plan,t)
          for(const [j,actor] of v.frame(plan,t).actors.entries()){
            const expected=v.weaponPins(actor,rigs[j])
            for(const key of ['tip','hand']){
              const a=expected[key],b=pins[j][key]
              error=Math.max(error,Math.hypot(a.x-b.x,a.y-b.y))
            }
          }
        }
        const last=Math.round(plan.duration*60)
        for(let f=0;f<=last;f++){
          check(fast,f/60)
          if(f%2)continue
          check(slow,(f/2)/30)
          const a=slow.pixels(),b=fast.pixels()
          let visible=false
          for(let j=0;j<a.length;j++){
            if(a[j]!==b[j])throw Error(plan.name+' differs at frame '+f+', pixel '+j)
            if(a[j])visible=true
          }
          if(!visible)throw Error(plan.name+' has an empty frame at '+f)
        }
        return {name:plan.name,frames:last+1+last/2+1,matches:last/2+1,error}
      },{...endingCase(i),take,width})
      assert.ok(report.error<.05,report.name+' grip or tip error '+report.error)
      frames+=report.frames
      matches+=report.matches
      console.log(report.name,report.matches,'matching frames. Maximum grip or tip error',report.error)
    }
  }
  assert.ok(frames>0,'No scenes selected')
  verify()
  console.log(frames,'frames at 30 and 60 fps.',matches,'pixel comparisons passed.')
}finally{await app.close()}
