import {Chess} from 'chess.js'
import {fenAt,names,side,moveNumber,timeline} from './chess.mjs'
import {realms,playerScore} from './kingdoms.mjs'
import {played,suggest,why,describeNotation} from './teaching.mjs'
import {answer} from './coach.mjs'
import {firstFeedback} from './insights.mjs'

// A review is a dialogue tree. Choice ids are resolved again against the
// current position at selection time. Only Practice accepts open questions.
export function shownMove(g,item){
  if(!item?.line?.length||!Number.isInteger(item.ply))return null
  const pos=new Chess(fenAt(g,item.ply))
  const index=item.focus??0
  for(const san of item.line.slice(0,index))pos.move(san)
  return pos.move(item.line[index])
}
function reportHere(g,item){
  const r=g.review?.find(row=>row.ply===item?.ply)
  return r&&new Chess(fenAt(g,r.ply)).moves().length>1?r:null
}
function onBoard(g,board,ply,branch){
  const last=board.history({verbose:true}).at(-1)
  if(!last)return {text:'We’re at the first move. Shall we look at the opening or explore a different beginning?'}
  const route=branch.length?{ply,line:branch,focus:branch.length-1,kind:'example'}:{ply:ply-1,line:[last.san],kind:'played'}
  return {...route,text:[branch.length?suggest(last,g.color,false):played(last,g.color),why(last,g.color)].filter(Boolean).join(' ')}
}
const main={id:'main',label:'Let’s talk about the whole game.'}
const opening={id:'opening',label:'How did the opening go?'}
const boardTopic={id:'board',label:'Let’s look at this position.'}
const lessons={id:'lessons',label:'Give me a move to practise.'}
// Speak to the player about the actual ending while the deeper review
// runs. Don't reshuffle the numbered choices under a player's cursor.
function greeting(g){
  const rival=realms[g.world].rival
  if(g.result.reason==='Checkmate'){
    // A discovered mate can come from a different piece than the one that moved.
    const board=new Chess(fenAt(g,g.moves.length))
    const [king]=board.findPiece({type:'k',color:board.turn()})
    const [square]=board.attackers(king,g.result.winner)
    const reach=names[board.get(square).type]+' on '+square
    return playerScore(g)===1?
      'Well played! Your '+reach+' delivered mate against '+rival+'. Shall we revisit the finish, or look for a move to improve?':
      'Come, sit with me. Let’s work out how '+rival+' got through your defences with that '+reach+'. Where shall we begin?'
  }
  if(g.result.winner===null)return 'A draw with '+rival+'. A single move might have tipped the balance. What would you like to explore?'
  return 'Come in, take a seat. You resigned against '+rival+'. Shall we look at where the game turned, or try a different ending?'
}

export function conversation(s){
  const {g,tale,board,ply,branch}=s
  const menu=tale.menu
  const ready=g.review?.length>0
  const pending=s.pending.has(g.id)
  const inBoard=menu==='board'
  // A board explanation stays pinned while we rewind its illustrated
  // move. A Journal entry uses its stable index in the saved conversation.
  const item=inBoard?onBoard(g,board,ply,branch):menu==='main'?null:tale.item??g.chat[tale.index]
  const move=shownMove(g,item)
  const focus=item?.focus||0
  const r=!focus&&item?.kind!=='example'&&reportHere(g,item)
  const text=pending?'Give me a moment to study the board…':item?.text||greeting(g)
  const choices=[]
  if(menu==='main'){
    if(g.moves.some(m=>m.color===g.color))choices.push(
      {id:'good',label:'What did I do well?',disabled:!ready},
      {id:'key',label:'Where could I improve?',disabled:!ready})
    else choices.push(opening)
    choices.push({id:'ending',label:g.result.reason==='Checkmate'?'Why was that checkmate?':
      g.result.winner===null?'Why was it a draw?':'What happened at the end?'},boardTopic)
  }else if(inBoard){
    if(move)choices.push({id:'read',label:'What does '+move.san+' mean?'})
    if(!board.isGameOver()){
      choices.push({id:'best',label:'What would you play here?'})
      if(branch.length)choices.push({id:'test',label:'How good is my variation?'})
      else if(move?.color===g.color&&ready)choices.push({id:'explain',label:'Was my move a good one?',ply:ply-1})
      else choices.push({id:'ahead',label:'Who has the advantage?'})
    }else{
      choices.push(opening)
      if(ready)choices.push(lessons)
    }
    if(!move&&!board.isGameOver())choices.push(opening)
    choices.push(main)
  }else{
    if(move&&item.topic!=='read')choices.push({id:'read',label:'What does '+move.san+' mean?'})
    if(r)choices.push({id:'guided',label:'Show me why. Let’s play it out.',ply:r.ply})
    else if(move&&item.line.length>focus+1)
      choices.push({id:'continue',label:'What happens next?'})
    if(r)choices.push({id:'retry',label:'Let me try move '+(1+Math.floor(r.ply/2))+' again.',ply:r.ply})
    if(choices.length<3)choices.push(boardTopic)
    if(choices.length<3&&item?.topic!=='opening')choices.push(opening)
    if(choices.length<3&&ready)choices.push(lessons)
    choices.push(main)
  }
  return {text,choices,item,move,pending}
}

function ending(g){
  const last=timeline(g).at(-1)
  const summary={
    'Threefold repetition':'The same position occurred three times with the same side to move and the same legal options. That makes this a draw.',
    'Insufficient material':'Neither side has enough material left to give checkmate. That’s a draw.',
    'Fifty-move rule':'Both sides played fifty moves without moving a pawn or capturing a piece. That makes this a draw.',
    'Resignation':'You resigned, so '+realms[g.world].rival+' won. Resigning ends the game immediately.'
  }
  const reason=summary[g.result.reason]
  if(!last)return {text:reason||'The game ended before either side made a move.'}
  return {text:[reason,played(last,g.color),reason?'':why(last,g.color)].filter(Boolean).join(' '),
    ply:g.moves.length-1,line:[last.san],kind:'played'}
}

export async function replyTo(engine,s,id){
  const {g,ply,branch}=s
  const {item,move,choices}=conversation(s)
  if(!choices.some(c=>c.id===id&&!c.disabled))throw Error('That reply is no longer available')
  switch(id){
    case 'ending':return ending(g)
    case 'read':return {text:describeNotation(move,g.color,item.kind==='played'),
      ply:item.ply,line:item.line,kind:item.kind,focus:item.focus??0}
    case 'continue':{
      const actual=item.kind==='played'
      const next={ply:item.ply,line:item.line,kind:actual?'played':'example',focus:(item.focus||0)+1}
      const m=shownMove(g,next)
      return {...next,text:[actual?played(m,g.color):suggest(m,g.color,false),why(m,g.color)].filter(Boolean).join(' ')}
    }
    case 'good':return answer(engine,g,'What did I do well?',g.moves.length)
    case 'key':{
      const response=await answer(engine,g,'Key mistake',g.moves.length)
      const report=g.review?.find(x=>x.ply===response.ply)
      return report?.loss>.06?{...response,text:firstFeedback(g,report)}:response
    }
    case 'opening':{
      const intro=await answer(engine,g,'Opening',g.moves.length)
      return {...intro,ply:0,line:g.moves.slice(0,6).map(m=>m.san),kind:'played'}
    }
    case 'ahead':return answer(engine,g,'Who is ahead?',ply,branch)
    case 'best':return answer(engine,g,'Best move',ply,branch)
    case 'test':return answer(engine,g,'What if '+move.lan+'?',ply,branch.slice(0,-1))
    default:throw Error('Unknown dialogue choice')
  }
}
export function journalTitle(g,i){
  const item=g.chat[i]
  if(item.by==='review')return 'Merlin’s first impression'
  if(item.question)return item.question
  if(g.chat[i-1]?.by==='self')return g.chat[i-1].text
  return Number.isInteger(item.ply)?side(item.ply%2?'b':'w')+' · '+moveNumber(item.ply):'A note from Merlin'
}
