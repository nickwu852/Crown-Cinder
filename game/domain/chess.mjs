import {Chess} from 'chess.js'

export const side = c => c==='w' ? 'White':'Black'
export const opposite = c => c==='w'?'b':'w'
export const names = {p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}
export const points = {p:1,n:3,b:3,r:5,q:9,k:0}
export const moveNumber = ply => Math.floor(ply/2)+1+(ply%2?'...':'.')
export function replay(match,ply=match.moves.length){
  const g = new Chess()
  for(const m of match.moves.slice(0,ply)) g.move(m.lan)
  return g
}
// Reviews never change the saved move list. Build the timeline once per
// finished game so that opening 50 lessons does not replay it 50 times.
const timelines=new WeakMap()
export function timeline(match){
  if(!match.result)return replay(match).history({verbose:true})
  if(!timelines.has(match))timelines.set(match,replay(match).history({verbose:true}))
  return timelines.get(match)
}
export function fenAt(match,ply){
  const history=timeline(match)
  return history[ply]?.before||history.at(-1)?.after||new Chess().fen()
}
export function outcome(g){
  if(g.isCheckmate()) return {winner:opposite(g.turn()),reason:'Checkmate'}
  if(g.isStalemate()) return {winner:null,reason:'Stalemate'}
  if(g.isThreefoldRepetition()) return {winner:null,reason:'Threefold repetition'}
  if(g.isInsufficientMaterial()) return {winner:null,reason:'Insufficient material'}
  if(g.isDrawByFiftyMoves()) return {winner:null,reason:'Fifty-move rule'}
  return null
}
export function summarize(match, name='Merlin'){
  const {winner,reason}=match.result
  return (winner ? (winner===match.color?'You won':name+' won'):'Draw')+' · '+reason
}
export const score = winner => winner==='w'?'1-0':winner==='b'?'0-1':'1/2-1/2'

export function line(fen, pv, limit=5){
  const game = new Chess(fen)
  const moves=[]
  for(const lan of pv.slice(0,limit)){
    if(game.isGameOver()) break
    try{ moves.push(game.move(lan).san) }catch{ break }
  }
  return moves
}
export function notation(ply,moves){
  return moves.map((m,i)=>(i===0 || (i+ply)%2===0 ? moveNumber(ply+i)+' ' : '')+m).join(' ')
}
