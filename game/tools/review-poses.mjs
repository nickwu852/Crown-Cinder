// Build a portable review room from the real game renderer and local art.
// Pass --before PATH to the game/ui directory of a previous build for A/B.
import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
import {gameRoot,repo,version} from '../build/prepare.mjs'
import gallery from '../../tools/assets.cjs'

const dir=path.join(gameRoot,'tools','review')
const out=path.join(repo,'work','motion')
const read=file=>fs.readFileSync(file,'utf8')
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file,'base64')
const art={}
for(const file of gallery.list.filter(p=>!p.includes('/ui/'))){
  art['art/'+path.basename(file)]=data(path.join(repo,file),'image/png')
}
for(const key of ['ash','legends','sheets/07-Squire','sheets/10-Paladin','magic/orb','magic/void','magic/pillar']){
  art['art/'+key+'.png']=data(path.join(gameRoot,'art',key+'.png'),'image/png')
}
const fonts=['dm-sans','cinzel']
const fontDir=key=>path.join(gameRoot,'node_modules/@fontsource-variable',key)
const fontCSS=fonts.map((key,i)=>{
  const src=data(path.join(fontDir(key),'files',key+'-latin-wght-normal.woff2'),'font/woff2')
  return '@font-face{font-family:'+(i?'Cinzel':'DM')+';src:url('+src+') format("woff2");font-weight:100 900;font-display:swap}'
}).join('\n')
const rights=[...fonts.map(k=>path.join(fontDir(k),'LICENSE')),
  ...['WET-PIXELS','SPRITE-FUSION'].map(k=>path.join(gameRoot,'art','magic',k+'-LICENSE.txt')),
  path.join(gameRoot,'node_modules/lucide/LICENSE')].map(read).join('\n\n')
const before=process.argv.indexOf('--before')
const legacy=before<0?null:path.resolve(process.argv[before+1])
const render=async(root,name)=>{
  const file=await build({stdin:{contents:`
    export {makeRig,drawRig,drawFigure} from './cast/rig.mjs'
    export {pose} from './cast/motion.mjs'
    export {frame} from './cast/performance.mjs'
    export {painter} from './cast/scene.mjs'`,resolveDir:root},
    globalName:name,nodePaths:[path.join(gameRoot,'node_modules')],bundle:true,write:false,minify:true})
  return file.outputFiles[0].text
}
const ui=await build({entryPoints:[path.join(dir,'room.mjs')],bundle:true,write:false,minify:true})
// Keep the Image shim local to the two bundled renderers. A missing file
// should fail visibly, without a request relative to the player's desktop.
const script=`
(()=>{
  const files=${JSON.stringify(art)}
  class Image extends window.Image{
    set src(file){
      if(!Object.hasOwn(files,file))throw Error('Missing art '+file)
      super.src=files[file]
    }
    get src(){return super.src}
  }
  ${await render(path.join(gameRoot,'ui'),'currentCast')}
  ${legacy?await render(legacy,'priorCast'):'const priorCast=null;'}
  const room={currentCast,priorCast,Image,version:${JSON.stringify(version)}};
  ${ui.outputFiles[0].text}
})();`
const html=read(path.join(dir,'room.html'))
  .replace('/*fonts*/',()=>fontCSS)
  .replace('/*style*/',()=>read(path.join(dir,'room.css')))
  .replace('<!--notices-->',()=>rights.replaceAll('&','&amp;').replaceAll('<','&lt;'))
  .replace('/*script*/',()=>script.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync(out,{recursive:true})
const dest=path.join(out,'Crown-and-Cinder-Motion.html')
fs.writeFileSync(dest,html)
console.log('Saved',dest,Math.round(fs.statSync(dest).size/1024),'KiB')
