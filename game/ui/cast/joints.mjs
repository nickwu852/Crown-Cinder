import {stride,rad} from './kinematics.mjs'

// The artwork contains hidden areas at the knuckles, knee guards and
// under the coat. Small overlapping plates cover these as joints open.
function patch(c,x,y,w,h,fill){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,2*Math.PI)
  c.fillStyle=fill
  c.fill()
}
function around(c,x,y,angle){
  c.translate(x,y);c.rotate(rad*angle);c.translate(-x,-y)
}
export function lowerBody(c,rig,p,dir){
  const {r,id}=rig
  if(!r.stance)return
  // A rigid section is sourced directly from the atlas on either side of
  // the split. The front greave covers the hidden edge where the mace was.
  const section=(i,y0,y1)=>{
    c.save()
    const left=i?r.split:0,right=i?1200:r.split
    c.beginPath();c.rect(left,y0,right-left,y1-y0);c.clip()
    if(id===10&&!i){
      c.save()
      c.translate(483,0);c.scale(-1,1)
      c.clip(new Path2D('M258 314L302 312 322 350 316 370 327 394 327 432 258 432Z'))
      rig.legs(c)
      c.restore()
    }
    if(id===10&&!i){c.beginPath();c.rect(160,0,100,450);c.clip()}
    rig.legs(c,y0,y1)
    c.restore()
  }
  for(const i of [0,1]){
    const [kx,ky,ax,ay,width]=r.stance[i]
    const {knee:[x,y],dx,dy,boot,slant}=stride(id,p,i)
    const upperX=kx+dir*p.sway
    const upperY=Math.min(ky-11,r.hip[1]-7)+p.crouch
    // The thigh tucks under the coat. Keep rigid greaves on top of the
    // joint, paint links behind it, never slide the soles during a brace.
    c.save()
    c.lineCap='round';c.lineWidth=width*1.58
    c.strokeStyle=r.armour;c.beginPath()
    c.moveTo(upperX,upperY);c.lineTo(x,y);c.stroke()
    c.restore()
    c.save()
    c.translate(x-kx,y-ky)
    const rotation=Math.atan2(upperX-x,Math.max(13,y-upperY))/rad
    around(c,kx,ky,Math.max(-28,Math.min(28,rotation)))
    section(i,230,ky+5)
    c.restore()
    c.save()
    c.translate(dx,dy)
    patch(c,ax,ay,width*.8,8,r.armour)
    c.save()
    around(c,ax,ay,slant)
    section(i,ky-6,ay+5)
    c.restore()
    around(c,ax,ay,boot)
    section(i,ay-3,458)
    c.restore()
  }
}

// A train is a chain with a fixed root and two articulated sections. In
// each section the long axis follows the bone, the cross-section stays
// continuous with the preceding cut. Adjacent strips share the very same
// edge even on a sharp bend. No gap can open along the middle of a tail.
export function drape(c,draw,joints,first,last){
  const [a,b]=joints
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  const part=(lo,hi,d,dx,dy)=>{
    c.save()
    c.translate(...a);c.rotate(angle)
    c.translate(dx,dy)
    c.transform(Math.cos(d),Math.sin(d),0,1,0,0)
    c.beginPath();c.rect(lo-.52,-350,hi-lo+1.04,700);c.clip()
    c.rotate(-angle);c.translate(-a[0],-a[1])
    draw(c)
    c.restore()
  }
  const root=first*rad,end=(first+last)*rad
  part(-440,0,0,0,0)
  part(0,length,root,0,0)
  part(length,440,end,length*(Math.cos(root)-Math.cos(end)),length*(Math.sin(root)-Math.sin(end)))
}
