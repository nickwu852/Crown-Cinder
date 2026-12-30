// Pinned upstream distributions. Nothing is downloaded by the installed game.
import path from 'node:path'
import fs from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import extract from 'extract-zip'
import {x as untar} from 'tar'

export const gameRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
export const repo = path.dirname(gameRoot)
export const cache = path.join(repo,'work','vendor')
export const product = 'Crown & Cinder'
export const version = JSON.parse(fs.readFileSync(path.join(gameRoot,'package.json'))).version
export const electronVersion='45.8.3'
export const archives = {
  win32:[
    ['stockfish-windows-x86-64-universal.zip','3c8bf1f9ea66a09350a40df4f632288285ac206d99f33ab5842c408fc30b48a7','win'],
    [`electron-v${electronVersion}-win32-x64.zip`,'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600','electron-win32']
  ],
  linux:[
    ['stockfish-linux-x86-64-universal.tar.gz','9defc0d4e55d49c65a6d042f3e571a39fcea499ade6dbe741b53b8c65e03611f','linux'],
    [`electron-v${electronVersion}-linux-x64.zip`,'274b637d90afc70e027efac2423161769b4ccc953c3af248d0287af6e6fe5d4c','electron-linux']
  ]
}
export const upstream=name=>(name.startsWith('stockfish')?
  'https://github.com/official-stockfish/Stockfish/releases/download/sf_19/':
  `https://github.com/electron/electron/releases/download/v${electronVersion}/`)+name

export async function hashFile(file){
  const hash=createHash('sha256')
  for await (const data of fs.createReadStream(file))hash.update(data)
  return hash.digest('hex')
}
export async function prepare(platform){
  if(!Object.hasOwn(archives,platform))throw Error('Choose win32 or linux')
  fs.mkdirSync(cache,{recursive:true})
  for(const [name,digest,target] of archives[platform]){
    const file=path.join(cache,name)
    if(!fs.existsSync(file)){
      const url=upstream(name)
      console.log('Downloading',url)
      const res=await fetch(url)
      if(!res.ok)throw Error(`Could not get ${name} (HTTP ${res.status})`)
      await pipeline(res.body,fs.createWriteStream(file+'.part'))
      if(await hashFile(file+'.part')!==digest)throw Error('Checksum mismatch for '+name)
      fs.renameSync(file+'.part',file)
    }else if(await hashFile(file)!==digest)throw Error('Checksum mismatch for '+file)
    console.log('Verified',name)
    const dir=path.join(cache,target)
    fs.mkdirSync(dir,{recursive:true})
    if(file.endsWith('.zip'))await extract(file,{dir})
    else await untar({file,cwd:dir})
  }
}
if(path.resolve(process.argv[1]||'')===fileURLToPath(import.meta.url))await prepare(process.argv[2]||'win32')
