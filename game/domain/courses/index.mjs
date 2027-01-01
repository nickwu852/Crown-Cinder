import {Chess} from 'chess.js'
import {puzzles,assess,shortMove} from '../study.mjs'
import {recordDrill} from '../kingdoms.mjs'
import {names,side} from '../chess.mjs'
import {why} from '../teaching.mjs'
import {compile} from './lesson.mjs'
import {challenges} from './challenges.mjs'
import {openings} from './openings.mjs'
import {tactics} from './tactics.mjs'
import {defence} from './defence.mjs'
import {strategy} from './strategy.mjs'
import {mates} from './mates.mjs'
import {endgames} from './endgames.mjs'

// The original ten puzzles keep their ids, stars, achievements and calendar
// history. Everything else is compiled only when that lesson is played.
const essentials=puzzles.map(task=>({
  id:task.id,name:task.name,principle:task.question,side:task.side,steps:[task],classic:true
}))
export const courses=[
  {id:'essentials',name:'Chess essentials',icon:'BookOpen',world:0,lessons:essentials},
  {id:'openings',name:'Opening moves',icon:'Footprints',world:1,lessons:[...openings,challenges.openings]},
  {id:'tactics',name:'Tactics',icon:'Swords',world:2,lessons:[...tactics,challenges.tactics]},
  {id:'defence',name:'Defence',icon:'Shield',world:1,lessons:[...defence,challenges.defence]},
  {id:'strategy',name:'Strategy',icon:'Compass',world:0,lessons:[...strategy,challenges.strategy]},
  {id:'mates',name:'Checkmate patterns',icon:'Crown',world:3,lessons:[...mates,challenges.mates]},
  {id:'endgames',name:'Endgames',icon:'ChessPawn',world:2,lessons:[...endgames,challenges.endgames]}
]
export const allLessons=courses.flatMap(course=>course.lessons)
const owners=new Map(courses.flatMap(c=>c.lessons.map(l=>[l.id,c])))
const index=new Map(allLessons.map(l=>[l.id,l]))
const compiled=new Map()
export const category=id=>owners.get(id)
export const solved=(db,id)=>!!db.drills[id]?.solved
export const tally=(db,list=allLessons)=>list.filter(l=>solved(db,l.id)).length
export function getLesson(id){
  const entry=index.get(id)
  if(!entry||entry.classic)return entry
  if(!compiled.has(id))compiled.set(id,compile(entry))
  return compiled.get(id)
}

export function checkpoint(db,entry){
  const point=db.courses?.spots?.[entry.id]
  if(!point||!Number.isInteger(point.step)||point.step<0||point.step>=entry.steps.length)return null
  return {step:point.step,assisted:point.assisted===true,answered:point.answered===true&&point.step+1<entry.steps.length}
}
export function currentLesson(db,course){
  const list=course?.lessons||allLessons
  const saved=list.find(l=>l.id===db.courses?.bookmark)||
    (course&&list.find(l=>l.id===db.courses?.last?.[course.id]))
  if(saved&&(checkpoint(db,saved)||!solved(db,saved)))return saved
  return list.find(l=>!solved(db,l.id)&&checkpoint(db,l))||list.find(l=>!solved(db,l.id))||
    list.find(l=>checkpoint(db,l))||saved||list[0]
}
// Finish the current chapter before moving on. Prefer work in progress
// when returning from a detour or practising an already completed lesson.
export function nextLesson(db,id){
  const offset=allLessons.findIndex(l=>l.id===id)+1
  const todo=[...allLessons.slice(offset),...allLessons.slice(0,offset)].filter(l=>!solved(db,l.id)&&l.id!==id)
  const same=todo.filter(l=>category(l.id)===category(id))
  return same.find(l=>checkpoint(db,l))||same[0]||todo.find(l=>checkpoint(db,l))||todo[0]
}

const isRecord=value=>value&&typeof value==='object'&&!Array.isArray(value)
export function remember(db,study){
  const {lesson,step,assisted,feedback}=study
  const id=lesson.id
  if(!isRecord(db.courses))db.courses={}
  const book=db.courses
  if(!isRecord(book.spots))book.spots={}
  if(!isRecord(book.last))book.last={}
  book.bookmark=id
  book.last[category(id).id]=id
  if(feedback?.correct&&step===lesson.steps.length-1){
    delete book.spots[id]
    book.bookmark=nextLesson(db,id)?.id||id
    book.last[category(book.bookmark).id]=book.bookmark
  }else{
    book.spots[id]={step,assisted,answered:!!feedback?.correct}
  }
}

export function beginLesson(db,id,restart=false){
  const lesson=getLesson(id)
  if(!lesson)return
  const point=!restart&&checkpoint(db,lesson)
  const step=point?.step??0,task=lesson.steps[step]
  const study={lesson,course:category(id),step,task,assisted:!!point?.assisted,hint:false,testing:false}
  if(point?.answered){
    const m=new Chess(task.fen).move(task.best)
    study.feedback={correct:true,m,text:task.solution}
  }
  remember(db,study)
  return study
}
export function continueLesson(db,study){
  if(!study.feedback?.correct||study.step+1>=study.lesson.steps.length)return
  const step=study.step+1,task=study.lesson.steps[step]
  const next={...study,step,task,feedback:null,hint:false,options:null,testing:false}
  remember(db,next)
  return next
}
export function recordStep(db,study,feedback){
  if(study.feedback||feedback.shown)return []
  study.feedback=feedback
  const completed=feedback.correct&&study.step+1===study.lesson.steps.length
  const awards=completed||!feedback.correct?recordDrill(db,study.lesson.id,completed,study.assisted):[]
  remember(db,study)
  return awards
}

function miss(task,m,after){
  const note=task.feedback?.[m.lan]
  if(note)return {text:note}
  if(after.isStalemate())return {text:'Stalemate. The king is safe but the other side has no legal move. The game would end in a draw.'}
  if(after.isInsufficientMaterial())return {text:'This leaves too little material for either side to give mate. The game would be drawn.'}
  const answers=after.moves({verbose:true})
  const mate=answers.find(reply=>reply.san.endsWith('#'))
  if(mate)return {text:side(after.turn())+' could give checkmate with '+shortMove(mate).toLowerCase()+'.',reply:mate}
  if(task.mate){
    if(!after.isCheck())return {text:'The king is still out of check. To give mate, the king must be in check with no way out.'}
    const reply=answers[0]
    return {text:'That gives check, but '+side(after.turn())+' can still play '+shortMove(reply).toLowerCase()+'.',reply}
  }
  const reply=answers.find(r=>r.to===m.to&&r.captured)
  if(reply)return {text:side(reply.color)+' can take your '+names[m.promotion||m.piece]+' on '+m.to+' with the '+names[reply.piece]+'.',reply}
  // Describe what the player's move actually does, even when the choice
  // wasn't one of the suggested alternatives. Keep the answer behind Hint.
  const fact=why(m)?.replace(/\bcenter\b/,'centre')
  const simple=m.captured?'You took the '+names[m.captured]+' on '+m.to+'.':
    'Your '+names[m.piece]+' moved from '+m.from+' to '+m.to+'.'
  return {text:(fact&&fact.length+task.retry.length<144?fact:simple)+' '+task.retry}
}
export async function assessStep(study,lan){
  const {task,lesson}=study
  if(lesson.classic)return assess(task,lan)
  const after=new Chess(task.fen),m=after.move(lan)
  if(m.lan===task.best)return {correct:true,m,text:task.solution,marks:task.marks}
  if(task.mate&&after.isCheckmate())return {correct:true,m,text:'That also gives checkmate. The king cannot escape the check.'}
  return {correct:false,m,...miss(task,m,after)}
}
