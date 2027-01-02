import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import extract from 'extract-zip'
import {NtExecutable,NtExecutableResource,Resource} from 'resedit'
import {hashFile,repo,cache,product,version} from '../build/prepare.mjs'

// Test the actual ZIP independently of the unpacked output from the build.
const archive=path.join(repo,'dist','Crown-and-Cinder-Windows-x64.zip')
assert.equal(await hashFile(archive),fs.readFileSync(archive+'.sha256','utf8').split(' ')[0])
const dir=fs.mkdtempSync(path.join(repo,'work','unpacked-'))
await extract(archive,{dir})
const contents=path.join(dir,product)
const files=fs.readdirSync(contents,{recursive:true,withFileTypes:true})
const items=files.filter(entry=>entry.isFile()).map(entry=>path.relative(contents,path.join(entry.parentPath,entry.name)))
assert.ok(items.length>100)
assert.deepEqual(fs.readdirSync(dir),[product])
assert.ok(!items.some(rel=>/journey.*\.json|\.log$|default_app\.asar|^electron\.exe$|fishtest[-_]worker/i.test(rel)))
for(const name of ['LICENSE','LICENSES.chromium.html','Start Here.txt','resources/app/Notices.txt',
    'resources/app/index.html','resources/app/app.js','resources/app/world.js','resources/app/app.css',
    'resources/app/main.cjs','resources/app/preload.cjs','resources/app/engine.cjs','resources/app/storage.cjs',
    'resources/stockfish/AUTHORS','resources/stockfish/Copying.txt','resources/stockfish/src/Makefile',
    'resources/stockfish/scripts/net.sh','resources/stockfish/stockfish-windows-x86-64-universal.exe']){
  assert.ok(fs.statSync(path.join(contents,name)).size>0,name)
}
const stockfish=path.join(cache,'win','stockfish')
const matching=fs.readdirSync(stockfish,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
for(const entry of matching){
  const original=path.join(entry.parentPath,entry.name)
  const other=path.join(contents,'resources','stockfish',path.relative(stockfish,original))
  assert.equal(await hashFile(original),await hashFile(other),entry.name)
}
const app=path.join(contents,'resources','app')
const assets=[['score',8,'.ogg'],['art/sheets',7,'.png'],['art/magic',3,'.png']]
for(const [folder,count,ext] of assets){
  const names=fs.readdirSync(path.join(repo,'game',folder)).filter(f=>f.endsWith(ext)).sort()
  assert.equal(names.length,count)
  assert.deepEqual(fs.readdirSync(path.join(app,folder)).sort(),names)
  for(const name of names){
    const original=path.join(repo,'game',folder,name)
    assert.equal(await hashFile(original),await hashFile(path.join(app,folder,name)),name)
  }
}
const notices=fs.readFileSync(path.join(app,'Notices.txt'),'utf8')
for(const owner of ['2026 Dead Internet Studios','2026 Hugo Duprez'])assert.ok(notices.includes(owner))
const pkg=JSON.parse(fs.readFileSync(path.join(app,'package.json'),'utf8'))
assert.equal(pkg.productName,product)
assert.equal(pkg.main,'main.cjs')
assert.equal(pkg.version,version)
const binary=fs.readFileSync(path.join(contents,product+'.exe'))
const exe=NtExecutable.from(binary)
assert.ok(!exe.is32bit())
const {entries}=NtExecutableResource.from(exe)
const vi=Resource.VersionInfo.fromEntries(entries)[0]
assert.equal(vi.getStringValues({lang:1033,codepage:1200}).ProductName,product)
assert.ok(Resource.IconGroupEntry.fromEntries(entries).length)
console.log('Verified ZIP checksum,',items.length,'files, x64 launcher, version, icon, 8 audio files, 7 sheets, 3 magic atlases and',matching.length,'unchanged Stockfish files')
console.log('Extracted at',contents)
