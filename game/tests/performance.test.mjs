import test from 'node:test'
import assert from 'node:assert/strict'
import {frame,performancePlan,signatures} from '../ui/cast/performance.mjs'
import {fresh,openingSettings,ranks,realms} from '../domain/kingdoms.mjs'
import {recordingScript,allCourseSpeech,counts,sheet,spokenText} from '../tools/voice-script.mjs'
import {Chess} from 'chess.js'
import {allLessons,getLesson} from '../domain/courses/index.mjs'

test('All 168 pairs, outcomes and takes have coherent positions and a finite duration',()=>{
  const titles=new Set()
  for(const hero of ranks.keys())for(const world of realms.keys()){
    for(const mood of ['win','draw','loss'])for(const take of [0,1]){
      const plan=performancePlan(hero,world,mood,take)
      titles.add(plan.name)
      assert.equal(plan.alt,!!take)
      assert.equal(plan.duration,plan.draw?3.8:4.2)
      assert.equal(plan.winner,plan.draw?null:mood==='win'?hero:world+7)
      assert.deepEqual(performancePlan(hero,world,mood,take+2),plan)
      for(let n=0;n<=42;n++){
        const s=frame(plan,n*plan.duration/42)
        assert.equal(s.source?.id??null,plan.winner)
        assert.ok(s.hero.x<s.enemy.x)
        for(const a of s.actors){
          assert.ok([a.x,a.y,a.size].every(Number.isFinite))
          for(const [key,v] of Object.entries(a.p)){
            if(typeof v==='number'&&!Number.isFinite(v))assert.fail(plan.name+' had an invalid '+key)
          }
          assert.ok(a.p.air>=0&&a.p.air<a.size*.5)
        }
      }
      if(!plan.draw){
        assert.equal(frame(plan,plan.impact-.2).target.p.dark,0)
        assert.ok(frame(plan,plan.impact+.15).target.p.air>0)
        assert.ok(frame(plan,plan.duration).target.p.dark>.85)
      }else{
        assert.ok(frame(plan,2.67).actors.every(a=>a.p.nod>6))
      }
    }
  }
  assert.equal(titles.size,2*(signatures.length+1))
})

test('Varkos raises, swings, points at the player and re-plants the mace',()=>{
  const scene=performancePlan(0,3,'loss')
  const at=t=>frame(scene,t).enemy.p
  assert.equal(at(0).angle,0)
  assert.ok(at(1).angle< -145)
  assert.ok(at(1.41).angle> -30)
  assert.ok(Math.abs(at(2).angle+90)<3)
  assert.ok(at(2).magic>1&&at(2).lift>0)
  assert.equal(Math.abs(at(4.2).angle),0)
})

test('Opening an older save preserves motion choices and an explicit opt-out',()=>{
  const db=fresh()
  delete db.settings.cinematics
  db.settings.motion=false
  assert.ok(openingSettings(db))
  assert.equal(db.settings.cinematics,true)
  assert.equal(db.settings.motion,false)
  db.settings.cinematics=false
  assert.equal(openingSettings(db),false)
  assert.equal(db.settings.cinematics,false)
})

test('The voice sheet is deduplicated, covers every authored step and omits save data',()=>{
  const list=recordingScript()
  const lines=new Set(list.map(p=>p.text))
  assert.equal(list.length,lines.size)
  assert.equal(list.length,new Set(list.map(p=>p.id)).size)
  for(const entry of allLessons){
    const lesson=getLesson(entry.id)
    for(const step of lesson.steps){
      for(const text of [step.question,step.solution,step.reply,step.retry,step.nudge,...Object.values(step.feedback||{})])
        if(text)assert.ok(lines.has(text.trim()),text)
    }
  }
  assert.deepEqual(counts([{text:'A ♞ on f3.'}]),{clips:1,words:4,characters:10})
  assert.equal(list.flatMap(p=>p.uses).filter(u=>u.kind==='question').length,
    allLessons.reduce((n,e)=>n+getLesson(e.id).steps.length,0))
})

test('The optional reading column expands squares and arrows without changing captions or clip IDs',()=>{
  assert.equal(spokenText('Move the knight from h4 to g2.'),'Move the knight from H four to G two.')
  assert.equal(spokenText('Rook a1 → a8, check.'),'Rook A- one to A- eight, check.')
  assert.equal(spokenText('A plan for h9 and a10.'),'A plan for h9 and a10.')
  for(const file of 'abcdefgh')for(let n=1;n<=8;n++){
    assert.match(spokenText(file+n),/^[A-H]-? (one|two|three|four|five|six|seven|eight)$/)
  }
  const example=[{id:'sample',text:'Look at "f6".',uses:[{course:'a',lesson:'b',step:1,kind:'question',move:''}]}]
  const [header,row]=sheet(example).split('\r\n')
  assert.equal(sheet(example,true),header+',"Say"\r\n'+row+',"Look at ""F six""."\r\n')
})

test('The expanded recording bank covers every legal preset response exactly once',async()=>{
  const bank=await allCourseSpeech()
  assert.equal(new Set(bank.map(p=>p.text)).size,bank.length)
  const actual=bank.flatMap(p=>p.uses.filter(u=>u.move).map(u=>[u.lesson,u.step,u.move].join('/')))
  const expected=[]
  for(const {id} of allLessons){
    for(const [i,task] of getLesson(id).steps.entries()){
      for(const m of new Chess(task.fen).moves({verbose:true}))expected.push([id,i+1,m.lan].join('/'))
    }
  }
  assert.deepEqual(actual.sort(),expected.sort())
  assert.equal(sheet(bank).trim().split('\r\n').length,bank.length+1)
  assert.ok(bank.every(p=>p.text&&!p.uses.some(u=>u.kind==='retry')))
})
