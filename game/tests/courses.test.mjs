import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {fresh,dayKey,recordDrill} from '../domain/kingdoms.mjs'
import {puzzles,choices} from '../domain/study.mjs'
import {courses,allLessons,getLesson,category,tally,beginLesson,currentLesson,nextLesson,
  continueLesson,assessStep,recordStep,remember,checkpoint} from '../domain/courses/index.mjs'
import {fixture} from './fixtures.mjs'

async function answer(db,t){
  const feedback=await assessStep(t,t.task.best)
  assert.ok(feedback.correct,t.task.name)
  recordStep(db,t,feedback)
  return feedback
}

test('Courses preserve all original lesson ids and progress and skip solved work',()=>{
  const db=fresh()
  assert.equal(currentLesson(db).id,'last-row')
  assert.deepEqual(courses[0].lessons.map(l=>l.id),puzzles.map(p=>p.id))
  for(const p of puzzles)recordDrill(db,p.id,true,false)
  const before=structuredClone(db)
  assert.equal(tally(db),10)
  assert.equal(currentLesson(db).id,'italian')
  assert.equal(currentLesson(db,courses[0]).id,'last-row')
  assert.deepEqual(db,before)
  assert.equal(beginLesson(db,'missing'),undefined)
  assert.equal(new Set(allLessons.map(l=>l.id)).size,allLessons.length)
  assert.equal(new Set(courses.map(c=>c.id)).size,courses.length)
  for(const [i,c] of courses.entries()){
    for(const l of c.lessons)assert.equal(category(l.id),c)
    if(!i)continue
    assert.ok(c.lessons.at(-1).challenge)
    assert.ok(c.lessons.every(l=>l.steps.length>=2))
  }
})

test('Every board, setup and reply is legal. All offered alternatives get specific feedback',async()=>{
  let decisions=0,misses=0
  const sides=new Set()
  for(const entry of allLessons){
    const lesson=getLesson(entry.id)
    const steps=lesson.steps
    for(const [i,task] of steps.entries()){
      const key=entry.id+' step '+(i+1)
      const board=new Chess(task.fen)
      const them=lesson.side==='w'?'b':'w'
      assert.equal(board.turn(),lesson.side,key)
      assert.equal(board.isGameOver(),false,key)
      assert.equal(board.isAttacked(board.findPiece({type:'k',color:them})[0],lesson.side),false,key)
      if(task.history.length){
        const initial=new Chess(task.history[0].before)
        for(const m of task.history)initial.move(m.lan)
        assert.equal(initial.fen(),task.fen,key)
      }
      if(i>0){
        assert.ok(task.reply&&task.reply.length<=110,key)
        const prev=steps[i-1]
        const game=new Chess(prev.fen)
        game.move(prev.best)
        assert.equal(task.previous.before,game.fen(),key)
        game.move(task.previous.lan)
        assert.equal(game.fen(),task.fen,key)
        assert.equal(task.history.length,prev.history.length+2,key)
      }
      if(!entry.classic&&!task.mate)assert.ok(task.retry,key)
      const menu=await choices(task)
      const moves=menu.map(m=>m.lan)
      assert.ok([2,3].includes(moves.length),key)
      assert.ok(moves.includes(task.best),key)
      assert.equal(new Set(moves).size,moves.length,key)
      for(const lan of moves.filter(m=>m!==task.best)){
        const result=await assessStep({lesson,task},lan)
        assert.equal(result.correct,false,key+' '+lan)
        assert.ok(result.text.length>20,key+' '+lan)
        assert.doesNotMatch(result.text,/practises a different idea|Merlin|below the board/,key+' '+lan)
        if(result.reply)new Chess(result.m.after).move(result.reply.lan)
        misses++
      }
      const result=await assessStep({lesson,task},task.best)
      const best=board.move(task.best)
      assert.equal(result.correct,true,key)
      assert.equal(result.text,task.solution,key)
      assert.equal(result.m.after,board.fen(),key)
      if(category(entry.id).id==='mates')assert.equal(board.isCheckmate(),i===steps.length-1,key)
      for(const {from,to,tone} of task.marks||[]){
        assert.match(from,/^[a-h][1-8]$/,key)
        assert.match(to,/^[a-h][1-8]$/,key)
        assert.notEqual(from,to,key)
        assert.ok(['plan','threat','control','line','gold'].includes(tone),key)
        if(tone==='threat'||tone==='control'){
          const piece=board.get(from)
          assert.ok(piece,key+' '+from)
          assert.ok(board.attackers(to,piece.color).includes(from),key+' '+from+to)
        }
      }
      assert.ok(task.question&&task.nudge&&task.solution&&best.lan,key)
      decisions++
      sides.add(task.side)
    }
  }
  assert.equal(sides.size,2)
  assert.ok(decisions>=101)
  assert.ok(misses>=201)
})

test('An uninterrupted run credits a lesson only at its end, preserves a rated game and stops at the last course',async()=>{
  const {db}=fixture('e4 e5')
  const before=structuredClone(db)
  for(const [i,entry] of allLessons.entries()){
    assert.equal(currentLesson(db).id,entry.id)
    let t=beginLesson(db,entry.id)
    while(t){
      assert.equal(t.hint,false)
      assert.equal(t.assisted,false)
      assert.equal(tally(db),i)
      assert.equal(continueLesson(db,t),undefined)
      const f=await answer(db,t)
      recordStep(db,t,f)
      t=continueLesson(db,t)
    }
    assert.equal(db.drills[entry.id].wins,1)
    assert.equal(db.drills[entry.id].unassisted,true)
    assert.equal(db.days[dayKey()].lessons,i+1)
    assert.equal(checkpoint(db,entry),null)
  }
  assert.equal(tally(db),allLessons.length)
  assert.equal(nextLesson(db,allLessons.at(-1).id),undefined)
  assert.equal(currentLesson(db).id,allLessons.at(-1).id)
  assert.equal(db.streak,1)
  assert.ok(db.awards.solve)
  assert.deepEqual(db.active,before.active)
  assert.deepEqual(db.games,before.games)
  assert.equal(db.rated,before.rated)
  assert.equal(db.rating,before.rating)
})

test('Checkpoints span relaunch, an unanswered reply, other courses, hints, replay and restart',async()=>{
  let db=fresh()
  const reload=()=>{db=JSON.parse(JSON.stringify(db));return beginLesson(db,currentLesson(db).id)}
  const italian=beginLesson(db,'italian')
  italian.assisted=true
  await answer(db,italian)
  const pending=reload()
  assert.ok(pending.feedback.correct)
  assert.equal(pending.feedback.m.lan,'g1f3')
  assert.equal(pending.hint,false)
  const part=continueLesson(db,pending)
  assert.equal(part.step,1)
  assert.equal(reload().task.fen,part.task.fen)
  assert.equal(part.assisted,true)
  assert.equal(db.streak,0)
  const alternative=await assessStep(part,'f1b5')
  assert.match(alternative.text,/Spanish Opening/)
  recordStep(db,part,alternative)
  assert.equal(tally(db),0)
  assert.equal(db.streak,0)
  assert.equal(reload().feedback,undefined)
  const fork=beginLesson(db,'royal-fork')
  await answer(db,fork)
  continueLesson(db,fork)
  beginLesson(db,'pin-and-push')
  assert.equal(currentLesson(db).id,'pin-and-push')
  const back=beginLesson(db,currentLesson(db,courses[1]).id)
  assert.equal(back.lesson.id,'italian')
  assert.equal(currentLesson(db,courses[2]).id,'pin-and-push')
  assert.equal(back.step,1)
  await answer(db,back)
  await answer(db,continueLesson(db,back))
  assert.equal(db.drills.italian.unassisted,undefined)
  assert.equal(currentLesson(db).id,'queen-gambit')
  assert.equal(checkpoint(db,getLesson('royal-fork')).step,1)
  let redo=beginLesson(db,'italian',true)
  assert.equal(redo.step,0)
  assert.equal(redo.assisted,false)
  while(redo){await answer(db,redo);redo=continueLesson(db,redo)}
  assert.equal(db.drills.italian.unassisted,true)
  assert.equal(db.days[dayKey()].lessons,1)
  assert.equal(tally(db),1)
})

test('Viewing an answer gives no credit. Missing or outdated positions recover safely',()=>{
  const db=fresh()
  for(const malformed of ['x',null,[],{spots:1,last:[]},{spots:{italian:{step:-1}}},{spots:{italian:{step:9}}}]){
    db.courses=malformed
    const t=beginLesson(db,'italian')
    assert.equal(t.step,0)
    t.assisted=true
    t.feedback={shown:true}
    remember(db,t)
    assert.deepEqual(recordStep(db,t,t.feedback),[])
    const resume=beginLesson(db,'italian')
    assert.equal(resume.assisted,true)
    assert.equal(resume.hint,false)
    assert.equal(resume.feedback,undefined)
    assert.equal(continueLesson(db,t),undefined)
    assert.equal(tally(db),0)
  }
})

test('Rook promotion prevents an actual stalemate, and the tactical fork wins the queen',async()=>{
  const db=fresh()
  const rook=beginLesson(db,'rook-promotion')
  const draw=await assessStep(rook,'b7b8q')
  assert.ok(new Chess(draw.m.after).isStalemate())
  assert.match(draw.text,/stalemate/i)
  const winning=await answer(db,rook)
  assert.deepEqual(new Chess(winning.m.after).moves(),['Ka7'])
  const fork=beginLesson(db,'royal-fork')
  const f=await answer(db,fork)
  assert.ok(new Chess(f.m.after).isCheck())
  const capture=await answer(db,continueLesson(db,fork))
  assert.equal(capture.m.captured,'q')
})
