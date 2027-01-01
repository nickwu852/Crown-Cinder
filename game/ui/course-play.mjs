import {Chess} from 'chess.js'
import {side,opposite} from '../domain/chess.mjs'
import {played} from '../domain/teaching.mjs'
import {shortMove,choices} from '../domain/study.mjs'
import {category,nextLesson,beginLesson,continueLesson,remember,assessStep,recordStep} from '../domain/courses/index.mjs'
import {btn,esc,tool,icon,pressed,colorDot} from './kit.mjs'
import {boardMarkup,glide} from './board.mjs'
import {showCourseMarks} from './spotlight.mjs'

const motion=s=>s.db.settings.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const complete=t=>t.step+1===t.lesson.steps.length
const link=(m,tone)=>({from:m.from,to:m.to,tone})

function lines(t){
  const {feedback:f,task}=t
  if(!f)return []
  if(f.shown)return replayMarks(f.m)
  if(!f.correct)return f.reply?[link(f.reply,'threat')]:[link(f.m,'gold')]
  if(f.m.lan===task.best&&task.marks)return task.marks
  return replayMarks(f.m)
}
const paint=(text,marks)=>esc(text).replace(/\b[a-h][1-8]\b/g,sq=>{
  const tone=marks.find(m=>m.to===sq||m.from===sq)?.tone||'gold'
  return '<em class="tone-'+tone+'">'+sq+'</em>'
})

function hints(t){
  const {hint,options,task,testing}=t
  return `<div class="course-tools">
    ${btn('hint',icon('Lightbulb',17)+' Hint '+(hint?'on':'off')+'<i></i>','hint','',pressed(hint)+(testing?' disabled':''))}
    ${btn('reveal',icon('Eye',16)+' Show move','quiet','',testing?'disabled':'')}
    </div>
    ${hint?`<div class="hint-options">
      <p>${esc(task.nudge)}</p>
      ${(options||[]).map((m,i)=>btn('option','<span>'+String.fromCharCode(65+i)+'</span>'+shortMove(m),'plain',m.lan,testing?'disabled':'')).join('')}
    </div>`:''}`
}

function controls(t,db){
  const f=t.feedback
  if(!f)return hints(t)
  if(!f.correct)return btn('course-retry',icon('RotateCcw',17)+(f.shown?' Play it myself':' Try again'),'gold')
  if(!complete(t))return btn('course-reply','See the reply '+icon('ArrowRight',17),'gold')
  const next=nextLesson(db,t.lesson.id)
  const same=category(next?.id)===t.course
  return `<small class="credit-line">${t.assisted?icon('CircleCheck',16)+' Solved with help':icon('Star',16)+' Solved without help'}</small>
    <div class="finish-actions">
      ${btn('retry-drill',icon('RotateCcw',16)+' Replay','plain')}
      ${btn('next-drill',(next?(same?'Next lesson':'Next course'):'All courses')+' '+icon('ArrowRight',17),'gold')}
    </div>${next?'<small class="next-title">Up next · '+esc(same?next.name:category(next.id).name)+'</small>':''}`
}
function practiceLinks(t){
  if(t.feedback||t.testing||t.hint||(!t.step&&!t.task.history.length))return ''
  return `<div class="course-extras">
    ${t.task.history.length?btn('course-setup',icon('History',15)+(t.step?' Replay moves':' View setup'),'link-btn'):''}
    ${t.step?btn('course-start-over',icon('RotateCcw',14)+' Restart lesson','link-btn'):''}
  </div>`
}

function replayMarks(m){
  const marks=[link(m,'plan')]
  if(m.isKingsideCastle()||m.isQueensideCastle()){
    const rank=m.from[1],short=m.isKingsideCastle()
    marks.push({from:(short?'h':'a')+rank,to:(short?'f':'d')+rank,tone:'plan'})
  }
  return marks
}
// Replay stops before the unanswered decision and never mutates s.board.
function replayView({study:t,db,flip}){
  const {cursor}=t.replay
  const moves=t.task.history,m=moves[cursor-1],end=cursor===moves.length
  const now=new Chess(m?.after||moves[0].before)
  const text=m?played(m,t.lesson.side):'Step through the moves that led to your position. Stop at any time to return to the lesson.'
  const marks=m?replayMarks(m):[]
  return `<main class="tutor-room course-room focused" data-lesson="${t.lesson.id}" data-replay="${cursor}">
    <section class="review-table">
      <div class="review-title">
        <b>${icon('History',17)} ${m?side(m.color)+' moved':'Starting position'}</b>
        <span>${m?esc(shortMove(m)):''}</span>
        ${tool('flip','Repeat','Flip board (F)')}
      </div>
      ${boardMarkup(now,{flip,coords:db.settings.coords,readOnly:true})}
      <div class="course-caption" role="status">
        <p class="cue-text">${paint(text,marks)}</p>
      </div>
    </section>
    <aside class="panel course-note">
      <div class="progress-label"><span>${icon('History',17)} Setup</span><small>${cursor} of ${moves.length}</small></div>
      <div class="step-gauge" aria-hidden="true">${moves.map((_,i)=>'<i class="'+(i<cursor?'won':'')+'"></i>').join('')}</div>
      <h2>${esc(t.lesson.name)}</h2>
      <p class="principle">${end?'You’re back at the decision. Return to the lesson to make your move.':'Follow both sides one move at a time. You can also use the left and right arrow keys.'}</p>
      <div class="step-actions">
        <div class="finish-actions">
          ${btn('course-seek',icon('ChevronLeft',16)+' Previous','plain','prev',!cursor?'disabled':'')}
          ${end?btn('course-return','Your turn '+icon('ArrowRight',17),'gold'):btn('course-seek','Next move '+icon('ChevronRight',16),'gold','next')}
        </div>
        ${end?'':btn('course-return',icon('CornerUpLeft',15)+' Back to lesson','link-btn')}
      </div>
    </aside>
  </main>`
}

export function coursePlay(s){
  if(s.study.replay)return replayView(s)
  const {study:t,board,flip,db}=s
  const {lesson,task,feedback:f,testing,step,course}=t
  const done=f?.correct&&complete(t)
  const marks=lines(t)
  const take=f?f.m:task.previous
  const verdict=!f?'':f.correct?'right':f.shown?'shown':'wrong'
  const status=f?f.shown?'One way to play':f.correct?done?'Lesson complete':'Well played':'Try another move':side(lesson.side)+' to move'
  const text=f?.text||task.question
  const context=lesson.classic?task.topic:lesson.principle
  const key=verdict==='wrong'?task.question:!f&&task.reply?task.reply:context
  const tag=lesson.steps.length===1?'One move':'Move '+(step+1)+' of '+lesson.steps.length
  const stepper=lesson.steps.map((_,i)=>'<i class="'+(i<step||(i===step&&f?.correct)?'won':i===step?'current':'')+'"></i>').join('')
  return `<main class="tutor-room course-room focused" data-lesson="${lesson.id}" data-step="${step}">
    <section class="review-table">
      <div class="review-title">
        <b>${!f?colorDot(lesson.side):icon(f.correct?'CircleCheck':f.shown?'Eye':'RotateCcw',17)} ${esc(status)}</b>
        <span>${f||task.previous?esc((!f?side(opposite(lesson.side))+' · ':'')+shortMove(take)):'Play on the board'}</span>
        ${tool('flip','Repeat','Flip board (F)')}
      </div>
      ${boardMarkup(board,{flip,coords:db.settings.coords,readOnly:!!f||testing,last:f||testing?null:task.previous})}
      <div class="course-caption ${f?'verdict '+verdict:''}" role="status">
        <p class="cue-text ${text.length>98?'long':''}">${paint(text,marks)}</p>
      </div>
    </section>
    <aside class="panel course-note">
      <div class="progress-label"><span>${icon(course.icon,17)} Lesson ${course.lessons.findIndex(l=>l.id===lesson.id)+1}</span>
        <small>${tag}</small></div>
      <div class="step-gauge" aria-hidden="true">${stepper}</div>
      <h2>${esc(lesson.name)}</h2>
      ${!t.hint||f?'<p class="principle">'+esc(key)+'</p>':''}
      <div class="step-actions">${controls(t,db)}</div>
      ${practiceLinks(t)}
    </aside>
  </main>`
}

export function courseController(s,{app,selectScreen,render,save,ding,earned,notify}){
  function open(study,move=false){
    if(!study)return
    s.study=study
    s.board=new Chess(study.feedback?.m.after||study.task.fen)
    save()
    if(!move){
      s.returnToReview=false
      s.flip=study.lesson.side==='b'
      s.outline=false
      s.openCourse=undefined
      selectScreen('drill')
    }else{
      render()
      const reply=study.task.previous
      ding(reply.captured?'capture':'piece')
      if(motion(s))glide(reply)
    }
  }
  function start(id,restart=false){
    open(beginLesson(s.db,id,restart))
  }
  function attach(){
    const t=s.study
    const m=t.replay&&t.task.history[t.replay.cursor-1]
    if(m||t.feedback)showCourseMarks(app.querySelector('#board'),m?replayMarks(m):lines(t),s.flip,motion(s))
  }
  function retry(){
    const t=s.study
    s.board=new Chess(t.task.fen)
    t.hint=false
    t.feedback=null
    remember(s.db,t)
    save()
    render()
  }
  async function attempt(lan,dragged){
    const t=s.study
    if(t.testing||t.feedback||t.replay||s.screen!=='drill')return
    const move=s.board.move(lan)
    t.testing=true
    ding(move.captured?'capture':'piece')
    render()
    if(!dragged&&motion(s))glide(move)
    try{
      const [feedback]=await Promise.all([assessStep(t,lan),new Promise(done=>setTimeout(done,motion(s)?240:80))])
      if(s.study!==t||s.screen!=='drill')return
      t.hint=false
      earned(recordStep(s.db,t,feedback))
      save()
    }catch{
      if(s.study!==t||s.screen!=='drill')return
      s.board=new Chess(t.task.fen)
      notify('The move could not be checked. Try again.')
    }finally{
      t.testing=false
      if(s.study===t&&s.screen==='drill')render()
    }
  }
  async function action(key,value){
    const t=s.study
    if(key==='course'||key==='outline'){
      if(s.screen!=='lessons')return
      if(key==='course'){
        const active=app.querySelector('.index-entry[aria-expanded=true]')?.dataset.value
        s.openCourse=value===active?null:value
        s.outline=false
      }else s.outline=!s.outline
      render()
      if(s.outline)app.querySelector('.syllabus-line[aria-current=step]')?.scrollIntoView({block:'nearest'})
      return
    }
    if(s.screen!=='drill'||!t?.lesson||t.testing)return
    if(t.replay){
      if(key==='course-return'){
        t.replay=null
        return render()
      }
      if(key!=='course-seek')return
      const i=t.replay.cursor,history=t.task.history
      const dest={prev:i-1,next:i+1,first:0,last:history.length}[value]
      if(!Number.isInteger(dest)||dest===i||dest<0||dest>history.length)return
      t.replay.cursor=dest
      render()
      if(dest===i+1&&motion(s))glide(history[i])
      return
    }
    if(key==='course-setup'&&!t.feedback&&!t.hint&&t.task.history.length){
      t.replay={cursor:0}
      return render()
    }
    if(key==='option'&&t.hint)return attempt(value)
    if(key==='course-reply')return open(continueLesson(s.db,t),true)
    if(key==='course-retry')return retry()
    if(key==='retry-drill'||key==='course-start-over')return start(t.lesson.id,true)
    if(key==='next-drill'&&complete(t)&&t.feedback?.correct){
      const next=nextLesson(s.db,t.lesson.id)
      if(next)return start(next.id)
      return selectScreen('lessons')
    }
    if(t.feedback)return
    if(key==='hint'){
      t.hint=!t.hint
      if(t.hint){
        t.assisted=true
        remember(s.db,t)
        save()
        t.options??=await choices(t.task)
        if(t!==s.study||s.screen!=='drill')return
      }
      return render()
    }
    if(key==='reveal'){
      t.assisted=true
      t.hint=false
      const m=s.board.move(t.task.best)
      t.feedback={shown:true,m,text:t.task.solution}
      remember(s.db,t)
      save()
      render()
      if(motion(s))glide(m)
    }
  }
  return {start,attempt,action,attach}
}
