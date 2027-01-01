import {makeRig,drawRig} from './rig.mjs'
import {pose} from './motion.mjs'

const rigs=new Map()
export function rigFor(id){
  if(!rigs.has(id))rigs.set(id,makeRig(id))
  return rigs.get(id)
}
export function createCast(root){
  let group=[],key,animating=false,armed=false,raf,previous=0,began=0,paused=false
  function paint(now,force=false){
    const busy=group.some(a=>a.event&&now-a.start<2500)
    if(!force&&now-previous<(busy?32:69))return
    previous=now
    for(const actor of group){
      const {id,ctx,rig,node,event,start,take}=actor
      if(!rig)continue
      const t=animating?(now-began)/1000:0
      const elapsed=(now-start)/1000
      if(['move','strike','react'].includes(event)&&elapsed>.7){
        actor.event=null
        node.dataset.actionState='idle'
      }
      const form=pose(id,t,actor.event,elapsed,take,armed)
      drawRig(ctx,rig,form,armed)
      ctx.canvas.hidden=false
      node.classList.add('ready')
    }
  }
  function loop(now){
    if(paused||!animating||document.hidden||!group.length)return
    paint(now)
    raf=requestAnimationFrame(loop)
  }
  function schedule(){
    cancelAnimationFrame(raf)
    if(!paused&&animating&&!document.hidden&&group.length)raf=requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange',schedule)
  function attach(s){
    const nextKey=s.screen==='match'?s.g.id:s.screen
    const old=group
    if(key!==nextKey){
      began=performance.now()
      key=nextKey
    }
    animating=s.db.settings.motion
    armed=s.screen==='match'
    group=[...root.querySelectorAll('.actor')].map(node=>{
      const id=Number(node.dataset.actor)
      // Keep the same clock and drawing surface through a board re-render.
      const existing=old.find(a=>a.id===id&&a.key===key)
      const canvas=node.querySelector('canvas')
      const actor=existing||{id,key,event:null,take:0,start:0,ctx:canvas.getContext('2d')}
      if(existing)canvas.replaceWith(actor.ctx.canvas)
      if(!animating)actor.event=null
      actor.node=node
      node.dataset.actionState=actor.event||'idle'
      if(!actor.rig)rigFor(id).then(rig=>{
        if(!group.includes(actor))return
        actor.rig=rig
        paint(performance.now(),true)
      }).catch(e=>console.warn('Using the resting pose',e.message))
      return actor
    })
    paint(performance.now(),true)
    schedule()
  }
  function act(moods,take=0,settled=false){
    if(!animating)return
    const now=performance.now()
    group.forEach((actor,i)=>{
      if(!moods[i])return
      actor.event=actor.node.dataset.actionState=moods[i]
      actor.start=settled?now-5200:now
      actor.take=take
    })
    paint(now,true)
  }
  return {
    attach,
    pause(value){paused=value;schedule()},
    move(who,strong){
      const move=strong?'strike':'move',react=strong?'react':null
      act(who==='player'?[move,react]:[react,move])
    },
    finale(mood,take,settled=false){
      act([mood,{win:'loss',loss:'win',draw:'draw'}[mood]],take,settled)
    }
  }
}
