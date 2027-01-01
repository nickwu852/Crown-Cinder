import {Chess} from 'chess.js'
import {fresh,createGame} from '../domain/kingdoms.mjs'
import {recordMove} from '../domain/play.mjs'

export const promotion='d4 e6 d5 exd5 e4 Nf6 e5 Bc5 e6 O-O a3 Nh5 a4 Bb6 h3 c6 h4 Qc7 e7 Kh8'
export const fools='f3 e5 g4 Qh4#'
// The first attack is blocked. White later pushes the same pawn and loses.
export const laterMate=['e2e3','d8h4','g2g3','h4h5','a2a3','f8c5','g3g4','h5h4',
  'e1e2','h4h2','e2d3','h2e2','d3e4','e2d3','e4e5','c5d6']
export const exchange='e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O dxc3 Qb3 Qf6 e5 Qg6 Nxc3 Bxc3 Qxc3 Nge7'
// A legal route to the reported move 34 diagram. The preceding moves are
// test data, unrelated to the actual player's game.
export const stalemateStudy='e4 d5 Qh5 Qd6 Qxd5 Qb4 Qxb7 Qxb2 Qxa8 Qxc2 Qxb8 Qxb1 Qxa7 Kd7 Qxc7+ Ke6 Qxc8+ Kf6 Qxf8 Qc2 Qxg8 Qc3 Qxh8 Qg3 '+
  'Qxh7 Qxg2 Bxg2 g5 Qxf7+ Kxf7 a4 Kf6 Ra3 Ke5 Rc3 Kd4 Rc7 Ke5 Rxe7+ Kf6 Rb7 Ke5 f4+ Kf6 Nf3 Kg6 '+
  'f5+ Kh6 f6 Kh5 Bf1 Kh6 Be2 Kg6 Kd1 Kh6 d3 Kg6 d4 Kh6 d5 Kg6 Rf7 Kh5 Nh4+ Kh6 Rg1'
export const threatenedKnight='g3 a6 Nf3 a5 Nh4 g5 d3 gxh4'
// One representative match for each player rank, each rival and the draw.
export function endingCase(i){
  const hero=i<7?i:[0,2,4,6,5][i-7]
  const world=i<7?[0,1,1,1,2,2,3][i]:i===11?3:i-7
  return {hero,world,mood:i<7?'win':i===11?'draw':'loss'}
}

export function fixture(moves,{world=0,mode='rated',color='w',db=fresh(),time=Date.now()}={}){
  const board=new Chess(),g=createGame(db,world,mode,color,time)
  for(const san of moves.split(' ').filter(Boolean)){
    recordMove(db,g,board,san,board.turn()===color?'player':'engine',time+100)
  }
  return {db,g,board}
}
