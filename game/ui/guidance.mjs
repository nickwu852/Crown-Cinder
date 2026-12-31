import {notePractice,recordPractice,compareMoves,guidedHints,guidedReply,lessonRoot,lessonSaves,loadLesson,saveLesson} from '../domain/guided.mjs'
import {takeaway} from '../domain/insights.mjs'
import {glide} from './board.mjs'

const codes=state=>state.moves.map(m=>m.lan)
const from=(state,trail)=>lessonRoot(state.game,state.ply,trail)

// A hand-played review line can begin on either side’s turn. Keep the
// closest preceding owner decision as its undo boundary, including when
// the original game ended in resignation before this position.
export function variationRoot(s){
  if(s.screen!=='review'||!s.branch.length||s.board.isGameOver())return null
  const {g,ply}=s
  const own=g.moves[ply]?.color===g.color
  const index=own?ply:g.moves.slice(0,ply).findLastIndex(m=>m.color===g.color)
  if(index<0)return null
  const trail=s.board.history({verbose:true}).slice(index).map(x=>x.lan)
  return {index,trail}
}
export function canPlay(s){
  const m=s.mentor
  return !!m&&m.mode==='play'&&!m.reflection&&!m.confirm&&!m.busy&&!m.error&&!m.live.result&&
    m.live.board===s.board&&s.board.turn()===m.game.color
}

export function guidance(s,{engine,render,save,selectScreen,notify,ding}){
  // An abandoned search may finish after a takeback, retry or another game.
  // Only its own turn can consume the result.
  const current=(m,token)=>s.screen==='mentor'&&s.mentor===m&&m.token===token
  const persist=m=>{
    m.saved=saveLesson(s.db,m.live,m.note,m.next,m.lesson,m.practice,m.assisted)
    save()
  }
  const reset=(m,keepDetails=false)=>{
    m.token++
    m.error=m.busy=m.confirm=m.guess=m.hints=m.option=m.hintError=null
    m.hint=m.reflection=false
    if(!keepDetails)m.expanded=false
  }
  function showFrame(m,state,motion=false){
    m.frame=state
    s.board=state.board
    render({reset:true})
    const move=state.moves.at(-1)
    if(motion&&move){
      ding(state.board.isCheck()?'check':move.captured?'capture':'piece')
      if(s.db.settings.motion&&m.mode==='play'&&state===m.live)glide(move)
    }
  }
  function compareFrame(m,index,motion=false){
    const {start}=m.comp
    const moves=m.comp[m.route].moves
    m.index=Math.max(0,Math.min(index,moves.length))
    const next=moves.slice(0,m.index).map(x=>x.lan)
    showFrame(m,from(start,[...codes(start),...next]),motion)
  }
  async function examine(m,start,attempt,idea,route='played'){
    reset(m)
    m.mode='compare'
    m.comp=null
    m.busy='Looking at both continuations…'
    showFrame(m,start)
    const token=m.token
    try{
      const result=await compareMoves(engine,start,attempt,idea)
      if(!current(m,token))return
      m.comp=result
      m.busy=null
      m.route=result[route]?route:'played'
      compareFrame(m,1,true)
    }catch{
      if(!current(m,token))return
      m.busy=null
      m.error=()=>examine(m,start,attempt,idea,route)
      render()
    }
  }
  async function reply(m,showMove=false){
    const state=m.live,token=m.token
    m.busy='I’m checking your move…'
    m.error=null
    showFrame(m,state,showMove)
    try{
      const [note]=await Promise.all([guidedReply(engine,state,m.next),
        new Promise(resolve=>setTimeout(resolve,540))])
      if(!current(m,token))return
      const updated=from(state,[...codes(state),note.lan])
      m.note=note
      m.practice=notePractice(m.practice,note)
      m.live=updated
      m.next=m.busy=null
      persist(m)
      showFrame(m,m.live,true)
    }catch{
      if(!current(m,token))return
      m.busy=null
      m.error=()=>reply(m)
      render()
    }
  }
  function play(m,state,{next=null,note=null,resume=false,motion=false,attempt=false,assisted=false}={}){
    if(attempt)m.practice=recordPractice(state,m.practice,m.assisted)
    else if(!resume){
      const common=m.live?.moves.findIndex((move,i)=>move.lan!==state.moves[i]?.lan)??0
      const keep=common<0?(m.live?.moves.length||0):common
      m.practice=m.practice.filter(x=>x.index<keep&&x.status!=='pending')
    }
    m.assisted=assisted
    reset(m)
    if(!resume&&m.mode==='compare'&&m.comp&&!m.comp.start.moves.length)
      m.lesson=takeaway(m.comp)
    m.mode='play'
    m.live=state
    m.next=next
    m.note=note
    if(!resume)persist(m)
    if(!state.result&&state.board.turn()!==m.game.color)return reply(m,motion)
    showFrame(m,state,motion)
  }
  function restore(m){
    try{
      const loaded=loadLesson(s.db,m.saved)
      m.lesson=loaded.lesson
      m.practice=loaded.practice
      return play(m,loaded.state,{...loaded,resume:true})
    }catch{
      notify('That guided line could not be loaded. Your original game is safe.','CircleAlert')
      m.saved=null
      if(!m.frame)leave()
      else render()
    }
  }
  function replace(m,state,opts={}){
    const trail=codes(state)
    const saved=m.saved?.trail
    if(saved?.length&&saved.some((x,i)=>x!==trail[i])){
      m.confirm=()=>play(m,state,opts)
      return render()
    }
    return play(m,state,opts)
  }
  function enter(game,ply,kind='compare',feedback=null){
    if(!['review','games','drill'].includes(s.screen))return
    const root=lessonRoot(game,ply)
    const {screen,g,board,flip}=s
    const m=s.mentor={game,ply,practice:[],origin:{screen,g,board,flip},token:0,frame:null,
      saved:lessonSaves(s.db,game).find(x=>x.ply===ply)}
    s.g=game
    s.board=root.board
    s.flip=game.color==='b'
    selectScreen('mentor')
    if(kind==='resume'&&m.saved)return restore(m)
    if(kind==='variation')return replace(m,from(root,feedback.trail))
    if(kind==='retry'){
      m.lesson=m.saved?.lesson||''
      return replace(m,root)
    }
    const report=(game.review||s.analysis.jobs.get(game.id)?.partial)?.find(x=>x.ply===ply)
    const original=game.moves[ply].lan
    const idea=report?.bestLine[0]
    if(kind==='solution'){
      m.lesson=feedback.text
      return replace(m,from(root,[feedback.m.lan]),{motion:true})
    }
    return examine(m,root,kind==='attempt'?feedback.m.lan:original,idea,kind==='idea'?'alternative':'played')
  }
  function leave(){
    const m=s.mentor
    if(!m)return
    const {screen,...origin}=m.origin
    Object.assign(s,origin)
    s.mentor=null
    selectScreen(screen)
  }
  function move(lan,dragged=false){
    if(!canPlay(s))return
    const m=s.mentor
    return play(m,from(m.live,[...codes(m.live),lan]),{motion:!dragged,attempt:true})
  }
  async function hints(m){
    if(!canPlay(s))return
    m.hint=!m.hint
    m.expanded=false
    if(m.hint&&!m.assisted){m.assisted=true;persist(m)}
    m.option=m.hintError=null
    if(m.hints||!m.hint)return render()
    const token=++m.token
    render()
    try{
      const options=await guidedHints(engine,m.live)
      if(!current(m,token))return
      m.hints=options
    }catch{
      if(!current(m,token))return
      m.hintError=true
    }
    if(m.hint)render()
  }
  function seek(dir){
    const m=s.mentor
    if(!m||m.confirm||m.busy||m.error||m.reflection)return
    const demo=m.mode==='compare'
    const end=demo?m.comp[m.route].moves.length:m.live.moves.length
    const i=demo?m.index:m.frame.moves.length
    const dest=dir==='first'?0:dir==='last'?end:dir==='prev'?Math.max(0,i-1):Math.min(end,i+1)
    if(i===dest)return
    reset(m,demo||dest<end)
    if(demo)return compareFrame(m,dest,dest===i+1)
    showFrame(m,dest===end?m.live:from(m.live,codes(m.live).slice(0,dest)),dest===i+1)
  }
  function action(key,value){
    const m=s.mentor
    if(!m||s.screen!=='mentor')return
    if(key==='details'&&!m.busy&&!m.error&&!m.confirm){
      m.expanded=!m.expanded
      return render()
    }
    if(key==='confirm')return m.confirm?.()
    if(key==='cancel'){
      m.confirm=null
      if(!m.mode)return leave()
      return render()
    }
    if(m.confirm)return
    if(key==='retry')return m.error?.()
    if(key==='resume'&&m.saved)return restore(m)
    if(key==='undo'&&m.mode==='play'&&m.live.moves.length){
      const last=m.live.moves.findLastIndex(x=>x.color===m.game.color)
      if(last>=0)return play(m,from(m.live,codes(m.live).slice(0,last)))
    }
    if(m.busy||m.error)return
    if(key==='seek')return seek(value)
    if(key==='try'){
      const start=m.mode==='compare'?m.comp.start:lessonRoot(m.game,m.ply)
      return replace(m,start)
    }
    if(m.mode==='compare'){
      if(key==='retest'&&m.comp.retest&&m.route==='alternative'&&m.index===1)
        return replace(m,m.frame,{next:m.comp.retest.lan})
      if(key==='outcome'){
        const [route,index]=value.split(':')
        if(!['played','alternative'].includes(route)||!m.comp[route]?.moves[+index-1])return
        reset(m,true)
        m.route=route
        return compareFrame(m,+index)
      }
      if(key==='jump'&&Number.isInteger(+value)){
        reset(m,true)
        return compareFrame(m,+value)
      }
      if(key==='route'&&['played','alternative'].includes(value)&&m.comp[value]){
        reset(m,true)
        m.route=value
        return compareFrame(m,1,true)
      }
      if(key==='quiz'){
        m.guess='ask'
        return render()
      }
      if(key==='guess'){
        m.guess=value
        return compareFrame(m,m.index+1,true)
      }
      if(key==='start'&&!m.frame.result){
        const next=m.frame.board.turn()!==m.game.color?m.comp[m.route].moves[m.index]?.lan:null
        return replace(m,m.frame,{next})
      }
    }
    if(m.mode==='play'){
      if(key==='recap'&&(m.reflection||m.live.result)&&Number.isInteger(+value)&&+value>0&&+value<m.live.moves.length){
        reset(m)
        return showFrame(m,from(m.live,codes(m.live).slice(0,+value)))
      }
      if(key==='revisit'&&m.live.result&&m.practice.some(x=>x.index===+value&&x.status==='revisit')){
        const start=from(m.live,codes(m.live).slice(0,+value))
        return examine(m,start,m.live.moves[+value].lan)
      }
      if(key==='lesson'){
        m.expanded=false
        m.reflection=!m.reflection
        if(m.reflection&&!m.assisted){m.assisted=true;persist(m)}
        if(m.reflection)return showFrame(m,lessonRoot(m.game,m.ply))
        return showFrame(m,m.live)
      }
      if(key==='hint')return hints(m)
      if(key==='option'&&canPlay(s)){
        m.option=m.hints?.find(x=>x.lan===value)
        return render()
      }
      if(key==='commit'&&m.hint&&m.option)return move(m.option.lan)
      if(key==='here'&&m.frame.board.turn()===m.game.color&&!m.frame.result)return replace(m,m.frame)
      if(key==='compare'){
        const i=m.frame.moves.findLastIndex(x=>x.color===m.game.color)
        const start=from(m.live,codes(m.live).slice(0,Math.max(0,i)))
        const attempt=i<0?m.game.moves[m.ply].lan:m.live.moves[i].lan
        const idea=m.frame===m.live&&i>=0?m.note?.idea:null
        return examine(m,start,attempt,idea)
      }
    }
  }
  return {enter,leave,move,seek,action}
}
