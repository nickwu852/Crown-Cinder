import fs from 'node:fs'
import path from 'node:path'

export function looksValid(x){
  return x?.schema===1 && typeof x.name==='string' && Number.isSafeInteger(x.rating) &&
    Number.isSafeInteger(x.peak) && x.peak>=x.rating && x.rating>=100 &&
    x.days && x.settings && x.awards && x.drills && Array.isArray(x.reviewed) &&
    Array.isArray(x.games) && x.games.every(g=>g.result && Array.isArray(g.moves) && typeof g.id==='string') &&
    (!x.active || Array.isArray(x.active.moves) && !x.active.result)
}
export class Profile {
  constructor(dir){
    fs.mkdirSync(dir,{recursive:true})
    this.path=path.join(dir,'journey.json')
    this.backup=path.join(dir,'journey.previous.json')
    this.recovered=false
  }
  load(){
    for(const file of [this.path,this.backup]){
      if(!fs.existsSync(file))continue
      try{
        const value=JSON.parse(fs.readFileSync(file,'utf8'))
        if(looksValid(value)){
          this.recovered=file===this.backup
          return value
        }
      }catch{}
    }
    if(fs.existsSync(this.path)||fs.existsSync(this.backup))throw Error('The saved journey cannot be read. The originals have been left in your profile folder.')
    return null
  }
  write(db){
    if(!looksValid(db))throw Error('Incomplete save. The existing file was preserved.')
    const temp=this.path+'.writing'
    fs.writeFileSync(temp,JSON.stringify(db),{encoding:'utf8',mode:0o600,flush:true})
    if(fs.existsSync(this.path)){
      if(this.recovered)fs.copyFileSync(this.path,this.path+'.unreadable-'+Date.now())
      else {
        fs.copyFileSync(this.path,this.backup+'.writing')
        fs.renameSync(this.backup+'.writing',this.backup)
      }
    }
    fs.renameSync(temp,this.path)
    this.recovered=false
  }
}
