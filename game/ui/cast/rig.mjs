import {loadSpell,stamp} from './spell-art.mjs'
import {loadItem} from './artifacts.mjs'
import {focus} from './kinematics.mjs'
import {lowerBody,drape} from './joints.mjs'
import {cast,sheets} from '../kit.mjs'
import {skeletons} from './skeletons.mjs'
import {drawItem,drawFinish,shine} from './weapons.mjs'
import {glow,ivory,leaf,line,oval,sparkle,tint,shape} from './effects.mjs'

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
  const [image]=await Promise.all([atlases.get(sheet),loadItem(id),loadSpell(id)])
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
  const offhand=take(r.offhand?.mask)
  const arm=take(r.arm),train=take(r.train),wing=take(r.wing),legs=id===9?null:take(r.legs)
  if(id===1){
    ctx.clearRect(317,194,14,17)
    ctx.clearRect(466,271,13,12)
    ctx.clearRect(333,271,15,12)
  }
  if(id===4)ctx.clearRect(226,133,7,9)
  if(id===7)ctx.clearRect(249,157,13,29)
  if(id===10){
    // Remove the remaining plate edges behind the detached mace and cuff.
    ctx.clearRect(38,131,63,166)
    ctx.clearRect(89,183,54,107)
    ctx.clearRect(34,300,112,132)
    ctx.clearRect(146,372,13,48)
  }
  const chest=texture(sprite,x0,y0)
  return {id,r,height:h/2,foot:[center/2,y1/2],crown,stowed,head,mace,train,wing,arm,offhand,legs,chest}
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
  const [x,y]=focus(id,p)
  return c.getTransform().transformPoint({x,y})
}
// Cover only the cloth and mail previously hidden behind the near arm.
function sleeveLining(c,id){
  if(id===6){
    shape(c,'M842 207L869 197 882 205 883 245 854 261 849 228Z','#250e5e')
    shape(c,'M848 210L865 201 866 236 854 248Z','#5c1ba6')
    shape(c,'M860 241L880 232 880 251 851 260Z','#371279')
    sparkle(c,857,226,6,'#ffcc60')
  }else if(id===9){
    shape(c,'M842 146L853 150 867 190 875 241 844 240 839 178Z','#2d1049')
    shape(c,'M850 154L861 182 872 225 867 228Z','#7e31b1')
    line(c,[[840,164],[853,202],[860,237]],'#e9a649',3)
  }else if(id===10){
    shape(c,'M284 162L304 154 332 186 339 222 341 279 302 281 278 264 298 199Z','#200f22')
    shape(c,'M287 167L322 185 334 197 337 223 303 188Z','#8b0e26')
    shape(c,'M303 211L334 245 339 259 304 235Z','#500d1f')
  }
}

function freeArm(c,rig,p,dir){
  const {shoulder,elbow,radius}=rig.r.offhand
  c.save()
  turn(c,shoulder,dir*p.open)
  // Overlap the cut at the elbow. The fist follows its own delayed arc.
  fill(c,shoulder[0],shoulder[1]+9,radius*.78,radius*.94,rig.r.armour)
  rig.offhand(c,-Infinity,elbow[1]+3)
  fill(c,...elbow,radius*.84,radius*.84,rig.r.armour)
  turn(c,elbow,-dir*p.bend)
  rig.offhand(c,elbow[1]-3)
  c.restore()
}
function arm(c,rig,p,dir,armed){
  const {r,id}=rig
  const [gx,gy]=r.grip,[ex,ey]=r.elbow,[sx,sy]=r.shoulder
  const rad=r.radius
  c.save()
  // Upper arm, forearm and hand rotate around their own pins.
  turn(c,r.shoulder,-dir*p.arm)
  if(id!==10){
    // Armour tucked under the sleeve and a short leather cuff at the wrist.
    fill(c,sx,sy+5,rad*.87,rad*.91,r.armour)
    c.beginPath();c.moveTo(sx,sy+4);c.lineTo(ex,ey)
    c.lineCap='round';c.lineWidth=rad*1.49;c.strokeStyle=r.armour;c.stroke()
    if([4,5,6].includes(id)){
      // Cuff facing and scallop, visible above the rotating bracer.
      c.lineWidth=rad*.94
      c.strokeStyle=id===4?'#0d877d':id===5?'#b4a2ce':'#592aa8';c.stroke()
      fill(c,sx,sy+9,rad*.95,4,id===4?'#ebceae':'#f4ba53',-.26)
    }
    rig.arm(c,-Infinity,ey+2)
    fill(c,ex,ey,rad*.82,rad*.75,r.armour)
    turn(c,r.elbow,-dir*p.elbow)
    c.beginPath();c.moveTo(ex,ey);c.lineTo(gx,gy)
    c.lineWidth=rad*1.42;c.strokeStyle=r.armour;c.stroke()
    rig.arm(c,ey-2,gy-rad*.66)
    fill(c,gx,gy-rad*.31,rad*.82,rad*.85,r.armour)
  }else{
    // Chain mail behind the gauntlet when the heavy mace comes up.
    fill(c,161,144,26,18,'#231529',-.51)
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
    if(!p.thrown)drawItem(c,id,r,p)
  }
  c.restore()
  if(id===10)rig.arm(c)
  else if(p.thrown||!armed||!['buckler','heraldry','tower'].includes(r.instrument)){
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
  if(armed&&!c.unlit&&p.mood==='strike'&&p.trail>0)accent(c,rig,p,pins.tip,scale)
}
// Keep capture and check effects in the actor's own canvas, away from the board.
function accent(c,{id,r},p,tip,scale){
  const u=Math.min(1,p.trail)
  c.save()
  c.setTransform(scale,0,0,scale,tip.x,tip.y)
  // Compact echoes on captures, checks and promotions stay inside
  // the actor's own surface. The large finales remain in the theatre.
  if(id===9)tint(c,u,()=>stamp(c,'orb',p.accent,0,0,1.28))
  if(id===10)tint(c,u,()=>stamp(c,'void',p.accent,0,0,1.35))
  if(id===6)tint(c,u,()=>{
    // Terminate the short column in a star, away from the actor crop.
    const k=.86
    stamp(c,'pillar',p.accent,0,0,k)
    glow(c,0,-194*k,45,'#ffb72e',.76,21)
    oval(c,0,-194*k,29,5,null,ivory,2)
    sparkle(c,0,-194*k,17,ivory)
  })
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
  lowerBody(c,rig,p,dir)
  c.save()
  c.translate(dir*p.sway,p.crouch)
  turn(c,r.hip,dir*p.lean)
  // Pip’s hind leg originally occluded the base of his brush.
  if(id===7){
    c.fillStyle='#612337'
    c.fill(new Path2D('M222 233L257 222 272 263 258 300 224 281Z'))
    c.fillStyle='#b13921'
    c.fill(new Path2D('M236 246L266 228 258 255 270 273 248 283Z'))
  }
  if(id===8){
    // The train clears the front boot when the defender steps back.
    fill(c,556,256,21,56,'#201c53')
    c.fillStyle='#171343'
    c.fill(new Path2D('M454 195L497 203 475 247 451 281 432 270Z'))
    c.fillStyle='#13277c'
    c.fill(new Path2D('M456 209L444 273 463 264Z'))
  }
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
  if(id===8){
    // A short fold bridges the two halves of the tunic during the brace.
    c.fillStyle='#221432'
    c.fill(new Path2D('M455 219L522 220 537 258 506 260 492 268 466 262 451 258Z'))
  }
  if(id===10){
    // Tabard backing between the separate greaves and the belt.
    c.fillStyle='#211122'
    c.fill(new Path2D('M176 289L302 287 292 330 268 330 260 355 226 337 204 326 176 329Z'))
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
  drape(c,rig.train,r.drape,dir*p.fold,dir*p.tipFold)
  c.restore()
  if(rig.wing){
    c.save()
    turn(c,r.wingPivot,-p.train*.82)
    drape(c,g=>{
      // The wing on the far side was painted around a bent forearm.
      // Replace the missing pinions in wing space, behind the lifted hand.
      const feathers=[
        ['M535 167Q563 164 568 210L575 259 565 289 546 260 534 228Z','#29183f'],
        ['M536 173Q565 182 570 221L570 262 565 281 544 244Z','#795ba1'],
        ['M535 174Q560 203 562 254Q544 244 541 213Z','#b4a0e1'],
        ['M546 184Q565 195 573 235L565 248 551 223Z','#937cc6'],
        ['M548 184Q571 202 568 236Q556 228 550 209Z','#cfb4e7'],
        ['M549 180L553 206 561 216 560 200Z','#f3deff']
      ]
      for(const [path,fill] of feathers)shape(g,path,fill)
      rig.wing(g)
    },[[561,210],[571,257]],-.83*p.fold,-.9*p.tipFold)
    c.restore()
  }
  if(id===0&&armed){
    // Edge of the scarf hidden by the wooden sword in its sling.
    c.fillStyle='#4a172b'
    c.fill(new Path2D('M72 204L83 199 97 192 113 181 115 191 98 212 91 210Z'))
    c.fillStyle='#bd1333'
    c.fill(new Path2D('M79 204L98 194 107 191 99 201 94 207Z'))
  }
  if(!armed)rig.stowed?.(c)
  if(id===5||id===6||id===4){
    // Bound sleeve under the far shoulder, visible when the palm turns up.
    const [x,y]=r.shoulder
    const col=id===5?'#b7a7d9':id===6?'#49278a':'#157873'
    fill(c,x-3,y+5,12,16,r.armour)
    fill(c,x-5,y+1,10,15,col)
    c.fillStyle=col
    c.fill(new Path2D('M'+(x-10)+' '+(y+1)+'l10 3 3 12 -10 3Z'))
  }
  const [nx,ny]=r.neck
  fill(c,nx,ny+1,id===10?36:26,15,r.cloth)
  if(id===9){
    drape(c,g=>{
      sleeveLining(g,id)
      rig.chest(g)
    },[[813,183],[813,261]],p.hem,p.fringe)
  }else{
    if(rig.offhand)sleeveLining(c,id)
    rig.chest(c)
  }
  if(rig.offhand)freeArm(c,rig,p,dir)
  c.save()
  turn(c,r.neck,dir*p.nod)
  rig.head(c)
  face(c,id,r,p)
  if(id===7)foldSmile(c,p)
  c.restore()
  if(rig.crown){
    c.save()
    c.translate(0,-4-p.rise*.38-3*Math.sin(p.phase*1.4))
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
