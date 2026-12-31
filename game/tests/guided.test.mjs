import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {fixture,fools,promotion,laterMate} from './fixtures.mjs'
import {getPgn,resign} from '../domain/play.mjs'
import {outcome} from '../domain/chess.mjs'
import {why} from '../domain/teaching.mjs'
import {recordPractice,progressInLine,notePractice,compareMoves,lessonRoot,saveLesson,loadLesson,guidedHints,guidedReply,lessonSaves} from '../domain/guided.mjs'
import {lessonRecap,outcomePair,linkedThreat,firstFeedback,contrast,moveInsight,ledger,materialChange,predict,replySource,comparisonSummary,takeaway,turningPoint,afterMyMove} from '../domain/insights.mjs'
import {guidance,canPlay} from '../ui/guidance.mjs'
import {validatedSearch} from '../desktop/engine.mjs'

function complete(sans,options){
  const data=fixture(sans,options)
  if(!data.g.result)resign(data.db,data.g)
  return data
}
function lines(answers){
  return {search:async(fen,opts)=>{
    validatedSearch({fen,...opts})
    const key=opts.history.at(-1)
    const entry=answers[key]
    if(!entry)throw Error('No answer after '+key)
    const [cp,pv,mate=null]=entry
    const b=new Chess(fen)
    const moves=pv.split(' ').map(san=>b.move(san).lan)
    return {best:moves[0],lines:[{cp,mate,pv:moves}]}
  }}
}
const foolsEngine=lines({
  e7e5:[-70,'e3 d5 d4 Bd6 dxe5 Bxe5 f4 Bd6'],
  g2g4:[29999,'Qh4#',1],
  e2e3:[70,'d5 d4 Bd6 dxe5 Bxe5 f4 Bd6']
})

test('Show both sides of a mating threat, then practise the very same check',async()=>{
  const {g}=fixture(fools)
  const start=lessonRoot(g,2)
  const comparison=await compareMoves(foolsEngine,start,'g2g4','e3')
  const {played,alternative,retest}=comparison
  assert.deepEqual(played.moves.map(m=>m.san),['g4','Qh4#'])
  assert.equal(alternative.moves.length,8)
  assert.equal(played.result.winner,'b')
  assert.equal(retest.san,'Qh4+')
  assert.equal(outcomePair(comparison).step,2)
  assert.equal(outcomePair(comparison).played.label,'You’re mated')
  assert.match(contrast(comparison,'played').text,/g2.*g3/)
  assert.match(contrast(comparison,'alternative').text,/g2 → g3/)
  assert.match(comparisonSummary(comparison),/checkmate against you/)
  assert.match(takeaway(comparison),/e2 → e3.*g2 → g3/)
  assert.match(replySource(comparison,'played'),/Pip played this reply/)
  assert.equal(predict(played,1,'w').answer,false)
  const example=lessonRoot(g,2,['e2e3'])
  assert.equal((await guidedReply(null,example,retest.lan)).lan,'d8h4')
  const repeat=lessonRoot(g,2,['e2e3','d8h4'])
  assert.equal(repeat.board.isCheck(),true)
  assert.deepEqual(repeat.board.moves(),['g3','Ke2'])
  assert.equal(predict({moves:repeat.moves},1,'w').answer,true)
  assert.ok(repeat.board.move('g3'))
  assert.equal(repeat.board.isCheck(),false)
  assert.equal(start.board.fen(),played.moves[0].before)
  assert.equal(start.board.fen(),alternative.moves[0].before)
  assert.equal(g.moves.at(-1).san,'Qh4#')
})

test('Remember the defence played even if the next mistake loses the game',()=>{
  const {g}=fixture(fools)
  const played=[{index:2,status:'clean'}]
  const initially=lessonRoot(g,2,['e2e3','d8h4'])
  assert.equal(lessonRecap(initially),null)
  assert.equal(lessonRecap(lessonRoot(g,2,['g2g4','d8h4'])),null)
  const later=lessonRoot(g,2,laterMate)
  assert.equal(later.result.winner,'b')
  const changed=lessonRecap(later,played)
  assert.match(changed.text,/e2 → e3.*You blocked.*g2 → g3.*g2 → g4/)
  assert.equal(changed.step,3)
  assert.match(lessonRecap(later).text,/The example blocked/)
  const kingMove=lessonRoot(g,2,['e2e3','d8h4','e1e2'])
  assert.match(lessonRecap(kingMove,played).text,/You moved the king.*e1 → e2/)
  const {g:black}=fixture('e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',{color:'b'})
  assert.match(lessonRecap(lessonRoot(black,5,['g7g6'])).text,/stopped.*f7/)
})

test('A missed reply is labelled as hypothetical, including after resignation',async()=>{
  const {g}=complete('f3 e5 g4 d5')
  const study=await compareMoves(foolsEngine,lessonRoot(g,2),'g2g4','e3')
  assert.match(replySource(study,'played'),/Pip played Pawn d7 → d5/)
  assert.equal(study.played.moves[1].san,'Qh4#')
  const other=complete('f3 e5 g4').g
  const missing=await compareMoves(foolsEngine,lessonRoot(other,2),'g2g4','e3')
  assert.match(replySource(missing,'played'),/possible reply/)
})

test('A queen for a pawn costs eight points even when the first move gives check',async()=>{
  const {g}=complete('e4 e5 Qh5 Nc6 Bc4 g6 Qxe5+ Nxe5')
  const trial=await compareMoves(lines({
    h5e5:[810,'Nxe5 Be2 Nc6 Bf1 Nb4 Kd1 d5'],
    h5d1:[26,'Bg7 Nc3 Na5 d3 Ne7 Nge2 O-O']
  }),lessonRoot(g,6),'Qxe5+','Qd1')
  const [queen,knight]=trial.played.moves
  assert.equal(ledger([queen],'w'),'You gain 1 point')
  assert.equal(materialChange([queen,knight],'w'),-8)
  assert.equal(materialChange([queen,knight],'b'),8)
  assert.match(contrast(trial,'played').text,/pawn \(1\).*queen \(9\).*8 points/)
  assert.match(contrast(trial,'alternative').text,/avoids that square/)
  assert.match(moveInsight(knight,'w',queen).text,/queen for a pawn.*8 points/)
  assert.match(takeaway(trial),/8 points/)
  assert.equal(outcomePair(trial).played.label,'−8 points')
  assert.equal(outcomePair(trial).alternative.label,'No net change')
  assert.equal(trial.retest,null)
  assert.match(lessonRecap(lessonRoot(g,6,['h5d1','f8g7'])).text,/8 points.*no net loss/)
  assert.equal(predict(trial.played,1,'w').answer,false)
})

test('As Black, block the threat on f7 and show both the check and its protector',async()=>{
  const {g}=fixture('e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',{color:'b'})
  const comp=await compareMoves(lines({g8f6:[29999,'Qxf7#',1],g7g6:[-23,'Qd1 Nf6 Nc3 Bg7 d3 O-O Nf3']}),
    lessonRoot(g,5),'Nf6','g6')
  assert.match(contrast(comp,'alternative').text,/g6 blocks.*h5.*f7/)
  assert.deepEqual(moveInsight(comp.played.moves[1],'b').marks.map(x=>x.from),['f7','c4'])
  assert.equal(comp.retest,null)
  assert.equal(comp.played.result.winner,'w')
  assert.equal(materialChange(comp.played.moves,'b'),-1)
})

test('Detect a fork, a delayed rook capture, a forced reply and an ordinary exchange',async()=>{
  const {g}=fixture('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#')
  const comp=await compareMoves(lines({
    e5f7:[627,'Qxg2 d3 Qxh1+ Kd2 Qxd1+ Kxd1 b5'],
    c4f7:[60,'Kd8 O-O Qxe5 c3 Ne6 d3 g5']
  }),lessonRoot(g,8),'Nxf7','Bxf7+')
  const pivot=turningPoint(comp.played,'w')
  assert.equal(pivot.step,4)
  assert.match(pivot.text,/rook on h1/)
  const fork=moveInsight(comp.played.moves[1],'w')
  assert.equal(fork.title,'A fork')
  assert.deepEqual(fork.marks.map(m=>m.to),['h1','e4'])
  assert.match(contrast(comp,'alternative').text,/can’t go to g2/)
  assert.match(comparisonSummary(comp),/3 points more/)
  const exchange=complete('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 Bxc6 dxc6')
  const [,first,second]=exchange.board.history({verbose:true}).slice(-3)
  assert.match(moveInsight(second,'w',first).text,/even trade/)
  assert.equal(materialChange([first,second],'w'),0)
})

test('A played checkmate keeps the exact underpromotion, with no engine or phantom next turn',async()=>{
  const {g}=fixture(promotion+' exf8=R#')
  const comp=await compareMoves(null,lessonRoot(g,20),'exf8=R#','exf8=Q#')
  assert.equal(comp.alternative,null)
  assert.equal(comp.played.moves[0].promotion,'r')
  assert.equal(comp.played.result.winner,'w')
  assert.equal(materialChange(comp.played.moves,'w'),9)
  assert.throws(()=>lessonRoot(g,20,['e7f8r','h8h7']))
  await assert.rejects(guidedReply(null,lessonRoot(g,20,['e7f8r'])),/turn/)
  assert.equal(contrast(comp,'played').title,'Checkmate')
})

test('Restore castling, en passant, a threefold draw and exact move numbers across a saved prefix',async()=>{
  for(const [moves,ply,trail,expected] of [
    ['e4 e5 Nf3 Nc6 Bc4 Bc5 O-O',6,['e1g1'],'O-O'],
    ['e4 a6 e5 d5 exd6',4,['e5d6'],'exd6'],
    ['Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8',6,['f3g1','f6g8'],'Ng8']
  ]){
    const {g,db,board}=complete(moves)
    const state=lessonRoot(g,ply,trail)
    const snapshot=JSON.parse(JSON.stringify(saveLesson(db,state)))
    const restored=loadLesson(db,snapshot).state
    assert.equal(restored.board.fen(),board.fen())
    assert.equal(restored.moves.at(-1).san,expected)
    assert.equal(restored.board.history().length,ply+trail.length)
    assert.equal(restored.result?.reason,outcome(board)?.reason)
    const move=restored.moves.at(-1)
    const insight=moveInsight(move,'w',restored.moves.at(-2),restored.result)
    if(move.isEnPassant())assert.match(insight.text,/d5.*d6/)
    if(expected==='Ng8'){
      assert.equal(insight.title,'Threefold repetition')
      assert.throws(()=>lessonRoot(g,ply,[...trail,'g1f3']))
    }
  }
})

test('Saved lines are isolated from active and archived games, ratings, PGN, badges and streaks',()=>{
  const {db,g}=fixture(fools)
  const second=fixture(fools,{db,time:12345}).g
  const live=fixture('e4 e5',{db,world:1,time:99999}).g
  const pgn=getPgn(db,g)
  const before=structuredClone(db)
  const saved=saveLesson(db,lessonRoot(g,2,['e2e3']),null,'d8h4','Test the defence.')
  saveLesson(db,lessonRoot(g,0,['e2e4','c7c5']))
  saveLesson(db,lessonRoot(second,2,['g2g4','d8h4']))
  assert.equal(lessonSaves(db,g).length,2)
  assert.equal(lessonSaves(db).length,3)
  assert.equal(lessonSaves(db,second)[0].finished,true)
  assert.equal(loadLesson(db,saved).next,'d8h4')
  assert.equal(loadLesson(db,saved).lesson,'Test the defence.')
  assert.equal(loadLesson(db,saved).state.board.turn(),'b')
  assert.throws(()=>loadLesson(db,{...saved,trail:['e2e5']}))
  assert.throws(()=>lessonRoot(live,0))
  assert.throws(()=>lessonRoot(g,1))
  assert.throws(()=>lessonRoot(g,99))
  saveLesson(db,lessonRoot(g,0,['d2d4']))
  assert.equal(lessonSaves(db).length,3)
  assert.equal(getPgn(db,g),pgn)
  const {guided,...unchanged}=db
  assert.deepEqual(unchanged,before)
})

test('Hints show legal distinct alternatives and keep every piece choice on promotion',async()=>{
  const {g}=fixture(fools)
  const vsCheck=lessonRoot(g,2,['e2e3','d8h4'])
  const hints=await guidedHints(lines({d8h4:[20,'g3']}),vsCheck)
  assert.deepEqual(hints.map(m=>m.san),['g3','Ke2'])
  assert.equal(vsCheck.board.turn(),'w')
  const earlier=await guidedHints(foolsEngine,lessonRoot(g,2))
  assert.equal(new Set(earlier.map(m=>m.lan)).size,3)
  const promotionGame=fixture(promotion+' exf8=R#').g
  const b=lessonRoot(promotionGame,20).board
  assert.equal(b.moves({verbose:true}).filter(m=>m.to==='f8'&&m.from==='e7').length,4)
  await assert.rejects(guidedHints(null,lessonRoot(g,2,['g2g4'])),/turn/)
})

test('Merlin punishes a fresh mistake on Gentle, supports different responses and handles search errors',async()=>{
  const {g}=fixture(fools)
  const state=lessonRoot(g,0,['f2f3','e7e5','g2g4'])
  const answer=await guidedReply(foolsEngine,state)
  assert.equal(answer.lan,'d8h4')
  assert.equal(answer.risk,true)
  assert.equal(answer.idea,'e2e3')
  const before=lessonRoot(g,2,['e2e3','d8h4'])
  assert.ok(afterMyMove(before,null))
  await assert.rejects(guidedReply(lines({}),state))
  await assert.rejects(guidedReply(null,state,'e7e5'))
  assert.equal(state.board.turn(),'b')
  assert.equal(state.board.history().length,3)
})

test('Older reviews teach the same trade and mate defence without overwriting saved text',()=>{
  const record={ply:2,loss:.44,reply:['Qh4#'],bestLine:['e3'],text:'Older answer.'}
  const defence=firstFeedback(fixture(fools).g,record)
  assert.match(defence,/g2.*g3.*e3.*g2 → g3/)
  assert.equal(record.text,'Older answer.')
  const {g}=complete('e4 e5 Qh5 Nc6 Bc4 g6 Qxe5+ Nxe5')
  const trade=firstFeedback(g,{ply:6,loss:.4,reply:['Nxe5'],bestLine:['Qd1']})
  assert.match(trade,/8 points.*h5 → d1/)
})

test('Live explanations identify danger but reserve a recapture square for an explicit hint',()=>{
  const b=new Chess()
  const moves='e4 d5 exd5'.split(' ').map(san=>b.move(san))
  const demo=moveInsight(moves[2],'b',moves[1])
  const play=moveInsight(moves[2],'b',moves[1],null,true)
  assert.match(demo.text,/queen on d8/)
  assert.doesNotMatch(play.text,/queen|d8/)
  assert.equal(play.marks,undefined)
  const pin=complete('e4 e5 Nf3 Nc6 Bb5 d6')
  const bishop=pin.board.history({verbose:true})[4]
  assert.notEqual(moveInsight(bishop,'w').title,'A pin','d7 is still occupied')
  const pinned=complete('e4 e5 Nf3 d6 Bb5+ Nc6 Ba4 a6 Bb5')
  assert.equal(moveInsight(pinned.board.history({verbose:true}).at(-1),'w').title,'A pin')
})

test('An endgame king cannot be traded for a defended piece or recaptured',()=>{
  const board=new Chess('8/7k/8/7p/6p1/8/3K4/8 w - - 0 1')
  board.move('Ke3')
  board.move('Kg7')
  const move=board.move('Kf4')
  assert.doesNotMatch(moveInsight(move,'w').text,/worth more than the king|can take the king/)
  const safe=new Chess('8/7k/8/8/5Kp1/8/3P4/8 w - - 0 1').move('Kxg4')
  assert.match(why(safe,'w'),/no opposing piece attacks/)
  assert.deepEqual(progressInLine({}),{run:0,best:0,last:undefined})
})

test('A future capture is explained only if the attacked piece stays on that square',()=>{
  const {board}=complete('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 d3 Qxh1+')
  const moves=board.history({verbose:true}).slice(8)
  assert.match(linkedThreat(moves,1),/rook on h1.*step 4/)
  assert.equal(linkedThreat(moves.slice(0,3),1),'')
})

test('Three steady moves count independent decisions, ignore forced turns and persist after reload',()=>{
  const {db,g}=fixture(fools)
  const seq=['e2e4','e7e5','g1f3','b8c6','f1c4','g8f6','d2d3','f8c5','c2c3']
  let practice=[]
  for(let i=0;i<6;i+=2){
    const state=lessonRoot(g,0,seq.slice(0,i+1))
    practice=recordPractice(state,practice)
    assert.equal(progressInLine(practice).last,'pending')
    practice=notePractice(practice,{risk:false})
  }
  assert.deepEqual(progressInLine(practice),{last:'clean',run:3,best:3})
  const saved=saveLesson(db,lessonRoot(g,0,seq.slice(0,6)),null,null,'',practice,true)
  const reloaded=loadLesson(db,JSON.parse(JSON.stringify(saved)))
  assert.deepEqual(reloaded.practice,practice)
  assert.equal(reloaded.assisted,true)
  const assisted=recordPractice(lessonRoot(g,0,seq.slice(0,7)),practice,true)
  assert.deepEqual(progressInLine(notePractice(assisted,{risk:false})),{last:'assisted',run:0,best:3})
  const mistake=notePractice(recordPractice(lessonRoot(g,0,seq),assisted),{risk:true})
  assert.equal(progressInLine(mistake).last,'revisit')
  const rewind=recordPractice(lessonRoot(g,0,['e2e4']),mistake)
  assert.equal(progressInLine(rewind).best,0)
  const board=new Chess('7k/6Q1/8/8/8/8/8/K7 b - - 0 1')
  const only=board.move('Kxg7')
  assert.equal(recordPractice({moves:[only],game:{color:'b'},result:outcome(board)},[])[0].status,'forced')
})

function controller(engine,game,db){
  const s={db,screen:'review',g:game,board:new Chess(),flip:false,analysis:{jobs:new Map()}}
  db.settings.motion=false
  const noop=()=>{}
  const guide=guidance(s,{engine,render:noop,save:()=>true,selectScreen:name=>s.screen=name,notify:noop,ding:noop})
  return {s,guide}
}

test('An engine failure is retryable, a late response cannot undo the player’s takeback or exit',async()=>{
  const {db,g}=fixture(fools)
  g.review=[{ply:2,bestLine:['e3']}]
  let failed=true
  const engine={search:(...args)=>failed?Promise.reject(Error('Engine unavailable')):foolsEngine.search(...args)}
  const {s,guide}=controller(engine,g,db)
  await guide.enter(g,2)
  assert.equal(canPlay(s),false)
  assert.equal(typeof s.mentor.error,'function')
  failed=false
  await guide.action('retry')
  assert.ok(s.mentor.comp.alternative)
  guide.action('try')
  assert.equal(canPlay(s),true)
  const turn=guide.move('g2g4')
  assert.equal(canPlay(s),false)
  assert.deepEqual(db.guided[0].trail,['g2g4'])
  guide.action('undo')
  assert.equal(canPlay(s),true)
  await turn
  assert.deepEqual(db.guided[0].trail,[])
  const second=guide.move('g2g4')
  guide.leave()
  await second
  assert.equal(s.screen,'review')
  assert.deepEqual(db.guided[0].trail,['g2g4'])
  await guide.enter(g,2,'resume')
  assert.equal(s.mentor.live.result.reason,'Checkmate')
  assert.equal(db.guided[0].practice[0].status,'revisit')
  assert.equal(db.games.length,1)
})
