export const realms = [
  { id:0, rival:'Pip', title:'The Forest Guardian', name:'Whispering Wood', level:'Gentle', rating:700,
    icon:'Leaf', accent:'#9bdbba', dark:'#123832', swatch:'#83a891', light:'#f6e6c6',
    description:'A forgiving first opponent. Take your time and watch for loose pieces.',
    search:{skill:0,depth:4,nodes:2200,time:180}, lapse:.38 },
  { id:1, rival:'Ser Aldric', title:'The Silver Knight', name:'Highspire Citadel', level:'Balanced', rating:1150,
    icon:'Castle', accent:'#9dc8ff', dark:'#142445', swatch:'#879fc2', light:'#f9e9cf',
    description:'A steady knight who develops quickly but leaves room to fight back.',
    search:{skill:3,depth:8,nodes:13000,time:380}, lapse:.075 },
  { id:2, rival:'Lyra', title:'The Astral Queen', name:'Celestial Observatory', level:'Expert', rating:1700,
    icon:'Orbit', accent:'#d2acff', dark:'#2b1a45', swatch:'#9a87ae', light:'#f9e9d7',
    description:'A sharp tactician. Check every capture and protect your king.',
    search:{elo:1700,depth:16,nodes:155000,time:1100}, lapse:0 },
  { id:3, rival:'Varkos', title:'The Dark Lord', name:'Kingdom of Ash', level:'Hell', rating:2450,
    icon:'Flame', accent:'#ffa16c', dark:'#351821', swatch:'#b47c70', light:'#ffe2bd',
    description:'Full skill, no intentional mistakes. Stockfish thinks for up to three seconds per move.',
    search:{skill:20,depth:48,nodes:5000000,time:3000}, lapse:0 }
]
export const ranks = [
  {name:'Apprentice', title:'The First Move', min:0},
  {name:'Squire',title:'The Red Plume',min:800},
  {name:'Knight',title:'The Blue Mantle',min:1000},
  {name:'Royal Knight',title:'The Gilded Oath',min:1200},
  {name:'Paladin',title:'The Prism Blade',min:1400},
  {name:'Celestial Knight',title:'Wings of Dawn',min:1650},
  {name:'Eternal Champion',title:'The Last Rank',min:1900}
]
export const rankFor = n => ranks.findLastIndex(rank => rank.min <= n)
export const heroIndex = db => db.settings.appearance == null ? rankFor(db.peak) :
  Math.min(rankFor(db.peak),Math.max(0,db.settings.appearance))
export const dayKey = (date=new Date()) =>
  [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
export function addDays(key,n) {
  const date=new Date(key+'T12:00:00Z')
  date.setUTCDate(date.getUTCDate()+n)
  return date.toISOString().slice(0,10)
}
export const humanDate = key => new Date(key+'T12:00:00').toLocaleDateString('en',{day:'numeric',month:'short',year:'numeric'})
export function fresh() {
  return {
    schema:1, name:'You', rating:700, peak:700, rated:0,
    days:{}, streak:0, longest:0, lastDay:null, freezes:1, earnedDays:0,
    games:[], active:null, awards:{}, drills:{}, reviewed:[], fishtestPromptSeen:false,
    settings:{world:0,mode:'rated',side:'w',appearance:null,motion:true,cinematics:true,sound:true,music:true,volume:40,
      targets:true,coords:true,autoFreeze:true,autoExplain:true}
  }
}

// Start each visit with Rated selected. An unfinished match and a rematch
// keep the original rules. Respect a 1.0 player's choice to mute all sound.
export function openingSettings(db){
  const settings=db.settings
  const mode=db.active?.mode??'rated'
  const changed=settings.cinematics==null||settings.mode!==mode||settings.music==null||settings.volume==null
  settings.cinematics??=true
  settings.mode=mode
  settings.music??=settings.sound
  settings.volume??=40
  return changed
}

// Calendar days use local wall time. Arithmetic happens at UTC noon so a
// daylight-saving transition never creates an extra missed day.
export function settleDays(db,today=dayKey()) {
  if(!db.lastDay || db.lastDay>=today || !db.streak) return false
  let changed=false
  for(let d=addDays(db.lastDay,1);d<today;d=addDays(d,1)) {
    changed=true
    if(db.freezes<1 || !db.settings.autoFreeze) { db.streak=0; break }
    db.freezes--
    db.days[d]={freeze:true}
    db.lastDay=d
  }
  return changed
}
export function creditDay(db,kind,today=dayKey()) {
  settleDays(db,today)
  if(db.lastDay && today<db.lastDay) return
  const log=db.days[today]??={games:0,lessons:0}
  if(!log.games&&!log.lessons&&!log.freeze){
    db.streak++
    db.longest=Math.max(db.longest,db.streak)
    db.earnedDays++
    if(db.earnedDays%7===0) db.freezes=Math.min(2,db.freezes+1)
  }
  log[kind]=(log[kind]||0)+1
  db.lastDay=today
}
export function ratingChange(db,world,score) {
  const expected=1/(1+10**((realms[world].rating-db.rating)/400))
  const k=db.rated<10?64:db.rated<30?44:28
  let delta=Math.round(k*(score-expected))
  if(score===1)delta=Math.max(1,delta)
  if(score===0)delta=Math.min(-1,delta)
  return Math.max(100,db.rating+delta)-db.rating
}
export function playerScore(game) {
  return game.result.winner===null?.5:game.result.winner===game.color?1:0
}
export const won = game => playerScore(game)===1
export const badges = [
  ['start','First steps','Finish a game.','Footprints',db=>db.games.length>0],
  ['win','Crown claimed','Win a game.','Crown',db=>db.games.some(won)],
  ['rook','Safe haven','Castle in a completed game.','Castle',db=>db.games.some(g=>g.moves.some(m=>m.color===g.color&&m.san.startsWith('O-O')))],
  ['mate','Checkmate','Win by checkmate.','Swords',db=>db.games.some(g=>won(g)&&g.result.reason==='Checkmate')],
  ['streak','Kindled','Reach a three-day streak.','Flame',db=>db.longest>=3],
  ['week','Steadfast','Reach a seven-day streak.','ShieldCheck',db=>db.longest>=7],
  ['study','Apprentice of Merlin','Open a finished game in review.','BookOpen',db=>db.reviewed.length>0],
  ['solve','Tactician','Solve three different challenges.','Puzzle',db=>Object.values(db.drills).filter(x=>x.solved).length>=3],
  ['remedy','A second chance','Solve a lesson from your own game.','WandSparkles',db=>Object.entries(db.drills).some(([id,d])=>id.startsWith('retry-')&&d.solved)],
  ['rise','Ascension','Reach the Squire rank.','ChevronsUp',db=>db.peak>=800],
  ['path','Wayfarer','Play a game in every realm.','Compass',db=>new Set(db.games.map(g=>g.world)).size===4],
  ['ash','Fireproof','Defeat Varkos.','Sun',db=>db.games.some(g=>g.world===3&&won(g))],
  ['promote','Coronation','Promote one of your pawns.','Gem',db=>db.games.some(g=>g.moves.some(m=>m.color===g.color&&m.san.includes('=')))],
  ['ten','Ranked veteran','Complete ten rated games.','Medal',db=>db.rated>=10],
  ['elite','Starforged','Reach Celestial Knight.','Sparkles',db=>db.peak>=1650]
]
export function unlock(db,today=dayKey()){
  const newly=[]
  for(const [id,name,,icon,met] of badges){
    if(!db.awards[id] && met(db)){
      db.awards[id]=today
      newly.push({id,name,icon})
    }
  }
  return newly
}
export function createGame(db,world,mode,side,now=Date.now(),random=Math.random) {
  if(db.active)throw Error('Resume or conclude your active game first.')
  if(!realms[world]||!['rated','practice'].includes(mode)||!['w','b','random'].includes(side))throw Error('Unknown game settings')
  Object.assign(db.settings,{world,mode,side})
  const color=side==='random'?(random()<.5?'w':'b'):side
  const id=now.toString(36)+'-'+Math.floor(random()*0x10000000).toString(36)
  return db.active={
    id,world,color,mode,hero:heroIndex(db),started:now,
    moves:[],result:null,review:null,chat:[],ratedBefore:db.rating
  }
}
export function finishGame(db,g,result,now=Date.now()){
  if(db.active!==g || g.result)return false
  g.result=result
  g.finished=now
  g.moves.forEach((m,i)=>m.color=i%2?'b':'w')
  g.beforeRank=rankFor(db.peak)
  if(g.mode==='rated'){
    g.delta=ratingChange(db,g.world,playerScore(g))
    db.rating+=g.delta
    db.peak=Math.max(db.peak,db.rating)
    db.rated++
  }
  g.afterRank=rankFor(db.peak)
  g.ratedAfter=db.rating
  if(g.beforeRank<g.afterRank)db.settings.appearance=null
  db.games.unshift(g)
  db.active=null
  const key=dayKey(new Date(now))
  if(result.reason!=='Resignation'||g.moves.length>=8)creditDay(db,'games',key)
  g.earned=unlock(db,key)
  return true
}
export function recordDrill(db,id,correct,assisted,today=dayKey()){
  const d=db.drills[id]??={attempts:0,solved:false,wins:0}
  d.attempts++
  if(correct){
    if(d.lastSolved!==today)creditDay(db,'lessons',today)
    d.solved=true
    d.lastSolved=today
    d.wins++
    if(!assisted)d.unassisted=true
  }
  return unlock(db,today)
}
