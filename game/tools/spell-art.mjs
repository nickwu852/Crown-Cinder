// Rebuild the local atlases with Wet Pixels v0.3.0-alpha.1. Art only.
// The app and regular builds never invoke the generator or a network service.
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const out=fileURLToPath(new URL('../art/magic/',import.meta.url))
const jobs=[
  ['orb','energy','orb',160,160,80,80,1.62,'301b82 5942d9 1fcefc 8dfffe f7ffff'],
  ['void','black-hole','',244,198,122,99,1.5,'5a153a c72a29 ff641a ffc362 fffff0'],
  ['pillar','holy-light','pillar',192,230,96,194,1.45,'642443 cf4924 ffa826 ffe673 fffff4']
]
const temp=fs.mkdtempSync(path.join(tmpdir(),'cinder-magic-'))
const columns=8,count=48,duration=1600
const invoke=args=>{
  const [exe,...before]=process.env.WET_PIXELS?[process.env.WET_PIXELS]:
    [process.platform==='win32'?'python':'python3','-B','-m','wet_pixels']
  execFileSync(exe,[...before,...args.map(String)],{stdio:['ignore','ignore','inherit']})
}
try{
  const atlas={}
  for(const [key,kind,variant,w,h,x,y,scale,palette] of jobs){
    const source=path.join(temp,key),sheets=source+'-export'
    invoke(['vfx',kind,...(variant?['--variant',variant]:[]),'--size',w,h,'--at',x,y,
      '--lift',0,'--scale',scale,'--seed',19,'--fps',30,'--duration-ms',duration,
      '--palette',...palette.split(' ').map(p=>'#'+p),'-o',source])
    invoke(['export',source,'--no-godot','--columns',columns,'-o',sheets])
    const spec=JSON.parse(fs.readFileSync(path.join(sheets,'actor.json')))
    const clip=spec.clips[spec.initial]
    const data=fs.readFileSync(path.join(sheets,clip.sheets.paint))
    assert.deepEqual(clip.size,[w,h])
    assert.deepEqual(clip.pivot,[x,y])
    assert.equal(clip.frames.length,count)
    assert.equal(clip.duration_ms,duration)
    assert.equal(data.readUInt32BE(16),w*columns)
    assert.equal(data.readUInt32BE(20),h*count/columns)
    for(const [i,f] of clip.frames.entries()){
      assert.deepEqual(f.rect,[i%columns*w,Math.floor(i/columns)*h,w,h])
      assert.equal(f.at_ms,Math.ceil(i*duration/count))
    }
    atlas[key]={w,h,x,y,count,columns}
    fs.writeFileSync(path.join(out,key+'.png'),data)
    console.log(key,count+' frames',data.length+' bytes')
  }
  fs.writeFileSync(path.join(out,'atlas.json'),JSON.stringify(atlas,null,2)+'\n')
}finally{
  fs.rmSync(temp,{recursive:true,force:true})
}
