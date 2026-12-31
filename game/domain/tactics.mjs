import {Chess} from 'chess.js'
import {opposite} from './chess.mjs'

// Both the coach and the diagram must point to the same protector when
// several pieces guard the square. Favor a line opened by the mating move.
export function mateGuard(m,before,after){
  if(!m.san.endsWith('#'))return null
  const foe=after.turn()
  const king=after.findPiece({type:'k',color:foe})[0]
  for(const checker of after.attackers(king,m.color)){
    if(!after.attackers(checker,foe).includes(king))continue
    const defenders=after.attackers(checker,m.color)
    if(!defenders.length)continue
    const previous=before.attackers(checker,m.color)
    const defender=defenders.find(d=>!previous.includes(d))||defenders[0]
    const opened=!previous.includes(defender) && ['q','r','b'].includes(after.get(defender).type)
      && defender!==m.to && !m.isKingsideCastle() && !m.isQueensideCastle()
    return {defender,checker,opened}
  }
  return null
}

// An attacked square and a legal capture are different things. A pinned
// pawn still keeps a king out, but it may be unable to take a knight.
export function takers(board,square,color){
  const piece=board.get(square)
  if(!piece||piece.color===color)return []
  const sources=board.attackers(square,color)
  if(!sources.length||piece.type==='k')return sources
  let model=board
  if(board.turn()!==color){
    const fields=board.fen().split(' ')
    fields[1]=color
    fields[3]='-'
    model=new Chess(fields.join(' '))
  }
  return sources.filter(from=>model.moves({square:from,verbose:true}).some(m=>m.to===square&&m.captured))
}

// Prove why a tempting capture would expose the attacker's own king.
// Moving along a pin is legal when the piece still blocks the check.
export function pinBehind(board,from,to){
  const piece=board.get(from)
  if(!piece||piece.type==='k')return null
  const own=board.findPiece({color:piece.color,type:'k'})[0]
  const color=opposite(piece.color)
  const after=new Chess(board.fen())
  after.remove(from)
  after.put(piece,to)
  const opened=after.attackers(own,color).find(sq=>!board.attackers(own,color).includes(sq))
  return opened?{from:opened,via:from,to:own}:null
}

export function escapeFrom(move){
  if(move.piece==='k'||move.captured||move.promotion)return null
  const before=new Chess(move.before)
  const after=new Chess(move.after)
  const enemy=opposite(move.color)
  if(!before.isAttacked(move.from,enemy)||after.isAttacked(move.to,enemy))return null
  const source=takers(before,move.from,enemy)[0]
  if(source)return {source}
  for(const sq of before.attackers(move.from,enemy)){
    const pin=pinBehind(before,sq,move.from)
    if(pin)return {source:sq,pin}
  }
  return null
}
