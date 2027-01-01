import {weaponPins} from './kinematics.mjs'
import {clamp,frame,mix} from './performance.mjs'

// Returns positions in stage space. The motion is sampled on the action
// clock, never quantised to the nearest presentation frame. This also makes
// a replay, a skipped frame and an isolated screenshot agree exactly.
export function tracking(plan,rigs){
  const pinned=new Map()
  function sample(t,index=plan.winner===plan.hero?0:1){
    return weaponPins(frame(plan,clamp(t/plan.duration)*plan.duration).actors[index],rigs[index])
  }
  function release(t,index=plan.winner===plan.hero?0:1){
    const key=t+'@'+index
    if(!pinned.has(key)){
      const p=sample(t,index),a=sample(t-.004,index),b=sample(t+.004,index)
      const vx=(b.tip.x-a.tip.x)/.008,vy=(b.tip.y-a.tip.y)/.008
      // Blend swing tangent and pointing direction. A held item uses its
      // orientation alone. A moving edge transfers its lateral velocity.
      const dx=.52*vx+220*p.axis.x,dy=.52*vy+220*p.axis.y
      const length=Math.hypot(dx,dy)||1
      pinned.set(key,{...p,vx,vy,dx:dx/length,dy:dy/length})
    }
    return pinned.get(key)
  }
  const actor=frame(plan,plan.impact).target
  const contact=actor&&{x:actor.x+24*actor.dir,y:actor.y-123,floor:actor.y}
  return {sample,release,contact}
}

// Cubic in stage space. The first control handle follows the weapon and
// the second controls descent. All projectiles have stationary end points.
export function trajectory(pin,x,y,arch,handle=102){
  const a=pin.tip.x,b=pin.tip.y
  const reach=Math.abs(x-a),dir=Math.sign(x-a)
  const cx=a+pin.dx*handle+dir*reach*.12,cy=b+pin.dy*handle
  const ex=mix(a,x,.63),ey=y-arch
  return v=>{
    const u=clamp(v),z=1-u
    const component=(p,q,r,s)=>z*z*z*p+3*z*z*u*q+3*z*u*u*r+u*u*u*s
    return [component(a,cx,ex,x),component(b,cy,ey,y)]
  }
}

export const skips=alt=>alt?[1.23,1.88,2.32,2.67]:[1.23,1.88,2.55]
export function shieldFlight(pin,contact,alt,t){
  const times=skips(alt),last=times.length-1
  let i=0,angle=pin.angle
  const rotation=alt?[10.4,7.3,5.2]:[9.7,6.25]
  while(i<last-1&&times[i+1]<=t){
    angle+=rotation[i]*(times[i+1]-times[i]);i++
  }
  const u=clamp((t-times[i])/(times[i+1]-times[i]))
  const point=clamp((t-times[0])/(times[last]-times[0]))
  const x=mix(pin.tip.x,contact.x,point)
  const radius=37+30*Math.min(1,Math.max(0,(t-times[0])/.21))
  const ground=contact.floor-67
  const a=i===0?pin.tip.y:ground
  const y=mix(a,i===last-1?contact.y:ground,u)
  const h=(alt?[155,98,49]:[168,91])[i]
  return {x,y:y-4*u*(1-u)*h,angle:angle+rotation[i]*(t-times[i]),radius,i}
}
