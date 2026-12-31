import {Chess} from 'chess.js'
import {outcome, replay} from './chess.mjs'
import {opponentMove} from './play.mjs'

// All positions retain the original prefix. A FEN alone loses repetition
// rights, and a demonstration, takeback or retry must never edit that prefix.
export function lessonRoot(game,ply,trail=[]){
  if(!game?.result||!Number.isInteger(ply)||ply<0||game.moves[ply]?.color!==game.color)
    throw Error('Choose one of your own moves in a finished game')
  const board=replay(game,ply)
  if(board.turn()!==game.color||board.isGameOver())throw Error('Invalid starting position')
  const root={game,ply,history:game.moves.slice(0,ply).map(m=>m.lan)}
  return {...root,...follow(board,trail)}
}

function follow(board,trail){
  const moves=[]
  for(const lan of trail){
    if(board.isGameOver()||typeof lan!=='string')throw Error('Invalid continuation')
    const m=board.move(lan)
    if(m.lan!==lan)throw Error('Expected a coordinate move')
    moves.push(m)
  }
  return {board,moves,result:outcome(board)}
}

function query(engine,root,options={}){
  const {board,history,moves}=root
  if(root.result)throw Error('This position is finished')
  return engine.search(board.fen(),{
    history:history.concat(moves.map(m=>m.lan)),
    priority:4,depth:14,nodes:90000,time:680,...options
  })
}

function find(board,code){
  const m=board.moves({verbose:true}).find(m=>m.lan===code||m.san===code)
  if(!m)throw Error('No legal move at this position')
  return m
}

const best=search=>search.lines[0].pv[0]||search.best
const probability=cp=>1/(1+Math.exp(-cp/310))
const terminalScore=(state,color)=>state.result.winner===null?0:state.result.winner===color?30000:-30000
const routes=root=>root.moves.map(m=>m.lan)
const advance=(root,lan)=>lessonRoot(root.game,root.ply,[...routes(root),lan])

async function sample(engine,start,code){
  const move=find(start.board,code)
  const state=advance(start,move.lan)
  const moves=[move]
  const color=move.color
  if(state.result)return {moves,result:state.result,cp:terminalScore(state,color)}
  const search=await query(engine,state)
  const cp=-search.lines[0].cp
  // Show one coherent reply at a time. If the PV ends at a shallow
  // search, ask from its last board. Never continue past a draw.
  let result=null
  let line=search.lines[0].pv
  for(let pass=0;pass<3;pass++){
    for(const lan of line){
      if(result||moves.length===8)break
      const m=state.board.move(lan)
      moves.push(m)
      state.moves.push(m)
      result=outcome(state.board)
    }
    if(result||moves.length>=6||pass===2)break
    line=(await query(engine,state)).lines[0].pv
  }
  return {moves,cp,result}
}

export async function compareMoves(engine,start,attempt,idea){
  if(start.board.turn()!==start.game.color||start.result)throw Error('Choose your turn')
  const mine=find(start.board,attempt)
  const candidate=mine.san.endsWith('#')?mine.lan:idea||best(await query(engine,start))
  const other=find(start.board,candidate)
  const [played,alternative]=await Promise.all([
    sample(engine,start,mine.lan),other.lan!==mine.lan?sample(engine,start,other.lan):null
  ])
  const loss=alternative?Math.max(0,probability(alternative.cp)-probability(played.cp)):0
  const game=start.game
  const actual=!start.moves.length&&mine.lan===game.moves[start.ply].lan
  // Retest exactly the same threat when the new position permits it.
  // Stockfish will often switch plans precisely because the threat has gone.
  let retest=null
  const reply=played.moves[1]
  if(alternative?.moves[1]&&reply&&reply.lan!==alternative.moves[1].lan&&
    (reply.captured||/[+#]$/.test(reply.san))){
    const after=advance(start,other.lan)
    const same=after.board.moves({verbose:true}).find(m=>m.lan===reply.lan)
    if(same&&!same.san.endsWith('#')){
      const again=advance(after,same.lan)
      if(!again.result)retest=same
    }
  }
  return {start,played,alternative,loss,actual,retest,
    recorded:actual?game.moves[start.ply+1]:null}
}

// Merlin makes the teaching reply when a concrete mistake calls for it.
// Between those moments the player gets the same difficulty as the source game.
export async function guidedReply(engine,state,example,random=Math.random){
  if(state.result||state.board.turn()===state.game.color||!state.moves.length)
    throw Error('It is not Merlin’s turn')
  if(example)return {lan:find(state.board,example).lan,example:true}
  const attempt=state.moves.at(-1)
  const before=lessonRoot(state.game,state.ply,routes(state).slice(0,-1))
  const [prior,now]=await Promise.all([query(engine,before),query(engine,state)])
  const idea=best(prior)
  const loss=idea===attempt.lan?0:Math.max(0,probability(prior.lines[0].cp)-probability(-now.lines[0].cp))
  const risk=idea!==attempt.lan&&(loss>.06||(now.lines[0].mate>0&&!(prior.lines[0].mate<0))||
    (prior.lines[0].mate>0&&!(now.lines[0].mate<0)))
  const reply=risk||now.lines[0].mate===1?best(now):
    await opponentMove(engine,state.board,state.game.world,random)
  return {lan:find(state.board,reply).lan,idea,risk,loss}
}

export async function guidedHints(engine,state){
  if(state.result||state.board.turn()!==state.game.color)throw Error('Wait for your turn')
  const legal=state.board.moves({verbose:true})
  if(legal.length<2)return legal
  const {lines}=await query(engine,state,{count:3,depth:12})
  const items=lines.map(row=>row.pv[0]).concat(legal.map(m=>m.lan))
  return [...new Set(items)].slice(0,3).map(lan=>find(state.board,lan))
}

// Keep an independent line for each turning point. Store only coordinates
// and the last turn's coaching details. Rebuild every board from legal moves.
export function lessonSaves(db,game){
  if(!Array.isArray(db.guided))return []
  return db.guided.filter(item=>item&&typeof item.game==='string'&&Number.isInteger(item.ply)&&
    item.ply>=0&&Array.isArray(item.trail)&&(!game||item.game===game.id))
}
export function saveLesson(db,state,note=null,next=null,lesson='',practice=[],assisted=false){
  const {game,ply,moves,result}=state
  const saved={game:game.id,ply,trail:moves.map(m=>m.lan),finished:!!result,note,next,lesson,practice,assisted}
  db.guided=[saved,...lessonSaves(db).filter(item=>item.game!==game.id||item.ply!==ply)]
  return saved
}
export function loadLesson(db,item){
  const game=db.games.find(g=>g.id===item.game)
  const state=lessonRoot(game,item.ply,item.trail)
  const note=item.note?.lan===item.trail.at(-1)?item.note:null
  const next=!state.result&&state.board.turn()!==game.color&&item.next?find(state.board,item.next).lan:null
  const practice=Array.isArray(item.practice)?item.practice.filter(x=>Number.isInteger(x?.index)&&
    state.moves[x.index]?.color===game.color&&['clean','assisted','forced','pending','ended','revisit'].includes(x.status)):[]
  return {state,note,next,lesson:typeof item.lesson==='string'?item.lesson:'',practice,assisted:!!item.assisted}
}

// Record only decisions the player made on this board. Example moves,
// forced replies and moves supplied by the coach cannot earn practice credit.
// The count is local to a guided line and never changes a player's rating.
export function recordPractice(state,previous=[],assisted=false){
  const prior=previous.filter(x=>x.index<state.moves.length-1)
  const move=state.moves.at(-1)
  if(!move||move.color!==state.game.color)return prior
  const forced=new Chess(move.before).moves().length===1
  const status=forced?'forced':assisted?'assisted':state.result?
    (state.result.winner===state.game.color?'clean':'ended'):'pending'
  return [...prior,{index:state.moves.length-1,status}]
}
export function notePractice(practice,note){
  const last=practice.at(-1)
  if(!last||last.status!=='pending')return practice
  return [...practice.slice(0,-1),{...last,status:note.risk?'revisit':'clean'}]
}
export function progressInLine(practice){
  let run=0,best=0
  if(!Array.isArray(practice))practice=[]
  for(const entry of practice){
    if(!entry)continue
    if(entry.status==='clean')run++
    else if(!['forced','pending'].includes(entry.status))run=0
    best=Math.max(run,best)
  }
  return {run,best,last:practice.at(-1)?.status}
}
