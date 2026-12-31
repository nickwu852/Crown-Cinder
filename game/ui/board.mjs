import {names,side,opposite} from '../domain/chess.mjs'
import {captured,material} from '../domain/play.mjs'
import {piece} from './pieces.mjs'
import {esc,range} from './kit.mjs'

const files='abcdefgh'
const place=(index,black)=>{
  const n=black?63-index:index
  return files[n%8]+(8-Math.floor(n/8))
}
export function midpoint(square,black){
  const x=files.indexOf(square[0])+.5,y=8.5-Number(square[1])
  return black?[8-x,8-y]:[x,y]
}
function arrowSVG(move,black,small=false,tone=null){
  if(!move)return ''
  const [x,y]=midpoint(move.from,black), [tx,ty]=midpoint(move.to,black)
  const d=Math.hypot(ty-y,tx-x)
  if(!d)return ''
  const angle=Math.atan2(ty-y,tx-x)*180/Math.PI
  const r=small?.119:.086
  return `<svg viewBox="0 0 8 8" class="arrow ${tone?'link-arrow '+tone:''}" aria-hidden="true"><g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M.24 ${-r} H${d-.42} V-.25 L${d+.04} 0 L${d-.42} .25 V${r} H.24 Q.12 0 .24 ${-r} Z"/>
  </g></svg>`
}
export function boardMarkup(board,{flip=false,coords=true,arrow=null,last=null,marks=null,focus=null,mini=false,readOnly=false}={}){
  const cells=range(64).map(i=>{
    const square=place(i,flip), p=board.get(square), row=Math.floor(i/8), col=i%8
    const tag=mini?'span':'button'
    const recent=arrow||last
    const from=recent?.from===square,to=recent?.to===square
    const check=p?.type==='k'&&board.isCheck()&&board.turn()===p.color
    const classes=['square',(row+col)%2?'dark':'light',from?'from':'',to?'to':'',check?'check':'',focus===square?'spot':'',marks?.some(m=>m.to===square)?'linked':''].join(' ')
    const contents=mini?'':`type="button" data-square="${square}" aria-label="${square}${p?' '+side(p.color)+' '+names[p.type]:''}${check?', in check':''}" tabindex="${i===52?'0':'-1'}"`
    return `<${tag} class="${classes}" ${contents}>
      ${coords&&col===0?'<b class="file-rank">'+square[1]+'</b>':''}${coords&&row===7?'<b class="file-name">'+square[0]+'</b>':''}
      ${p?piece(p):''}
    </${tag}>`
  }).join('')
  return `<div class="${mini?'mini-board':'board-frame'}"><div class="chessboard ${readOnly?'readonly':''}" ${mini?'aria-hidden="true"':'id="board" role="group" aria-label="Chessboard, '+side(board.turn())+' to move"'}>
    ${cells}${arrowSVG(arrow,flip,mini)}${marks?.map(link=>arrowSVG(link,flip,false,link.tone)).join('')||''}
  </div>${mini?'':'<i></i><i></i><i></i><i></i>'}</div>`
}

export function tray(board,history,color) {
  const list=captured(history,color), ahead=material(board,color)
  const groups=[...new Set(list)].map(type=>{
    const count=list.filter(x=>x===type).length
    const title=side(opposite(color))+' '+names[type]+(count===1?'':' × '+count)
    return `<span class="capture" aria-label="${title}" title="${title}">${piece({type,color:opposite(color)})}${count===1?'':'<b>×'+count+'</b>'}</span>`
  })
  return `<span class="captures ${color==='w'?'pale':'deep'}">${groups.join('')}</span>${ahead>0?'<b class="lead">+'+ahead+'</b>':''}`
}
export const promoChoices = (moves)=>moves.slice().sort((a,b)=>'qrbn'.indexOf(a.promotion)-'qrbn'.indexOf(b.promotion))
  .map(m=>`<button class="promote" type="button" data-action="promote" data-value="${esc(m.lan)}">${piece({type:m.promotion,color:m.color})}${names[m.promotion]}</button>`).join('')

const at=sq=>document.querySelector('#board [data-square="'+sq+'"]')
const overlay=()=>document.getElementById('motion')
function animate(from,to,p,ms=160,ghostClass=''){
  const moving=document.createElement('div')
  moving.className='moving '+ghostClass
  moving.style.width=from.width+'px'
  moving.innerHTML=piece(p)
  overlay().appendChild(moving)
  if(to){
    const stop=at(to)
    const endpoint=stop?.getBoundingClientRect()
    if(!endpoint){ moving.remove();return }
    stop.classList.add('arriving')
    moving.animate([
      {transform:`translate(${from.left}px,${from.top}px)`},
      {transform:`translate(${endpoint.left}px,${endpoint.top}px)`}
    ],{duration:ms,easing:'cubic-bezier(.18,.6,.36,1)',fill:'both'}).finished.finally(()=>{
      moving.remove()
      stop.classList.remove('arriving')
    })
  }
  return moving
}
export function glide(move) {
  const square=at(move.from)
  if(!square)return
  animate(square.getBoundingClientRect(),move.to,{type:move.piece,color:move.color})
  if(move.piece==='k'&&Math.abs(files.indexOf(move.to[0])-files.indexOf(move.from[0]))===2){
    const short=move.to[0]==='g',rank=move.to[1]
    animate(at((short?'h':'a')+rank).getBoundingClientRect(),(short?'f':'d')+rank,{type:'r',color:move.color})
  }
}

// Clicking, dragging and keyboard input all go through the same list of
// legal chess.js moves. Promotion is resolved before the board is mutated.
export function boardInput({state,play,promote,invalid}){
  let selected=null,drag=null,suppress=false
  const highlight=src=>{
    document.querySelectorAll('#board .square').forEach(s=>s.classList.remove('selected','target','take'))
    selected=src
    if(!selected)return
    at(src)?.classList.add('selected')
    const {board,targets}=state()
    if(targets)for(const move of board.moves({square:src,verbose:true}))
      at(move.to)?.classList.add(move.captured?'take':'target')
  }
  const action=(src,dest,dragged=false)=>{
    const {board,enabled}=state()
    if(!enabled||!board)return
    const options=src?board.moves({square:src,verbose:true}).filter(m=>m.to===dest):[]
    if(options.length){
      highlight(null)
      if(options.length>1)promote(options)
      else play(options[0].lan,dragged)
    }else if(!dragged&&src===dest)highlight(null)
    else if(board.get(dest)?.color===board.turn())highlight(dest)
    else {
      if(src)invalid(dest)
      highlight(null)
    }
  }
  function release(){
    if(!drag)return
    drag.el.classList.remove('dragging')
    drag.ghost?.remove()
    drag=null
  }
  function reset(){release();highlight(null)}
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return
    const el=e.target.closest('[data-square]')
    if(!el)return
    suppress=false
    const {board,enabled}=state(),src=el.dataset.square
    const p=board?.get(src)
    if(!enabled||!p||p.color!==board.turn())return
    drag={el,p,src,x:e.clientX,y:e.clientY,id:e.pointerId,rect:el.getBoundingClientRect()}
  })
  document.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){
      drag.ghost=animate(drag.rect,null,drag.p,0,'ghost')
      drag.el.classList.add('dragging')
      highlight(drag.src)
    }
    if(drag.ghost){
      const half=drag.rect.width/2
      drag.ghost.style.transform=`translate(${e.clientX-half}px,${e.clientY-half}px)`
    }
  })
  document.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return
    if(drag.ghost){
      const src=drag.src
      const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')?.dataset.square
      release()
      suppress=true
      if(dest&&src!==dest)action(src,dest,true)
      else highlight(null)
      return
    }
    release()
  })
  document.addEventListener('pointercancel',reset)
  window.addEventListener('blur',reset)
  document.addEventListener('click',e=>{
    const dest=e.target.closest('[data-square]')?.dataset.square
    if(dest&&(!suppress||e.detail===0))action(selected,dest)
    suppress=false
  })
  document.addEventListener('keydown',e=>{
    if(!e.target.dataset.square)return
    if(e.key==='Escape'&&selected){
      reset();e.preventDefault();return
    }
    const steps={ArrowDown:8,ArrowUp:-8,ArrowRight:1,ArrowLeft:-1}
    const step=steps[e.key]
    if(!step)return
    e.preventDefault()
    const buttons=Array.from(document.querySelectorAll('#board .square'))
    const i=buttons.indexOf(e.target),next=i+step
    if(!buttons[next]||(Math.abs(step)===1&&Math.floor(next/8)!==Math.floor(i/8)))return
    buttons[i].tabIndex=-1
    buttons[next].tabIndex=0
    buttons[next].focus({preventScroll:true})
  })
  return {reset}
}
