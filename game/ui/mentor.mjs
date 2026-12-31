import {boardMarkup} from './board.mjs'
import {btn,icon,esc,tool,pressed,colorDot} from './kit.mjs'
import {piece} from './pieces.mjs'
import {side,moveNumber,names,opposite} from '../domain/chess.mjs'
import {progressInLine} from '../domain/guided.mjs'
import {realms} from '../domain/kingdoms.mjs'
import {lessonRecap,outcomePair,afterMyMove,linkedThreat,turningPoint,contrast,comparisonSummary,exampleOutcome,finishLabel,ledger,moveInsight,nextGoal,predict,replySource,shortAction} from '../domain/insights.mjs'
import {canPlay} from './guidance.mjs'
import {captionBar} from './spotlight.mjs'

const ink=text=>esc(text).replace(/\b[a-h][1-8]\b/g,s=>'<em>'+s+'</em>')
const action=(id,body,cls='plain',value='',extra='')=>btn('guide-'+id,body,cls,value,extra)
const number=ply=>Math.floor(ply/2)+1
const lineName=(comp,key)=>key==='alternative'?'Merlin’s idea':comp.actual?'Your move':'Your try'
const endLine=m=>m.index===m.comp[m.route].moves.length
const moveIcon=m=>piece({type:m.piece,color:m.color})
function captures(moves){
  const taken=moves.filter(m=>m.captured)
  if(!taken.length)return ''
  return `<span class="guided-tray">${taken.slice(-6).map(m=>`<span title="${side(opposite(m.color))} ${names[m.captured]} captured">
    ${piece({type:m.captured,color:opposite(m.color)})}</span>`).join('')}</span>`
}
function route(m,key){
  const {comp}=m
  const line=comp[key]
  if(!line)return ''
  const move=line.moves[0]
  return action('route',`${moveIcon(move)}<span><small>${lineName(comp,key)}</small>
    <b>${esc(shortAction(move))}</b></span>${icon(m.route===key?'CircleCheck':'ChevronRight',17)}`,
    'path-choice',key,pressed(m.route===key))
}
const restart=()=>action('try',icon('RotateCcw',16)+' Try it myself')
const resume=m=>m.saved?action('resume',icon('BookMarked',16)+(m.saved.finished?' Replay finish':' Resume game'),'outline'):''
const note=(text,cls='')=>`<div class="aside ${cls}">${ink(text)}</div>`
const story=(info,after='')=>`<div class="thought" aria-live="polite">
  <h3>${esc(info.title)}</h3><p>${ink(info.text)}</p>${after}</div>`
const pace=m=>m.mode==='play'&&m.live!==m.frame
function outlook(comp){
  const pair=outcomePair(comp)
  if(!pair)return ''
  const card=key=>action('outcome',`<span><small>${lineName(comp,key)}</small>
    <b>${esc(pair[key].label)}</b></span>${icon('ChevronRight',16)}`,'outcome-card',key+':'+pair.step)
  return `<div class="outlook"><div>One example · After ${pair.step} ${pair.step===1?'step':'steps'}</div>
    <div>${card('played')}${card('alternative')}</div></div>`
}
function comparison(m){
  const {comp,route:key,index,frame}=m
  const line=comp[key]
  const color=m.game.color
  const last=line.moves[index-1]
  const next=line.moves[index]
  const ask=m.guess==='ask'
  const question=m.guess&&predict(line,ask?index:index-1,color)
  const source=index===2&&key==='played'&&comp.actual?note(replySource(comp,key)):''
  const link=index>1&&linkedThreat(line.moves,index-1)
  const rival=side(next?.color||color)
  const info=!index?{title:'Before you moved',text:'We’ll start from the same position each time. Trace the move on the board, or try a move of your own.'}:
    index===1?contrast(comp,key):moveInsight(last,color,line.moves[index-2],frame.result)
  const endpoint=index===1&&turningPoint(line,color)
  const glimpse=endpoint?action('jump',icon('SkipForward',15)+' Step '+endpoint.step+' · '+esc(endpoint.label)+' '+icon('ChevronRight',15),'peek',endpoint.step):''
  const retest=index===1&&key==='alternative'&&comp.retest
  let content=story(info,(link?note(link,'outcome-text'):'')+source)
  if(retest)content+=action('retest',icon('Shield',16)+' Face the same reply · '+esc(shortAction(retest))+' '+icon('ArrowRight',15),'peek retest')
  else if(glimpse&&!outcomePair(comp))content+=glimpse
  if(index===1&&!endLine(m)&&!retest)content+=outlook(comp)
  const step=action('seek',(!index?'Show move':next?.color===color?'See the follow-up':'See the reply')+' '+icon('ArrowRight',16),'outline','next')
  const play=action('start',icon('Swords',17)+(index?' Play from here':' Play my own move'),'gold')
  let primary=(!endLine(m)?step:'')+(frame.result?'':play)
  const quiz=index>0&&next&&next.color!==color&&predict(line,index,color)
  let nav=(quiz?action('quiz',icon('Brain',16)+' Quiz me'):'')+restart()+resume(m)
  if(m.guess&&question){
    if(ask){
      content=story({title:'Think one move ahead',text:question.ask},
        note('Take your time. You can ask me to show you.'))
      primary=action('guess','Yes','plain','yes')+action('guess','No','plain','no')+action('guess','Show me','outline','show')
      nav=action('seek','Skip to the reply','plain','next')
    }else{
      const right=(m.guess==='yes')===question.answer
      const title=m.guess==='show'?'Here’s why':right?'Exactly right':'Let’s count together'
      content=story({title,text:(question.answer?'Yes. ':'No. ')+question.because},source)
    }
  }
  // Prefer handing the board over at the player's turn. Watching the
  // following example stays available as a secondary choice.
  let nextAction=step,quick=play
  if(index&&next?.color===color){
    nextAction=play
    quick=step
  }
  if(endLine(m)&&!ask){
    const other=key==='played'?'alternative':'played'
    const change=comp[other]?action('route','See '+(other==='alternative'?'Merlin’s idea':'my move')+' '+icon('ArrowRight',16),'outline',other):''
    const finish=frame.result?restart():play
    primary=change+finish
    const switchToIdea=key==='played'&&change
    nextAction=switchToIdea||finish
    quick=switchToIdea?finish:''
    nav=(frame.result?'':restart())+resume(m)
    if(!m.guess)content+=`<div class="example-end">${note(exampleOutcome(line,color)+' · '+(index===1?'1 step':index+' steps'),'outcome-text')}${note(comparisonSummary(comp))}</div>`
  }
  return {title:'Compare · Move '+number(m.ply+comp.start.moves.length),
    sections:`<div class="path-pair">${route(m,'played')}${route(m,'alternative')}</div>`,
    content,primary,nav,info:ask?{}:info,
    next:nextAction,quick,
    caption:!index?'Before the move':index===1?lineName(comp,key):
      index===2&&key==='played'&&comp.recorded?.lan===last.lan?'Reply from your game':last.color===color?'Possible follow-up':'Possible reply',
    arrow:ask||!index?next:null,
    status:ask?'Your prediction':frame.result?finishLabel(frame.result,color):endLine(m)?'End of example':rival+' to move'}
}
function options(m){
  if(m.hintError)return note('I couldn’t load hints. Switch Hint off and on to retry.')
  if(!m.hints)return note('Looking for ideas…','thinking')
  const choices=m.hints.map(x=>action('option',moveIcon(x)+esc(shortAction(x)),
    'hint-move',x.lan,pressed(m.option===x))).join('')
  return `<div class="guided-options" role="group" aria-label="Move ideas">${choices}</div>`
}
function practice(m){
  const {run,best,last}=progressInLine(m.practice)
  const done=best>=3
  const count=done?3:run
  const poise=done?'Three steady moves':m.assisted?'With help this turn':last==='forced'?'Forced move · no change':
    last==='revisit'?'Try the move again':last==='assisted'?'Practise without hints':'On your own'
  return action('progress',`<span class="gems">${[1,2,3].map(i=>`<i class="${count>=i?'lit':''}"></i>`).join('')}</span>
    ${poise} · ${count}/3 ${icon('CircleHelp',14)}`,'guided-progress')
}
function recap(m){
  const change=lessonRecap(m.live,m.practice)
  if(!change)return ''
  const link=change.step<m.live.moves.length?action('recap',icon('History',16)+' See that position '+icon('ChevronRight',15),'peek retest',change.step):''
  return note('What changed · '+change.text,'outcome-text')+link
}
function playing(m){
  const {frame,live,game,option}=m
  const {moves,board,result}=frame
  const {color}=game
  const matching=moves.at(-1)?.lan===game.moves[m.ply].lan&&moves.length===1
  const replay=pace(m)
  const last=moves.at(-1)
  const level=realms[game.world].level
  const danger=!replay&&m.note?.risk
  const pending=board.turn()!==color&&!result
  const info=last?moveInsight(last,color,moves.at(-2),result,!replay):
    {title:'Your turn as '+side(color),text:'Choose any legal move. I’ll play the other side. We can stop to look at a decision whenever you like.'}
  const compare=action('compare',icon('Search',16)+(danger?' Show me why':' Compare moves'),danger?'outline':'plain')
  const undo=action('undo',icon('Undo2',16)+' Take back','plain','',live.moves.length?'':'disabled')
  const hintButton=action('hint',icon('Lightbulb',16)+' Hint '+(m.hint?'on':'off')+'<i></i>','hint','',pressed(m.hint))
  const status=m.reflection?'Paused':result?finishLabel(result,color):replay?'Replay':board.isCheck()?'You’re in check':'Your move'
  let primary='',content='',nav=compare+undo
  const remember=m.lesson?action('lesson',icon('BookOpen',16)+(m.reflection?' Back to play':' Remember'),'plain'):''
  const title=m.reflection?'Starting position':replay?'Replay · Guided game':result?'Guided game · Finished':level+' · Unrated'
  const caption=m.reflection?'Original decision':!last?'Your decision':matching?'Your original move':last.color===color?'Your move':'Merlin’s reply'
  if(m.reflection){
    content=story({title:'Remember move '+number(m.ply),text:m.lesson},note('This is the starting position we’re practising. Come back to your game whenever you’re ready.'))
    content+=recap(m)
    nav=action('lesson','Back to game','outline')
  }else if(replay){
    content=story(info)
    primary=action('seek','Back to game '+icon('ArrowRight',16),'gold','last')
    if(!pending)primary=action('here','Play from here','plain')+primary
    nav=compare
  }else if(result){
    const final=finishLabel(result,color)
    content=story({title:final,text:info.text},note('Your original result and Elo are unchanged.'))
    const {best}=progressInLine(m.practice)
    if(best)content+=note('Longest run of steady moves without hints · '+best)
    const difference=recap(m)
    if(difference)content+=difference
    else if(m.lesson)content+=note('Remember move '+number(m.ply)+' · '+m.lesson,'outcome-text')
    const revisit=m.practice.findLast(x=>x.status==='revisit'&&x.index<moves.length-2)
    if(revisit)content+=action('revisit',icon('Search',16)+' Revisit move '+number(m.ply+revisit.index)+' '+icon('ChevronRight',15),'peek',revisit.index)
    primary=action('seek',icon('History',16)+' Replay','outline','first')+action('try','Try again from move '+number(m.ply),'gold')
  }else if(m.hint){
    const tip=option&&moveInsight(option,color,last)
    content=story(tip||{title:'Which move fits your plan?',text:m.hints?.length===1?'You have just one legal move in this position.':'Select a move to preview its effect. You can still play any legal move on the board.'})+options(m)
    if(option)primary=action('commit','Play '+esc(shortAction(option))+' '+icon('ArrowRight',16),'gold')
  }else{
    const focus=nextGoal(frame)
    const reply=danger?'I played a strong reply. Let’s compare your last move with another idea.':focus
    const recent=afterMyMove(frame,m.note)
    content=(recent?note(shortAction(moves.at(-2))+' · '+recent,'previous-turn'):'')+story(info)+`<div class="focus-note ${danger?'at-risk':''}">${icon(danger?'CircleAlert':'Target',20)}
     <div><b>${danger?'A move to revisit':'Your turn'}</b><p>${ink(reply)}</p></div></div>`
    primary=practice(m)+(last?action('seek',icon('ChevronLeft',16)+' Review turn','quiet','prev'):'')
    nav=compare+undo+remember
  }
  return {title,heading:!m.reflection&&!replay&&!result?hintButton:'',content,primary,nav,info,caption,status,
    next:replay?action('seek','Next move '+icon('ArrowRight',16),'outline','next'):'',
    quick:replay?primary:compare+undo,
    arrow:m.hint?option:null}
}

function panel(m){
  if(m.confirm)return {title:'Guided game',status:'Paused',caption:'Your decision',
    content:story({title:'Start a different line?',text:'This will replace your guided line for move '+number(m.ply)+'. Your original game and all other positions will stay safe.'}),
    primary:action('cancel','Go back')+action('confirm','Start this line','gold')}
  if(m.error)return {title:'Guided game',status:'Paused',caption:'Stockfish paused',
    content:story({title:'Let’s try that again',text:'I couldn’t check the position. Make sure the Stockfish folder is present, then retry. You can also go back.'}),
    primary:action('retry',icon('RefreshCw',16)+' Retry Stockfish','gold'),
    nav:m.mode==='play'?action('undo','Take back'):resume(m)}
  if(m.busy||!m.frame)return {title:'Guided game',caption:m.mode==='play'?'Your move':'Your decision',status:'Thinking…',
    content:`<div class="thinking">${icon('Sparkles',19)}${esc(m.busy)}</div>`,
    nav:m.mode==='play'?action('undo',icon('Undo2',16)+' Take back'):''}
  return m.mode==='compare'?comparison(m):playing(m)
}
function chapter(m){
  const demo=m.mode==='compare'
  const i=demo?m.index:m.frame.moves.length
  const end=demo?m.comp[m.route].moves.length:m.live.moves.length
  return `<div class="chapter-position">
    ${i?tool('guide-seek','ChevronLeft','Previous move (←)','prev'):''}
    <span>${demo?'Step':'Replay'} ${i} / ${end}</span>
  </div>`
}
function timeline(m){
  const demo=m.mode==='compare'
  const i=demo?m.index:m.frame.moves.length
  const end=demo?m.comp[m.route].moves.length:m.live.moves.length
  const step=(ico,title,id,disabled)=>tool('guide-seek',ico,title,id,disabled)
  return `<div class="review-controls">
    ${step('ChevronsLeft','Start (Home)','first',!i)}
    ${step('ChevronLeft','Previous step (←)','prev',!i)}
    <span>${demo?'Step ':pace(m)?'Replay ':'Step '}${i} / ${end}</span>
    ${step('ChevronRight','Next step (→)','next',i===end)}
    ${step('ChevronsRight','End (End)','last',i===end)}
    <i></i>${tool('flip','Repeat','Flip board (F)')}
  </div>`
}
export function mentor(s){
  const m=s.mentor,{game,frame}=m
  const view=panel(m)
  const {caption,status,title,heading,content,primary,nav,sections,info,arrow}=view
  const demo=m.mode==='compare'
  const waiting=!!m.busy||!frame&&!m.error&&!m.confirm
  const during=waiting||m.confirm||m.error||m.reflection
  const steps=frame?.moves||[]
  const seen=demo&&m.comp?steps.slice(m.comp.start.moves.length):steps
  const last=seen.at(-1)
  const changes=ledger(seen,game.color)
  const spread=!during&&!m.hint&&!m.guess&&(demo||pace(m)||canPlay(s))
  const watching=spread&&(demo||pace(m))&&last
  const simple=!!(waiting||spread&&!m.expanded)
  const animating=simple&&!!watching
  const markers=!animating&&!m.reflection&&!arrow&&(demo||pace(m)||frame?.result)?info?.marks:null
  m.narration=animating?info:null
  const move=last?shortAction(last):'Before move '+number(m.ply+steps.length)
  const statusText=last?moveNumber(m.ply+steps.length-1)+' '+move:move
  const book=spread?action('details',icon(m.expanded?'Eye':'BookOpen',16)+(m.expanded?' Focus':' Details'),'detail-switch','','aria-expanded="'+!!m.expanded+'"'):''
  const header=`<div class="book-heading">
    <div class="speaker"><i>✦</i><h2>Merlin</h2><i>✦</i></div>
    ${simple?(!waiting&&(demo||pace(m))?chapter(m):''):`<b>${esc(title)}</b>`}${heading||''}
    ${book}
    ${!simple?tool('guided-help','CircleHelp','How guided games work'):''}
  </div>`
  const small=waiting?'':demo?(!m.index?'Compare the moves':info?.title):pace(m)?'Review this turn':
    m.note?.risk?'A move to revisit':s.board.isCheck()?'You’re in check':'Your turn'
  const quiet=waiting?'':demo?'Choose a move to explore.':pace(m)?'Replay the moves or return to your game.':
    !last?'Play any legal move. I’ll play the other side.':
    m.note?.risk?'You can review the last turn or keep playing.':
    s.board.isCheck()?'Get your king out of check.':nextGoal(frame)
  const simpleBody=waiting?'<div class="brief"><h3>'+esc(m.mode==='play'?'Merlin’s turn':'Comparing moves')+'</h3></div>':simple?`<div class="brief">
      <h3 class="${!demo&&m.note?.risk?'at-risk':''}">${esc(small)}</h3>
      ${sections||''}
      ${!demo&&!pace(m)?practice(m):''}
    </div>`:''
  const quick=waiting?nav:view.quick
  const movesBar=during||simple?'':timeline(m)
  const lower=`<div class="explore" title="Net change in pieces from the start. A pawn is 1, knight or bishop 3, rook 5 and queen 9.">
    ${captures(seen)||icon('ChessPawn',15)} So far · ${esc(changes)} <i></i> You play ${side(game.color)}
  </div>`
  return `<main class="tutor-room guided ${simple?'focused':'expanded'}" data-stage="${m.mode||'starting'}">
    <div class="review-table">
      <div class="review-title">
        <div><b>${esc(caption)}</b><span>${esc(statusText)}</span></div>
        <strong>${colorDot(s.board.turn())}${esc(status)}</strong>
      </div>
      ${boardMarkup(s.board,{flip:s.flip,coords:true,arrow,last,marks:markers,focus:markers?info?.focus:null,readOnly:!canPlay(s)})}
      ${simple?captionBar(waiting?m.busy||'Getting ready…':quiet,animating,view.next):`<div class="under-board">${movesBar||'<div class="guide-pause">'+esc(status)+'</div>'}${lower}</div>`}
    </div>
    <section class="reading" aria-label="Play with Merlin">
      <div class="grimoire">
        ${header}
        ${simple?simpleBody:(sections||'')+'<div class="explanation">'+content+'</div>'}
        ${simple?(quick?`<div class="guided-actions">${quick}</div>`:''):primary?`<div class="guided-actions">${primary}</div>`:''}
      </div>
      ${simple?'':`<div class="chapters">${nav||''}</div>`}
    </section>
  </main>`
}
