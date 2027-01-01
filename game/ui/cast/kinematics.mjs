// Registration is in half-size atlas pixels. The sole stays on the stage
// while the pelvis moves, unless the performer is explicitly airborne.
import {skeletons} from './skeletons.mjs'

export const rad=Math.PI/180
const rotate=(x,y,a)=>[x*Math.cos(a*rad)-y*Math.sin(a*rad),x*Math.sin(a*rad)+y*Math.cos(a*rad)]
const turn=([x,y],[cx,cy],a)=>{
  const [u,v]=rotate(x-cx,y-cy,a)
  return [cx+u,cy+v]
}

// Tip, boss or floating focus, measured from the grip. Positive X points
// toward the other player. Use this definition for the artwork AND flight.
export function focus(id,p){
  if(id===10)return [1,137-118*.43*p.lift+63*(1+.04*p.lift)]
  if(id===9)return [4*Math.sin(p.time*1.9),-102-p.rise*.45]
  if(id===5||id===6)return [4+Math.sin(p.time*(id===5?1.4:2.1))*3+12*p.salute,-49-p.rise]
  if(id===4)return [-1.86,-147.56]
  if(id===1||id===3||id===8)return [-4,-6]
  return [0,id===7?-104:id===0?-124:-148]
}

// Forward kinematics with the same shoulder, elbow and belt transforms as
// drawFigure. Can be sampled at a past/future time without drawing a frame.
export function weaponPins({id,p,x,y,size},{foot,height}){
  const r=skeletons[id],dir=id<7?1:-1
  const wrist=turn(r.grip,r.elbow,-dir*p.elbow)
  const fore=turn(wrist,r.shoulder,-dir*p.arm)
  const [gx,gy]=turn(fore,r.hip,dir*p.lean)
  const s=size/height
  const hand={x:x+s*(gx-foot[0]+dir*p.sway),y:y+s*(gy-foot[1]-p.air+p.crouch)}
  const [fx,fy]=focus(id,p)
  const [dx,dy]=rotate(dir*fx,fy,dir*p.angle)
  const tip={x:hand.x+s*dx,y:hand.y+s*dy}
  const length=Math.hypot(dx,dy)||1
  return {hand,tip,axis:{x:dx/length,y:dy/length},angle:dir*p.angle*rad}
}

// The two legs have independent thigh, knee, ankle and boot controls.
// Work from the planted ankle up. In flight pull the trailing heel back
// first, then point the toe. Shins and boots never change length.
export function stride(id,p,i){
  const leg=skeletons[id].stance[i]
  const dir=id<7?1:-1,lead=i===(dir>0?1:0)
  const [kx,ky,ax,ay]=leg
  const spring=Math.max(0,Math.min(1,p.air/32))
  const lift=spring*(lead?p.lead:p.heel)
  const dx=dir*lift*(lead?.61:-.81),dy=-lift*.53
  const slant=dir*(p.sway*.27+Math.max(-5,p.crouch)*(lead?.86:.49)+lift*(lead?.14:1.1))
  const knee=turn([kx,ky],[ax,ay],slant)
  const boot=dir*lift*(lead?-.7:1.57)
  return {dx,dy,boot,slant,knee:[knee[0]+dx,knee[1]+dy],ankle:[ax+dx,ay+dy]}
}
