// Short-lived effects drawn in the same coordinates as the scenery. Geometry is
// sampled from time, never from a frame counter or the global random stream.
import {clamp,mix,ease,pulse} from './performance.mjs'
export const tau=2*Math.PI
export const gold='#ffdb83',ivory='#fffae3'
export function noise(seed){
  const v=Math.sin(seed*127.1+311.7)*43758.5453
  return v-Math.floor(v)
}
export function at(c,x,y,angle,scale,fn){
  c.save()
  c.translate(x,y)
  if(angle)c.rotate(angle)
  if(scale!==1)c.scale(scale,scale)
  fn()
  c.restore()
}
export function tint(c,alpha,fn){
  if(alpha<=0)return
  c.save();c.globalAlpha*=clamp(alpha)
  fn()
  c.restore()
}
const paths=new Map()
export function shape(c,d,fill,stroke,w=2){
  let path=d
  if(typeof d==='string'){
    if(!paths.has(d))paths.set(d,new Path2D(d))
    path=paths.get(d)
  }
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}
}
export function line(c,points,color,w=2){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
export function oval(c,x,y,rx,ry,fill,stroke,w=2,a=0,start=0,end=tau){
  c.beginPath()
  c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),a,start,end)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
// Reuse soft light textures. Rebuilding hundreds of radial gradients in a
// software renderer can otherwise make the impact frame arrive very late.
const halos=new Map()
export function glow(c,x,y,r,color,power=1,ry=r){
  if(c.unlit||power<=0||r<=0||ry<=0)return
  if(!halos.has(color)){
    const canvas=new OffscreenCanvas(160,160)
    const ctx=canvas.getContext('2d')
    const g=ctx.createRadialGradient(80,80,0,80,80,80)
    for(const [s,alpha] of [[0,'ff'],[.12,'c9'],[.36,'68'],[.67,'20'],[1,'00']])g.addColorStop(s,color+alpha)
    ctx.fillStyle=g;ctx.fillRect(0,0,160,160)
    halos.set(color,canvas)
  }
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha*=clamp(power)
  c.drawImage(halos.get(color),x-r,y-ry,r*2,ry*2)
  c.restore()
}
export function sparkle(c,x,y,r,color=ivory,angle=0){
  if(c.unlit)return
  if(r<=0)return
  at(c,x,y,angle,r,()=>shape(c,'M0 -1 L.133 -.17 .86 0 .133 .17 0 1 -.133 .17 -.86 0 -.133 -.17 Z',color))
}
export function gem(c,x,y,r,color,a=0){
  at(c,x,y,a,r/10,()=>{
    shape(c,'M0 -16L9 -1 6 6 0 15 -7 6 -10 -1Z',color,ivory,1.7)
    shape(c,'M0 -14L0 3 -9 -1Z',ivory)
    shape(c,'M0 3L9 -1 0 14Z','#58368590')
  })
}
export function gradient(c,x,y,X,Y,stops){
  const g=c.createLinearGradient(x,y,X,Y)
  for(const [k,v] of stops)g.addColorStop(k,v)
  return g
}
export function ring(c,x,y,rx,ry,color,t,scale=1){
  if(c.unlit)return
  oval(c,x,y,rx,ry,null,color,2*scale)
  oval(c,x,y,rx*.93,ry*.93,null,color+'94',1*scale)
  for(let i=0;i<12;i++){
    const a=t+i*tau/12
    const u=x+rx*Math.cos(a),v=y+ry*Math.sin(a)
    if(i%3===0)sparkle(c,u,v,11*scale,ivory)
    else oval(c,u,v,2.6*scale,2.6*scale,color)
  }
}
// A planar sigil with rotating segments and stationary vanes.
export function seal(c,x,y,r,t,color,light,sides=8){
  if(r<=0)return
  at(c,x,y,0,r/100,()=>{
    oval(c,0,0,99,99,'#2210334c',color,2)
    oval(c,0,0,78,78,null,light,1)
    for(let i=0;i<sides;i++){
      const a=i*tau/sides
      oval(c,0,0,90,90,null,light,3,0,t+a+.055,t+a+tau/sides-.055)
      at(c,0,0,a-t*.49,1,()=>{
        shape(c,'M0 -115L6 -100 0 -82 -6 -100Z',color,light,1.5)
        line(c,[[-8,-70],[0,-78],[8,-70]],light,1.4)
      })
    }
  })
}
export function sparks(c,x,y,age,color,amount=36,spread=180,seed=0,gravity=310){
  if(c.unlit)return
  if(age<0||age>1.55)return
  for(let i=0;i<amount;i++){
    const n=i*9+seed
    const t=age-.12*noise(n)
    const life=.5+.83*noise(n+1)
    if(t<0||t>=life)continue
    const a=tau*noise(n+2)
    const speed=spread*(.35+noise(n+3)*1.3)
    const vx=speed*Math.cos(a),vy=speed*(Math.sin(a)-.52)
    const x0=x+vx*t,y0=y+vy*t+.5*gravity*t*t
    const size=(.9+noise(n+4)*4.7)*(1-t/life)
    const shade=i%4?color:ivory
    if(i%3)line(c,[[x0-vx*.038,y0-(vy+gravity*t)*.038],[x0,y0]],shade,size)
    else sparkle(c,x0,y0,size*2.7,shade,t*4)
  }
}
export function shock(c,x,y,age,color,radius=262){
  if(c.unlit)return
  if(age<0||age>1)return
  const u=1-(1-age)**3
  tint(c,1-age,()=>{
    glow(c,x,y,radius*.92,color,.69*(1-u),86)
    for(const i of [0,1]){
      const r=radius*(u-i*.15)
      if(r>0)oval(c,x,y,r,r*.155,null,i?ivory:color,5*(1-u)+1)
    }
  })
}
export function rays(c,x,y,r,t,color,n=18){
  if(c.unlit)return
  at(c,x,y,t*.19,1,()=>{
    const fill=gradient(c,0,0,0,-r,[[0,color+'aa'],[.48,color+'52'],[1,color+'00']])
    for(let i=0;i<n;i++){
      c.rotate(tau/n)
      const len=r*(.7+.3*noise(i))
      const w=len*(.017+.07*noise(i+5))
      c.fillStyle=fill
      c.beginPath();c.moveTo(0,0);c.lineTo(w,-len);c.lineTo(-w,-len);c.closePath();c.fill()
    }
  })
}
// A stream follows a curved flight path. The head and its residue are
// calculated independently so that a skipped frame never breaks the trail.
export function streamer(c,point,u,color,light,length=.34,size=8){
  if(c.unlit)return
  if(u<0||u>1+length)return
  for(let i=20;i>=0;i--){
    const v=u-i*length/21
    if(v<0||v>1)continue
    const a=point(Math.max(v-length/21,0)),b=point(v)
    const k=1-i/21
    tint(c,k,()=>{
      line(c,[a,b],color,size*k+2)
      line(c,[a,b],light,size*.46*k+1)
    })
  }
  if(u<1){
    const [x,y]=point(u)
    glow(c,x,y,55,color,.83)
    sparkle(c,x,y,14,light)
  }
}
export function leaf(c,x,y,a,r,light){
  at(c,x,y,a,r/10,()=>{
    c.scale(.69+.3*Math.sin(a),1)
    shape(c,'M-12 2 Q-8 -13 13 -2 Q7 10 -12 2Z',light?'#e6fb72':'#56c994','#175641',1.1)
    shape(c,'M-11 2 Q0 0 12 -2 Q8 7 -11 2Z',light?'#70ac31':'#238461')
    line(c,[[-15,3],[5,-1]],'#fcffad',1.2)
  })
}
export function leaves(c,t,alt,front=false){
  if(c.unlit)return
  for(let i=0;i<(front?18:59);i++){
    const n=i+(front?143:43)
    const u=(t-.39-.98*noise(n*14))/(1.47+1.21*noise(n*6))
    if(u<=0||u>=1)continue
    const depth=front?1.51:.76
    const a=6*noise(n*2)+u*10
    const x=mix(1444,-95,u)+242*(noise(n*9)-.5)+61*Math.sin(a)
    const y=220+390*noise(n)+116*Math.sin(u*7+n)-(alt?112:55)*Math.sin(Math.PI*u)
    tint(c,pulse(u,0,.33,1),()=>leaf(c,x,y,a,(6+14*noise(n+1))*depth,i%3))
  }
}
export function land(c,x,y,t,hue){
  if(c.unlit)return
  const a=ease(t,0,.26)
  if(t>0&&t<.52){
    tint(c,1-ease(t,.08,.52),()=>{
      for(const side of [-1,1])for(let i=1;i<6;i++){
        const q=(.23+i*.153)
        glow(c,x+side*(32+88*q*a),y-4-21*q*a,24+q*23,hue,.42,13+17*q*a)
      }
    })
  }
}
