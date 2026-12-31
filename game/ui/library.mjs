import {conversation,journalTitle} from '../domain/dialogue.mjs'
import {moveNumber,side} from '../domain/chess.mjs'
import {shortMove} from '../domain/study.mjs'
import {btn,icon,esc,tool,label,pressed,portrait} from './kit.mjs'
import {piece} from './pieces.mjs'
import {analysisStatus,moments,moveList} from './chat.mjs'

const chapters=[['talk','Sparkles','Dialogue'],['moments','Target','Lessons'],['moves','ListOrdered','Moves'],['journal','BookOpen','Journal']]
function journal(s){
  const {g}=s
  const notes=[]
  for(let i=g.chat.length-1;i>=0;i--){
    const item=g.chat[i]
    if(item.by==='self')continue
    const topic=journalTitle(g,i)
    notes.push(btn('note',`<span>${icon(item.by==='review'?'Sparkles':'BookOpenText',20)}</span>
      <span><b>${esc(topic)}</b><small>${esc(item.text)}</small></span>${icon('ChevronRight',17)}`,'journal-entry',i))
  }
  return `<div class="notes" data-scroll="journal">${notes.join('')||'<p>Your first entry will appear when Merlin finishes his review.</p>'}</div>`
}
function dialogue(s){
  const {item,text,choices,move,pending}=conversation(s)
  const showing=!!move&&s.demo===item&&s.branch.length===(item.focus||0)
  const title=showing?'Play move':'Show arrow'
  const action=move&&!pending?btn('show-move',
    `${piece({type:move.piece,color:move.color})}<span>${esc(shortMove(move).split(' · ')[0])}</span>
     <small>${moveNumber(item.ply+(item.focus||0))} ${esc(move.san)}</small>
     <span class="trace-label">${title} ${icon(showing?'Play':'ArrowRight',14)}</span>`,'trace-move',showing?'play':'arrow',
     label(title+' · '+side(move.color)+' · '+shortMove(move))):''
  return `<div class="conversation">
    <div class="speech ${s.tale.menu==='main'&&s.g.review?'takeaway':''}" aria-busy="${pending}">
      <p aria-live="polite" class="${pending?'thinking':''}">${esc(text.replace(/\s+/g,' '))}</p>
    </div>
    ${action||`<div class="reply-caption">${portrait(s.g.hero)}<span>Your reply</span><i></i><b>✦</b></div>`}
    <div class="replies" role="group" aria-label="Choose your reply">
      ${choices.map((q,i)=>btn('reply',`<kbd>${i+1}</kbd><span>${esc(q.label)}</span>${icon('ChevronRight',17)}`,
        q.id==='guided'?'reply guide-link':'reply',q.id,'aria-keyshortcuts="'+(i+1)+'"'+(pending||q.disabled?' disabled':''))).join('')}
    </div>
  </div>`
}
// Keep every reply on screen, including long explanations in the
// minimum window. Measure in the actual font, so resizing or OS scaling
// doesn't cut a line in half. Prefer a sentence break when one fits.
let observer
const ink=text=>esc(text).replace(/\b[a-h][1-8]\b|=[NBRQ]\b/g,word=>'<em>'+word+'</em>')
export function fitDialogue(s){
  observer?.disconnect()
  const area=document.querySelector('.conversation .speech')
  if(!area)return
  const p=area.querySelector('p')
  const full=p.textContent
  const tale=s.tale
  const arrange=()=>{
    if(!area.isConnected||!area.clientHeight)return
    let pager=area.querySelector('.page-turn')
    pager?.remove()
    p.innerHTML=ink(full)
    if(p.offsetHeight<=area.clientHeight){tale.page=0;return}
    pager=document.createElement('div')
    pager.className='page-turn'
    pager.innerHTML=btn('page',icon('ChevronLeft',15)+' Previous','link-btn',-1)+
      '<small></small>'+btn('page','Read on '+icon('ChevronRight',15),'link-btn',1)
    area.append(pager)
    const height=area.clientHeight-pager.offsetHeight
    const words=full.split(' '),pages=[]
    let start=0
    while(start<words.length){
      let lo=start+1,hi=words.length
      while(lo<hi){
        const mid=Math.ceil((lo+hi)/2)
        p.textContent=words.slice(start,mid).join(' ')
        if(p.offsetHeight<=height)lo=mid
        else hi=mid-1
      }
      let end=lo
      if(end<words.length){
        const boundary=words.slice(start,end).findLastIndex(w=>/[.?!]$/.test(w))+1
        if(boundary>=(end-start)*.48)end=start+boundary
      }
      pages.push(words.slice(start,end).join(' '))
      start=end
    }
    const [prev,next]=pager.querySelectorAll('button')
    const draw=index=>{
      tale.page=Math.min(pages.length-1,Math.max(index,0))
      p.innerHTML=ink(pages[tale.page])
      pager.querySelector('small').textContent=`${tale.page+1} / ${pages.length}`
      prev.disabled=tale.page===0
      next.disabled=tale.page===pages.length-1
    }
    pager.onclick=e=>{
      const button=e.target.closest('button')
      if(!button||button.disabled)return
      draw(tale.page+Number(button.dataset.value))
      if(button.disabled)(button===prev?next:prev).focus({preventScroll:true})
    }
    draw(tale.page||0)
  }
  observer=new ResizeObserver(arrange)
  observer.observe(area)
}
export function reviewPane(s){
  const {tab}=s
  const body=tab==='moments'?moments(s):tab==='moves'?moveList(s):tab==='journal'?journal(s):dialogue(s)
  return `<section class="reading" aria-label="Merlin’s game review">
    <div class="grimoire" data-chapter="${tab}">
      <div class="book-heading">
        <div class="speaker"><i>✦</i><h2>Merlin</h2><i>✦</i></div>
        <div id="analysis">${analysisStatus(s)}</div>
        ${tool('coach-help','CircleHelp','How to review your game')}
      </div>
      ${body}
    </div>
    <nav class="chapters" aria-label="Game review">${chapters.map(([key,ico,title])=>
      btn('tab',icon(ico,16)+title,'',key,pressed(key===tab))).join('')}</nav>
  </section>`
}
