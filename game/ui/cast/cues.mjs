import {clamp,ease,mix,gate} from './performance.mjs'
import {noise} from './effects.mjs'
import {trajectory} from './flight.mjs'

// Keep the three throws tied to the existing weapon and sound clock.
// The second take has a longer anticipation, with the same landing beat.
export const eclipseTime=plan=>plan.impact-.88
export function eclipseAt(plan,t){
  const age=t-eclipseTime(plan)
  const pull=ease(t,.42,1.48)
  const phase=age<=0?.90*clamp((t-.38)/(eclipseTime(plan)-.38)):.9+age*.1/.2
  return {x:847.55,y:83.65+52*pull,age,phase}
}

export const rainCount=38
export function rainAt(plan,t,i){
  // Both takes face the same way. Depth changes speed and parallax,
  // never the direction. A silhouette cutout hides each trail as it lands.
  const n=41*i+(plan.alt?127:23)
  const d=.24+.76*noise(n+2)
  const delay=.21+1.16*noise(n+1)
  const age=t-eclipseTime(plan)-delay
  const u=age/(1.14-.55*d)
  if(u<=0||u>=1)return null
  const run=322+259*d,fall=334
  const x0=345+1190*((i+.75*noise(n))/rainCount)
  const v=.84*u+.16*u*u
  return {x:x0-run*v,y:-16+fall*v,angle:Math.atan2(fall,-run),
    depth:d,alpha:gate(u,0,.075,.78,1),seed:n}
}

export const orbLaunch=plan=>plan.alt?1.19:1.1
export function orbAt({plan,t,sample,release}){
  const launch=orbLaunch(plan),arrive=plan.alt?1.59:1.52
  const v=clamp((t-launch)/(arrive-launch))
  const path=trajectory(release(launch),850,326,plan.alt?-87:145,118)
  const pos=t<launch?sample(t).tip:null
  const [x,y]=pos?[pos.x,pos.y]:path(v)
  const grow=ease(t,.28,launch)
  return {x,y,path,v,launch,arrive,grow,
    size:grow*mix(1.9,3.55,ease(v,0,1)),
    phase:(t-.28)/(2.45-.28)}
}
export const pillarStart=plan=>plan.impact-.3
