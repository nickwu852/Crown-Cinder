import {btn,esc,icon,pressed,figure,formatDay,progress} from './kit.mjs'
import {heroIndex,realms} from '../domain/kingdoms.mjs'
import {practiceQueue,recurring} from '../domain/study.mjs'
import {courses,allLessons,category,currentLesson,tally,solved,checkpoint} from '../domain/courses/index.mjs'

const art=['whispering-wood','highspire-citadel','celestial-observatory','ash']
const chapters=['I','II','III','IV','V','VI','VII','VIII','IX','X']
const count=(n,what)=>n+' '+what+(n===1?'':'s')

function status(db,lesson){
  const point=checkpoint(db,lesson)
  if(point)return 'Move '+(point.step+1)+' of '+lesson.steps.length
  return count(lesson.steps.length,'move')
}

function indexEntry(db,course,open,book){
  const n=tally(db,course.lessons),total=course.lessons.length
  const active=course.id===open?.id
  const complete=n===total
  const resume=book===course&&!complete&&(db.courses?.bookmark||tally(db))
  const attrs='aria-expanded="'+active+'" aria-controls="course-detail"'+(resume?' aria-current="step"':'')
  return btn('course',`<span class="subject">${icon(complete?'CircleCheck':course.icon,20)}</span>
    <span>${esc(course.name)}</span>
    <span class="units">${n} / ${total}</span>${icon(active?'ChevronDown':'ChevronRight',16)}`,
    'index-entry'+(complete?' finished':''),course.id,attrs)
}

function cover(db,course,compact=false){
  return `<div class="course-cover${compact?' compact':''}" style="--land:url(art/${art[course.world]}.png)">
    <div class="chapter-label"><i></i> Chapter ${chapters[courses.indexOf(course)]||courses.indexOf(course)+1}<i></i></div>
    <h2>${esc(course.name)}</h2>
    ${!compact?figure(heroIndex(db)):''}
  </div>`
}
function details(db,course,lesson,outline){
  const list=course.lessons
  if(outline){
    const rows=list.map((l,i)=>{
      const won=solved(db,l.id)
      const star=db.drills[l.id]?.unassisted
      const resume=!!checkpoint(db,l)
      return btn('drill',`<span class="outline-n">${won?icon('Check',17):String(i+1).padStart(2,'0')}</span>
       <span>${esc(l.name)}</span><small>${resume?'Resume · ':''}${status(db,l)}</small>
       ${star?icon('Star',16):icon('ChevronRight',16)}`,
       'syllabus-line'+(won?' finished':''),l.id,l===lesson?'aria-current="step"':'')
    }).join('')
    return `${cover(db,course,true)}
      <div class="outline-head">${btn('outline',icon('ArrowLeft',16)+' Back to lesson','link-btn')}
        <small>${icon('Star',14)} Solved without help</small></div>
      <div class="syllabus" data-scroll="outline" aria-label="${esc(course.name)} lessons">${rows}</div>`
  }
  const i=list.indexOf(lesson)
  const done=tally(db,list),complete=done===list.length
  const resume=!!checkpoint(db,lesson)
  const verb=resume?'Resume lesson':solved(db,lesson.id)?'Practise again':'Start lesson'
  return `${cover(db,course)}
    <div class="course-body">
      <div class="course-count"><span>${complete?icon('CircleCheck',16)+' Course complete':'Lesson '+(i+1)+' of '+list.length}</span>
        <i></i><span>${status(db,lesson)}</span></div>
      <h3>${esc(lesson.name)}</h3>
      <p>${esc(lesson.principle)}</p>
      <div class="course-links">
        ${btn('drill',verb+icon('ArrowRight',18),'gold',lesson.id)}
        ${btn('outline',icon('List',17)+' All '+list.length+' lessons','link-btn')}
      </div>
    </div>`
}

function shelf(s){
  const {db}=s,done=tally(db)
  const bookmark=currentLesson(db)
  const book=category(bookmark.id)
  const open=s.openCourse===undefined?book:courses.find(c=>c.id===s.openCourse)
  const lesson=open&&currentLesson(db,open)
  const content=open?details(db,open,lesson,s.outline):
    `<div class="closed-cover">${icon('BookOpen',43)}<h2>Choose a course</h2>
    <p>Or return to ${esc(book.name)}.</p>${btn('course',esc(bookmark.name)+icon('ArrowRight',17),'outline',book.id)}</div>`
  return `<div class="course-shelf">
    <section class="course-index panel" aria-label="Courses">
      <div class="index-summary">
        <div><b>Course progress</b><small>${done} / ${allLessons.length} lessons</small></div>
        ${progress(done/allLessons.length)}
      </div>
      ${courses.map(c=>indexEntry(db,c,open,book)).join('')}
    </section>
    <section class="panel course-detail" id="course-detail" aria-label="Selected course" aria-live="polite"
      data-course="${open?.id||''}">${content}</section>
  </div>`
}

function fromGames(db,list){
  const pattern=recurring(db)
  const done=tally(db,list)
  const lead=list.find(q=>!solved(db,q.id))||list[0]
  const intro=pattern?pattern.topic+' came up in '+pattern.count+' of your last '+pattern.total+' analysed games. Try the position again.':
    list.length?'Practise decisions from your games. Start a challenge or play on with Merlin after your move.':
    'Review a finished game to collect positions where a different move could help.'
  return `<section class="panel mentor row">${figure(11)}
      <div><h2>Your training plan</h2><p>${esc(intro)}</p>
        ${list.length?progress(done/list.length)+'<small>'+done+' of '+list.length+' solved</small>':''}
      </div>${lead?btn('drill',icon('Play',17)+(done===list.length?'Play again':done?'Continue':'Start learning'),'gold',lead.id):
        btn('games','Saved games','plain')}</section>
    <div class="lesson-grid">${list.map((task,i)=>{
      const r=db.drills[task.id]
      return btn('drill',`<span class="task-number">${r?.solved?icon('Check',20):String(i+1).padStart(2,'0')}</span>
        <div><b>${esc(realms[task.game.world].rival+' · '+task.name)}</b><small>${esc(task.topic+' · '+formatDay(task.game.finished))}</small></div>
        ${r?.unassisted?icon('Star',17):icon('ChevronRight',17)}`,'panel lesson-card '+(r?.solved?'solved':''),task.id)
    }).join('')}</div>
    ${list.length?'<p class="footline">'+icon('Star',15)+' A star marks a challenge solved without a hint.</p>':''}`
}
export function lessons(s){
  const personal=s.lessonTab==='personal'
  return `<main class="scroll-page"><div class="folio lesson-book">
    <div class="page-title"><h1>Lessons</h1>
      <div class="segment">${btn('lesson-tab','Courses','','library',pressed(!personal))}${btn('lesson-tab','From my games','','personal',pressed(personal))}</div>
    </div>
    ${personal?fromGames(s.db,practiceQueue(s.db)):shelf(s)}
  </div></main>`
}
