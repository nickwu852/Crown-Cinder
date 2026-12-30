import {icon,esc} from './kit.mjs'

// The manual popover is above the result dialog and never takes focus.
// One badge at a time leaves both characters and the game controls clear.
export function awardQueue(box){
  const waiting=[]
  let current=null,timer
  function next(){
    if(current||!waiting.length||document.hidden)return
    current=waiting.shift()
    box.innerHTML=`<div class="achievement">
      <span class="seal">${icon(current.icon,23)}</span>
      <div><small>Achievement unlocked</small><b>${esc(current.name)}</b></div>
    </div>`
    box.showPopover()
    timer=setTimeout(()=>{
      box.firstElementChild?.classList.add('leaving')
      timer=setTimeout(()=>{
        box.hidePopover()
        box.replaceChildren()
        current=null
        next()
      },330)
    },2900)
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return next()
    if(current){
      clearTimeout(timer)
      waiting.unshift(current)
      current=null
      box.hidePopover()
    }
  })
  return awards=>{
    for(const badge of awards||[]){
      if(badge.id!==current?.id&&!waiting.some(x=>x.id===badge.id))waiting.push(badge)
    }
    next()
  }
}
