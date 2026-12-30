import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {conversation,replyTo,journalTitle,shownMove} from '../domain/dialogue.mjs'
import {fresh,openingSettings,unlock} from '../domain/kingdoms.mjs'
import {position,chatItem,resign} from '../domain/play.mjs'
import {pose} from '../ui/cast/motion.mjs'
import {soundtrack} from '../ui/sound.mjs'
import {fixture,promotion,fools} from './fixtures.mjs'

function room(g,ply=g.moves.length,branch=[],tale={menu:'main'}){
  return {g,board:position(g,ply,branch),ply,branch,tale,pending:new Set()}
}

test('Dialogue is a closed set, including during analysis and after resignation as Black',async()=>{
  const {db,g}=fixture('e4',{color:'b'})
  resign(db,g)
  const s=room(g)
  assert.deepEqual(conversation(s).choices.map(x=>x.id),['opening','ending','board'])
  await assert.rejects(replyTo(null,s,'What if Nf3?'),/no longer available/)
  assert.match((await replyTo(null,s,'opening')).text,/King’s Pawn Opening/)
  assert.match((await replyTo(null,s,'ending')).text,/resigned/)
  const finished=room(fixture(fools).g)
  const ids=()=>conversation(finished).choices.map(x=>x.id)
  assert.deepEqual(ids(),['good','key','ending','board'])
  await assert.rejects(replyTo(null,finished,'key'))
  assert.match((await replyTo(null,finished,'ending')).text,/queen.*h4.*Checkmate/i)
  finished.g.review=[{ply:0,played:'f3',loss:.23,bestLine:['e4'],text:'Try a central pawn.'}]
  assert.deepEqual(ids(),['good','key','ending','board'])
  assert.equal((await replyTo(null,finished,'key')).text,'Try a central pawn.')
  assert.match((await replyTo(null,finished,'good')).text,/position to build on/)
})

test('Opening a Journal entry explains its own promotion, independent of the last diagram',async()=>{
  const {g}=fixture(promotion+' exf8=R#')
  const end=await replyTo(null,room(g),'ending')
  g.chat.push(chatItem('self','What ended the game?',21),chatItem('coach',end.text,21,end),
    chatItem('coach','Another possible line.',21,{...end,line:['exf8=Q#']}))
  const s=room(g,0,[],{menu:'follow',index:1})
  const {item,choices}=conversation(s)
  assert.equal(journalTitle(g,1),'What ended the game?')
  assert.equal(shownMove(g,item).lan,'e7f8r')
  assert.match(choices[0].label,/exf8=R#/)
  const {text}=await replyTo(null,s,'read')
  assert.match(text,/from e7 to f8.*rook.*rook/)
  assert.match(text,/# means checkmate/)
  assert.doesNotMatch(text,/queen/)
})

test('The board submenu follows both sides and variations without rewriting a saved game',async()=>{
  const {g}=fixture(fools)
  const before=structuredClone(g)
  const starter=room(g,0,[],{menu:'board'})
  assert.deepEqual(conversation(starter).choices.map(c=>c.id),['best','ahead','opening','main'])
  const entry=conversation(room(g,1,[],{menu:'board'})).item
  const arrow=room(g,0,[],{menu:'follow',item:entry})
  assert.equal(conversation(arrow).text,entry.text)
  assert.equal(conversation(arrow).move.lan,'f2f3')
  const s=room(g,1,['d5','e4'],{menu:'board'})
  assert.deepEqual(conversation(s).choices.map(c=>c.id),['read','best','test','main'])
  const engine={search:async()=>({lines:[{pv:['d5e4','f3e4'],cp:103}]})}
  const suggestion=await replyTo(engine,s,'best')
  assert.equal(suggestion.focus,2)
  assert.equal(shownMove(g,suggestion).lan,'d5e4')
  assert.deepEqual(g,before)
  g.chat.push(suggestion)
  s.tale={menu:'follow',index:0}
  const next=await replyTo(engine,s,'continue')
  assert.equal(next.focus,3)
  assert.equal(shownMove(g,next).lan,'f3e4')
  assert.equal(s.branch.length,2)
  assert.deepEqual(g.moves,before.moves)
})

test('Opening follow-ups replay the played line without presenting it as advice',async()=>{
  const {g}=fixture('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#')
  const s=room(g,0,[],{menu:'board'})
  const initial=await replyTo(null,s,'opening')
  assert.deepEqual(initial.line,['e4','e5','Bc4','Nc6','Qh5','Nf6'])
  g.chat.push(initial)
  s.tale={menu:'follow',index:0}
  const next=await replyTo(null,s,'continue')
  assert.equal(next.kind,'played')
  assert.match(next.text,/Black’s pawn moved from e7 to e5/)
})

test('The draw explanation distinguishes threefold repetition from stalemate',async()=>{
  const {g}=fixture('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8',{color:'b'})
  const s=room(g)
  assert.match(conversation(s).text,/draw/i)
  assert.match((await replyTo(null,s,'ending')).text,/same position occurred three times/i)
  s.tale={menu:'board'}
  assert.ok(conversation(s).choices.every(c=>!['best','ahead','test'].includes(c.id)))
})

test('Rated is first for new visits. Saved Practice and a legacy mute are respected',()=>{
  const db=fresh()
  assert.equal(db.settings.mode,'rated')
  delete db.settings.music
  delete db.settings.volume
  db.settings.sound=false
  db.settings.mode='practice'
  assert.equal(openingSettings(db),true)
  assert.equal(db.settings.music,false)
  assert.equal(db.settings.mode,'rated')
  assert.equal(openingSettings(db),false)
  const {g}=fixture('e4',{db,mode:'practice'})
  db.settings.mode='rated'
  openingSettings(db)
  assert.equal(g.mode,'practice')
  assert.equal(db.settings.mode,'practice')
  assert.ok(db.settings.volume>0)
  assert.equal(soundtrack.length,5)
  assert.equal(new Set(soundtrack.map(t=>t[0])).size,5)
  assert.ok(soundtrack.every(([,,bpm])=>bpm>=80&&bpm<=120))
})

test('The two special badges can still be earned and are only announced once',()=>{
  const db=fresh()
  db.peak=1720
  const {g}=fixture(fools,{color:'b',world:3,db})
  for(const id of ['ash','elite'])assert.ok(g.earned.some(b=>b.id===id))
  assert.deepEqual(unlock(db),[])
})

test('All eleven combatants move and have two distinct takes for each ending',()=>{
  for(let id=0;id<11;id++){
    const track=(event,take)=>[.08,.18,.39,.55,.67,.78,1.13,1.55,2.52].map(age=>{
      const {arm,elbow,nod,lean,lift,angle,rise,air,train}=pose(id,2.7+age,event,age,take)
      const pins=[arm,elbow,nod,lean,lift,angle,rise,air,train]
      assert.ok(pins.every(Number.isFinite))
      return pins
    })
    const rest=track(null,0)
    assert.notDeepEqual(rest[0],rest.at(-1))
    for(const action of ['move','strike','react'])assert.notDeepEqual(track(action,0),rest)
    for(const result of ['win','draw','loss']){
      assert.notDeepEqual(track(result,0),track(result,1),'actor '+id+' '+result)
      assert.notDeepEqual(track(result,0),rest)
    }
  }
})
