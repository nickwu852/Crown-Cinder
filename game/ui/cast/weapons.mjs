// Hand-sized props share the shapes and colours on the character sheets.
// The origin is always the grip. The board is to the positive x side.
import {rook} from './materials.mjs'
import {paintItem} from './artifacts.mjs'
import {focus} from './kinematics.mjs'
const ink='#24122b',wine='#672639',gold='#f9af3d',cream='#fff1b9',red='#bf283e'
const slate='#504678',silver='#b7c5f9'
const tau=Math.PI*2
function shape(c,d,fill,stroke=ink,width=3){
  const path=typeof d==='string'?new Path2D(d):d
  c.lineJoin='round';c.lineCap='round'
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path)}
  if(fill){c.fillStyle=fill;c.fill(path)}
}
function oval(c,x,y,rx,ry,color,stroke,width=2){
  const d=new Path2D()
  d.ellipse(x,y,rx,ry,0,0,tau)
  shape(c,d,color,stroke,width)
}
function line(c,d,color,width=2){shape(c,d,null,color,width)}
function facet(c,d,color){shape(c,d,color,null)}
export function shine(c,x,y,r,color,amount){
  if(amount<=0||c.unlit)return
  const fill=c.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,color)
  fill.addColorStop(1,color+'00')
  c.save()
  c.globalCompositeOperation='lighter'
  c.globalAlpha*=Math.min(1,amount)
  c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2)
  c.restore()
}
function star(c,x,y,r,tint){
  c.save()
  c.translate(x,y);c.scale(r,r)
  facet(c,'M0 -1 L.18 -.18 1 0 .18 .16 0 1 -.16 .16 -1 0 -.16 -.18 Z',tint)
  c.restore()
}
function stone(c,x,y,r,tint){
  c.save()
  c.translate(x,y);c.scale(r/10,r/10)
  shape(c,'M0 -14L10 0 0 14 -10 0Z',tint,ink,4)
  facet(c,'M0 -12L-8 0 0 2Z','#fffff3')
  facet(c,'M0 1L9 0 0 13Z','#2b124a80')
  line(c,'M-10 0L0 -14 10 0 0 14Z',cream,1.5)
  c.restore()
}
export function knight(c,x,y,s){
  c.save()
  c.translate(x,y);c.scale(s,s)
  shape(c,'M-14 12Q2 -2 -2 -10L-12 -4 -18 -8 -11 -21 -13 -29 -3 -24Q21 -25 15 12Z','#ed992d',wine,3)
  facet(c,'M-13 -8L-8 -20 -11 -25 0 -20 8 -16 3 -15 6 -8 1 3 -6 9 -11 9Q0 -3 -2 -13Z','#ffef9e')
  line(c,'M6 -21L11 -17 15 -8 16 4',cream,2.5)
  oval(c,-7,-16,1.7,1.9,wine,null)
  shape(c,'M-15 9H16L19 15H-18Z',gold,wine,2)
  line(c,'M-12 11L13 11',cream,1.5)
  c.restore()
}
function handle(c,a,b){
  shape(c,'M-5 21L-5 -20 5 -20 5 21Z',a)
  line(c,'M-4 -9L4 -14M-4 0L4 -5M-4 9L4 4M-4 18L4 13',b,2.2)
  shape(c,'M-7 17H7L6 24H-6Z',gold)
  line(c,'M-5 18H5',cream)
}
function sword(c,id,p){
  const training=id===0||id===7,crystal=id===4
  const length=training?(id===0?108:88):132
  const tip=length+16
  const edge=training?'#ffe9a3':crystal?'#c8fff1':'#fffaff'
  const flat=training?'#cf7834':crystal?'#1bcecb':silver
  const shadow=training?'#904224':crystal?'#137979':'#6862a1'
  if(!c.unlit&&p.trail>0){
    c.save()
    c.globalAlpha=Math.min(.55,p.trail*.45)
    const g=c.createLinearGradient(-82,-tip,1,-tip)
    g.addColorStop(0,flat+'00');g.addColorStop(1,edge+'ca')
    c.beginPath();c.arc(0,0,tip,-2.5,-1.57);c.arc(0,0,tip*.5,-1.57,-2.5,true);c.closePath()
    c.fillStyle=g;c.fill()
    c.restore()
  }
  if(crystal&&paintItem(c,4)){
    const [tx,ty]=focus(id,p)
    shine(c,tx,ty+4,18,edge,.12+p.magic*.21)
    if(!c.unlit)star(c,tx,ty,2+5*p.glint+4*p.magic,edge)
    return
  }
  handle(c,training?'#ac592b':'#342e6e',training?'#ffca69':'#969ce4')
  c.save();c.translate(0,-16);c.scale(1,length/112)
  shape(c,'M-9 0L-9 -91 0 -112 9 -91 9 0Z',flat,ink,4.2)
  facet(c,'M-8 0L-8 -92 0 -111 0 0Z',edge)
  facet(c,'M0 -111L9 -91 7 0 4 0 6 -89Z',shadow)
  if(training){
    line(c,'M-3 -7Q-6 -41 -2 -64L-3 -81M3 -70L1 -75 3 -91','#a85530',1.35)
    line(c,'M3 -14L2 -25 4 -54','#ffd579',1.4)
  }else if(crystal){
    shape(c,'M0 -111L-6 -91 0 -79 6 -92Z','#75fff0','#efffff',1.6)
    facet(c,'M-6 -84L6 -68 3 -54 -7 -60Z','#3fdfca')
    line(c,'M-8 -68L6 -44 -7 -25 5 -12M6 -57L-7 -40','#efffff',1.6)
  }else{
    line(c,'M-4 -80V-6','#e4e0ff',3)
    line(c,'M1 -92V-10',slate,1.6)
  }
  c.restore()
  if(id===7){
    shape(c,'M-24 -13Q-24 -28 -10 -20L-9 -25 0 -19 10 -25 11 -19Q24 -28 24 -13L11 -15 0 -11 -11 -16Z',gold)
    line(c,'M-20 -18L-4 -15M3 -16L18 -19',cream)
  }else if(training){
    shape(c,'M-23 -22H23V-13H-23Z','#d88236')
    line(c,'M-21 -20H20','#ffdf95',3)
    line(c,'M-6 -22L4 -13 M1 -22L10 -13',wine,1.6)
  }else{
    shape(c,'M-31 -9L-23 -25 -8 -21 0 -30 8 -21 23 -25 31 -9 13 -14 0 -8 -13 -14Z',crystal?gold:silver)
    line(c,'M-26 -15L-22 -22 -8 -19 0 -25 8 -19 22 -22 26 -15',edge,2.3)
    stone(c,0,-19,8,crystal?'#10d1bc':gold)
    if(id===2){
      c.save();c.translate(0,27);c.rotate(Math.PI);knight(c,0,0,.42);c.restore()
    }
    if(crystal)stone(c,0,25,6,'#36ded4')
  }
  if(!c.unlit&&(!training||p.magic>.36)){
    shine(c,0,-tip+3,17+9*p.magic,edge,.17+p.magic*.39)
    star(c,0,-tip+1,2+7*p.glint+6*p.magic,edge)
  }
}
export function roundShield(c){
  if(paintItem(c,1))return
  oval(c,0,0,38,38,slate,ink,4)
  oval(c,0,0,34,34,'#935036',silver,4)
  for(let i=-2;i<=2;i++){
    const x=i*12-3,y=Math.sqrt(30*30-x*x)
    c.strokeStyle='#632c25';c.lineWidth=2;c.beginPath();c.moveTo(x,-y);c.lineTo(x,y);c.stroke()
  }
  oval(c,0,0,11,11,silver,ink,3);oval(c,2,3,8,8,'#7a6da1',null)
  oval(c,-3,-4,4,4,'#fcefff',null)
  for(let i=0;i<6;i++){c.rotate(tau/6);oval(c,0,-27,3,3,gold,wine,1.6)}
}
function shield(c,id,p){
  c.translate(-4,-6)
  if(id===1){
    roundShield(c)
    shine(c,-20,-26,14,'#fff5c2',p.magic*.14)
    if(!c.unlit)star(c,-24,-27,4*p.glint+3*p.magic,cream)
    return
  }
  if(id===8){
    rook(c)
    shine(c,-25,-31,15,'#dddfff',p.magic*.23)
    if(!c.unlit)star(c,-25,-31,p.glint*5,cream)
    return
  }
  shape(c,'M0 -50L40 -33 35 9 25 32 0 56 -25 32 -35 9 -40 -33Z',gold,ink,4)
  line(c,'M-35 4L-38 -32 0 -48 37 -32M33 12L24 31 0 53',cream,2.5)
  shape(c,'M0 -42L33 -29 28 9 19 28 0 46 -19 28 -28 9 -33 -29Z','#98192e','#5b0d25',1.7)
  facet(c,'M0 -41L32 -28 27 9 18 28 0 45Z','#5b0d2592')
  knight(c,1,-2,.93)
  line(c,'M-24 -16Q-25 7 -5 26M23 -16Q25 7 5 26',gold,2)
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    c.save();c.translate(s*(23-i*i*1.1),-10+10*i);c.rotate(s*(.6+i*.12))
    oval(c,0,0,2.4,5.5,gold,null);c.restore()
  }
  stone(c,0,-41,6,red);stone(c,0,32,4.5,gold)
  if(c.unlit)return
  shine(c,0,-22,42,'#ffd362',p.magic*.21)
  star(c,-22,-35,8*p.glint+6*p.magic,cream)
}
function scepter(c,p){
  shape(c,'M-4 -72H4L4 47 0 54 -4 47Z','#ab6a39',ink,2.6)
  line(c,'M-1 -68V41',cream,2)
  stone(c,0,49,6,'#dd77ff')
  // Amethyst and turquoise echo the star set in her tiara.
  shape(c,'M-12 -81L-6 -74H6L12 -81 6 -64 0 -58 -6 -64Z','#69258c','#321643',3)
  line(c,'M-10 -79L0 -63 10 -79 M-6 -65H6',gold,2.2)
  stone(c,0,-72,4,'#3fecff')
  c.translate(...focus(9,p))
  shine(c,0,0,50,'#bf65ff',.43+p.magic*.42)
  stone(c,0,0,17,'#a441ec')
  stone(c,0,1,7,'#35e9ff')
  for(const sign of [-1,1]){
    c.save();c.rotate(sign*(.45+.44*Math.sin(p.time*1.2+p.salute*2)))
    oval(c,0,0,36,14,null,wine,5)
    oval(c,0,0,36,14,null,'#ffd370',2.8)
    const a=p.time*2.1*sign+p.salute*3
    stone(c,36*Math.cos(a),14*Math.sin(a),3.3,'#e698ff')
    c.restore()
  }
  if(!c.unlit)star(c,0,-28,6+p.magic*5,'#fff1fc')
}
function relic(c,id,p){
  const sun=id===5
  const theta=p.time*(sun?1.4:2.1)
  c.translate(...focus(id,p))
  shine(c,0,0,50,sun?'#ffb541':'#c350ff',.34+p.magic*.53)
  if(sun){
    for(const sign of [-1,1]){
      c.save()
      c.scale(sign,1);c.translate(15,0)
      c.rotate(-.18*Math.sin(theta*1.7)-p.magic*.54)
      for(let i=0;i<3;i++){
        shape(c,'M0 -9Q19 -9 37 -24Q33 -4 8 2L1 4Z',i===0?'#fffefc':i===1?'#fff0ff':'#decffe','#8f5a84',1.8)
        c.rotate(.19);c.translate(-3,6)
      }
      c.restore()
    }
    oval(c,0,0,23,23,'#ab5933',gold,3)
    oval(c,0,0,19,19,'#613556',cream,1.5)
    stone(c,0,29,6,'#5dceff')
  }else{
    oval(c,0,-2,25,25,'#4b1f869e',null)
    for(const a of [theta,theta+Math.PI]){
      star(c,Math.cos(a)*33,Math.sin(a)*16,5.3,cream)
    }
    oval(c,0,16,27,6,null,'#ffcf61',2)
  }
  knight(c,0,5,sun?.74:1.14)
  star(c,-4,-23,4+p.glint*7,'#fff3c8')
}
export function drawItem(c,id,r,p){
  if(id===9)scepter(c,p)
  else if(id===6||id===5)relic(c,id,p)
  else if(id===1||id===3||id===8)shield(c,id,p)
  else sword(c,id,p)
}
export function drawFinish(c,rig,p){
  const {foot:[x,y],r,id,height:h}=rig
  const t=p.burst
  if(!(t>0&&t<1))return
  const heavy=id===10,leaves=id===7
  const ox=heavy?120:x,oy=heavy?y-5:y-h*.56
  c.save()
  c.globalAlpha=1-t**2
  if(heavy){
    for(const i of [0,1]){
      const s=(t-i*.145)
      if(s>0)oval(c,ox,oy,s*193,s*31,null,i?cream:r.light,3*(1-s)+.5)
    }
  }
  for(let i=0;i<19;i++){
    const theta=i*2.39996
    const distance=h*(.16+.21*((i*7)%13)/13+.17*t)
    const dx=distance*Math.cos(theta)*(heavy?.64:1)
    const dy=heavy?-h*(.14+.43*(i%6)/6)*4*t*(1-t):
      distance*Math.sin(theta)-t*h*.15
    const radius=(3+4*(i%4)/3)*(.33+.67*Math.sin(Math.PI*t))
    const color=i%3?r.light:cream
    if(leaves||heavy){
      c.save();c.translate(ox+dx,oy+dy);c.rotate(theta+5*t)
      facet(c,'M0 -7L3 -1 1 7 -3 1Z',color);c.restore()
    }else star(c,ox+dx,oy+dy,radius,color)
  }
  c.restore()
}
