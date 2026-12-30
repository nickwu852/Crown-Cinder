import {Chess} from 'chess.js'
import {fresh,createGame,unlock,realms,recordDrill,settleDays} from '../domain/kingdoms.mjs'
import {replay} from '../domain/chess.mjs'
import {asEngine,Reviews,opponentMove,recordMove,undo,resign,chatWithMerlin,chatItem,position,getPgn} from '../domain/play.mjs'
import {puzzles,choices,exercise,assess,answerText,practiceQueue} from '../domain/study.mjs'
import {header,history,journey,lobby,lessons,welcome} from './hall.mjs'
import {match,review,drill} from './match.mjs'
import {analysisStatus,chatPane} from './chat.mjs'
import {boardInput,glide} from './board.mjs'
import {dialog} from './dialogs.mjs'
import {icon,esc} from './kit.mjs'
import {sound} from './sound.mjs'

const host=window.cinder,engine=asEngine(input=>host.search(input))
const app=document.getElementById('app'),modal=document.getElementById('dialog')
const stage=window.createStage(document.getElementById('scenery'))
const screens={welcome,lobby,journey,lessons,games:history,match,review,drill}
const s={
  screen:'welcome',db:null,g:null,board:null,flip:false,ply:0,branch:[],demo:null,preview:null,
  filter:'all',month:new Date(),lessonTab:'library',returnToReview:false,study:null,tab:'chat',
  coachOpen:false,engineError:false,thinking:0,messageLimit:18,drafts:{},pending:new Set(),
  modal:null,parents:[],invite:false
}
let noticeTimer
function notify(message,symbol='Info') {
  const box=document.getElementById('notice')
  box.hidden=false
  box.innerHTML=icon(symbol,18)+esc(message)
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>{box.hidden=true},3600)
}
function ding(action){
  if(s.db.settings.sound)sound(action)
}
function save(){
  let ok=false
  try{ok=host.persist(s.db)}catch{}
  document.getElementById('unsaved').hidden=ok
  return ok
}
function earned(badges){
  if(badges?.length)notify('Badge earned · '+badges.map(b=>b.name).join(' · '),'Medal')
}
function selectScreen(name){
  dismiss(true)
  s.screen=name
  s.thinking++
  s.engineError=false
  s.coachOpen=false
  s.preview=null
  s.messageLimit=18
  if(settleDays(s.db))save()
  render({reset:true})
}
const input=boardInput({
  state:()=>({
    board:s.board,targets:s.db?.settings.targets,
    enabled:!modal.open&&(
      (s.screen==='match'&&s.g===s.db.active&&!s.preview&&s.board.turn()===s.g.color)||
      (s.screen==='review'&&!s.board.isGameOver())||
      (s.screen==='drill'&&!s.study.testing&&!s.study.feedback?.correct&&!s.study.feedback?.shown))
  }),
  play:playMove,
  promote:moves=>{s.promotions=moves;show('promote')},
  invalid:to=>{document.querySelector('[data-square="'+to+'"]')?.animate(
    [{boxShadow:'inset 0 0 0 5px #da4256'},{boxShadow:'inset 0 0 0 5px transparent'}],{duration:340})}
})
function stageTheme(){
  const {db,screen}=s
  const tutorial=['review','drill','lessons'].includes(screen)
  const world=screen==='welcome'?3:screen==='match'||screen==='review'?s.g.world:
    screen==='drill'?s.study.task.game?.world??2:db.settings.world
  const r=realms[world]
  const scenery=tutorial?4:screen==='journey'?2:world
  document.body.dataset.page=screen
  document.body.dataset.world=String(scenery)
  document.body.classList.toggle('still',!db.settings.motion)
  const style=document.body.style
  for(const [key,color] of Object.entries({accent:r.accent,deep:r.dark,swatch:r.swatch,light:r.light}))
    style.setProperty('--'+key,color)
  style.setProperty('--floor',scenery===2?'56.9%':scenery===3?'60.1%':'58.8%')
  stage(scenery,!db.settings.motion?0:['lobby','welcome'].includes(screen)?24:['match','drill','review'].includes(screen)?14:8)
}
function render({reset=false,bottom=false,focusMove=false,preserveFocus=true}={}){
  const scroll={}
  if(!reset)for(const el of app.querySelectorAll('[data-scroll],.scroll-page')){
    scroll[el.dataset.scroll||'page']=el.scrollTop
  }
  const active=document.activeElement
  const focus=(!reset&&preserveFocus&&app.contains(active))?active:null
  const caret=focus?.selectionStart
  const keyboard=focus?.matches(':focus-visible')
  input.reset()
  stageTheme()
  app.innerHTML=(s.screen==='welcome'?'':header(s))+screens[s.screen](s)
  for(const el of app.querySelectorAll('[data-scroll],.scroll-page')){
    const id=el.dataset.scroll||'page'
    if((id==='chat'&&(reset||bottom||scroll[id]===undefined))||
        (id==='moves'&&s.screen==='match')||(id==='challenge'&&bottom))el.scrollTop=el.scrollHeight
    else if(scroll[id]!=null)el.scrollTop=scroll[id]
  }
  if(focusMove)app.querySelector('.move-list .current')?.scrollIntoView({block:'nearest'})
  if(!modal.open&&focus){
    const sq=focus.dataset.square
    if(sq&&keyboard){
      const target=app.querySelector('[data-square="'+sq+'"]')
      if(target){app.querySelector('#board [tabindex="0"]').tabIndex=-1;target.tabIndex=0;target.focus({preventScroll:true})}
    }else if(focus.id==='question'){
      const target=app.querySelector('#question')
      target?.focus({preventScroll:true})
      if(target&&caret!=null)target.setSelectionRange(caret,caret)
    }else if(focus.dataset.action&&keyboard){
      const element=[...app.querySelectorAll('[data-action]')].find(el=>el.dataset.action===focus.dataset.action&&el.dataset.value===focus.dataset.value)
      element?.focus({preventScroll:true})
    }
  }
}
function refreshReviewPanel(){
  const panel=app.querySelector('.chat-panel')
  if(!panel)return
  const old=panel.querySelector('[data-scroll]')
  const offset=old?.scrollTop||0
  const focused=document.activeElement.id==='question'
  const a=focused?document.activeElement.selectionStart:0
  const b=focused?document.activeElement.selectionEnd:0
  panel.outerHTML=chatPane(s)
  const stream=app.querySelector('.chat-panel [data-scroll]')
  if(stream)stream.scrollTop=s.tab==='chat'?stream.scrollHeight:offset
  if(focused){
    const input=app.querySelector('#question')
    input?.focus({preventScroll:true})
    input?.setSelectionRange(a,b)
  }
}
s.analysis=new Reviews(engine,g=>{
  if(s.screen!=='review'||s.g!==g)return
  const status=document.getElementById('analysis')
  if(g.review||s.analysis.failures.has(g.id)||s.tab==='moments'||s.tab==='moves')refreshReviewPanel()
  else if(status)status.innerHTML=analysisStatus(s)
},save)
function show(id){
  if(s.modal&&id!==s.modal)s.parents.push(s.modal)
  s.modal=id
  modal.dataset.page=id
  modal.innerHTML=dialog(s,id)
  if(!modal.open)modal.showModal()
  else modal.querySelector('[autofocus],button')?.focus({preventScroll:true})
}
function dismiss(all=false){
  if(!all&&s.parents.length){
    s.modal=null
    show(s.parents.pop())
    return
  }
  if(modal.open)modal.close()
  modal.replaceChildren()
  s.modal=null
  s.parents.length=0
}
modal.addEventListener('cancel',event=>{
  event.preventDefault()
  if(s.modal!=='end')dismiss()
})
modal.addEventListener('click',e=>{
  if(e.target!==modal||s.modal==='end')return
  const b=modal.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()
})
function finish(){
  s.thinking++
  s.coachOpen=false
  s.preview=null
  dismiss(true)
  s.invite=!s.db.fishtestPromptSeen&&s.db.games.length===1
  s.db.fishtestPromptSeen=true
  save()
  render()
  show('end')
  s.analysis.start(s.g)
}
function apply(lan,actor,dragged=false){
  const move=recordMove(s.db,s.g,s.board,lan,actor)
  s.ply=s.g.moves.length
  s.preview=null
  s.engineError=false
  ding(s.board.isCheck()?'check':move.captured?'capture':'piece')
  if(s.g.result)finish()
  else{
    save()
    render()
    if(!dragged&&s.db.settings.motion)glide(move)
    if(actor==='player')think()
  }
}
async function think(){
  const {g,board}=s
  if(s.screen!=='match'||s.db.active!==g||g.result||board.turn()===g.color)return
  const stamp=++s.thinking
  const active=()=>s.thinking===stamp&&s.screen==='match'&&g===s.db.active
  try{
    const [lan]=await Promise.all([
      opponentMove(engine,board,g.world),
      new Promise(done=>setTimeout(done,450+Math.random()*200))
    ])
    if(active())apply(lan,'engine')
  }catch(e){
    if(!active())return
    s.engineError=true
    render()
    notify('Stockfish could not move. Check the engine folder and retry.','CircleAlert')
  }
}
function resume(){
  s.g=s.db.active
  if(!s.g)return
  s.ply=s.g.moves.length
  s.flip=s.g.color==='b'
  s.board=replay(s.g)
  s.branch=[]
  s.demo=null
  selectScreen('match')
  think()
}
function begin(world,mode,color){
  if(s.db.active){
    notify('Finish your saved match before starting another.')
    return selectScreen('lobby')
  }
  createGame(s.db,world,mode,color)
  save()
  resume()
}
function playMove(lan,dragged=false){
  if(s.screen==='match')return apply(lan,'player',dragged)
  if(s.screen==='drill')return attempt(lan,dragged)
  if(s.screen==='review'){
    const m=s.board.move(lan)
    s.branch.push(m.san)
    s.demo=null
    ding(m.captured?'capture':'piece')
    render()
    if(!dragged&&s.db.settings.motion)glide(m)
  }
}

function reviewGame(id){
  const g=s.db.games.find(g=>g.id===id)
  if(!g)return
  s.back=s.screen==='games'?'games':'lobby'
  s.g=g
  s.ply=g.moves.length
  s.board=replay(g)
  s.branch=[]
  s.demo=null
  s.tab='chat'
  s.flip=g.color==='b'
  if(!s.db.reviewed.includes(id)){
    s.db.reviewed.push(id)
    earned(unlock(s.db))
    save()
  }
  selectScreen('review')
  s.analysis.start(g)
}
function go(ply,branch=[],demo=null){
  s.ply=ply
  s.branch=branch
  s.demo=demo
  s.board=position(s.g,ply,branch)
  render({focusMove:true})
}
function seek(direction){
  const index=(i,end)=>direction==='first'?0:direction==='last'?end:direction==='prev'?Math.max(0,i-1):Math.min(end,i+1)
  if(s.demo||s.branch.length){
    const line=s.demo?.line||s.branch
    go(s.ply,line.slice(0,index(s.branch.length,line.length)),s.demo)
  }else go(index(s.ply,s.g.moves.length))
}
function openDiagram(index){
  const item=s.g.chat[index]
  if(!item?.line)return
  const prefix=item.line.slice(0,item.focus||0)
  if(s.screen==='review')return go(item.ply,prefix,item)
  if(s.g.mode!=='practice')return
  const board=position(s.g,item.ply,prefix)
  const move=new Chess(board.fen()).move(item.line[prefix.length])
  s.preview={item,board,move}
  render()
}
async function ask(text){
  const {g,ply,branch,pending}=s
  const q=text.trim().slice(0,300)
  if(!q||pending.has(g.id)||(!g.result&&g.mode!=='practice'))return
  pending.add(g.id)
  s.tab='chat'
  s.drafts[g.id]=''
  const user=chatItem('self',q,ply)
  g.chat.push(user)
  save()
  render({bottom:true})
  let response
  try{
    const reply=await chatWithMerlin(engine,g,q,ply,branch)
    response=chatItem('coach',reply.text,ply,reply)
  }catch{
    response=chatItem('coach','I couldn’t check that position. Try asking again from the game board.',ply)
  }
  pending.delete(g.id)
  if(!g.chat.includes(user))return
  g.chat.push(response)
  save()
  if(s.g===g&&['match','review'].includes(s.screen))render({bottom:true})
}
const taskList=()=>s.lessonTab==='personal'?practiceQueue(s.db):puzzles
function startTask(task,fromReview=false,queue=[task]){
  if(!task)return
  if(fromReview&&s.screen==='review')s.reviewFlip=s.flip
  s.returnToReview=fromReview
  const index=queue.findIndex(q=>q.id===task.id)
  s.study={task,queue,index,last:index===queue.length-1,hint:false,options:null,feedback:null,assisted:false,testing:false}
  s.board=new Chess(task.fen)
  s.flip=task.side==='b'
  selectScreen('drill')
}
function leaveTask(){
  if(s.returnToReview){
    s.flip=s.reviewFlip
    s.board=position(s.g,s.ply,s.branch)
    s.returnToReview=false
    selectScreen('review')
  }else selectScreen('lessons')
}
async function hint(){
  const study=s.study
  if(study.testing)return
  study.hint=!study.hint
  if(study.hint)study.assisted=true
  render()
  if(study.hint&&!study.options){
    const options=await choices(study.task,engine)
    if(s.study!==study||s.screen!=='drill')return
    study.options=options
    render({bottom:true})
  }
}
async function attempt(lan,dragged=false){
  const study=s.study,{task}=study
  if(study.testing||study.feedback?.correct||study.feedback?.shown)return
  study.testing=true
  const trial=s.board.move(lan)
  ding(trial.captured?'capture':'piece')
  render()
  if(!dragged&&s.db.settings.motion)glide(trial)
  try{
    const [feedback]=await Promise.all([assess(task,lan,engine),new Promise(done=>setTimeout(done,430))])
    if(s.study!==study||s.screen!=='drill')return
    study.feedback=feedback
    earned(recordDrill(s.db,task.id,feedback.correct,study.assisted))
    save()
    if(!feedback.correct)s.board=new Chess(task.fen)
  }catch{
    if(s.study!==study||s.screen!=='drill')return
    s.board=new Chess(task.fen)
    notify('Could not evaluate that move. You can try again or reveal a solution.')
  }finally{
    study.testing=false
    if(s.study===study&&s.screen==='drill')render()
  }
}
function reveal(){
  const t=s.study
  if(t.testing)return
  t.assisted=true
  t.feedback={shown:true,m:s.board.move(t.task.best),text:answerText(t.task)}
  render()
}
function back(){
  if(s.screen==='drill')return leaveTask()
  if(s.screen==='review')return selectScreen(s.back)
  selectScreen('lobby')
}
function takeback(){
  if(s.screen!=='match'||!undo(s.db,s.g,s.board))return
  s.thinking++
  s.ply=s.g.moves.length
  s.preview=null
  s.engineError=false
  save()
  render()
}

async function action(key,value){
  const {db,g}=s,prefs=db.settings
  switch(key){
    case 'lobby':case 'games':case 'lessons':case 'journey':
      if(key==='journey')s.month=new Date()
      return selectScreen(key)
    case 'ratings':case 'levels':case 'settings':case 'credits':case 'coach-help':case 'controls':
      return show(key)
    case 'fishtest':
      s.invite=false
      return show(key)
    case 'decline':
      s.invite=false
      return show('end')
    case 'guide':
      await host.open('fishtest')
      dismiss()
      return
    case 'close':return dismiss()
    case 'back':return back()
    case 'open':return host.open(value)
    case 'fullscreen':return host.fullscreen()
    case 'quit':return host.quit()
    case 'backup':case 'pgn':{
      const ok=await host.export(key,key==='pgn'?getPgn(db,g):JSON.stringify(db,null,2))
      if(ok)notify(key==='pgn'?'Game exported.':'Backup exported.','Check')
      return
    }
    case 'setting':{
      if(typeof prefs[value]!=='boolean')return
      prefs[value]=!prefs[value]
      save()
      const top=modal.scrollTop
      render()
      show('settings')
      modal.querySelector('[data-value="'+value+'"]')?.focus({preventScroll:true})
      modal.scrollTop=top
      return
    }
    case 'world':case 'mode':case 'color':
      if(db.active)return
      prefs[key==='color'?'side':key]=key==='world'?Number(value):value
      save()
      return render()
    case 'wear':
      prefs.appearance=value==='auto'?null:+value
      save()
      return render()
    case 'month':s.month=value==='0'?new Date():new Date(s.month.getFullYear(),s.month.getMonth()+Number(value),1);return render()
    case 'filter':s.filter=value;return render()
    case 'lesson-tab':s.lessonTab=value;return render()
    case 'resume':return resume()
    case 'play':return begin(prefs.world,prefs.mode,prefs.side)
    case 'rematch':return begin(g.world,g.mode,g.color)
    case 'promote':dismiss(true);return playMove(value)
    case 'resign':
      if(!db.active?.moves.length){resign(db,db.active);save();return selectScreen('lobby')}
      return show('resign')
    case 'confirm-resign':
      if(!db.active)return dismiss(true)
      s.g=db.active
      s.board=replay(s.g)
      s.flip=s.g.color==='b'
      s.ply=s.g.moves.length
      s.screen='match'
      resign(db,s.g)
      return finish()
    case 'engine-retry':s.engineError=false;render();return think()
    case 'flip':s.flip=!s.flip;return render()
    case 'undo':return takeback()
    case 'coach':
      if(g.mode!=='practice')return
      s.coachOpen=!s.coachOpen
      s.preview=null
      return render({bottom:true})
    case 'review':return reviewGame(value)
    case 'retry-review':await s.analysis.start(g);return
    case 'seek':return seek(value)
    case 'mainline':return go(s.ply)
    case 'step':return go(+value)
    case 'tab':s.tab=value;return render({focusMove:true,bottom:true})
    case 'explain':go(+value+1);return ask('Explain move '+(Math.floor(+value/2)+1))
    case 'ask':return ask(value)
    case 'diagram':return openDiagram(+value)
    case 'close-preview':s.preview=null;return render()
    case 'older':{
      const before=app.querySelector('.chat-stream')
      const diff=before.scrollHeight-before.scrollTop
      s.messageLimit+=18
      render()
      const after=app.querySelector('.chat-stream')
      after.scrollTop=after.scrollHeight-diff
      return
    }
    case 'drill':{
      const list=taskList()
      return startTask(list.find(q=>q.id===value),false,list)
    }
    case 'challenge':{
      const [id,ply]=value.split(':')
      const origin=db.games.find(game=>game.id===id)
      const report=(origin.review||s.analysis.jobs.get(id)?.partial)?.find(r=>r.ply===+ply)
      if(report)return startTask(exercise(origin,report),true)
      return
    }
    case 'hint':return hint()
    case 'option':return attempt(value)
    case 'reveal':return reveal()
    case 'retry-drill':return startTask(s.study.task,s.returnToReview,s.study.queue)
    case 'next-drill':{
      if(s.returnToReview||s.study.last)return leaveTask()
      const {index,queue}=s.study
      return startTask(queue[index+1],false,queue)
    }
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-action]')
  if(!button||button.disabled)return
  const {action:key,value}=button.dataset
  if(!['promote','option'].includes(key))ding('click')
  action(key,value).catch(err=>{
    console.error(err)
    notify('That action could not be completed. Please try again.','CircleAlert')
  })
})
document.addEventListener('input',e=>{
  if(e.target.id==='question')s.drafts[s.g.id]=e.target.value
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(e.target.id==='send-form')ask(document.getElementById('question').value)
  if(e.target.id==='name-form'){
    s.db.name=document.getElementById('name').value.trim().slice(0,22)||'You'
    save()
    render()
    dismiss(true)
    notify('Name saved.','Check')
  }
})
document.addEventListener('keydown',e=>{
  if(modal.open||e.defaultPrevented||e.target.tagName==='INPUT'||!s.db)return
  if(e.key==='Escape'){
    if(s.preview){s.preview=null;render()}
    else if(s.coachOpen){s.coachOpen=false;render()}
    else if(s.screen==='review'&&(s.demo||s.branch.length))go(s.ply)
    else if(!['welcome','lobby'].includes(s.screen))back()
    return
  }
  if(e.key==='Enter'&&s.screen==='welcome'&&!e.target.closest('button')){
    selectScreen('lobby');return
  }
  if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&['match','drill','review'].includes(s.screen)){
    s.flip=!s.flip
    render()
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&s.screen==='match'){
    e.preventDefault()
    takeback()
  }
  if(s.screen==='review'){
    const dir={ArrowLeft:'prev',ArrowRight:'next',Home:'first',End:'last'}[e.key]
    if(dir){e.preventDefault();seek(dir)}
  }
})
window.addEventListener('focus',()=>{
  if(s.db&&settleDays(s.db)){save();render()}
})
async function boot(){
  const {data,recovered}=await host.load()
  s.db=data||fresh()
  if(!data&&matchMedia('(prefers-reduced-motion: reduce)').matches)s.db.settings.motion=false
  const shifted=settleDays(s.db)
  if(!data||shifted)save()
  render()
  if(recovered)notify('Your last good save was recovered from the backup.','ShieldCheck')
}
boot().catch(error=>{
  console.error(error)
  app.innerHTML='<div class="loading"><h1>Could not start the game</h1><p>Keep the whole folder together and re-extract the game from its ZIP.</p></div>'
})
