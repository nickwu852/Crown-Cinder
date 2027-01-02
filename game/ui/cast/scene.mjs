import {tracking,trajectory} from './flight.mjs'
import {drawFigure} from './rig.mjs'
import {frame,width,height,mix,clamp,ease,pulse,gate,signatures} from './performance.mjs'
import {ivory,gold,shape,oval,ring,seal,tint,at,glow,line,sparkle,gem,sparks,shock,streamer,leaves,land,noise,rays} from './effects.mjs'
import {wood,citadel,stars,charge} from './realms.mjs'
import {barrage,castFire} from './ash.mjs'
import {heroMagic} from './heroes.mjs'

const spells=[...heroMagic,wood,citadel,stars,barrage]
const lightFor=id=>signatures[id].slice(2)
function stageLight(c,scene){
  const {t,plan,source}=scene
  const {impact,draw}=plan
  const shade=gate(t,.08,.79,draw?2.66:3.22,plan.duration)
  const [hue]=lightFor(source?.id??plan.enemy)
  tint(c,shade,()=>{
    c.fillStyle=draw?'#180e34a4':plan.world===3?'#170a1e60':'#160c32ae'
    c.fillRect(0,0,width,height)
    const a=pulse(t,.57,1.63,3.01)
    for(const actor of scene.actors){
      const focus=actor===source||draw
      if(focus){
        const color=signatures[actor.id][2]
        glow(c,actor.x,actor.y-actor.size*.45,296,color,.52*a)
        glow(c,actor.x,actor.y,243,color,.72*a,47)
        ring(c,actor.x,actor.y,162+21*a,32+4*a,color,t*actor.dir,1.16)
      }
    }
    if(!draw)glow(c,scene.target.x,scene.target.y-91,422,hue,.65*pulse(t,impact-.44,impact,impact+.61))
  })
}
function drawActor(c,rig,actor,t,plan){
  const {id,x,y,p,size}=actor
  const [hue,light]=lightFor(id)
  const flight=p.air*size/rig.height
  const thin=clamp(1-flight/216)
  tint(c,.58*thin,()=>oval(c,x,y-3,124*thin,19*thin,'#190c28'))
  const shine=clamp(p.magic)
  if(shine){
    glow(c,x,y-156-flight,268,hue,shine*.61)
    glow(c,x,y-17,164,hue,shine*.61,42)
  }
  if(plan.winner===id&&!c.unlit){
    if(id===7||id===0){
      land(c,x,y,t-(id===7?1.42:1.41),hue)
      land(c,x,y,t-(id===7?2.26:2.24),hue)
    }
    if([5,6,9].includes(id))for(let i=0;i<13;i++){
      const a=t*3+i*.47
      const X=x+144*Math.sin(a)
      const Y=y-60-flight-271*noise(i*8)-36*Math.cos(a)
      sparkle(c,X,Y,shine*10,light,a*.37)
    }
  }
  const toLocal=c.getTransform().inverse()
  c.save()
  c.translate(x,y)
  c.scale(size/rig.height,size/rig.height)
  const pins=drawFigure(c,rig,p)
  c.restore()
  const tip=toLocal.transformPoint(pins.tip)
  if(shine&&!p.thrown)glow(c,tip.x,tip.y,id===10?85:41,hue,shine*([1,3,8].includes(id)?.1:.25))
  return {tip,hand:toLocal.transformPoint(pins.hand)}
}

// Join the sampled blade positions into a tapered arc. Its duration
// in seconds stays constant at different display refresh rates.
function trail(c,scene){
  const {t,sample,source:{id}}=scene
  if(![0,2,4,7,10].includes(id)||t<.12)return
  const span=id===10?.174:.113
  const points=[]
  for(let i=0;i<=9;i++){
    const when=t-span*(1-i/9)
    points.push({t:when,...sample(when)})
  }
  const [hue,light]=lightFor(id)
  const distance=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y)
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j]
    const speed=distance(a.tip,b.tip)/Math.max(.009,b.t-a.t)
    const opacity=clamp((speed-110)/640)*clamp(1-(t-a.t)/span)
    if(!opacity)continue
    const inner=({tip,hand})=>[mix(tip.x,hand.x,.64),mix(tip.y,hand.y,.64)]
    const point=({tip})=>[tip.x,tip.y]
    tint(c,(id===10?.66:.47)*opacity,()=>{
      c.lineCap='butt'
      const path=new Path2D()
      for(const [x,y] of [point(a),point(b),inner(b),inner(a)])path.lineTo(x,y)
      path.closePath()
      shape(c,path,hue+'b2')
      line(c,[point(a),point(b)],hue,id===10?31:17)
      line(c,[point(a),point(b)],light,id===10?13:7)
      line(c,[point(a),point(b)],ivory,3)
    })
  }
}
function strike(c,scene){
  const {t,plan,source,target}=scene
  const [color,light]=source.id===6?['#ffbc43',ivory]:lightFor(source.id)
  const age=t-plan.impact
  const {x,y}=scene.contact
  tint(c,pulse(age,-.18,.06,.58),()=>{
    glow(c,x,y,208,color,.83)
    sparkle(c,x,y,88,light,age*2.4)
    sparkle(c,x,y,42,ivory,age*2.4+.7)
    const r=271*ease(age,-.1,.53)
    oval(c,x,y,r,r,null,light,3)
  })
  sparks(c,x,y,age,light,72,358,41,536)
  shock(c,x,target.y,age,color,240)
  land(c,target.x,target.y,age-.35,color)
  if(source.id===7)leaves(c,t,plan.alt,true)
}

function truce(c,scene){
  const {plan,t}=scene,x=width/2,y=343
  const {alt}=plan
  const power=gate(t,.78,1.38,2.49,3.26)
  const size=.31+.69*power
  if(power){
    tint(c,power,()=>{
      rays(c,x,y,413,t,gold,15)
      glow(c,x,y,306,'#ff9d57',.51)
      seal(c,x,y,156*size,t*.41,gold,ivory,8)
      for(let j=0;j<2;j++){
        const dir=j?1:-1
        const [hue]=lightFor(scene.actors[j].id)
        const X=x+dir*(alt?42:56)*size
        if(alt){
          oval(c,X,y,99*size,99*size,null,hue,13)
          oval(c,X,y,99*size,99*size,null,ivory,3)
          sparkle(c,x,y+dir*88,24,ivory,t)
        }else at(c,X,y,dir*.08,size,()=>{
          // Paired kings in opposite colours.
          const rim=j?'#e4c4fc':'#ffea91'
          const fill=j?'#3b1c58':'#fff7d8'
          glow(c,0,0,112,hue,.84)
          shape(c,'M-6 -97H6V-84H17V-72H6V-58Q54 -77 38 -31L24 -16Q16 21 35 46L42 58V74H-42V58L-35 46Q-16 21 -24 -16L-38 -31Q-54 -77 -6 -58V-72H-17V-84H-6Z',fill,rim,5)
          for(const h of [-19,40,57])line(c,[[-(h<0?28:35),h],[h<0?28:35,h]],'#cb8f52',4)
          gem(c,0,9,9,hue)
        })
      }
      sparkle(c,x,y-159*size,19,ivory,t)
    })
    sparks(c,x,y,t-1.53,gold,51,290,38,181)
  }
  for(let i=0;i<2;i++){
    const [hue,light]=lightFor(scene.actors[i].id)
    const path=trajectory(scene.release(.56,i),x,y,alt?-176:211,61)
    const back=trajectory(scene.release(2.86,i),x,y,alt?175:-135,57)
    streamer(c,path,(t-.56)/.92,hue,light,.54,10)
    streamer(c,u=>back(1-u),(t-2.04)/.82,hue,light,.4,7)
    shock(c,scene.actors[i].x,plan.floor,t-2.77,light,166)
  }
}

function project(c,scene,tip){
  const {t,plan,source}=scene
  const [hue,light]=lightFor(source.id)
  if(source.id===10)return castFire(c,scene,tip)
  // Reflection stays on the prop. Light in flight has its own trajectory.
  const {x,y}=tip
  const energy=gate(t,.54,1.23,1.55,2.09)
  if(![1,3,8].includes(source.id)){
    glow(c,x,y,58,hue,.43*energy)
    sparkle(c,x,y,16*energy,ivory,2*t)
  }
  if(source.id===9)charge(c,scene,true)
  if([3,5,8].includes(source.id)){
    const start=source.id===3?.71:.69
    const path=trajectory(scene.release(start),837,318,151,84)
    streamer(c,path,(t-start)/(1.46-start),hue,light,.59,9)
  }
  if(source.id===6){
    // Bend a single ribbon from the crown up into the head of the pillar.
    const v=(t-2.06)/(plan.impact-2.15)
    const path=u=>[mix(835,scene.contact.x,u),mix(322,0,u)-106*Math.sin(Math.PI*u)]
    streamer(c,path,v,'#ffb22a',ivory,.64,12)
  }
  if([3,5].includes(source.id)){
    for(let i=-1;i<=1;i++){
      const start=1.64+.055*Math.abs(i)
      const v=(t-start)/(plan.impact-start)
      const up=plan.alt&&source.id===5
      const path=u=>[mix(837,scene.contact.x,u)+i*(up?73:0)*Math.sin(Math.PI*u),
        mix(318,scene.contact.y,u)+(i*103-(up?177:0))*Math.sin(Math.PI*u)]
      streamer(c,path,v,hue,light,.49,11)
    }
  }
}

export function painter(canvas,rigs,mode='full'){
  const c=canvas.getContext('2d')
  if(!c)throw Error('No scene canvas')
  // The unlit and pose views are for review captures. They use the live
  // geometry with no bloom, particles or fabricated in-between frames.
  c.unlit=mode!=='full'
  let current,track
  return (plan,seconds)=>{
    if(current!==plan){current=plan;track=tracking(plan,rigs)}
    const t=Math.min(plan.duration,Math.max(0,seconds))
    const scene=Object.assign(frame(plan,t),track)
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
    c.clearRect(0,0,width,height)
    c.lineJoin=c.lineCap='round'
    if(!c.unlit)stageLight(c,scene)
    if(!plan.draw&&mode!=='pose')spells[scene.source.id](c,scene)
    if(!plan.draw&&!c.unlit)trail(c,scene)
    const pins=scene.actors.map((actor,i)=>drawActor(c,rigs[i],actor,t,plan))
    if(c.unlit)return pins
    if(plan.draw)truce(c,scene)
    else{
      project(c,scene,pins[scene.source===scene.hero?0:1].tip)
      strike(c,scene)
    }
    return pins
  }
}
