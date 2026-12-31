import test from 'node:test'
import assert from 'node:assert/strict'
import {Chess} from 'chess.js'
import {contrast,moveInsight,firstFeedback,lessonRecap,outcomePair,takeaway} from '../domain/insights.mjs'
import {teachingSequence} from '../domain/sequence.mjs'
import {takers,pinBehind} from '../domain/tactics.mjs'
import {lessonRoot} from '../domain/guided.mjs'
import {outcome} from '../domain/chess.mjs'
import {why} from '../domain/teaching.mjs'
import {midpoint} from '../ui/board.mjs'
import {fixture,stalemateStudy,threatenedKnight,fools,promotion,exchange} from './fixtures.mjs'

function line(board,sans){
  const temp=new Chess(board.fen())
  const moves=sans.split(' ').map(san=>temp.move(san))
  return {moves,result:outcome(temp)}
}
function sequence(comp,key){
  const [first,reply]=comp[key].moves
  return teachingSequence(first,comp.start.game.color,contrast(comp,key),key==='played'?reply:null)
}
const arrow=(c,from,to,tone)=>assert.ok(c.marks.some(m=>m.from===from&&m.to===to&&m.tone===tone),JSON.stringify(c))
const showing=(c,sq)=>c.squares.some(s=>s.sq===sq)||c.marks.some(m=>m.from===sq||m.to===sq)

test('Move 34 distinguishes a pinned pawn, stalemate and the one legal king reply',()=>{
  const {g}=fixture(stalemateStudy)
  const start=lessonRoot(g,66),board=start.board,fen=board.fen()
  assert.equal(fen,'8/5R2/5P1k/3P2p1/P3P2N/8/4B2P/2BK3R w - - 5 34')
  assert.equal(board.isAttacked('h4','b'),true)
  assert.deepEqual(takers(board,'h4','b'),[])
  assert.deepEqual(pinBehind(board,'g5','h4'),{from:'c1',via:'g5',to:'h6'})
  const played=line(board,'Rg1'),alternative=line(board,'Ng2 Kg6 Rg7+ Kxf6 Bb2#')
  const comp={start,played,alternative}
  assert.equal(played.result.reason,'Stalemate')
  assert.equal(alternative.result.reason,'Checkmate')
  assert.equal(outcomePair(comp).alternative.label,'Game continues')
  const first=alternative.moves[0]
  assert.deepEqual(new Chess(first.after).moves(),['Kg6'])
  assert.doesNotMatch(why(first),/danger|escape/)
  assert.equal(moveInsight(first,'w').title,'A pinned attacker')
  const shut=sequence(comp,'played'),open=sequence(comp,'alternative')
  arrow(shut[0],'h1','g1','gold')
  arrow(shut[1],'h4','g6','control')
  assert.match(shut.at(-1).text,/stalemate.*draw/)
  assert.equal(open.length,4)
  assert.deepEqual(open.map(c=>c.before),[true,true,false,false])
  arrow(open[0],'c1','g5','control')
  arrow(open[0],'g5','h6','line')
  assert.ok(showing(open[0],'h4'))
  arrow(open[1],'h4','g6','control')
  arrow(open[2],'h4','g2','plan')
  assert.ok(showing(open[2],'g6'))
  arrow(open[3],'h6','g6','plan')
  assert.match(open.at(-1).text,/one move.*king.*g6/)
  assert.ok(!open.some(c=>c.marks.some(m=>m.from==='g5'&&m.to==='h4')))
  assert.equal(board.fen(),fen)
  const report={ply:66,bestLine:['Ng2'],loss:.4,reply:[],text:'Legacy text'}
  assert.match(firstFeedback(g,report),/stalemate.*g6/)
  assert.match(takeaway(comp),/g6.*one legal reply/)
  assert.match(lessonRecap(lessonRoot(g,66,['h4g2','h6g6'])).text,/stalemate.*g6/)
})

test('A legal attack appears on the earlier board and the knight moves on the second caption',()=>{
  const {board}=fixture(threatenedKnight)
  board.undo()
  board.undo()
  const comp={start:{game:{color:'w'}},played:line(board,'d3 gxh4'),alternative:line(board,'Ng2 d5')}
  const m=comp.alternative.moves[0]
  assert.deepEqual(takers(board,'h4','b'),['g5'])
  for(const pages of [sequence(comp,'alternative'),teachingSequence(m,'w',moveInsight(m,'w'))]){
    const [risk,move,safe]=pages
    assert.deepEqual(pages.map(p=>p.before),[true,false,false])
    arrow(risk,'g5','h4','threat')
    assert.match(risk.text,/pawn.*g5.*knight.*h4/)
    arrow(move,'h4','g2','plan')
    assert.equal(showing(safe,'g2'),true)
    assert.match(safe.text,/safe from capture/)
    assert.equal(safe.marks.length,0)
  }
})

test('Pins still allow a legal capture along the pin and protect squares from a king',()=>{
  const b=new Chess('4k3/4r3/8/4Q3/8/8/8/4R1K1 w - - 0 1')
  assert.deepEqual(takers(b,'e5','b'),['e7'])
  assert.equal(pinBehind(b,'e7','e5'),null)
  const pinned=new Chess('4k3/4p3/3K4/8/8/8/8/4R3 w - - 0 1')
  assert.deepEqual(takers(pinned,'d6','b'),['e7'])
})

test('A fork and a protected checkmate each teach one relationship at a time',()=>{
  const fork=fixture('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2').board.history({verbose:true}).at(-1)
  const cues=teachingSequence(fork,'w',moveInsight(fork,'w'))
  assert.equal(cues.length,2)
  arrow(cues[0],'g2','h1','threat')
  arrow(cues[1],'g2','e4','threat')
  const mate=fixture('e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#').board.history({verbose:true}).at(-1)
  const finish=teachingSequence(mate,'b',moveInsight(mate,'b'))
  arrow(finish[0],'f7','e8','threat')
  arrow(finish[1],'c4','f7','control')
  assert.match(finish.at(-1).text,/Checkmate/)
  assert.deepEqual(midpoint('g5',true),[1.5,4.5])
  assert.deepEqual(midpoint('h4',false),[7.5,4.5])
})

test('Teaching a costly trade shows the attacker and the net loss',()=>{
  const {board}=fixture('e4 e5 Qh5 Nc6 Bc4 g6')
  const study={start:{game:{color:'w'}},played:line(board,'Qxe5+ Nxe5'),alternative:line(board,'Qd1 Bg7')}
  const cues=sequence(study,'played')
  arrow(cues[1],'c6','e5','threat')
  assert.match(cues.at(-1).text,/lose 8 points/)
})

test('Every cue has visible subjects, a legal orientation and an end on the current board',()=>{
  for(const moves of [fools,promotion+' exf8=R#',exchange,'e4 a6 e5 d5 exd6',
    'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8',stalemateStudy,threatenedKnight]){
    const {board,g}=fixture(moves)
    const all=board.history({verbose:true})
    for(const [i,m] of all.entries()){
      const info=moveInsight(m,'w',all[i-1],i===all.length-1?g.result:null)
      const cues=teachingSequence(m,'w',info)
      assert.ok(cues.length&&cues.length<=5,JSON.stringify(cues))
      assert.equal(cues.at(-1).before,false)
      for(const c of cues){
        assert.ok(c.text&&c.text.length<=86,c.text)
        assert.ok(c.marks.length||c.squares.length,c.text)
        for(const sq of c.text.match(/\b[a-h][1-8]\b/g)||[])assert.ok(showing(c,sq),JSON.stringify(c))
        for(const mark of c.marks){
          assert.notEqual(mark.from,mark.to)
          assert.match(mark.from,/^[a-h][1-8]$/)
          assert.match(mark.to,/^[a-h][1-8]$/)
        }
      }
    }
  }
})
