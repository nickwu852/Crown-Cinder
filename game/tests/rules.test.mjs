import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {Chess} from 'chess.js'
import {opposite,outcome,replay} from '../domain/chess.mjs'
import {fresh,heroIndex,rankFor,creditDay,settleDays,recordDrill,addDays,createGame,finishGame,ratingChange} from '../domain/kingdoms.mjs'
import {recordMove,undo,resign,chatWithMerlin,getPgn,captured,material,position} from '../domain/play.mjs'
import {Profile} from '../desktop/storage.mjs'
import {fixture,fools,promotion} from './fixtures.mjs'

test('Rated games block coaching, extra turns, undo and replacing a live game',()=>{
  const {db,g,board}=fixture('e4')
  assert.throws(()=>chatWithMerlin(null,g,'hint',1),/after/)
  assert.throws(()=>recordMove(db,g,board,'e5','player'),/other side/)
  assert.throws(()=>createGame(db,0,'rated','w'),/Resume/)
  assert.equal(undo(db,g,board),false)
  recordMove(db,g,board,'e5','engine')
  assert.throws(()=>recordMove(db,g,board,'e2e3','player'),/Invalid move/)
  assert.equal(g.moves.length,2)
  assert.equal(replay(g).fen(),board.fen())
  const alternative=position(g,1,['c5'])
  assert.notEqual(alternative.fen(),board.fen())
  assert.equal(g.moves[1].lan,'e7e5')
})

test('Practice undo works when thinking, after reply, and as Black',()=>{
  for(const [color,seq,left] of [['w','d4',''],['w','d4 d5',''],['b','e4 d5','e4'],['b','e4 d5 exd5','e4']]){
    const {db,g,board}=fixture(seq,{mode:'practice',color})
    g.chat=[{atPly:0},{atPly:g.moves.length}]
    assert.ok(undo(db,g,board))
    assert.equal(board.history().join(' '),left)
    assert.deepEqual(g.chat,[{atPly:0}])
    assert.equal(undo(db,g,board),false)
    assert.equal(board.fen(),replay(g).fen())
  }
})
test('Checkmate records one result, PGN with moves, and a bounded local rating',()=>{
  const {g,db,board}=fixture(fools,{color:'b'})
  assert.equal(db.rating,732)
  assert.equal(db.rated,1)
  assert.equal(db.streak,1)
  assert.ok(db.awards.mate)
  assert.deepEqual(g.result,{winner:'b',reason:'Checkmate'})
  assert.equal(finishGame(db,g,{winner:'w',reason:'Resignation'}),false)
  assert.equal(resign(db,g),false)
  assert.equal(db.games.length,1)
  const pgn=getPgn(db,g),copy=new Chess()
  copy.loadPgn(pgn)
  assert.equal(copy.fen(),board.fen())
  assert.ok(pgn.includes('[Result "0-1"]'))
  const draw=fixture('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8')
  assert.equal(draw.db.rating,700)
  assert.deepEqual(draw.g.result,{winner:null,reason:'Threefold repetition'})
  assert.match(getPgn(draw.db,draw.g),/1\/2-1\/2$/)
})
test('All outcomes and no moves before resignation',()=>{
  const {db,g}=fixture('')
  resign(db,g)
  assert.equal(db.rated,0)
  assert.equal(db.games.length,0)
  assert.equal(db.active,null)
  const f=fixture('d4 d5')
  resign(f.db,f.g)
  assert.equal(f.db.streak,0)
  assert.equal(f.db.rating,668)
  const c=fixture(fools,{mode:'practice'})
  assert.equal(c.db.rating,700)
  assert.equal(c.db.rated,0)
  assert.equal(outcome(new Chess('7k/5K2/6Q1/8/8/8/8/8 b - - 0 48')).reason,'Stalemate')
  assert.equal(outcome(new Chess('7k/8/8/8/5B2/8/8/1K6 w - - 0 1')).reason,'Insufficient material')
  assert.equal(outcome(new Chess('6rk/8/8/8/5B2/8/8/1K6 w - - 100 73')).reason,'Fifty-move rule')
})
test('Captured material and PGN retain castling, en passant and underpromotion',()=>{
  const ep=fixture('e4 a6 e5 d5 exd6')
  assert.deepEqual(captured(ep.g.moves,'w'),['p'])
  assert.equal(material(ep.board,'w'),1)
  assert.equal(ep.board.get('d5'),undefined)
  const {db,g,board}=fixture(promotion+' exf8=R#')
  assert.equal(g.moves[9].san,'O-O')
  assert.equal(g.moves.at(-1).promotion,'r')
  assert.deepEqual(captured(g.moves,'w'),['r'])
  assert.deepEqual(captured(g.moves,'b'),['p'])
  assert.equal(material(board,'w'),8)
  assert.ok(db.awards.promote)
  const copy=new Chess()
  const pgn=getPgn(db,g)
  assert.match(pgn,/exf8=R#/)
  copy.loadPgn(pgn)
  assert.equal(copy.fen(),board.fen())
})
test('Streak, freeze consumption and replenishment count calendar dates only once',()=>{
  const db=fresh()
  const day='2026-03-06'
  assert.equal(addDays('2024-02-28',1),'2024-02-29')
  assert.equal(addDays('2026-12-31',1),'2027-01-01')
  creditDay(db,'games',day)
  assert.equal(settleDays(db,addDays(day,1)),false)
  assert.ok(settleDays(db,addDays(day,2)))
  assert.equal(settleDays(db,addDays(day,2)),false)
  assert.equal(db.freezes,0)
  assert.equal(db.days['2026-03-07'].freeze,true)
  for(let i=2;i<=7;i++){
    creditDay(db,'games',addDays(day,i))
    creditDay(db,'games',addDays(day,i))
    recordDrill(db,'test',true,false,addDays(day,i))
  }
  assert.equal(db.longest,7)
  assert.equal(db.streak,7)
  assert.equal(db.freezes,1)
  assert.equal(db.days[addDays(day,7)].games,2)
  const after=addDays(day,11)
  creditDay(db,'games',after)
  assert.equal(db.streak,1)
  assert.equal(db.longest,7)
  db.settings.autoFreeze=false
  db.freezes=2
  creditDay(db,'games',addDays(after,3))
  assert.equal(db.streak,1)
  assert.equal(db.freezes,2)
})
test('Progression is based on peak and practice leaves rating unchanged',()=>{
  const d=fresh()
  assert.deepEqual([100,800,1000,1200,1400,1650,1900].map(rankFor),[0,1,2,3,4,5,6])
  d.rating=d.peak=785
  fixture(fools,{db:d,color:'b',time:4000})
  assert.equal(heroIndex(d),1)
  assert.ok(d.awards.rise)
  fixture(fools,{db:d,time:8000})
  assert.ok(d.rating<800)
  assert.equal(heroIndex(d),1)
  d.settings.appearance=6
  assert.equal(heroIndex(d),1)
  d.settings.appearance=0
  assert.equal(heroIndex(d),0)
  const a=fresh()
  assert.ok(ratingChange(a,3,1)>ratingChange(a,0,1))
  a.rating=100
  assert.equal(ratingChange(a,0,0),0)
  assert.equal(opposite('w'),'b')
})
test('Local storage preserves the previous file and recovers safely',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'crown-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const profile=new Profile(dir),db=fresh()
  assert.equal(profile.load(),null)
  profile.write(db)
  profile.write({...db,name:'Change'})
  assert.equal(profile.load().name,'Change')
  assert.throws(()=>profile.write({}),/Incomplete/)
  fs.writeFileSync(profile.path,'invalid save')
  assert.deepEqual(profile.load(),db)
  assert.equal(profile.recovered,true)
  profile.write(db)
  assert.ok(fs.readdirSync(dir).some(f=>f.includes('unreadable')))
  fs.writeFileSync(profile.path,'invalid again')
  fs.writeFileSync(profile.backup,'invalid backup')
  assert.throws(()=>profile.load(),/originals/)
})
