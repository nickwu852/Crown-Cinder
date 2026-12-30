import {strict as assert} from 'node:assert'
import {launch,seed,newHome} from './launch.mjs'
import {fresh} from '../domain/kingdoms.mjs'
const home=newHome()
const db=fresh()
db.settings.motion=false
seed(home,db)
const {app,page,verify}=await launch(home,true)
try{
  // Use a small offscreen stage on SwiftShader for CI. Normal gameplay
  // favours still art when the driver reports a major performance caveat.
  await page.evaluate(()=>{
    const root=document.createElement('div')
    const canvas=document.createElement('canvas')
    root.append(canvas)
    canvas.width=668
    canvas.height=376
    canvas.hidden=true
    const create=canvas.getContext.bind(canvas)
    canvas.getContext=(type,opts)=>create(type,{...opts,failIfMajorPerformanceCaveat:false})
    const show=window.createStage(root)
    const sample=()=>{
      const gl=create('webgl2')
      const data=new Uint8Array(canvas.width*canvas.height*4)
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.getError())throw Error('WebGL draw failure')
      return data
    }
    window.probe=async index=>{
      await show(index,6)
      if(canvas.hidden)throw Error('WebGL unavailable or failed to compile')
      const before=sample()
      await new Promise(done=>setTimeout(done,620))
      await show(index,0)
      const after=sample()
      let diff=0,checksum=0
      for(let i=0;i<before.length;i+=4){
        const gap=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])
        if(gap>6)diff++
        checksum+=before[i]
      }
      return {diff,checksum}
    }
  })
  const hashes=new Set()
  for(const i of [0,1,2,3,4]){
    const {diff,checksum}=await page.evaluate(index=>window.probe(index),i)
    console.log('Stage',i,'changing pixels',diff)
    assert.ok(diff>90)
    assert.ok(checksum>0)
    hashes.add(checksum)
  }
  assert.equal(hashes.size,5)
  verify()
}finally{await app.close()}
