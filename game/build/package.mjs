import fs from 'node:fs'
import path from 'node:path'
import {pipeline} from 'node:stream/promises'
import yazl from 'yazl'
import pngToIco from 'png-to-ico'
import {NtExecutable,NtExecutableResource,Resource,Data} from 'resedit'
import {repo,gameRoot,version,product,prepare,cache,hashFile,upstream,archives} from './prepare.mjs'
import {assemble} from './assemble.mjs'

async function windowsLauncher(file){
  const exe=NtExecutable.from(fs.readFileSync(file))
  const res=NtExecutableResource.from(exe)
  const ico=Data.IconFile.from(await pngToIco(path.join(gameRoot,'art','icon.png')))
  const group=Resource.IconGroupEntry.fromEntries(res.entries)[0]
  Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,ico.icons.map(item=>item.data))
  const vi=Resource.VersionInfo.fromEntries(res.entries)[0]
  const numbers=version.split('.').map(Number)
  vi.setFileVersion(...numbers,0,1033)
  vi.setProductVersion(...numbers,0,1033)
  vi.setStringValues({lang:1033,codepage:1200},{
    FileDescription:product,ProductName:product,OriginalFilename:product+'.exe',
    InternalName:'crown-and-cinder',CompanyName:'Crown & Cinder',
    LegalCopyright:'Includes Electron. See LICENSE and LICENSES.chromium.html.'
  })
  vi.outputToResourceEntries(res.entries)
  res.outputResource(exe)
  fs.writeFileSync(path.join(path.dirname(file),product+'.exe'),Buffer.from(exe.generate()))
  fs.unlinkSync(file)
}
async function compress(folder,output){
  const zip=new yazl.ZipFile()
  function append(dir){
    for(const f of fs.readdirSync(dir,{withFileTypes:true})){
      const full=path.join(dir,f.name)
      if(f.isDirectory())append(full)
      else if(f.isFile())zip.addFile(full,product+'/'+path.relative(folder,full).split(path.sep).join('/'))
      else throw Error('Unexpected entry '+full)
    }
  }
  const stream=pipeline(zip.outputStream,fs.createWriteStream(output))
  append(folder)
  zip.end()
  await stream
  const text=await hashFile(output)+'  '+path.basename(output)+'\n'
  fs.writeFileSync(output+'.sha256',text)
  console.log(text)
}
const platform=process.argv[2]||'win32'
const win=platform==='win32'
const dist=path.join(repo,'dist')
const out=path.join(dist,'game-'+platform)
await prepare(platform)
const resources=path.join(out,'resources')
const runtime=path.join(cache,'electron-'+platform)
const engine=path.join(cache,win?'win':'linux','stockfish')
fs.mkdirSync(dist,{recursive:true})
// Packaging output is isolated from the source tree and from the player's profile.
fs.rmSync(out,{recursive:true,force:true})
fs.cpSync(runtime,out,{recursive:true,filter:src=>!src.endsWith('default_app.asar')})
fs.cpSync(engine,path.join(resources,'stockfish'),{recursive:true})
await assemble(path.join(resources,'app'))
const guide=fs.readFileSync(path.join(gameRoot,'Start-Here.txt'),'utf8')
const sources=archives[platform].map(([file,hash])=>upstream(file)+'\nSHA-256   '+hash).join('\n\n')
fs.writeFileSync(path.join(out,'Start Here.txt'),(guide+'\n\nUpstream distributions\n\n'+sources+'\n').replaceAll('\n',win?'\r\n':'\n'))
if(win)await windowsLauncher(path.join(out,'electron.exe'))
else fs.renameSync(path.join(out,'electron'),path.join(out,'crown-and-cinder'))
console.log('Built',out)
if(!process.argv.includes('--dir'))await compress(out,path.join(dist,'Crown-and-Cinder-'+(win?'Windows':'Linux')+'-x64.zip'))
