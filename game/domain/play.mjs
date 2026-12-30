import { Chess } from 'chess.js'
import { outcome, opposite, points, replay, score, timeline } from './chess.mjs'
import { dayKey, finishGame, realms } from './kingdoms.mjs'
import { analyzeMove, answer, takeaways } from './coach.mjs'
import { classify } from './study.mjs'

export const asEngine = search => ({
  search:(fen,config={})=>search({fen,...config})
})

export async function opponentMove(engine,board,world,random=Math.random) {
  const level=realms[world]
  const legal=board.moves({verbose:true})
  if(!legal.length||board.isGameOver())throw Error('This game is complete')
  if(legal.length===1)return legal[0].lan
  const reply=await engine.search(board.fen(),{...level.search,priority:5,history:board.history({verbose:true}).map(m=>m.lan)})
  if(level.lapse && random()<level.lapse){
    // A lapse is a deliberate, bounded legal move selection at the two
    // introductory levels. Never describe these as calibrated engine Elo.
    const safe=legal.filter(m=>m.san.endsWith('#'))
    const pool=legal.filter(m=>m.piece!=='k'||m.san.startsWith('O-O'))
    const choices=safe.length?safe:pool.length?pool:legal
    return choices[Math.floor(random()*choices.length)].lan
  }
  if(!legal.some(m=>m.lan===reply.best))throw Error('Engine returned no available move')
  return reply.best
}

export function recordMove(db,match,board,move,actor,now=Date.now()) {
  if(db.active!==match||match.result||match.moves.length!==board.history().length)throw Error('Game has changed')
  if((actor==='player')!==(board.turn()===match.color))throw Error('You cannot move the other side')
  const m=board.move(move)
  match.moves.push({lan:m.lan,san:m.san,color:m.color,captured:m.captured,from:m.from,to:m.to,promotion:m.promotion})
  const result=outcome(board)
  if(result)finishGame(db,match,result,now)
  return m
}
export function undo(db,match,board) {
  if(!match||match!==db.active||match.mode!=='practice'||match.result)return false
  const index=match.moves.findLastIndex(m=>m.color===match.color)
  if(index<0)return false
  while(match.moves.length>index){board.undo();match.moves.pop()}
  match.chat=match.chat.filter(item=>item.atPly<=index)
  return true
}
export function resign(db,match,now=Date.now()){
  if(!match||db.active!==match||match.result)return false
  // No penalty for backing out of the colour selection before either player moves.
  if(match.moves.length===0){db.active=null;return true}
  return finishGame(db,match,{winner:opposite(match.color),reason:'Resignation'},now)
}
export function chatWithMerlin(engine,match,question,ply,variation=[]) {
  if(!match.result && match.mode==='rated')throw Error('Coaching is available after the rated game')
  return answer(engine,match,question,ply,variation)
}
export function getPgn(db,match) {
  const b=replay(match)
  const rival=realms[match.world].rival
  const result=match.result?score(match.result.winner):'*'
  const player=db.name.replace(/[\r\n"\\]/g,' ').trim()||'Player'
  const headers={
    Event:'Crown & Cinder '+(match.mode==='rated'?'Rated':'Practice'),Site:'Local',
    Date:dayKey(new Date(match.started)).replaceAll('-','.'),Round:'-',
    White:match.color==='w'?player:rival,Black:match.color==='b'?player:rival,Result:result
  }
  for(const [k,v] of Object.entries(headers))b.setHeader(k,v)
  return b.pgn({maxWidth:80})
}
export function captured(history,player) {
  const list=history.filter(m=>m.color===player && m.captured).map(m=>m.captured)
  return list.sort((a,b)=>points[b]-points[a])
}
export function material(board,player) {
  return board.board().flat().reduce((s,p)=>p?s+(p.color===player?1:-1)*points[p.type]:s,0)
}
export function position(match,ply,variation=[]) {
  const b=replay(match,ply)
  for(const san of variation)b.move(san)
  return b
}
export const chatItem=(by,text,atPly,extra={})=>({by,text,atPly,time:Date.now(),...extra})

export class Reviews {
  constructor(engine,changed,save) {
    this.engine=engine
    this.changed=changed
    this.save=save
    this.jobs=new Map()
    this.failures=new Set()
  }
  async start(game) {
    if(!game?.result||game.review)return
    if(this.jobs.has(game.id))return this.jobs.get(game.id).done
    this.failures.delete(game.id)
    const history=timeline(game)
    const mine=history.map((m,i)=>({m,i})).filter(x=>x.m.color===game.color)
    const job={total:mine.length,count:0,partial:[]}
    this.jobs.set(game.id,job)
    job.done=(async()=>{
      try{
        // Start with the ending, usually the most immediate teaching moment.
        for(const {m,i} of [...mine].reverse()){
          const report=await analyzeMove(this.engine,m,i)
          report.topic=classify(m,report)
          job.partial.unshift(report)
          job.count++
          this.changed(game)
        }
        game.review=job.partial
        const takeaway=takeaways(game.review)
        if(!game.chat.some(c=>c.by==='review')) game.chat.push(chatItem('review',takeaway.text,game.moves.length,takeaway))
        this.save()
      }catch{
        this.failures.add(game.id)
      }finally{
        this.jobs.delete(game.id)
        this.changed(game)
      }
    })()
    return job.done
  }
}
