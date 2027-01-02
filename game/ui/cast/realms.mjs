import {orbAt,orbLaunch} from './cues.mjs'
import {stamp} from './spell-art.mjs'
import {mix,clamp,pulse,gate,ease} from './performance.mjs'
import {at,glow,tint,shape,gradient,oval,line,seal,ring,streamer,tau,gold,ivory,gem,sparkle,leaves,noise,sparks,rays} from './effects.mjs'

// The spirit faces left. Angles are degrees from the downward vertical.
// Each key is a point in a single bound. Interpolate rotations, so the
// lengths of the limb segments do not change when a paw folds under.
function angles(keys,u){
  let i=1
  while(i<keys.length-1&&keys[i][0]<u)i++
  const a=keys[i-1],b=keys[i],f=clamp((u-a[0])/(b[0]-a[0]))
  return a.slice(1).map((v,j)=>mix(v,b[j+1],f*f*(3-2*f)))
}
const fore=[
  [0, 32,-21,-63], [.20, 51,-2,68], [.40, 25,-48,28],
  [.59,-17,-70,-79],[.74,2,-46,-16],[.90,-11,-31,-67],[1,32,-21,-63]
]
const hind=[
  [0,-62,46,-40],[.24, 27,85,48],[.46, 46,98,96],
  [.71,-7,71,8],[.87,-58,34,-36],[1,-62,46,-40]
]
function leg(c,x,y,u,front,far){
  const shade=far?'#167e73':'#3dd697',fur=far?'#27b58b':'#9cffbf'
  const rim=far?'#80e0bc':'#fff6af'
  const [a,b,d]=angles(front?fore:hind,u)
  const bones=front?[[a,28,9],[b,35,5],[d,15,5]]:[[a,36,12],[b,31,7],[d,24,5]]
  const joints=[[x,y,front?13:20]]
  for(const [angle,len,v] of bones){
    const rad=angle*Math.PI/180
    x+=Math.sin(rad)*len;y+=Math.cos(rad)*len
    joints.push([x,y,v])
  }
  // A continuous contour over the joints, with a restrained inner shadow.
  function side(i,k){
    const a=joints[Math.max(0,i-1)],b=joints[Math.min(3,i+1)]
    const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const [X,Y,W]=joints[i]
    return [X+k*W*(b[1]-a[1])/l,Y-k*W*(b[0]-a[0])/l]
  }
  const p=new Path2D()
  p.moveTo(...side(0,-1))
  p.quadraticCurveTo(...side(1,-1.55),...side(2,-.93))
  p.lineTo(...side(3,-1))
  p.quadraticCurveTo(x-17,y-3,x-14,y+5)
  p.quadraticCurveTo(x-6,y+9,x+4,y+5)
  p.lineTo(...side(2,1.25))
  p.lineTo(...side(1,1))
  p.quadraticCurveTo(...side(0,1.55),...side(0,1))
  const [X,Y,W]=joints[0]
  p.quadraticCurveTo(X+2,Y-1.77*W,...side(0,-1))
  shape(c,p,fur,rim,1.8)
  c.save();c.clip(p)
  const under=new Path2D()
  under.moveTo(...side(0,.79));under.lineTo(...side(1,.1));under.lineTo(...side(2,.2))
  under.lineTo(x+3,y);under.lineTo(...side(2,2));under.lineTo(...side(1,2))
  under.closePath();shape(c,under,shade);c.restore()
  oval(c,X,Y,W*.98,W*.93,fur)
  if(!far){
    line(c,[[x-14,y+1],[x-10,y+3],[x-7,y+1],[x-5,y+3]],'#fffdd2',2.5)
    line(c,[[X-6,Y-3],[X-3,Y-8],[X+5,Y-11]],'#d8ffac',3)
  }
}
// Sample a constant-length centreline and offset its two sides along the
// local normal. The last tuft catches up long after the root turns.
function plume(c,x,y,t,j,bend){
  const upper=[],lower=[],stripe=[],warm=[]
  const length=191-31*Math.abs(j)
  const n=22,open=j*.40
  const grad=j===0?'#70e897':j<0?'#30c99e':'#2eb988'
  for(let q=0;q<=n;q++){
    const s=q/n,phase=6.7*(t-.42*s)+j*.51
    const theta=open-.13-.49*Math.cos(tau*s-.27)+(.21+.27*s)*Math.sin(phase)-
      .42*s**4+bend*(1-1.7*s)
    const dx=Math.cos(theta),dy=Math.sin(theta)
    const width=q===n?0:12*(1-s)+24*Math.sin(Math.PI*s)**.78
    const pt=f=>[x-dy*f*width,y+dx*f*width]
    upper.push(pt(-1));lower.push(pt(1))
    stripe.push(pt(.08+.18*Math.sin(4*s)))
    warm.push(pt(-.46+.25*Math.sin(5*s)))
    x+=dx*length/n;y+=dy*length/n
  }
  function patch(points,color,stroke,w){
    const p=new Path2D()
    for(const [u,v] of points)p.lineTo(u,v)
    p.closePath();shape(c,p,color,stroke,w)
  }
  const all=upper.concat(lower.slice().reverse())
  patch(all,grad,'#144c54',6.4)
  patch(all,grad,'#fff6af',2.3)
  patch(upper.slice(2,18).concat(warm.slice(2,18).reverse()),j===0?'#bcff8f':'#99ec99')
  patch(warm.slice(1,12).concat(stripe.slice(4,14).reverse()),'#248f7a')
  patch([upper[16],...upper.slice(17),...lower.slice(14).reverse(),stripe[17],
    lower[11],stripe[14],warm[11],stripe[16],warm[14]],ivory)
  patch([warm[16],stripe[18],stripe[21],stripe[16],warm[13]],'#eeffc5')
}
// Use a local grid for fur and paws. The spell haze stays on the stage.
const brush=new Map()
function spirit(c,x,y,t,scale,angle,u){
  const small=scale<.9,key=Number(small)
  if(!brush.has(key)){
    const grid=small?1.85:2.06
    const art=new OffscreenCanvas(Math.ceil(450/grid),Math.ceil(448/grid))
    const stamp=new OffscreenCanvas(art.width*4,art.height*4)
    stamp.getContext('2d').imageSmoothingEnabled=false
    brush.set(key,{art,stamp,grid})
  }
  const {art,stamp,grid}=brush.get(key)
  const g=art.getContext('2d')
  g.resetTransform()
  g.clearRect(0,0,art.width,art.height)
  g.scale(1/grid,1/grid);g.translate(168,233)
  g.lineJoin=g.lineCap='round'
  g.unlit=c.unlit
  fur(g,t,angle,u)
  const ink=stamp.getContext('2d')
  ink.clearRect(0,0,stamp.width,stamp.height)
  ink.drawImage(art,0,0,stamp.width,stamp.height)
  glow(c,x,y,204,'#8afaab',.44,125)
  at(c,x,y,angle,scale,()=>{
    c.imageSmoothingQuality='high'
    c.drawImage(stamp,-168,-233,art.width*grid,art.height*grid)
  })
}
function fur(c,t,angle,u){
  const pale='#fff6af',wave=Math.sin(Math.PI*u),tuck=Math.cos(tau*u)
  const cx=-44-10*wave,cy=-1-6*Math.sin(tau*u)
  const hx=46+15*wave,hy=-1+8*Math.sin(tau*u+.18)
  for(const j of [-1,1,0])plume(c,hx+5,hy-2,t,j,.22*Math.sin(tau*u-.45))
  for(const far of [true,false]){
    if(!far){
      const p=new Path2D()
      p.moveTo(cx-20,cy-26)
      p.bezierCurveTo(cx+19,cy-29,6,-16-30*tuck,hx-11,hy-25)
      p.bezierCurveTo(hx+39,hy-38,hx+37,hy+35,hx,hy+29)
      p.bezierCurveTo(hx-34,hy+21,-9,11-18*tuck,cx+12,cy+32)
      p.bezierCurveTo(cx-22,cy+45,cx-34,cy+9,cx-20,cy-26)
      shape(c,p,'#109371','#104461',6)
      shape(c,p,'#43cc87',pale,2.45)
      const bib=new Path2D()
      bib.moveTo(cx-16,cy-13);bib.quadraticCurveTo(3,5-24*tuck,hx+2,hy-22)
      bib.lineTo(hx-22,hy+4);bib.quadraticCurveTo(1,9-18*tuck,cx+4,cy+27)
      bib.closePath();shape(c,bib,'#aeff9d')
      at(c,cx+1,cy,0,1,()=>{
        shape(c,'M-19 -15 L22 -17 16 -12 31 -8 16 -6 21 1 6 6 11 12 -1 15 -7 30 -16 20Z','#159773')
        shape(c,'M-17 -21L4 -17 12 -18 10 -11 20 -9 5 -4 7 1 -6 3Z','#f4ffa9')
      })
    }
    const lag=(far?-.082:.024)*Math.sin(Math.PI*u)
    leg(c,cx+(far?8:-4),cy+13,clamp(u+lag),true,far)
    leg(c,hx+(far?9:-2),hy+5,clamp(u-lag),false,far)
  }
  at(c,cx-19-6*wave,cy-15-.5*Math.sin(tau*u),-.09-angle*.59-.09*Math.sin(tau*u+.5),1,()=>{
    const head='M-48 7 L-42 -17 -43 -63 -9 -35 36 -65 31 -24 45 -6 32 -7 42 6 28 5 32 15 13 14 20 25 8 23 7 42 -5 35 -12 46 -36 27 -65 19 -72 10Z'
    shape(c,head,'#78f5ae','#184750',7)
    shape(c,head,'#78f5ae','#fffcd1',2.4)
    shape(c,'M-40 -14L-18 -28 -3 -23 26 -30 18 -13 31 -5 7 -9 13 2 -14 -8 -23 1Z','#20bf89')
    shape(c,'M-43 4L-17 11 28 -4 8 16 16 16 -12 43 -29 27 -62 18 -69 10Z',ivory)
    shape(c,'M-37 -52 L-18 -32 -34 -29ZM10 -29L30 -54 21 -21Z','#0e7365')
    shape(c,'M-41 -8Q-30 0 -14 -6 Q-26 12 -41 -8 M-70 10 L-58 9 -64 16Z','#165747')
    shape(c,'M-11 6 L19 -7 12 1 26 0 13 9 23 9 7 18 -9 16Z','#ffffdd')
    shape(c,'M-36 -44L-24 -33 -33 -31Z M16 -29L27 -45 21 -25Z','#ffbb78')
    shape(c,'M-14 -2L-2 -8 -6 -1ZM-27 -21L-19 -34 -15 -23Z',pale)
    line(c,[[-48,19],[-40,21],[-34,18]],'#13565c',1.9)
    sparkle(c,-22,-22,6,ivory)
  })
}

export function wood(c,{t,plan,contact,release}){
  const {impact,alt}=plan
  leaves(c,t,alt)
  const start=alt?1.035:1.112
  const u=clamp((t-start)/(impact-start))
  const pin=release(start)
  const pos=v=>{
    const hop=alt?Math.sin(tau*v)**2:4*v*(1-v)*(1.16-.32*v)
    // Sweep away from Pip’s ears before the three tails fan out.
    // The accelerated first stride eases into the long airborne reach.
    const run=v-.07*Math.sin(Math.PI*v)+.041*Math.sin(tau*v)+1.92*v*(1-v)**5
    const bow=Math.sin(Math.PI*v)
    const lane=alt?66*bow:0
    const x=mix(pin.tip.x,contact.x+90,run)
    const y=mix(pin.tip.y,contact.y,v)-lane-(alt?69:106)*hop
    return [x+pin.dx*14*bow,y+pin.dy*12*bow]
  }
  for(let j=-1;j<=1;j++){
    streamer(c,v=>{const [x,y]=pos(v);return [x,y+j*31+17*Math.sin(v*9+j)]},
      (t-start)/(impact-start),'#1ef39a','#fcffb6',.55,5)
  }
  const [x,y]=pos(u)
  tint(c,gate(t,start,start+.34,impact-.1,impact+.06),()=>{
    const a=pos(u-.005),b=pos(u+.005)
    const tangent=Math.atan2(a[1]-b[1],a[0]-b[0])
    const tilt=(alt?.165:.32)*Math.tanh(tangent*(alt?1.8:1.33))
    const phase=alt?(2*u)%1:u
    const size=(alt?1.13:1.26)+.22*Math.sin(Math.PI*u)
    spirit(c,x,y,t,size*(.17+.83*ease(u,0,.273)),tilt,phase)
    if(alt){
      // Give the smaller spirit its own lane below the tail fan.
      const late=clamp((u-.134)/.91)
      const X=x+109-43*Math.sin(Math.PI*u)
      const Y=y+207+14*Math.sin(2*tau*late)-28*tilt
      tint(c,gate(u,.19,.32,.81,.98),()=>spirit(c,X,Y,t-.16,.62,tilt*.68,(2*late)%1))
    }
  })
  if(alt&&t>1.72&&t<2.1)glow(c,845,464,134,'#a6f784',pulse(t,1.72,1.84,2.1),14)
  for(let i=0;i<42;i++){
    const n=i*19
    const x=200+1280*noise(n),y=510-noise(n+1)*355-45*Math.sin(1.3*t+n)
    const s=pulse(t,.2+noise(n)*.6,1.74+noise(n),3.62)
    glow(c,x,y,21,'#9fff45',s*.9)
    sparkle(c,x,y,(3+noise(n+2)*8)*s,ivory)
  }
}

// The citadel echoes the heraldry on Aldric's shield. The masonry rises
// from the parapet block by block before a shockwave runs across the floor.
function tower(c,x,y,height,seat,s,light,central,t){
  if(seat<=0)return
  at(c,x,y,0,s,()=>{
    const h=height/s,w=central?80:50
    c.beginPath();c.rect(-w-30,-h-141,2*w+60,h+143);c.clip()
    // The full tower, including its door, moves through a fixed opening.
    // Leave enough foundation below ground for the small recoil.
    c.translate(0,-h+(h+126)*(1-seat))
    const blue='#143a82',dark='#132559'
    const fill=gradient(c,-w,0,w,0,[[0,dark],[.15,blue],[.42,'#3580d9'],[.57,blue],[1,dark]])
    c.fillStyle=fill;c.fillRect(-w,0,w*2,h+28)
    for(let i=7;i<h;i+=26){
      const offset=i%52===7?17:31
      for(let n=-2;n<=2;n++){
        const x0=Math.max(-w+3,n*41-offset),x1=Math.min(w-3,n*41+38-offset)
        if(x1<=x0)continue
        c.fillStyle=n%2?'#57a8ff30':'#130e382e'
        c.fillRect(x0,i,x1-x0,24)
        c.fillStyle='#9ce4ff70';c.fillRect(x0,i,x1-x0,2)
      }
    }
    line(c,[[-w,h+28],[-w,0],[w,0],[w,h+28]],light,4)
    for(let i=34;i<h;i+=26){
      line(c,[[-w,i],[w,i]],'#f3fcff47',2)
      for(const k of [-1,1])line(c,[[k*(Math.floor(i/26)%2?27:41),i],[k*(Math.floor(i/26)%2?27:41),i-24]],'#e0fcff66',1.4)
    }
    if(h>102){
      const a=central?19:9
      c.beginPath();c.moveTo(-a,h);c.lineTo(-a,h-61);c.quadraticCurveTo(-a,h-83,0,h-93)
      c.quadraticCurveTo(a,h-83,a,h-61);c.lineTo(a,h);c.closePath()
      c.fillStyle=gold;c.fill()
      glow(c,0,h-45,64,gold,.75,89)
    }
    c.scale(w/50,1)
    shape(c,'M-60 -38H-38V-20H-12V-38H12V-20H38V-38H60V-1L48 13H-48L-60 -1Z',fill,light,3)
    line(c,[[-58,-3],[58,-3]],gold,5)
    line(c,[[-50,18],[50,18]],ivory,2)
    gem(c,0,5,10,'#00caff')
    if(central){
      line(c,[[0,-37],[0,-109]],gold,3)
      const flag=new Path2D()
      const lift=9*Math.sin(t*7)
      flag.moveTo(0,-103);flag.quadraticCurveTo(34,-110,69,-96+lift)
      flag.lineTo(51,-83+lift*.76);flag.lineTo(63,-68+lift)
      flag.quadraticCurveTo(29,-85,0,-70);flag.closePath()
      shape(c,flag,'#1752be',gold,2)
      shape(c,'M9 -98H15V-95H19V-98H25V-95H29V-98H35V-91L30 -89V-82H14V-89L9 -91Z',gold)
      sparkle(c,0,-112,14,ivory)
    }
  })
}
export function citadel(c,{t,plan,contact,release}){
  const {alt,impact}=plan
  const glowUp=gate(t,.74,1.58,2.72,3.65)
  const x=alt?848:901,y=plan.floor
  tint(c,glowUp,()=>{
    glow(c,x,366,535,'#57adff',.63)
    rays(c,x,369,493,t,'#94dbff')
    seal(c,x,336,210,t*.41,'#58b2ff',gold,12)
    for(let i=-3;i<=3;i++){
      const rank=alt?3-Math.abs(i):Math.abs(i)
      // Stagger the two flanks. The stone locks into place, then settles.
      const start=.72+rank*.171+(i<0?.067:0)
      const a=t-start
      const seat=1+.026*pulse(a,.46,.51,.61)-.007*pulse(a,.54,.60,.72)
      const rise=(.26*ease(a,0,.29)+.74*ease(a,.20,.49))*seat*(1-ease(t,2.66+.077*rank,3.49+.072*rank))
      const h=alt?155+62*Math.abs(i):303-39*Math.abs(i)
      const X=x+i*126
      tower(c,X,y,h,rise,.98-Math.abs(i)*.079,'#ddf8ff',i===0,t)
      sparks(c,X,y,a-.35,'#9fdaff',18,156,3+i)
      if(rise>.32)glow(c,X,y-h+(h+100)*(1-rise)-20,62,'#affeef',.56)
    }
    ring(c,x,y,508,46,'#89cdff',t)
  })
  // The first front drives the hit. The other two are fading echoes.
  for(let i=2;i>=0;i--){
    const start=1.48+i*.084, end=impact+i*.056
    const u=(t-start)/(end-start)
    if(u<0||u>1.12)continue
    const pin=release(start)
    const v=clamp(u),travel=.34*v+.66*v*v
    const X=mix(pin.tip.x,contact.x,travel)
    const push=Math.sin(Math.PI*v)
    const h=(86+76*push-16*i)*(.68+.32*ease(u,0,.22))
    const w=22+43*push+8*i,Y=mix(pin.tip.y,y-h,ease(u,0,.27))
    const tilt=pin.angle-.12+.5*ease(u,.05,.9)
    const power=gate(u,0,.13,.955,1.12)*(1-.265*i)
    tint(c,power,()=>{
      glow(c,X,Y,96,'#559dff',.76,h*1.63)
      glow(c,X,y,160,'#86ddff',.7,27)
      at(c,X,Y,tilt,1,()=>{
        oval(c,0,0,w,h,null,'#6ac5ff',11)
        oval(c,0,0,w,h,null,ivory,3.8)
        oval(c,0,0,w,h,null,ivory,8,0,2.37,3.99)
        if(alt)gem(c,0,0,29,ivory,t)
      })
      for(let k=1;k<=4;k++){
        const q=clamp(v-k*.046)
        const x1=mix(pin.tip.x,contact.x,.34*q+.66*q*q)
        const lift=k*(9+18*push)
        line(c,[[x1,542-lift],[x1+lift*.38,544-lift*1.21]],'#91d9ff',4.8-k*.72)
      }
    })
  }
}

function planet(c,x,y,r,color,angle){
  glow(c,x,y,r*2.9,color,.59)
  const fill=c.createRadialGradient(x-r*.39,y-r*.48,0,x,y,r)
  fill.addColorStop(0,ivory);fill.addColorStop(.26,color);fill.addColorStop(.78,'#482686');fill.addColorStop(1,'#240f56')
  oval(c,x,y,r,r,fill,gold,1.9)
  oval(c,x,y,r*1.6,r*.38,null,'#ffdc99',r*.097,angle,-.34,Math.PI+.34)
  sparkle(c,x-r*.59,y-r*.57,r*.46)
}

// Both the orbital track and the free flight use stage coordinates.
// Sample position and velocity at release so the ball leaves tangentially.
export function orbitAt(i,s,alt){
  const f=alt?-1:1
  const release=[1.62,1.734,1.86][i]+(alt?.04:0)
  const d=s-release
  const phase=[-1.06,1.16,-1.63][i]
  const a=[.39,-.57,.03][i]+f*(.43*d+.17*Math.sin(3*d))
  const k=phase+[ -1,1,-1 ][i]*(1.95*d+.61*Math.tanh(3.8*d)+.075*i*d)
  const r=307-24*i,b=102+16*i
  const vec=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+u*Math.sin(a)]
  const [x,y]=vec(r*Math.cos(k),b*Math.sin(k))
  return {release,a,x,y,z:Math.sin(k),r,b,col:['#fea54d','#72e6ff','#e584ff'][i]}
}
// The orb first clings to the gem, then launches on the actual wrist
// tangent. Its electric filaments attach to the three orbiting planets.
// Draw it over the scepter during the wind-up, behind the planets later.
export function charge(c,scene,foreground){
  const {t,plan}=scene
  if(t<.28||t>=2.45||foreground!==(t<orbLaunch(plan)+.16))return
  const {path,x,y,v,grow,arrive,launch,size,phase}=orbAt(scene)
  const active=gate(t,.28,1.05,1.92,2.43)
  const u=(t-launch)/(arrive-launch)
  streamer(c,path,u,'#5b44fc','#a1faff',.51,18)
  glow(c,x,y,130*size,'#5f53ff',.7*active)
  glow(c,x,plan.floor,84*size,'#36c7ff',.51*active,33)
  if(!stamp(c,'orb',phase,x,y,size)){
    const r=size*22*(1-ease(phase,.73,1))
    oval(c,x,y,r,r,'#30bffe',ivory,3*grow)
    sparkle(c,x,y,1.53*r,ivory,t*4)
  }
  if(v<1)return
  for(let i=0;i<3;i++){
    const o=orbitAt(i,t,plan.alt),end=o.release
    const power=gate(t,arrive-.001,arrive+.062,end,end+.047)
    if(!power)continue
    const pts=[]
    for(let j=0;j<=12;j++){
      const q=j/12
      const z=(noise(801*i+14*j+Math.floor(t*24))-.5)*.159*Math.sin(Math.PI*q)
      pts.push([x+o.x*q-o.y*z,y+o.y*q+o.x*z])
    }
    tint(c,power,()=>{
      line(c,pts,'#3864f9',6)
      line(c,pts,'#9afeff',2.2)
    })
  }
}
export function stars(c,scene){
  const {t,plan,contact}=scene
  const {alt,impact}=plan,x=850,y=326
  const power=gate(t,.85,1.45,2.79,3.87)
  if(!power)return
  const size=.6+.4*power
  const bodies=[],flights=[]
  const draw=p=>planet(c,p.x,p.y,22+11*p.z,p.col,p.a-.63)
  tint(c,power,()=>{
    glow(c,x,y,523,'#943cff',.56)
    at(c,x,y,0,size,()=>{
      seal(c,0,0,238,-t*.15,'#b18fff','#ffe2a7',12)
      for(let i=0;i<3;i++){
        const o=orbitAt(i,t,alt), {a,r,b,release}=o
        tint(c,1-.68*ease(t,release,release+.43),()=>{
          oval(c,0,0,r,b,null,'#c384ff',4.1,a)
          oval(c,0,0,r,b,null,ivory,1.25,a)
        })
        bodies.push({...o,x:-o.x,y:-o.y,z:-o.z})
        if(t<release)bodies.push(o)
        else flights.push({i,release})
      }
      bodies.sort((a,b)=>a.z-b.z)
      bodies.filter(p=>p.z<=0).forEach(draw)
      // The crest becomes visible through the dissipating plasma.
      tint(c,ease(t,1.9,2.35),()=>{
        glow(c,0,0,185,'#ff89f3',.82)
        if(alt){
          oval(c,0,0,80,80,ivory,gold,3)
          oval(c,31,-19,69,69,'#311269',gold,2)
          sparkle(c,42,-37,36)
        }else{
          rays(c,0,0,192,t,gold,13)
          sparkle(c,0,0,127,gold,-t*.73)
          sparkle(c,0,0,98,ivory,t*.34)
          gem(c,0,0,28,'#d066ff')
        }
      })
    })
    charge(c,scene,false)
    at(c,x,y,0,size,()=>{
      bodies.filter(p=>p.z>0).forEach(draw)
    })
    for(const {i,release} of flights){
      const o=orbitAt(i,release,alt),prev=orbitAt(i,release-.001,alt)
      const duration=impact-release
      const end=[contact.x,contact.y]
      const u=(t-release)/duration
      const path=v=>{
        const z=1-v
        const bx=3*v*z*z*duration/(3*.001)
        const x1=x+o.x,y1=y+o.y
        const control=[[495,52],[539,596],[616,246]][i]
        const component=(a,b,k)=>a*z*z*(1+2*v)+b*bx+3*z*v*v*control[k]+v**3*end[k]
        return [component(x1,o.x-prev.x,0),component(y1,o.y-prev.y,1)]
      }
      streamer(c,path,u,o.col,ivory,.47,11)
      if(u<1){
        const [X,Y]=path(u)
        const z=mix(o.z,1,ease(u,0,.59))
        planet(c,X,Y,(22+11*z)*(1-.46*ease(u,.68,1)),o.col,o.a-.63-u*1.84)
      }
    }
    for(let i=0;i<46;i++){
      const n=i*39
      const a=noise(n)*tau,r=133+510*noise(n+1)
      sparkle(c,x+r*Math.cos(a+t*.22),y+.7*r*Math.sin(a+t*.22),3+6*noise(n+2)*(1+Math.sin(9*t+n)),ivory,a)
    }
  })
}
