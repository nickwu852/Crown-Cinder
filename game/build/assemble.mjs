import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import gallery from '../../tools/assets.cjs'
import {gameRoot,product,repo,version,electronVersion} from './prepare.mjs'

const base = (...parts)=>path.join(gameRoot,...parts)
const read = file=>fs.readFileSync(base(file),'utf8')

function scenery(){
  const source = file=>read('world/dusk/'+file)
  const night = ['arena','library','lava','flag','particle'].map(n=>
    source('common.glsl')+(['arena','flag'].includes(n)?source('cloth-shape.glsl'):'')+source(n+'.glsl'))
  const env = (code,shaders)=>`(()=>{${code}
    return {frame,fields,mattes,shaders:${JSON.stringify(shaders)}}})()`
  return `'use strict'
    ;(()=>{
      const vertexSource=${JSON.stringify(gallery.vertex)}
      const day=${env(gallery.code,gallery.shaders.slice(0,7))}
      const dusk=${env('const skyline='+source('skyline.json')+';\n'+source('field.js')+'\n'+source('geometry.js'),night)}
      ${read('world/stage.js')}
    })()`
}
function notices(){
  const labels=['chess.js','lucide','@fontsource-variable/cinzel','@fontsource-variable/lora','@fontsource-variable/dm-sans']
  return `${product} • ${version}

Thank you to the Stockfish developers and Fishtest community.
Stockfish 19 runs separately, using the standard UCI chess protocol.
Visit resources/stockfish for its original license (GPLv3), contributor lists,
C++ source, scripts and documentation. https://stockfishchess.org/

Electron ${electronVersion} and Chromium notices are in LICENSE and
LICENSES.chromium.html next to the game executable.

Wet Pixels • https://github.com/DeadInternetStudios/wet-pixels
${read('art/magic/WET-PIXELS-LICENSE.txt')}
${read('art/magic/SPRITE-FUSION-LICENSE.txt')}
${labels.map(name=>name+'\n\n'+read('node_modules/'+name+'/LICENSE')).join('\n\n')}`
}
export const appPath=path.join(repo,'work','app')
export async function assemble(out=appPath){
  const dest=(...parts)=>path.join(out,...parts)
  const write=(file,data)=>fs.writeFileSync(dest(file),data)
  fs.mkdirSync(dest('art'),{recursive:true})
  fs.mkdirSync(dest('fonts'),{recursive:true})
  for(const name of ['cinzel','dm-sans','lora']){
    const prefix=base('node_modules/@fontsource-variable',name,'files',name+'-latin-wght-')
    fs.copyFileSync(prefix+'normal.woff2',dest('fonts',name+'.woff2'))
    if(name==='lora')fs.copyFileSync(prefix+'italic.woff2',dest('fonts/lora-italic.woff2'))
  }
  for(const file of gallery.list.filter(file=>!file.includes('/board-')))
    fs.copyFileSync(path.join(repo,file),dest('art',path.basename(file)))
  for(const file of ['legends','library','logo','ash','icon'])
    fs.copyFileSync(base('art',file+'.png'),dest(file==='icon'?'':'art',file+'.png'))
  for(const file of ['main.cjs','preload.cjs'])fs.copyFileSync(base('desktop',file),dest(file))
  fs.copyFileSync(base('ui/index.html'),dest('index.html'))
  for(const folder of ['art/sheets','art/magic','score']){
    fs.mkdirSync(dest(folder),{recursive:true})
    for(const file of fs.readdirSync(base(folder))){
      if(/\.(png|ogg)$/.test(file))fs.copyFileSync(base(folder,file),dest(folder,file))
    }
  }
  write('Notices.txt',notices())
  write('package.json',JSON.stringify({name:'crown-and-cinder',productName:product,version,main:'main.cjs'}))
  write('world.js',scenery())
  await build({
    entryPoints:[base('desktop/engine.mjs'),base('desktop/storage.mjs')],
    bundle:true,outdir:out,outExtension:{'.js':'.cjs'},platform:'node',format:'cjs',target:'node22'
  })
  await build({
    entryPoints:[base('ui/main.mjs')],bundle:true,outfile:dest('app.js'),platform:'browser',
    format:'iife',target:'chrome130',define:{GAME_VERSION:JSON.stringify(version)}
  })
  await build({
    entryPoints:[base('ui/style.css')],bundle:true,outfile:dest('app.css'),external:['./fonts/*','./art/*','./icon.png']
  })
  console.log('Prepared game at',out)
}
if(path.resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))await assemble()
