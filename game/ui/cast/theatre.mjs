import {btn,icon,mark,pressed,tool,esc} from '../kit.mjs'
import {realms,ranks} from '../../domain/kingdoms.mjs'
import {rigFor} from './controller.mjs'
import {performancePlan,width,height} from './performance.mjs'
import {playbackClock} from './clock.mjs'
import {painter} from './scene.mjs'
import {resultCue,stopResult} from '../sound.mjs'

const results={win:'Victory',draw:'Draw',loss:'Defeat'}
const order=['win','draw','loss']

// A short, independent modal. The actual result has been saved already.
// A hall preview has no access to game, rating, achievements or Stockfish.
export function createTheatre(cast){
  const film=document.createElement('dialog')
  film.className='film'
  film.setAttribute('aria-labelledby','performance-title')
  let session,raf
  function stop(){
    cancelAnimationFrame(raf)
    stopResult()
    if(!session)return
    const {complete,delay,timeout,clockTimeout}=session
    clearTimeout(delay)
    clearTimeout(clockTimeout)
    clearTimeout(timeout)
    session=null
    if(film.open)film.close()
    film.remove()
    film.replaceChildren()
    cast.pause(false)
    complete?.()
  }
  function renderHud(s){
    const {plan,preview}=s
    const {alt,mood,hero,world,name,draw}=plan
    const who=draw?'Draw':mood==='win'?ranks[hero].name:realms[world].rival
    const caption=preview?(draw?'Draw':who+' wins'):draw?'Draw':results[mood]+' · '+who
    const titles={win:'You win',draw:'Draw',loss:realms[world].rival+' wins'}
    return `<div class="film-head">
      <span class="film-location">${icon(realms[world].icon,17)} ${realms[world].name}</span>
      <span class="film-take">${preview?'Preview':'Match ending'} · ${alt?'II':'I'}</span>
      ${btn('film-exit',(preview?'Back':'Skip')+' <kbd>Esc</kbd>','film-exit','','autofocus')}
    </div>
    <canvas width="${width}" height="${height}" aria-hidden="true"></canvas>
    <section class="film-caption">
      ${mark(esc(caption))}
      <h1 id="performance-title">${esc(name)}</h1>
      <div class="film-track" aria-hidden="true"><i></i></div>
    </section>
    ${preview?`<div class="film-controls">
      <div class="segment" role="group" aria-label="Choose an ending">
        ${order.map(m=>btn('film-mood',titles[m],'',m,pressed(m===mood))).join('')}
      </div>
      ${tool('film-replay','RotateCcw','Replay this take')}
      ${btn('film-take','Other take '+icon('ChevronRight',17),'plain')}
    </div>`:''}`
  }
  function start(s,focus){
    cancelAnimationFrame(raf)
    clearTimeout(s.clockTimeout)
    const {plan,draw}=s
    s.running=true
    film.dataset.mood=plan.mood
    film.dataset.take=String(Number(plan.alt)+1)
    film.dataset.status='playing'
    film.innerHTML=renderHud(s)
    const progress=film.querySelector('.film-track i')
    const canvas=film.querySelector('canvas')
    const render=draw(canvas)
    render(plan,0)
    if(!film.open){
      document.body.append(film)
      film.showModal()
    }
    if(focus)film.querySelector('[data-action="'+focus+'"]'+(focus==='film-mood'?'[aria-pressed=true]':''))?.focus({preventScroll:true})
    let previous=-1
    // The result sting can still be decoding in the play hall. Hold its
    // first frame until the audio clock is known, with a silent fallback.
    let waiting=true
    const go=readAudio=>{
      if(!waiting||session!==s||s.tick!==tick||!s.running)return
      waiting=false
      clearTimeout(s.clockTimeout)
      const now=performance.now()
      s.clock=playbackClock(now,readAudio,stopResult)
      s.suspended=document.hidden?now:null
      if(!document.hidden)raf=requestAnimationFrame(tick)
    }
    function tick(now){
      if(session!==s||!s.running||s.tick!==tick||waiting||s.suspended!=null)return
      try{
        const t=Math.min(plan.duration,s.clock.read(now))
        if(t-previous>=.016||t===plan.duration){
          render(plan,t)
          progress.style.transform='scaleX('+t/plan.duration+')'
          previous=t
        }
        if(t>=plan.duration){
          s.running=false
          if(!s.preview)return stop()
          film.dataset.status='finished'
          return
        }
        raf=requestAnimationFrame(tick)
      }catch(error){fallback(error)}
    }
    s.tick=tick
    s.clock=null
    s.suspended=null
    s.clockTimeout=setTimeout(()=>{
      if(waiting&&session===s&&s.tick===tick){stopResult();go()}
    },220)
    resultCue(plan.mood,plan).then(go,()=>go())
  }
  function fallback(error){
    console.warn('Ending unavailable',error.message)
    stop()
  }
  function change(action,mood){
    const s=session
    if(!s)return
    if(action==='film-exit')return stop()
    if(!s.preview||!s.draw)return
    const p=s.plan
    const alt=action==='film-take'?!p.alt:p.alt
    s.plan=performancePlan(p.hero,p.world,order.includes(mood)?mood:p.mood,Number(alt))
    try{start(s,action)}catch(error){fallback(error)}
  }
  film.addEventListener('cancel',event=>{event.preventDefault();stop()})
  film.addEventListener('click',event=>{
    const {action,value}=event.target.closest('button')?.dataset||{}
    if(action){event.stopPropagation();change(action,value)}
  })
  document.addEventListener('visibilitychange',()=>{
    const s=session
    if(!s?.running)return
    if(document.hidden){
      s.suspended=performance.now()
      cancelAnimationFrame(raf)
    }else if(s.suspended!=null){
      s.suspended=null
      if(s.clock){
        s.clock.resume(performance.now())
        raf=requestAnimationFrame(s.tick)
      }
    }
  })
  return {
    get active(){return !!session},
    skip:stop,
    async play(hero,world,mood,take,complete,hold=0){
      if(session)return
      const s=session={preview:!complete,complete}
      // Never leave the result inaccessible while an image is decoding.
      s.timeout=setTimeout(()=>{if(session===s)stop()},2500)
      try{
        s.plan=performancePlan(hero,world,mood,take)
        const rigs=await Promise.all([rigFor(hero),rigFor(world+7)])
        if(s!==session)return
        s.draw=canvas=>painter(canvas,rigs)
        const begin=()=>{
          if(s!==session)return
          try{
            cast.pause(true)
            start(s)
          }catch(error){fallback(error)}
        }
        if(hold)s.delay=setTimeout(begin,hold)
        else begin()
      }catch(error){if(s===session)fallback(error)}
      finally{clearTimeout(s.timeout)}
    }
  }
}
