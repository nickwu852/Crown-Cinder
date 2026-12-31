import {Chess} from 'chess.js'
import {fresh,createGame} from '../domain/kingdoms.mjs'
import {recordMove} from '../domain/play.mjs'

export const promotion='d4 e6 d5 exd5 e4 Nf6 e5 Bc5 e6 O-O a3 Nh5 a4 Bb6 h3 c6 h4 Qc7 e7 Kh8'
export const fools='f3 e5 g4 Qh4#'
// The first attack is blocked. White later pushes the same pawn and loses.
export const laterMate=['e2e3','d8h4','g2g3','h4h5','a2a3','f8c5','g3g4','h5h4',
  'e1e2','h4h2','e2d3','h2e2','d3e4','e2d3','e4e5','c5d6']
export const exchange='e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O dxc3 Qb3 Qf6 e5 Qg6 Nxc3 Bxc3 Qxc3 Nge7'
export function fixture(moves,{world=0,mode='rated',color='w',db=fresh(),time=Date.now()}={}){
  const board=new Chess(),g=createGame(db,world,mode,color,time)
  for(const san of moves.split(' ').filter(Boolean)){
    recordMove(db,g,board,san,board.turn()===color?'player':'engine',time+100)
  }
  return {db,g,board}
}
