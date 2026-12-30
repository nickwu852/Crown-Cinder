import {Chess} from 'chess.js'
import {boardMarkup} from './board.mjs'
import {btn,icon,esc,portrait,label,formatTime,progress,pressed,tool} from './kit.mjs'
import {fenAt,moveNumber,side,names} from '../domain/chess.mjs'
import {shortMove,recurring} from '../domain/study.mjs'
import {realms} from '../domain/kingdoms.mjs'

const diagrams=new WeakMap()
function diagram(item,index,game){
  if(!Number.isInteger(item.ply)||!item.line?.length)return ''
  let html=diagrams.get(item)
  if(!html) {
    const board=new Chess(fenAt(game,item.ply))
    const focus=item.focus??0
    for(const move of item.line.slice(0,focus))board.move(move)
    const move=new Chess(board.fen()).move(item.line[focus])
    const kind={played:'As played',alternative:'Better move',example:'What if',suggestion:'Merlin suggests'}[item.kind]||'Example'
    const extra=move.isKingsideCastle()||move.isQueensideCastle()?`King ${move.from} → ${move.to}`:
      move.promotion?'Promote to '+names[move.promotion]:move.captured?'Take the '+names[move.captured]:''
    html=`${boardMarkup(board,{mini:true,coords:false,arrow:move,flip:game.color==='b'})}
      <span><small>${kind} · ${side(move.color)}</small>
      <b>${shortMove(move).split(' · ')[0]}</b>${extra?'<span>'+extra+'</span>':''}
      <span class="mini-label">${moveNumber(item.ply+focus)} ${esc(move.san)}</span>
      <span class="preview-link">View on board ${icon('ArrowRight',14)}</span></span>`
    diagrams.set(item,html)
  }
  return btn('diagram',html,'diagram',index)
}
function message(item,index,s){
  const own=item.by==='self',review=item.by==='review'
  return `<div class="message ${own?'self':''} ${review?'takeaway':''}">
    <div class="from-who">${own?esc(s.db.name):icon('Sparkles',15)+' Merlin'}${review?'<em>Review</em>':''}<time>${formatTime(item.time)}</time></div>
    <div class="bubble"><p>${esc(item.text)}</p>${diagram(item,index,s.g)}</div>
  </div>`
}
export function analysisStatus(s){
  const {analysis,g}=s,job=analysis.jobs.get(g.id)
  if(analysis.failures.has(g.id))return `<div class="analysis-line failed">Stockfish could not finish this review. ${btn('retry-review','Retry','link-btn')}</div>`
  if(!g.review)return `<div class="analysis-line"><span class="thinking">${icon('Sparkles',16)}Checking your moves ${job?job.count+' / '+job.total:''}</span>
    ${progress(job?.total?job.count/job.total:0)}</div>`
  const major=g.review.filter(r=>r.loss>.06).length
  return `<div class="analysis-line"><span class="row">${icon('Check',15)}${g.review.length} of your moves reviewed</span>${major?btn('tab',major+' to revisit '+icon('ChevronRight',15),'link-btn','moments'):''}</div>`
}
export function moveList(s,interactive=true){
  const {g,ply}=s
  const rows=[]
  const reports=g.review||s.analysis.jobs.get(g.id)?.partial||[]
  const cell=i=>{
    const m=g.moves[i]
    if(!m)return '<span></span>'
    const r=reports.find(r=>r.ply===i)
    const text=`<b>${esc(m.san)}</b>${r?'<span class="grade '+r.grade+'">'+r.grade+'</span>':''}`
    if(!interactive)return '<div>'+text+'</div>'
    return btn('step',text,ply===i+1?'current':'',i+1,label(moveNumber(i)+' '+m.san+' · '+m.from+' to '+m.to))
  }
  for(let i=0;i<g.moves.length;i+=2)rows.push(`<div><small>${i/2+1}.</small>${cell(i)}${cell(i+1)}</div>`)
  return `<div class="move-list ${interactive?'clickable':''}" data-scroll="moves">
    ${rows.join('')||'<span class="subtle">Moves will appear here.</span>'}</div>`
}
function moments(s){
  const {db,g}=s
  const review=g.review||s.analysis.jobs.get(g.id)?.partial||[]
  const reports=[...review].sort((a,b)=>b.loss-a.loss||b.ply-a.ply)
  const pattern=recurring(db)
  const focal=pattern?`<div class="pattern">${icon('Target',21)}<div><b>${pattern.topic}</b>
    <p>This came up in ${pattern.count} of your last ${pattern.total} analysed games.</p>
    ${btn('challenge','Practise this position '+icon('ArrowRight',15),'link-btn',pattern.game.id+':'+pattern.report.ply)}</div></div>`:''
  return `<div class="moments" data-scroll="moments">${focal}${reports.map(r=>{
    const initial=g.moves[r.ply]
    const canRetry=new Chess(fenAt(g,r.ply)).moves().length>1
    return `<article>
      <div class="split"><b>Move ${Math.floor(r.ply/2)+1} · ${esc(r.topic)}</b>
        <span class="grade ${r.grade}">${r.grade}</span></div>
      <small>You played ${initial.from} → ${initial.to} (${initial.san})</small>
      <div class="row">${btn('explain',icon('MessageCircle',16)+' Explain','plain',r.ply)}
        ${canRetry?btn('challenge',icon('Puzzle',16)+' Try again','outline',g.id+':'+r.ply):''}</div></article>`
  }).join('')||'<p>'+(!g.review?'Key moments appear as Merlin reviews.':'No moves by you to revisit in this game.')+'</p>'}</div>`
}
export function chatStream(s){
  const {g,pending}=s
  const start=Math.max(0,g.chat.length-s.messageLimit)
  const greeting=g.result?'Pick any move to replay it, or ask me about a move number. You can also play a different line on the board.':
    'I can suggest a move, check an idea or explain a rule. Try “What if e4?” or “How do I castle?”'
  return `<div class="chat-stream" data-scroll="chat" role="log" aria-label="Merlin’s messages">
    ${start?btn('older',icon('ChevronLeft',15)+'Earlier messages','link-btn'):`<p class="opening-note">${greeting}</p>`}
    ${g.chat.slice(start).map((m,i)=>message(m,i+start,s)).join('')}
    ${pending.has(g.id)?'<div class="thinking">'+icon('Sparkles',15)+' Merlin is thinking…</div>':''}
  </div>`
}
export function chatPane(s,live=false){
  const {g,pending}=s
  const topics=live?['Best move','Explain last move','Opening']:['Key mistake','What did I do well?','Explain last move']
  const controls=`<div class="chat-footer">
    <div class="chips">${topics.map(q=>btn('ask',q,'chip',q,pending.has(g.id)?'disabled':'')).join('')}</div>
    <form id="send-form"><input id="question" autocomplete="off" maxlength="300" aria-label="Message Merlin" placeholder="${live?'Ask about this position…':'Message Merlin…'}" value="${esc(s.drafts[g.id]||'')}">
      <button type="submit" class="send" ${label('Send message')} ${pending.has(g.id)?'disabled':''}>${icon('ArrowUp',19)}</button>
    </form>
  </div>`
  const tabs=[['chat','MessageCircle','Chat'],['moments','Target','Lessons'],['moves','ListOrdered','Moves']]
  const tab=live?'chat':s.tab
  return `<section class="chat-panel panel ${live?'live':''}">
    <div class="chat-head">${portrait(11)}
      <div><h2>Merlin</h2><small>${live?'Practice coach':realms[g.world].rival+' · '+(g.mode==='rated'?'Rated':'Practice')+' review'}</small></div>
      ${live?tool('coach','X','Close coach'):tool('coach-help','CircleHelp','What can I ask?')}
    </div>
    ${live?'':`<div id="analysis">${analysisStatus(s)}</div>
      <div class="chat-tabs">${tabs.map(([id,ico,name])=>btn('tab',icon(ico,16)+name,'',id,pressed(tab===id))).join('')}</div>`}
    ${tab==='moves'?moveList(s):tab==='moments'?moments(s):chatStream(s)+controls}
  </section>`
}
