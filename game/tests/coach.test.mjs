import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {fixture,promotion,fools} from './fixtures.mjs'
import {puzzles,choices,assess,exercise,revisit,practiceQueue,recurring,answerText} from '../domain/study.mjs'
import {analyzeMove,answer,takeaways} from '../domain/coach.mjs'
import {played,describeNotation,suggest} from '../domain/teaching.mjs'
import {fenAt,replay} from '../domain/chess.mjs'
import {recordDrill} from '../domain/kingdoms.mjs'
import {Reviews,chatItem} from '../domain/play.mjs'

test('Each lesson has two or three distinct legal hint buttons including the answer',async()=>{
  assert.equal(puzzles.length,10)
  for(const task of puzzles){
    const legal=new Chess(task.fen).moves({verbose:true})
    const list=await choices(task,null)
    assert.ok(list.length>=2&&list.length<=3)
    assert.ok(list.every(m=>legal.some(other=>other.lan===m.lan)))
    assert.equal(list.length,new Set(list.map(m=>m.lan)).size)
    assert.ok(list.some(m=>m.lan===task.best))
    assert.ok(answerText(task).includes(task.solution))
    const best=await assess(task,task.best,null)
    assert.equal(best.correct,true)
    assert.equal(best.text,task.solution)
    const miss=await assess(task,task.distractors[0],null)
    assert.equal(miss.correct,false)
    assert.ok(!miss.text.includes(task.nudge))
  }
})
test('Mate by rook promotion stays a rook when an engine also finds a queen mate',async()=>{
  const {g,board}=fixture(promotion+' exf8=R#')
  const move=board.history({verbose:true}).at(-1)
  const alternative={lines:[{cp:29999,mate:1,pv:['e7f8q']}]}
  const finished={lines:[{cp:-30000,mate:0,pv:[]}]}
  const r=await analyzeMove({search:async fen=>fen===move.before?alternative:finished},move,20)
  assert.equal(r.grade,'Best')
  assert.equal(r.best,'exf8=R#')
  assert.equal(r.loss,0)
  assert.match(r.text,/pawn moved from e7 to f8, captured Black’s rook and became a rook/)
  assert.match(r.text,/Checkmate/)
  g.review=[r]
  const reply=await answer(null,g,'What did I do well?',21)
  assert.deepEqual(reply.line,['exf8=R#'])
  g.chat.push(chatItem('coach',reply.text,21,reply))
  const notation=await answer(null,g,'What does exf8=R# mean?',10)
  assert.match(notation.text,/=R means the pawn becomes a rook/)
  assert.equal(notation.ply,20)
  assert.equal(takeaways(g.review).kind,'played')
})
test('Plain-English explanations handle castling and the en passant capture square',()=>{
  const castle=new Chess(puzzles.find(p=>p.id==='shelter').fen).move('O-O')
  assert.match(played(castle),/e1 to g1.*h1 to f1/)
  const capture=new Chess(puzzles.find(p=>p.id==='pass').fen).move('e5d6')
  assert.match(played(capture),/e5 to d6.*d5 en passant/)
  assert.match(suggest(capture),/d5 en passant/)
  assert.match(describeNotation(capture,'w'),/x means capture/)
})
test('An unavailable engine never invents a review or loses the game',async()=>{
  const {g}=fixture(fools)
  const reviews=new Reviews({search:()=>Promise.reject(Error('Unavailable'))},()=>{},()=>{})
  await reviews.start(g)
  assert.ok(reviews.failures.has(g.id))
  assert.equal(g.review,null)
  assert.equal(g.moves.at(-1).san,'Qh4#')
})
test('Review and practice queues use the saved position and count a pattern once per game',async()=>{
  const a=fixture(fools,{time:1000}), b=fixture(fools,{db:a.db,time:2000})
  const db=b.db
  for(const g of db.games){
    g.review=[
      {topic:'King safety',ply:0,loss:.18,bestLine:['e4']},
      {topic:'King safety',ply:2,loss:.33,bestLine:['e4']}
    ]
  }
  assert.equal(recurring(db).count,2)
  const q=practiceQueue(db)
  assert.equal(q.length,4)
  assert.equal(q[0].id,'retry-'+b.g.id+'-2')
  assert.equal(q[0].fen,fenAt(b.g,2))
  assert.equal(q[0].fen,replay(b.g,2).fen())
  assert.equal(q[0].best,'e2e4')
  assert.equal(revisit(b.g)[0].best,'e2e4')
  const single=exercise(a.g,a.g.review[1])
  assert.ok((await choices(single,{search:async()=>{throw Error()}})).length>=2)
  assert.ok((await assess(single,single.best,null)).correct)
  const badges=recordDrill(db,q[0].id,true,true)
  assert.ok(badges.some(item=>item.id==='remedy'))
  assert.equal(db.drills[q[0].id].unassisted,undefined)
  assert.equal(practiceQueue(db).at(-1).id,q[0].id)
})
