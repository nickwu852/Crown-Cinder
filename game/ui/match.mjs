import {Chess} from 'chess.js'
import {chatPane,moveList} from './chat.mjs'
import {variationRoot} from './guidance.mjs'
import {reviewPane} from './library.mjs'
import {boardMarkup,tray} from './board.mjs'
import {btn,esc,icon,tool,portrait,pressed,cap,signed,colorDot} from './kit.mjs'
import {lessonSaves} from '../domain/guided.mjs'
import {realms,ranks} from '../domain/kingdoms.mjs'
import {side,opposite,moveNumber,notation} from '../domain/chess.mjs'
import {shortMove,turnString} from '../domain/study.mjs'
import {resultWord,castPair} from './hall.mjs'

const tableBoard=(s,extra={})=>boardMarkup(s.board,{
  flip:s.flip,coords:s.db.settings.coords,last:s.board.history({verbose:true}).at(-1),...extra
})
function strip(s,color) {
  const {board,db,g}=s
  const mine=color===g.color, r=realms[g.world]
  const active=board.turn()===color&&!board.isGameOver()&&!g.result
  const history=board.history({verbose:true})
  return `<div class="player-strip ${active?'playing':''}">
    ${portrait(mine?g.hero:7+g.world)}
    <b>${mine?esc(db.name):r.rival}</b>${colorDot(color)}
    <small>${mine?ranks[g.hero].name:r.level}</small>
    <div class="material">${tray(board,history,color)}</div>
  </div>`
}
function previewNote(s){
  if(!s.preview)return ''
  const {move}=s.preview
  return `<div class="preview-note row">${icon('Eye',16)}${shortMove(move)} <small>Preview only</small>
    ${tool('close-preview','X','Return to game')}</div>`
}
export function match(s) {
  const {g,board,db,flip,preview,engineError,coachOpen}=s, rival=realms[g.world]
  const mine=board.turn()===g.color,practice=g.mode==='practice',bottom=flip?'b':'w'
  const waiting=!mine&&!g.result
  const status=g.result?resultWord(g):engineError?'Engine paused':preview?'Preview':mine?board.isCheck()?'You’re in check':'Your move':rival.rival+' is thinking'
  const canUndo=practice&&g.moves.some(m=>m.color===g.color)&&!g.result
  const coach=practice?btn('coach',portrait(11)+(coachOpen?'Close Merlin':'Ask Merlin'),'coach-btn plain','',pressed(coachOpen)):
    `<div class="sealed">${icon('LockKeyhole',15)}Merlin unlocks after play</div>`
  return `<main class="battle">
    ${castPair(g.hero,g.world)}
    <div class="table">
      ${strip(s,opposite(bottom))}
      ${preview?boardMarkup(preview.board,{flip,coords:db.settings.coords,arrow:preview.move,readOnly:true}):tableBoard(s,{readOnly:waiting||!!g.result})}
      ${strip(s,bottom)}
      ${previewNote(s)}
    </div>
    <div class="flank left panel">
      <div class="status ${waiting&&!engineError?'thinking':''}" role="status">${icon(engineError?'CircleAlert':mine?'ChessKnight':'Clock',21)}${status}</div>
      ${engineError?btn('engine-retry',icon('RefreshCw',16)+' Retry Stockfish','outline'):coach}
      <div class="row battle-buttons">
        ${tool('flip','Repeat','Flip board (F)')}
        ${practice?tool('undo','Undo2','Take back your last move (Ctrl + Z)','',!canUndo):''}
        ${btn('resign',icon('Flag',16)+(g.moves.length?'Resign':'Cancel'),'plain resign')}
      </div>
    </div>
    ${coachOpen?chatPane(s):`<div class="flank right panel">
      <div class="split"><h3>${icon('ListOrdered',17)}Moves</h3><small>${cap(g.mode)}</small></div>
      ${moveList(s,false)}
    </div>`}
  </main>`
}
function analysisLine(s){
  const {demo,branch,ply,g,board}=s
  const depth=branch.length
  const arrow=demo&&demo.line[depth]?new Chess(board.fen()).move(demo.line[depth]):null
  const reviewing=!!demo||!!depth
  const title=demo?demo.kind==='played'?'Played move':demo.kind==='alternative'?'Better line':'Merlin’s line':
    depth?'Your variation':ply?moveNumber(ply-1)+' '+g.moves[ply-1].san:'Starting position'
  const caption=arrow?shortMove(arrow):reviewing?
    notation(ply,branch):ply===g.moves.length?g.result.reason:side(board.turn())+' to move'
  return {arrow,reviewing,depth,title,caption}
}
export function review(s) {
  const {g,ply,demo}=s
  const {arrow,reviewing,title,caption,depth}=analysisLine(s)
  const end=reviewing?!demo||depth===demo.line.length:ply===g.moves.length
  const start=reviewing?!depth:!ply
  const bar=`<div class="review-controls">
    ${tool('seek','ChevronsLeft','Go to start (Home)','first',start)}
    ${tool('seek','ChevronLeft','Previous move (←)','prev',start)}
    <span>${reviewing?depth+' / '+(demo?.line.length||depth):'Move '+Math.ceil(ply/2)+' / '+Math.ceil(g.moves.length/2)}</span>
    ${tool('seek','ChevronRight','Next move (→)','next',end)}
    ${tool('seek','ChevronsRight','Go to end (End)','last',end)}
    <i></i>${tool('flip','Repeat','Flip board (F)')}
  </div>`
  const result=resultWord(g)
  const saved=lessonSaves(s.db,g)
  const focus=demo?.ply??(s.tale.menu==='board'?ply-1:-1)
  const own=Number.isInteger(focus)&&focus>=0&&g.moves[focus]?.color===g.color
  const current=own?saved.find(x=>x.ply===focus):saved.find(x=>!x.finished)||saved[0]
  const guided=g.moves.some(x=>x.color===g.color)
  const variation=variationRoot(s)
  const tip=demo?.kind==='played'?
    (arrow?'Press → to play the move. Choose Game to return to the replay.':'Choose Game to continue from this position.'):
    reviewing?'Exploring a variation. Your saved game is unchanged.':'Move any piece on its turn to explore a different line.'
  return `<main class="tutor-room">
    <div class="review-table">
      <div class="review-title">
        <div><b class="${reviewing?'line-title':result}">${reviewing?title:result+(g.delta!=null?' · '+signed(g.delta)+' Elo':'')}</b>
          <span>${reviewing?'':title+' · '}${esc(caption)}</span></div>
        ${reviewing?btn('mainline',icon('CornerUpLeft',15)+' Game','outline'):btn('rematch',icon('Repeat',16)+' Rematch','plain')}
      </div>
      ${tableBoard(s,{arrow})}
      ${bar}
      ${guided?`<div class="review-play">
        ${variation?btn('guided-variation',icon('Swords',16)+' Play this position with Merlin','link-btn'):
          btn('guided',icon('Swords',16)+' Play with Merlin'+(own?' · Move '+(1+Math.floor(focus/2)):''),'link-btn',own?focus:'key')}
        ${current?btn('guided-resume',icon('BookMarked',15)+(current.finished?' Replay':' Resume')+' · '+(1+Math.floor(current.ply/2)),'link-btn',g.id+':'+current.ply):''}
      </div>`:`<p class="explore">${icon('Info',13)}${tip}</p>`}
    </div>
    ${reviewPane(s)}
  </main>`
}
export function drill(s){
  const {task,feedback,hint,options,testing,assisted}=s.study
  const solved=feedback?.correct||feedback?.shown
  const advice=feedback?`<section class="verdict ${feedback.correct?'right':feedback.shown?'shown':'wrong'}">
    <h3>${icon(feedback.correct?'CircleCheck':feedback.shown?'Eye':'RotateCcw')}${feedback.correct?'Well played':feedback.shown?'One solution':'Try again'}</h3>
    <p>${esc(feedback.text)}</p>
    ${task.game?btn('guided-task',icon('Swords',16)+(solved?' Play on with Merlin':' See why and play on'),'outline'):''}
    ${feedback.correct?`<small>${assisted?'Solved with help':'Solved without a hint · ★'}</small>`:''}
  </section>`:''
  const toggle=btn('hint',icon('Lightbulb',17)+' Hint '+(hint?'on':'off')+'<i></i>','hint', '',pressed(hint)+(solved||testing?' disabled':''))
  const moves=hint&&!solved?`<div class="hint-options">
    <p>${esc(task.nudge)}</p>
    ${!options?'<span class="thinking">Finding moves…</span>':options.map((m,i)=>
      btn('option','<span>'+String.fromCharCode(65+i)+'</span>'+shortMove(m),'plain',m.lan,testing?'disabled':'')).join('')}
  </div>`:''
  return `<main class="tutor-room">
    <div class="review-table">
      <div class="review-title"><div><b>${esc(task.name)}</b><span>${task.game?esc(realms[task.game.world].rival)+' · From your game':'Chess essentials'}</span></div>${tool('flip','Repeat','Flip board (F)')}</div>
      ${tableBoard(s,{readOnly:testing||solved,arrow:solved?feedback.m:null})}
      <div class="exercise-status">${colorDot(task.side)} ${solved?shortMove(feedback.m):turnString(task)}</div>
    </div>
    <section class="challenge panel">
      <div class="chat-head">${portrait(11)}<div><h2>Merlin</h2><small>Challenge · ${esc(task.topic)}</small></div>${toggle}</div>
      <div class="prompt" data-scroll="challenge">
        <h3>${esc(task.question)}</h3>
        ${!solved?'<small>Play a move on the board'+(hint?' or choose below':'')+'.</small>':''}
        ${testing?'<div class="thinking">Checking your answer…</div>':advice}
        ${moves}
      </div>
      <div class="study-actions">${solved?btn('retry-drill',icon('RotateCcw',16)+' Retry','plain')+
        btn('next-drill',s.returnToReview?'Back to review':s.study.last?'All lessons':'Next challenge '+icon('ArrowRight',16),'gold'):
        btn('reveal',icon('Eye',16)+' Show solution','plain','',testing?'disabled':'')}</div>
    </section>
  </main>`
}
