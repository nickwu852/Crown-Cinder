import {Chess} from 'chess.js'
import {midpoint} from './board.mjs'
import {btn,esc,icon,label,tool} from './kit.mjs'
import {piece} from './pieces.mjs'
import {side,names} from '../domain/chess.mjs'
import {teachingSequence} from '../domain/sequence.mjs'

const pauseLabel='Pause explanation'
const replayLabel='Replay explanation'
const skipLabel='Skip to the last caption'
const againLabel='Resume explanation'

// The caption occupies a fixed place under the board. Hidden words retain
// their width so the line never shifts as Merlin speaks.
export function captionBar(text='',active=false,next=''){
  if(!active)return `<div class="cue-bar resting">${icon('Sparkles',18)}<p>${esc(text)}</p>${next}</div>`
  return `<div class="cue-bar">
    <div class="cue-body">
      <div class="cue-text" aria-hidden="true"></div>
      <span class="spoken" aria-live="polite" aria-atomic="true"></span>
    </div>
    <div class="cue-tools">
      ${tool('cue-toggle','Pause',pauseLabel)}
      <div class="cue-pages" role="group" aria-label="Explanation captions"></div>
      ${tool('cue-skip','SkipForward',skipLabel)}
      ${btn('cue-next','Next caption '+icon('ChevronRight',16),'outline','','hidden')}
      ${next}
    </div>
  </div>`
}
const valid=/^[a-h][1-8]$/
const tones=['threat','plan','control','gold','line']
const wrap=(sq,root)=>root.querySelector('[data-square="'+sq+'"]')
// Shared with preset lessons after a move. Live decisions have no overlays.
export function showCourseMarks(board,marks,flip,motion){
  const {paths}=drawMarks(board,{marks,squares:[]},flip)
  if(!motion){trace(paths,1);return}
  const start=performance.now()
  function frame(now){
    if(!board.isConnected)return
    const t=clamp((now-start-170)/550)
    trace(paths,t)
    if(t<1)requestAnimationFrame(frame)
  }
  frame(start)
}
function connector(mark,flip){
  const {from,to,tone}=mark
  if(!valid.test(from)||!valid.test(to)||from===to||!tones.includes(tone))return ''
  const [x,y]=midpoint(from,flip),[ex,ey]=midpoint(to,flip)
  const length=Math.hypot(ex-x,ey-y)
  const angle=Math.atan2(ey-y,ex-x)*180/Math.PI
  const gap=length<1.1 ? .265 : .34
  const head=tone==='line'?0:Math.min(.26,(length-gap*2)*.55)
  const body=length-gap*2-head
  return `<g class="cue-link tone-${tone}" data-from="${from}" data-to="${to}"
    transform="translate(${x},${y}) rotate(${angle}) translate(${gap} 0)">
    <g class="shaft" data-length="${body}">
      <path class="edge" d="M0 0 H${body}"/><path d="M0 0 H${body}"/>
    </g>
    <path class="point" d="M-.025 -.162 L${head} 0 L-.025 .162 L.013 0 Z"/>
  </g>`
}
function drawMarks(board,cue,flip){
  const boxes=new Map()
  const above=new Set()
  // Keep the coordinate badges out of the path of diagonal arrows on
  // either board orientation.
  function avoid(sq,other){
    const [x,y]=midpoint(sq,flip),[a,b]=midpoint(other,flip)
    if(a<x&&b>y)above.add(sq)
  }
  for(const {from,to,tone} of cue.marks){
    avoid(from,to)
    avoid(to,from)
    if(!boxes.has(from))boxes.set(from,tone)
    boxes.set(to,tone==='line'?'gold':tone)
  }
  for(const {sq,tone} of cue.squares)boxes.set(sq,tone)
  board.querySelectorAll('.cue-box,.cue-ink').forEach(el=>el.remove())
  board.classList.toggle('marked',!!boxes.size)
  for(const [sq,tone] of boxes){
    if(!valid.test(sq)||!tones.includes(tone))continue
    wrap(sq,board)?.insertAdjacentHTML('beforeend',`<span aria-hidden="true" class="cue-box tone-${tone}${above.has(sq)?' above':''}"><i>${sq}</i></span>`)
  }
  board.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 8 8" aria-hidden="true" class="cue-ink">
    ${cue.marks.map(mark=>connector(mark,flip)).join('')}
  </svg>`)
  const paths=[...board.querySelectorAll('.cue-link')].map(el=>({
    shaft:el.querySelector('.shaft'),point:el.querySelector('.point'),
    length:+el.querySelector('.shaft').dataset.length
  }))
  return {paths,boxes}
}
function trace(links,t){
  for(const {shaft,point,length} of links){
    const step=1-Math.pow(1-t,2)
    shaft.setAttribute('transform','scale('+step+' 1)')
    point.setAttribute('transform','translate('+(step*length)+' 0) scale('+Math.min(1,step*4)+')')
  }
}

const setTool=(el,name,title)=>{
  el.innerHTML=icon(name,18)
  el.title=title
  el.setAttribute('aria-label',title)
}

// This projection exists only on the read-only example and replay boards.
// The live Chess object, history, saved position and legal input never change.
function positions(board,m,flip){
  const before=new Chess(m.before),after=new Chess(m.after)
  const room=board.closest('.guided')
  const title=room.querySelector('.review-title')
  const status=title.querySelector('strong')
  const original=status.innerHTML
  const caption=title.querySelector('b')
  const label=caption.textContent
  const takeOver=room.querySelector('.guided-actions [data-action=guide-start]')
  const originalAction=takeOver?.innerHTML
  const altered=[...board.querySelectorAll('.square')].filter(el=>{
    const sq=el.dataset.square,a=before.get(sq),b=after.get(sq)
    return a?.color!==b?.color||a?.type!==b?.type
  })
  let isBefore=false
  function set(early){
    if(early===isBefore)return
    isBefore=early
    const position=early?before:after
    const check=position.isCheck()&&position.findPiece({color:position.turn(),type:'k'})[0]
    for(const el of altered){
      const p=position.get(el.dataset.square)
      el.querySelector('.piece')?.remove()
      if(p)el.insertAdjacentHTML('beforeend',piece(p))
      const name=p?' '+side(p.color)+' '+names[p.type]:''
      el.setAttribute('aria-label',el.dataset.square+name)
    }
    for(const el of board.querySelectorAll('.square'))el.classList.toggle('check',el.dataset.square===check)
    board.setAttribute('aria-label','Chessboard, '+side(position.turn())+' to move')
    room.dataset.position=early?'before':'after'
    caption.textContent=early?'Before the move':label
    if(takeOver)takeOver.innerHTML=early?icon('Swords',17)+' Play after this move':originalAction
    status.innerHTML=early?side(m.color)+' to move':original
  }
  function travel(){
    const pieces=[]
    const add=(from,to)=>{
      const origin=midpoint(from,flip),dest=midpoint(to,flip)
      const el=wrap(to,board)?.querySelector('.piece')
      if(!el)return
      const square=el.parentElement
      square.classList.add('travelling')
      pieces.push({el,square,dx:origin[0]-dest[0],dy:origin[1]-dest[1]})
    }
    add(m.from,m.to)
    if(m.isKingsideCastle())add('h'+m.to[1],'f'+m.to[1])
    if(m.isQueensideCastle())add('a'+m.to[1],'d'+m.to[1])
    return t=>{
      const unit=board.clientWidth/8*Math.pow(1-t,2)
      for(const {el,square,dx,dy} of pieces){
        el.style.translate=t===1?'':dx*unit+'px '+dy*unit+'px'
        if(t===1)square.classList.remove('travelling')
      }
    }
  }
  return {set,travel}
}
const clamp=x=>Math.max(0,Math.min(x,1))

export function createNarration(){
  let current=null
  // A redraw of this position (flip, settings or Details) keeps the
  // current thought. A new move always starts its own explanation.
  const bookmark=new WeakMap()
  const clear=()=>{
    current?.stop()
    current=null
  }
  function attach(s){
    clear()
    const room=document.querySelector('.guided')
    const board=room?.querySelector('#board.readonly')
    const bar=room?.querySelector('.cue-bar:not(.resting)')
    if(!bar||!board)return
    const {frame,mode,index,comp,route,game}=s.mentor
    const move=frame.moves.at(-1)
    const next=mode==='compare'&&index===1&&route==='played'&&comp.alternative?comp.played.moves[1]:null
    const pages=teachingSequence(move,game.color,s.mentor.narration,next)
    if(!pages.length)return
    const reduced=!s.db.settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches
    const manual=reduced||s.db.settings.autoExplain===false
    const flip=s.flip
    const geometry=positions(board,move,flip)
    const toggle=bar.querySelector('[data-action=cue-toggle]')
    const skip=bar.querySelector('[data-action=cue-skip]')
    const advance=bar.querySelector('[data-action=cue-next]')
    const nextMove=bar.querySelector('[data-action^=guide-]')
    const reading=bar.querySelector('.cue-text')
    const spoken=bar.querySelector('.spoken')
    const dots=bar.querySelector('.cue-pages')
    dots.innerHTML=pages.length<2?'':pages.map((p,i)=>btn('cue-page','<i></i>','cue-page',i,
      label('Caption '+(i+1)+' of '+pages.length))).join('')
    let page=0,raf=0,words=[],paths=[],fly=null
    let elapsed=0,past=0,writing=0,duration=0,wait=0,shown=0
    let state=''
    function setState(value){
      state=value
      bookmark.set(frame,{page,state})
      room.dataset.speaking=value
      if(value==='running')setTool(toggle,'Pause',pauseLabel)
      else if(value==='paused')setTool(toggle,'Play',againLabel)
      else if(value==='manual')setTool(toggle,'ChevronLeft','Previous caption')
      else setTool(toggle,'RotateCcw',replayLabel)
      const more=page<pages.length-1
      toggle.disabled=value==='manual'&&page===0
      skip.disabled=!more&&value==='done'
      advance.hidden=!more
      if(nextMove)nextMove.hidden=!advance.hidden
      if(advance.hidden&&document.activeElement===advance)toggle.focus({preventScroll:true})
    }
    function paint(){
      const count=Math.min(words.length,1+Math.floor(elapsed/writing*words.length))
      while(shown<count)words[shown++].classList.add('read')
      if(fly){
        const t=clamp(elapsed/340)
        fly(t)
        if(t===1)fly=null
      }
      trace(paths,clamp((elapsed-wait)/680))
    }
    function tick(now){
      if(state!=='running')return
      if(document.hidden||document.querySelector('dialog[open]')){
        pause()
        return
      }
      elapsed+=past?Math.min(110,now-past):0
      past=now
      paint()
      if(elapsed>=duration){
        if(page<pages.length-1)show(page+1,true)
        else setState('done')
        return
      }
      raf=requestAnimationFrame(tick)
    }
    function pause(){
      cancelAnimationFrame(raf)
      past=0
      if(state==='running'){
        // Leave the student with an intact sentence and a fully drawn cue.
        elapsed=Math.max(elapsed,writing,wait+680)
        paint()
        setState('paused')
      }
    }
    function show(index,run){
      cancelAnimationFrame(raf)
      if(fly){fly(1);fly=null}
      page=index
      const cue=pages[page]
      const early=!!cue.before
      const crossing=page===0||pages[page-1].before
      geometry.set(early)
      room.dataset.position=early?'before':'after'
      bar.dataset.page=String(index)
      bar.dataset.total=String(pages.length)
      Array.from(dots.children).forEach((el,i)=>el.setAttribute('aria-current',String(i===page)))
      spoken.textContent=cue.text
      const marks=drawMarks(board,cue,flip)
      paths=marks.paths
      const highlight=sq=>`<em class="tone-${marks.boxes.get(sq)||'gold'}">${sq}</em>`
      reading.innerHTML=cue.text.split(/\s+/).map(word=>`<span>${esc(word).replace(/\b[a-h][1-8]\b/g,highlight)}</span>`).join(' ')
      reading.classList.toggle('long',cue.text.length>68)
      words=Array.from(reading.children)
      if(run&&crossing&&!early&&!reduced)fly=geometry.travel()
      wait=fly?330:140
      shown=past=0
      writing=Math.max(480,words.length*162)
      duration=Math.max(2650,words.length*318+780)
      elapsed=run?0:duration
      paint()
      setState(run?'running':page===pages.length-1?'done':'manual')
      if(run)raf=requestAnimationFrame(tick)
    }
    function action(key,value){
      if(key==='cue-space')key=state==='manual'?'cue-next':'cue-toggle'
      if(key==='cue-skip')return show(pages.length-1,false)
      if(key==='cue-next'&&page+1<pages.length)return show(page+1,false)
      if(key==='cue-page'&&pages[+value])return show(+value,false)
      if(key!=='cue-toggle')return
      if(state==='running')return pause()
      if(state==='paused'){
        setState('running')
        past=0
        raf=requestAnimationFrame(tick)
      }else if(state==='manual')show(Math.max(page-1,0),false)
      else show(0,!manual)
    }
    current={pause,action,stop:()=>cancelAnimationFrame(raf)}
    const saved=bookmark.get(frame)
    if(saved&&pages[saved.page]){
      show(saved.page,false)
      if(!manual&&['running','paused'].includes(saved.state)){
        elapsed=duration*.55
        setState('paused')
      }
    }else show(0,!manual&&!document.querySelector('dialog[open]'))
  }
  return {attach,clear,action:(key,value)=>current?.action(key,value),pause:()=>current?.pause()}
}
