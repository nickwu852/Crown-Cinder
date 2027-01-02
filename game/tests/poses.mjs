// Check the exact same 16 poses that appear in the offline review tool.
// Use a packaged test game and an empty temporary profile.
import {strict as assert} from 'node:assert'
import {build} from 'esbuild'
import {gameRoot} from '../build/prepare.mjs'
import {allActions} from '../tools/pose-book.mjs'
import {launch,newHome,seed} from './launch.mjs'
import {fresh} from '../domain/kingdoms.mjs'

const bundle=await build({stdin:{resolveDir:gameRoot,contents:`
  export {makeRig,drawRig} from './ui/cast/rig.mjs'
  export {weaponPins} from './ui/cast/kinematics.mjs'
  export {frame} from './ui/cast/performance.mjs'
  export {pose} from './ui/cast/motion.mjs'
  export {painter} from './ui/cast/scene.mjs'
`},bundle:true,format:'iife',globalName:'testPoses',write:false})
const home=newHome(),db=fresh()
Object.assign(db.settings,{motion:false,sound:false,music:false})
seed(home,db)
const {app,page,verify}=await launch(home)
try{
  await page.evaluate(bundle.outputFiles[0].text+';window.testPoses=testPoses')
  const report=await page.evaluate(async clips=>{
    const v=window.testPoses
    const rigs=await Promise.all(Array.from({length:11},(_,id)=>v.makeRig(id)))
    const board=new OffscreenCanvas(640,512),stage=new OffscreenCanvas(836,470)
    const ctx=board.getContext('2d',{willReadFrequently:true})
    const large=stage.getContext('2d',{willReadFrequently:true})
    let rendered=0,error=0
    const edges=new Set()
    for(const {id,action,take,plan,times} of clips){
      const label=[id,action,take].join('/')
      if(plan){
        const pair=[rigs[plan.hero],rigs[plan.enemy]]
        const draw=v.painter(stage,pair,'pose')
        for(const t of times){
          const pins=draw(plan,t)
          for(const [i,actor] of v.frame(plan,t).actors.entries()){
            const ideal=v.weaponPins(actor,pair[i])
            for(const key of ['hand','tip']){
              const a=pins[i][key],b=ideal[key]
              error=Math.max(error,Math.hypot(a.x-b.x,a.y-b.y))
            }
            const x=Math.floor(actor.x/2),y=Math.floor((actor.y-actor.size*.48)/2)
            const patch=large.getImageData(x-54,y-58,108,116).data
            if(!patch.some((b,i)=>i%4===3&&b>160))throw Error('Invisible actor '+actor.id+' in '+label)
          }
          rendered++
        }
      }else{
        ctx.unlit=true
        for(const t of times){
          v.drawRig(ctx,rigs[id],v.pose(id,t+2,action==='idle'?null:action,t,take),true)
          const rgba=ctx.getImageData(0,0,640,512).data
          for(let x=0;x<640;x++){
            if(rgba[x*4+3]>160||rgba[(511*640+x)*4+3]>160)edges.add(label+' vertical')
          }
          for(let y=0;y<512;y++){
            if(rgba[y*640*4+3]>160||rgba[(y*640+639)*4+3]>160)edges.add(label+' horizontal')
          }
          let alive=false
          for(let i=3;i<rgba.length;i+=4*71)if(rgba[i]>160){alive=true;break}
          if(!alive)throw Error('Empty pose in '+label)
          rendered++
        }
      }
    }
    return {rendered,clips:clips.length,error,edges:[...edges]}
  },[...allActions()])
  console.log(report)
  assert.equal(report.rendered,16*report.clips)
  assert.ok(report.error<.05)
  assert.deepEqual(report.edges,[])
  verify()
}finally{await app.close()}
