import {cast,sheets} from '../kit.mjs'
import {skeletons} from './skeletons.mjs'
import {drawItem,drawFinish,shine} from './weapons.mjs'
import {glow,ivory,leaf,oval,sparkle,tint} from './effects.mjs'

const atlases=new Map()
const radians=Math.PI/180
const circle=Math.PI*2
export async function makeRig(id){
  const [sheet,x0,y0,x1,y1,center]=cast[id],r=skeletons[id]
  if(!atlases.has(sheet)){
    const image=new Image()
    image.src='art/'+sheets[sheet]+'.png'
    atlases.set(sheet,image.decode().then(()=>image))
  }
  const image=await atlases.get(sheet)
  const w=x1-x0,h=y1-y0
  const sprite=new OffscreenCanvas(w,h)
  const ctx=sprite.getContext('2d')
  ctx.drawImage(image,x0,y0,w,h,0,0,w,h)
  ctx.setTransform(2,0,0,2,-x0,-y0)

  // Produce independent, tightly bounded textures once at native resolution.
  // Leave all registration points in atlas coordinates so they remain exact
  // for every scale and animation frame.
  function take(vertices){
    if(!vertices)return
    const mask=new Path2D()
    let left=x1,top=y1,right=x0,bottom=y0
    for(let i=0;i<vertices.length;i+=2){
      const x=vertices[i],y=vertices[i+1]
      if(i===0)mask.moveTo(x,y)
      else mask.lineTo(x,y)
      left=Math.min(left,x*2);top=Math.min(top,y*2)
      right=Math.max(right,x*2);bottom=Math.max(bottom,y*2)
    }
    left=Math.max(left,x0);top=Math.max(top,y0)
    right=Math.min(right,x1);bottom=Math.min(bottom,y1)
    mask.closePath()
    const piece=new OffscreenCanvas(right-left,bottom-top)
    const dst=piece.getContext('2d')
    dst.setTransform(2,0,0,2,-left,-top)
    dst.clip(mask)
    dst.drawImage(sprite,x0/2,y0/2,w/2,h/2)
    ctx.globalCompositeOperation='destination-out'
    ctx.fill(mask)
    ctx.globalCompositeOperation='source-over'
    return texture(piece,left,top)
  }
  const crown=take(r.crown),stowed=take(r.stowed),head=take(r.head),mace=take(r.mace)
  const arm=take(r.arm),train=take(r.train),wing=take(r.wing),legs=take(r.legs)
  const chest=texture(sprite,x0,y0)
  return {id,r,height:h/2,foot:[center/2,y1/2],crown,stowed,head,mace,train,wing,arm,legs,chest}
}
function texture(bitmap,x,y){
  return (c,start=-Infinity,end=Infinity)=>{
    const top=Math.max(0,start*2-y)
    const h=Math.min(bitmap.height,end*2-y)-top
    if(h>0)c.drawImage(bitmap,0,top,bitmap.width,h,x/2,(y+top)/2,bitmap.width/2,h/2)
  }
}
function turn(c,[x,y],angle){
  c.translate(x,y)
  c.rotate(angle*radians)
  c.translate(-x,-y)
}
function fill(c,x,y,rx,ry,color,a=0){
  c.beginPath()
  c.ellipse(x,y,rx,ry,a,0,circle)
  c.fillStyle=color
  c.fill()
}
function face(c,id,r,p){
  if(id===10){
    const power=Math.max(0,.18+p.magic*.38+p.glint*.19-p.dark)
    if(power>0)shine(c,230,83,38,'#ff680f',power)
    if(p.dark){
      c.save();c.globalAlpha=.58*p.dark
      c.fillStyle='#2b0913'
      c.fill(new Path2D('M202 62 L228 70 264 59 261 72 235 84 235 110 220 118 218 84 205 74 Z'))
      c.restore()
    }
    return
  }
  const [x1,x2,y,rx,ry]=r.eyes
  if(id<7){
    for(const x of [x1,x2]){
      if(p.blink){
        fill(c,x,y,rx+1,ry+1,'#1a1023')
        fill(c,x,y+2,rx*.96,1.5,'#ffd361')
      }else if(p.dark>.45){
        fill(c,x,y,rx+.65,ry+.4,'#1a1023')
        fill(c,x,y+3,rx*.82,ry*.45,'#e9a947',(x===x1?1:-1)*.26)
      }else{
        shine(c,x,y,rx*2.1,'#ffc24a',.19+p.magic*.22)
      }
    }
    if(id===4)shine(c,189,102,19,'#9bfffd',p.glint*.45+p.magic*.45)
  }else if(p.blink&&id!==8){
    for(const x of [x1,x2]){
      fill(c,x,y,rx+2,ry,id===7?'#ef944c':'#aa5646')
      fill(c,x,y+1.3,rx+1,1.4,'#381836')
    }
  }
}
function foldSmile(c,p){
  // Pip goes quiet after a loss.
  if(p.dark<.25)return
  c.save()
  c.globalAlpha=Math.min(1,p.dark*2)
  c.fillStyle='#ffe3bd'
  c.fill(new Path2D('M170 132 L202 127 201 142 191 149 177 145 Z'))
  c.fillStyle='#3b1d30'
  c.fill(new Path2D('M168 126 L178 124 173 130 Z'))
  c.strokeStyle='#512235';c.lineWidth=2.6
  c.stroke(new Path2D('M174 135 Q182 130 192 136'))
  c.restore()
}
// Capture the actual grip and tip in the destination canvas. Effects use
// these pins after every shoulder, wrist and camera transform.
function weaponTip(c,id,p){
  const offset=id===9?[4*Math.sin(p.time*1.9),-102-p.rise*.45]:
    id===5||id===6?[4+Math.sin(p.time*(id===5?1.4:2.1))*3+12*p.salute,-49-p.rise]:
    id===1||id===3||id===8?[-4,-6]:[0,id===7?-104:id===0?-124:-148]
  return c.getTransform().transformPoint({x:offset[0],y:offset[1]})
}
function arm(c,rig,p,dir,armed){
  const {r,id}=rig
  const [gx,gy]=r.grip,[ex,ey]=r.elbow,[sx,sy]=r.shoulder
  const rad=r.radius
  c.save()
  // Upper arm, forearm and hand rotate around their own pins.
  turn(c,r.shoulder,-dir*p.arm)
  if(id!==10){
    fill(c,sx,sy+7,rad*.74,rad*.89,r.armour)
    rig.arm(c,-Infinity,ey+2)
    fill(c,ex,ey,rad*.82,rad*.75,r.armour)
    turn(c,r.elbow,-dir*p.elbow)
    rig.arm(c,ey-1,gy-rad*.75)
  }else{
    // Chain mail behind the gauntlet when the heavy mace comes up.
    fill(c,156,148,22,15,'#231529',-.31)
    fill(c,157,145,17,10,'#574052',-.31)
    turn(c,r.elbow,-dir*p.elbow)
  }
  c.save()
  c.translate(gx,gy)
  const hand=c.getTransform().transformPoint({x:0,y:0})
  let tip=hand
  // Counter-rotate the wrist, keeping the implement balanced in world space.
  c.rotate((dir*(p.arm+p.elbow+p.angle)-dir*p.lean)*radians)
  if(rig.mace){
    c.translate(-gx,-gy)
    // Pivot the mace toward the viewer. Its foreshortened shaft brings
    // the enlarged flanges forward while the hand stays on the hilt.
    c.save()
    c.translate(120,176)
    c.scale(1,1-.43*p.lift)
    c.translate(-120,-176)
    rig.mace(c,-Infinity,298)
    c.restore()
    c.translate(120,294-118*.43*p.lift)
    c.scale(1+.12*p.lift,1+.04*p.lift)
    c.translate(-120,-294)
    rig.mace(c,293)
    tip=c.getTransform().transformPoint({x:120,y:357})
    shine(c,120,357,54,'#ff6d14',Math.max(0,.16+p.glint*.23+p.magic*.55-p.dark))
    if(p.dark)fill(c,120,357,27,28,'rgba(30,9,24,.7)')
  }else if(armed){
    c.scale(dir,1)
    tip=weaponTip(c,id,p)
    drawItem(c,id,r,p)
  }
  c.restore()
  if(id===10)rig.arm(c)
  else if(!armed||!['buckler','heraldry','tower'].includes(r.instrument)){
    rig.arm(c,gy-rad*.75-1)
  }
  c.restore()
  return {hand,tip}
}
export function drawRig(c,rig,p,armed){
  const {height}=rig
  const size=c.canvas.width
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,size,c.canvas.height)
  const scale=size/(2*height)
  c.setTransform(scale,0,0,scale,size/2,c.canvas.height*.90625)
  const pins=drawFigure(c,rig,p,armed)
  if(armed&&p.mood==='strike'&&p.trail>0)accent(c,rig,p,pins.tip,scale)
}
// Keep capture and check effects in the actor's own canvas, away from the board.
function accent(c,{id,r},p,tip,scale){
  const u=Math.min(1,p.trail)
  c.save()
  c.setTransform(scale,0,0,scale,tip.x,tip.y)
  const shield=[1,3,8].includes(id),spell=[5,6,9,10].includes(id)
  const radius=(shield?47:spell?39:13)+(1-u)*27
  glow(c,0,0,radius*1.85,r.light,u*.43)
  tint(c,u,()=>{
    if(shield||spell){
      const a=p.time*5
      oval(c,0,0,radius,radius,null,r.light,3.4,a,0,2.2)
      oval(c,0,0,radius,radius,null,ivory,2.2,a,3.14,5.34)
    }
    const count=id===10?8:6
    for(let i=0;i<count;i++){
      const a=i*circle/count+p.time*3.1
      const x=(radius+7)*Math.cos(a),y=(radius+7)*Math.sin(a)
      if(id===7)leaf(c,x,y,a,7,i%2)
      else sparkle(c,x,y,6+(i%2?1:5)*u,i%2?ivory:r.light,a)
    }
  })
  c.restore()
}
// A performance can draw straight into the scene without the edges of the
// normal portrait crop. The caller positions and scales the feet.
export function drawFigure(c,rig,p,armed=true){
  const {r,id,foot}=rig,dir=id<7?1:-1
  c.save()
  c.translate(-foot[0],-foot[1]-p.air)
  c.imageSmoothingQuality='high'
  // Boots stay planted except in flight. The actor bends at the belt.
  if(id!==9){
    const [x,y]=r.hip
    fill(c,x-25,y,16,17,r.armour)
    fill(c,x+27,y,16,17,r.armour)
  }
  if(id===10){
    // The left greave is painted behind the flanges in the atlas. Mirror
    // the hidden edge from the other greave, anchored to the planted feet.
    c.save()
    c.translate(483,0)
    c.scale(-1,1)
    c.clip(new Path2D('M258 314L302 312 322 350 316 370 327 394 327 432 258 432Z'))
    rig.legs(c)
    c.restore()
  }
  rig.legs(c)
  c.save()
  c.translate(0,p.crouch)
  turn(c,r.hip,dir*p.lean)
  if(id===8)fill(c,556,260,21,61,'#201c53')
  if(id===9){
    fill(c,876,107,25,45,'#52277d')
    fill(c,892,148,19,36,'#52277d',-.57)
  }
  if(id===5){
    // Root feathers stay tucked under the pauldrons on a full upstroke.
    c.fillStyle='#5d4683'
    c.fill(new Path2D('M401 165 Q426 138 457 146 L436 220 412 223 Q416 185 401 165 M520 165 L551 164 Q572 199 549 252 L531 246 Z'))
    c.fillStyle='#b7a4e0'
    c.fill(new Path2D('M406 167 Q420 142 455 152 Q443 186 418 211 L424 183 Z M523 167 L542 167 Q568 186 548 244 Q535 232 536 197 Z'))
  }
  if(id===10){
    fill(c,163,155,18,18,'#341f34')
    // Folds behind the raised arm. Leave the boot independent of the torso.
    c.fillStyle='#230e21'
    c.fill(new Path2D('M165 141L222 169 210 304 174 318 159 307 143 331 146 223Z'))
    c.fillStyle='#3b081c'
    c.fill(new Path2D('M163 160L183 168 170 269 151 309 154 213Z'))
    c.fillStyle='#510b1d'
    c.fill(new Path2D('M162 171L173 187 154 286Z'))
  }
  c.save()
  if(id===9){
    // The knot tracks the back of the head even in the deepest bow.
    turn(c,r.neck,dir*p.nod)
    turn(c,r.pivot,-dir*p.nod)
  }
  turn(c,r.pivot,dir*p.train)
  rig.train(c)
  c.restore()
  if(rig.wing){
    c.save()
    turn(c,r.wingPivot,-p.train*.82)
    rig.wing(c)
    c.restore()
  }
  if(!armed)rig.stowed?.(c)
  const [nx,ny]=r.neck
  fill(c,nx,ny+1,id===10?36:26,15,r.cloth)
  rig.chest(c)
  c.save()
  turn(c,r.neck,dir*p.nod)
  rig.head(c)
  face(c,id,r,p)
  if(id===7)foldSmile(c,p)
  c.restore()
  if(rig.crown){
    c.save()
    c.translate(0,-4-p.rise*.5-3*Math.sin(p.phase*1.4))
    turn(c,[910,49],-2*Math.sin(p.phase)+p.nod*.27)
    rig.crown(c)
    shine(c,914,49,28,'#ffb537',p.glint*.64+p.magic*.34)
    c.restore()
  }
  const pins=arm(c,rig,p,dir,armed)
  c.restore()
  drawFinish(c,rig,p)
  c.restore()
  return pins
}
