import {actors,options,review} from '../pose-book.mjs'

const {currentCast,priorCast,version}=room
const $=id=>document.getElementById(id)
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const pressed=(id,value)=>$(id).setAttribute('aria-pressed',String(value))
const feature=[...document.querySelectorAll('[data-id]')]
const stills=Array.from({length:16},(_,i)=>{
  const card=document.createElement('button')
  card.innerHTML='<canvas width="320" height="172"></canvas><span></span>'
  card.onclick=()=>seek(clip.times[i])
  $('strip').append(card)
  return card
})
const bg=['whispering-wood','highspire-citadel','celestial-observatory','ash']
const shot=canvas(1672,941),small=canvas(640,512)
const cx=small.getContext('2d',{willReadFrequently:true})
let clip,cast=currentCast,t=0,take=0,playing=false,last=0,raf,loop=true,frame=0,stillsVersion=0
let plates,draw,mode,solo
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const isFinal=()=>['finale','truce','defeat'].includes($('action').value)
const number=i=>String(i+1).padStart(2,'0')
const describe={
  6:[
    [.53,'Gather','The knees flex before the crown starts to rise.'],
    [1.76,'Trace','Seven releases trace the crown, one star at a time.'],
    [2.22,'Summon','The second hand opens as the Champion looks up.'],
    [2.75,'Pillar','The hands come down. Light strikes behind the defender.'],
    [5,'Settle','The light narrows. The cape settles after the boots.']
  ],
  9:[
    [.87,'Gather','Follow the gem as Lyra draws the staff back.'],
    [1.5,'Cast','The wrist leads the orb. The ponytail and skirt follow.'],
    [1.93,'Charge','The orb powers three planets in succession.'],
    [2.83,'Release','Each planet leaves its orbit along a tangent.'],
    [5,'Return','Lyra settles back onto the observatory floor.']
  ],
  10:[
    [.95,'Wind-up','Varkos shifts his weight before lifting the mace.'],
    [1.5,'Slam','The gauntlet leads. The lower flange meets stone at 1.41 s.'],
    [1.82,'Channel','Three streams of fire feed the black hole.'],
    [2.12,'Burst','The ring collapses and bursts before the meteors appear.'],
    [3.41,'Meteor rain','Look behind the towers. All the distant trails run from right to left.'],
    [5,'Plant','The mace makes a second contact at 3.72 s.']
  ]
}

function cue(){
  if(cast===priorCast)return ['Before','Original animation at the same point in the action.']
  if(!clip.plan)return [clip.title,'Watch the hands, feet and cloth as the action settles.']
  const {winner,impact,alt}=clip.plan
  if(winner===null)return ['Draw','The weapons lower and both characters bow.']
  if(!mode){
    const timing=alt&&(winner===10&&t>1.5||winner===6&&t>2.2)?t-.12:
      winner===9&&alt?t-.075:t
    const info=describe[winner]?.find(([end])=>timing<end)
    if(info)return info.slice(1)
  }
  return t<impact?['Prepare','Watch the cast with the same camera and timing throughout.']:
    ['Recover','Watch the defender recoil, land and lower their guard.']
}

function scene(clip,cast,mode){
  const {id,plan,action,take}=clip
  if(plan){
    const render=cast.painter(shot,[cast.rigs[plan.hero],cast.rigs[plan.enemy]],mode?'pose':'full')
    return time=>{
      const pins=render(plan,time)
      return {img:shot,pins}
    }
  }
  return time=>{
    const p=cast.pose(id,time+2,action==='idle'?null:action,time,take)
    cx.unlit=mode
    cast.drawRig(cx,cast.rigs[id],p,true)
    return {img:small}
  }
}

function paint(dest,view,detail=false){
  const {world,plan,id}=clip,enemy=id>=7
  const g=dest.getContext('2d')
  const {width:w,height:h}=dest
  const selected=detail||solo
  g.fillStyle='#282339'
  g.fillRect(0,0,w,h)
  g.imageSmoothingQuality='high'
  if(plan){
    // Lock the camera to the stage for each shot. A close-up crops
    // toward the selected side and leaves room for the full cape.
    const zoom=selected?Math.min(w/688,h/599):Math.min(w/1672,h/661)
    const x=selected?w*.5-(enemy?1328:344)*zoom:(w-1672*zoom)/2
    const y=selected?Math.max(0,(h-608*zoom)*.5):0
    const dst=[x,y,1672*zoom,941*zoom]
    if(!mode)g.drawImage(plates[world],...dst)
    g.drawImage(view.img,...dst)
  }else{
    const scale=h/512
    if(!mode){
      g.drawImage(plates[world],0,0,1672,670,0,0,w,h)
      g.fillStyle='#151125bf'
      g.fillRect(0,0,w,h)
    }
    g.drawImage(view.img,(w-640*scale)/2,0,640*scale,h)
  }
}

function update(){
  const view=draw(t)
  paint($('screen'),view)
  $('scrub').value=t
  $('time').textContent=t.toFixed(2)+' / '+clip.duration.toFixed(2)
  const at=clip.times.reduce((best,s,i)=>Math.abs(t-s)<Math.abs(t-clip.times[best])?i:best,0)
  if(at!==frame){
    stills[frame]?.setAttribute('aria-pressed','false')
    frame=at
    stills[frame].setAttribute('aria-pressed','true')
  }
  const [label,description]=cue()
  if($('label').textContent!==label||$('describe').textContent!==description){
    $('label').textContent=label
    $('describe').textContent=description
  }
}
function pause(){
  playing=false
  cancelAnimationFrame(raf)
  $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9Z"/></svg>'
  $('play').setAttribute('aria-label','Play')
}
function run(){
  if(playing||!clip)return
  if(t>=clip.duration)t=0
  playing=true
  $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="M5 3h4v18H5zM15 3h4v18h-4z"/></svg>'
  $('play').setAttribute('aria-label','Pause')
  last=performance.now()
  const tick=now=>{
    if(!playing)return
    t+=Math.max(0,now-last)*.001*Number($('speed').value)
    last=now
    if(t>=clip.duration){
      if(loop)t%=clip.duration
      else {t=clip.duration;pause()}
    }
    update()
    if(playing)raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
}
function seek(value){
  if(!clip)return
  pause()
  t=Math.min(clip.duration,Math.max(0,value))
  update()
}
function adjacent(step){
  if(!clip)return
  const near=step<0?clip.times.findLast(n=>n<t-.002):clip.times.find(n=>n>t+.002)
  seek(near??(step<0?clip.duration:0))
}
function contact(){
  const generation=++stillsVersion
  let j=0
  function card(){
    if(generation!==stillsVersion)return
    const el=stills[j],s=clip.times[j],time=s.toFixed(2)+' s'
    el.setAttribute('aria-label','Pose '+(j+1)+' at '+time)
    el.querySelector('span').innerHTML='<b>'+number(j)+'</b>'+time
    paint(el.firstChild,draw(s),true)
    if(++j<16)requestAnimationFrame(card)
    else $('strip').dataset.ready='yes'
  }
  $('strip').dataset.ready='no'
  card()
}
function rebuild(reset=true){
  if(!plates)return
  const resume=playing
  pause()
  const id=Number($('actor').value)
  const key=$('action').value
  const dual=isFinal()||['win','loss','draw'].includes(key)
  clip=review(id,key,dual?take:0,Number($('other').value))
  mode=!$('effects').checked
  solo=$('solo').checked
  $('screen').width=solo&&clip.plan?1000:1500
  $('screen').height=solo&&clip.plan?660:620
  $('film').classList.toggle('zoomed',solo&&!!clip.plan)
  draw=scene(clip,cast,mode)
  if(reset)t=0
  t=Math.min(t,clip.duration)
  $('pair').hidden=!clip.plan
  $('takes').hidden=!dual
  $('solo').disabled=!clip.plan
  $('title').textContent=clip.title
  $('scrub').max=clip.duration
  $('screen').setAttribute('aria-label',actors[id]+' · '+clip.title)
  for(const bt of feature)bt.setAttribute('aria-pressed',bt.dataset.id===String(id)&&key==='finale')
  pressed('a',!take);pressed('b',!!take)
  pressed('before',cast===priorCast);pressed('after',cast===currentCast)
  frame=-1
  for(const el of stills)el.setAttribute('aria-pressed','false')
  update()
  contact()
  if(resume)run()
}
function actor(){
  const id=Number($('actor').value)
  const test=review(id,'finale')
  $('other').replaceChildren()
  const list=id<7?actors.slice(7):actors.slice(0,7)
  for(const [i,name] of list.entries())$('other').add(new Option(name,i))
  $('other').value=id<7?test.world:test.hero
  rebuild()
}
function save(){
  const sheet=canvas(2176,1388),g=sheet.getContext('2d')
  g.fillStyle='#151222';g.fillRect(0,0,sheet.width,sheet.height)
  g.fillStyle='#ffdf99';g.font='700 31px Cinzel,serif'
  g.fillText(actors[clip.id]+'  ·  '+clip.title,18,45)
  g.textAlign='right';g.font='600 21px DM,sans-serif'
  const name=(cast===currentCast?'v'+version:'Before')+'  ·  Take '+(clip.take+1)
  g.fillText(name,2158,45)
  g.textAlign='left'
  const temp=canvas(534,277)
  for(const [i,s] of clip.times.entries()){
    const x=8+(i%4)*542,y=68+Math.floor(i/4)*329
    paint(temp,draw(s),solo||!clip.plan)
    g.drawImage(temp,x,y)
    g.fillText(number(i)+'    '+s.toFixed(3)+' s',x+4,y+306)
  }
  const a=document.createElement('a')
  a.href=sheet.toDataURL('image/png')
  a.download=[actors[clip.id],clip.title,name].join(' - ')+'.png'
  a.click()
}
async function init(){
  const main=document.querySelector('main')
  main.inert=true
  $('version').textContent='v'+version
  $('compare').hidden=!priorCast
  const load=async v=>{v.rigs=await Promise.all(actors.map((_,i)=>v.makeRig(i)))}
  const loaded=await Promise.all([...bg.map(async key=>{
    const img=new room.Image()
    img.src='art/'+key+'.png'
    await img.decode()
    return img
  }),load(currentCast),priorCast&&load(priorCast)])
  plates=loaded.slice(0,4)
  for(const [i,name] of actors.entries())$('actor').add(new Option(name,i))
  for(const [key,label] of options)$('action').add(new Option(label,key))
  $('actor').value=9
  $('actor').onchange=actor
  $('action').onchange=$('other').onchange=()=>rebuild()
  for(const id of ['effects','solo'])$(id).onchange=()=>rebuild(false)
  $('a').onclick=()=>{take=0;rebuild(false)}
  $('b').onclick=()=>{take=1;rebuild(false)}
  $('before').onclick=()=>{cast=priorCast;rebuild(false)}
  $('after').onclick=()=>{cast=currentCast;rebuild(false)}
  $('play').onclick=()=>playing?pause():run()
  $('repeat').onclick=()=>{loop=!loop;pressed('repeat',loop)}
  $('back').onclick=()=>adjacent(-1)
  $('next').onclick=()=>adjacent(1)
  $('save').onclick=save
  $('scrub').oninput=()=>seek(Number($('scrub').value))
  for(const bt of feature)bt.onclick=()=>{
    $('action').value='finale'
    $('actor').value=bt.dataset.id
    actor()
    if(!playing)seek(({6:2.77,9:1.62,10:1.22})[clip.id]+take*.11)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select,summary'))return
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
      e.preventDefault()
      playing?pause():run()
    }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();adjacent(e.key==='ArrowLeft'?-1:1)
    }
  })
  $('loading').hidden=true
  main.inert=false
  actor()
  seek(1.62)
  if(!reduced)run()
  document.body.dataset.ready='yes'
}
init().catch(e=>{
  $('loading').textContent='Unable to load the artwork. '+e.message
  console.error(e)
})
