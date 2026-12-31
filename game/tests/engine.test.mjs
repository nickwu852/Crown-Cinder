import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {Chess} from 'chess.js'
import {NativeEngine,parseInfo,validatedSearch} from '../desktop/engine.mjs'
import {asEngine,opponentMove,Reviews,chatWithMerlin} from '../domain/play.mjs'
import {lessonRoot,compareMoves,guidedHints,guidedReply,saveLesson,loadLesson} from '../domain/guided.mjs'
import {contrast,moveInsight} from '../domain/insights.mjs'
import {realms} from '../domain/kingdoms.mjs'
import {fixture,fools} from './fixtures.mjs'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../work/vendor/',import.meta.url))
const win=process.platform==='win32'
const exe=win?path.join(root,'win/stockfish/stockfish-windows-x86-64-universal.exe'):
  path.join(root,'linux/stockfish/stockfish-linux-x86-64-universal')
const initial=new Chess().fen()
test('UCI parsing, finite search limits and input validation',()=>{
  const line=parseInfo('info depth 15 seldepth 23 multipv 2 score mate -3 nodes 415 nps 91000 pv e7e5 b1c3')
  assert.equal(line.cp,-29997)
  assert.equal(line.rank,2)
  assert.equal(parseInfo('info string startup'),undefined)
  const job=validatedSearch({fen:initial,priority:99,time:100000,count:25,depth:999,nodes:-1})
  assert.equal(job.priority,5)
  assert.equal(job.commands.at(-1),'go depth 48 nodes 250 movetime 5000')
  assert.ok(job.commands.includes('setoption name MultiPV value 5'))
  assert.throws(()=>validatedSearch({fen:initial+'\nquit'}))
  assert.throws(()=>validatedSearch({fen:initial,history:['e2e4']}))
  assert.throws(()=>validatedSearch({fen:initial,history:['e2e4\nquit']}))
  const mate=fixture(fools)
  assert.equal(validatedSearch({fen:mate.board.fen()}).terminal.lines[0].mate,0)
})
test('Missing binaries release queued requests instead of hanging',async()=>{
  const e=new NativeEngine(path.join(root,'no-engine-here'))
  try{
    const batch=await Promise.allSettled([e.search({fen:initial}),e.search({fen:initial,depth:9})])
    assert.ok(batch.every(r=>r.status==='rejected'))
    assert.equal(e.queue.length,0)
  }finally{e.close()}
})
test('Full Stockfish 19 plays every level, analyses and answers locally',{skip:!fs.existsSync(exe),timeout:60000},async()=>{
  const host=new NativeEngine(exe),engine=asEngine(spec=>host.search(spec))
  try{
    const result=await host.search({fen:initial,count:3})
    assert.match(result.engine,/^Stockfish 19/)
    assert.equal(result.lines.length,3)
    const board=new Chess()
    for(const r of realms){
      const move=await opponentMove(engine,board,r.id,()=>.95)
      assert.ok(board.moves({verbose:true}).some(m=>m.lan===move))
      board.move(move)
    }
    const {g}=fixture(fools)
    let saved=0
    const jobs=new Reviews(engine,()=>{},()=>saved++)
    await Promise.all([jobs.start(g),jobs.start(g)])
    assert.equal(saved,1)
    assert.equal(jobs.failures.size,0)
    assert.equal(g.review.length,2)
    assert.equal(g.review[1].allowedMate,1)
    assert.match(g.review[1].text,/queen from d8 to h4/)
    const feedback=await chatWithMerlin(engine,g,'Key mistake',4)
    assert.equal(feedback.ply,2)
    assert.equal(feedback.kind,'alternative')
    assert.notEqual(feedback.line[0],'g4')
    const trial=await chatWithMerlin(engine,g,'What if e4?',0)
    assert.equal(trial.line[0],'e4')
    assert.equal(trial.kind,'example')
    assert.match((await chatWithMerlin(engine,g,'What if e5?',0)).text,/legal/)
  }finally{host.close()}
})

test('Guided play with real Stockfish keeps replying after the demonstration and respects a saved mid-turn position',
  {skip:!fs.existsSync(exe),timeout:60000},async()=>{
  const host=new NativeEngine(exe),engine=asEngine(spec=>host.search(spec))
  try{
    const {g,db}=fixture(fools)
    const rating=db.rating
    const comp=await compareMoves(engine,lessonRoot(g,2),'g4','e3')
    assert.equal(comp.played.result.winner,'b')
    assert.ok(comp.alternative.moves.length>=6)
    assert.match(contrast(comp,'alternative').text,/h4/)
    const trail=['e2e3','d8h4']
    for(let turn=0;turn<5;turn++){
      const state=lessonRoot(g,2,trail)
      assert.equal(state.board.turn(),g.color)
      const choices=await guidedHints(engine,state)
      assert.equal(choices.length,Math.min(3,state.board.moves().length))
      if(!turn)assert.ok(choices.some(m=>m.lan==='g2g3'))
      trail.push(turn?choices[0].lan:'g2g3')
      const mid=lessonRoot(g,2,trail)
      if(mid.result)break
      const saved=saveLesson(db,mid)
      const {state:resumed}=loadLesson(db,JSON.parse(JSON.stringify(saved)))
      const answer=await guidedReply(engine,resumed,null,()=>.99)
      trail.push(answer.lan)
      const replied=lessonRoot(g,2,trail)
      const info=moveInsight(replied.moves.at(-1),'w',replied.moves.at(-2),replied.result,true)
      assert.ok(info.text.length>0)
      if(replied.result)break
    }
    assert.ok(trail.length>comp.alternative.moves.length)
    assert.equal(db.rating,rating)
    assert.equal(db.games.length,1)
    assert.equal(g.moves.at(-1).san,'Qh4#')
  }finally{host.close()}
})
