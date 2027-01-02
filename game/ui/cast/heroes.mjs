import {stamp} from './spell-art.mjs'
import {pillarStart} from './cues.mjs'
import {shard,pennant} from './materials.mjs'
import {trajectory,skips,shieldFlight} from './flight.mjs'
import {mix,clamp,gate,ease,pulse} from './performance.mjs'
import {tau,gold,ivory,at,tint,shape,glow,gem,oval,rays,seal,line,shock,gradient,sparks,sparkle,streamer,noise} from './effects.mjs'
import {knight,roundShield} from './weapons.mjs'

function kindle(c,{t,plan,contact,release}){
  const {impact,alt}=plan
  const times=alt?[1.14,1.21,1.28,1.71,1.79]:[1.16,1.24,1.32]
  for(const [j,start] of times.entries()){
    const u=(t-start)/(impact-start)
    if(u<0||u>1.4)continue
    const path=trajectory(release(start),contact.x,contact.y,[348,112,-126,-205,302][j],136)
    const v=u*(.55+.45*u)
    streamer(c,path,v,'#ed4922','#ffe67d',.39,10)
    if(u>=1)continue
    const [x,y]=path(v),[X,Y]=path(v+.001)
    const r=11+34*Math.sin(Math.PI*u)
    glow(c,x,y,r*2.1,'#ff7314',.63)
    at(c,x,y,Math.atan2(Y-y,X-x),r/54,()=>{
      const d=14*Math.sin(j*3+t*21)
      const flame=new Path2D()
      flame.moveTo(-88-d,-21);flame.lineTo(-34,-14)
      flame.lineTo(-62+d,-43);flame.quadraticCurveTo(-5,-26,-10,-58)
      flame.bezierCurveTo(103,4,42,79,-22,39)
      flame.lineTo(-83+d,27);flame.lineTo(-43,16);flame.lineTo(-106-d,2)
      flame.lineTo(-40,-4);flame.closePath()
      shape(c,flame,'#c83724','#ffbb32',3)
      shape(c,'M-34 -15Q-3 -7 3 -32Q49 -9 33 19Q15 37 -24 21L-5 11Z','#ffca35',ivory,2)
      sparkle(c,13,4,20,ivory)
    })
    sparks(c,x,y,t-start,'#ffdd6a',11,114,j*31)
  }
}

function buckler(c,{t,plan,contact,release}){
  const {alt,impact}=plan,start=1.23,end=impact+.68
  if(t<start||t>=end)return
  const pin=release(start),catcher=release(end)
  const finish=shieldFlight(pin,contact,alt,impact)
  function track(time){
    if(time<=impact)return shieldFlight(pin,contact,alt,time)
    // The shield rebounds off the guard. End at the exact receiving
    // hand, including its new angle and the held shield's radius.
    const u=clamp((time-impact)/.68)
    const turn=catcher.angle+Math.round((finish.angle-catcher.angle)/tau)*tau-tau
    const v=1-(1-u)**1.32
    return {x:mix(finish.x,catcher.tip.x,v),y:mix(finish.y,catcher.tip.y,v)-202*4*u*(1-u),
      radius:mix(67,37,ease(u,.38,1)),angle:mix(finish.angle,turn,v)}
  }
  if(!c.unlit){
    for(const when of skips(alt).slice(1,-1)){
      const {x}=track(when)
      sparks(c,x,contact.floor,t-when,'#ffcb62',27,161,17)
      shock(c,x,contact.floor,t-when,'#f6b062',147)
    }
    // Narrow afterimages leave the wood grain and steel readable.
    for(let j=2;j>0;j--){
      const earlier=t-j*.059
      if(earlier<start)continue
      const p=track(earlier)
      tint(c,(.52-j*.14)*(1-ease(t,end-.22,end)),()=>{
        oval(c,p.x,p.y,p.radius*.89,p.radius*.89,'#74333075','#ffd16b',4)
        oval(c,p.x,p.y,p.radius*.72,p.radius*.72,null,'#ffe1af',3,p.angle,0,3.7)
      })
    }
  }
  const {x,y,angle,radius}=track(t)
  glow(c,x,y,radius*1.89,'#ff9735',.49)
  at(c,x,y,angle,radius/38,()=>roundShield(c))
  sparkle(c,x-radius*.67,y-radius*.68,11+4*Math.cos(13*t),ivory)
}

// Sample the blade through each cut. At release its edge is the crescent.
// Transport the same geometry independently as the wrist winds back.
function cross(c,{t,plan,contact,release}){
  const {alt,impact}=plan
  for(let j=0;j<2;j++){
    const begin=j?1.635:1.072,end=j?1.837:1.363
    if(t<=begin||t>impact+.22)continue
    const u=clamp((t-end)/(impact-end))
    const pins=Array.from({length:19},(_,i)=>release(mix(begin,end,i/18)))
    const origin=pins[9].tip,side=j?-1:1
    const travel=.53*u+.47*u*u
    const a=(alt?-.82:.69)*side*ease(u,0,.79)
    const size=1+.21*Math.sin(Math.PI*u)+.08*u
    const x=mix(origin.x,contact.x,travel)
    const y=mix(origin.y,contact.y,travel)+Math.sin(Math.PI*u)*(alt?-49:36)*side-58*Math.sin(Math.PI*u)
    const count=Math.min(18,Math.floor(18*clamp((t-begin)/(end-begin))))
    if(!count)continue
    tint(c,gate(t,begin,begin+.1,impact,impact+.22),()=>{
      at(c,x,y,a,size,()=>{
        const outer=pins.slice(0,count+1).map(({tip})=>[tip.x-origin.x,tip.y-origin.y])
        glow(c,0,0,128,'#2984ff',.69,176)
        for(const [depth,colour] of [[.7,'#233770'],[.57,'#3268cf'],[.39,'#57d1ff'],[.21,'#e2feff']]){
          const path=new Path2D()
          for(const [X,Y] of outer)path.lineTo(X,Y)
          for(let i=count;i>=0;i--){
            const {tip,hand}=pins[i]
            const w=depth*Math.sin(Math.PI*i/18)
            path.lineTo(mix(tip.x,hand.x,w)-origin.x,mix(tip.y,hand.y,w)-origin.y)
          }
          path.closePath();shape(c,path,colour)
        }
        line(c,outer,ivory,3)
        sparkle(c,0,0,18,ivory)
        for(let i=0;i<13;i++){
          const n=j*43+i*31
          const [X,Y]=outer[Math.floor(noise(n)*count)]
          sparkle(c,X-167*u*noise(n+1),Y+26*noise(n+2),3+9*noise(n+3),ivory,i+t)
        }
      })
    })
  }
}

function standard(c,{t,plan}){
  const {alt}=plan,rise=gate(t,.63,1.64,2.55,3.77)
  if(!rise)return
  tint(c,rise,()=>{
    rays(c,818,353,457,t,gold,22)
    for(let i=-1;i<=1;i++){
      const w=60-(i?7:-23)
      const rank=i===0?0:i===(alt?-1:1)?1:2
      const thrust=gate(t,.67+rank*.19,1.23+rank*.22,2.53+rank*.11,3.34+rank*.11)
      const speed=pulse(t,.69+rank*.19,1+rank*.22,1.44+rank*.22)
      const x=820+i*(alt?241:190),y=plan.floor+50-(i===0?423:342)*thrust
      if(!thrust)continue
      c.save()
      c.beginPath();c.rect(x-162,0,324,plan.floor);c.clip()
      at(c,x,y,0,w/76,()=>{
        glow(c,0,106,264,'#ff6045',.76)
        line(c,[[0,-35],[0,611]],'#661b37',11)
        line(c,[[0,-35],[0,611]],'#ffdf7a',6)
        pennant(c,t,i,alt,speed,knight)
        line(c,[[-104,0],[104,0]],'#652345',12)
        line(c,[[-104,0],[104,0]],gold,7)
        line(c,[[-102,-2],[102,-2]],ivory,2)
        gem(c,0,-37,19,'#ff4c42')
        sparkle(c,0,-37,20)
        for(let j=-3;j<=3;j++)line(c,[[j*18,-4],[j*18,9]],'#f69a2b',4)
        for(const d of [-1,1])gem(c,d*100,0,8,ivory)
      })
      c.restore()
      sparks(c,x,plan.floor,t-1.23-rank*.22,gold,44,182,i+7)
    }
    oval(c,823,plan.floor,349,46,null,gold,4)
    if(alt)for(const sign of [-1,1]){
      const X=820+sign*124
      at(c,X,309-37*Math.sin(3.1*t),.12*sign,1,()=>{
        shape(c,'M-44 -54L0 -77 44 -54 38 12 0 63 -38 12Z','#65152f',gold,5)
        shape(c,'M0 -69L39 -50 32 8 0 55Z','#dc364a')
        gem(c,0,-14,24,'#cd1c4a')
        sparkle(c,0,-50,13)
      })
    }
  })
}

function prism(c,{t,plan,contact,release}){
  const {alt,impact,floor}=plan
  const cue=1.155,first=1.23
  const pin=release(cue)
  // This spark bridges the cutting edge and the seam in the ground.
  const trigger=trajectory(pin,552,floor,56,57)
  streamer(c,trigger,(t-cue)/(first-cue),'#42dacc',ivory,.9,8)
  const heights=[184,243,323,359,297,249,193,158]
  for(let i=0;i<8;i++){
    const start=first+i*.117
    const rise=ease(t,start,start+.264)
    if(!rise||t>=3.41+i*.049)continue
    const lock=start+.274
    const drop=ease(t,2.71+i*.049,3.37+i*.049)
    const h=alt?175+i*27:heights[i]
    const a=alt?-.24+.058*i:[.21,.15,.22,.135,.254,.145,.27,.213][i]
    const w=alt?51:45+[0,4,6,-2,5,0,-4,3][i]
    const shift=h*(1-rise+drop)+13*(1-rise)
    const seat=6*pulse(t,lock-.055,lock,lock+.096)-1.8*pulse(t,lock,lock+.076,lock+.17)
    const X=552+i*103,Y=floor
    const H=h-shift+seat,dx=H*Math.sin(a),dy=H*Math.cos(a)
    glow(c,X+dx*.45,Y-dy*.47,116,'#10e6bf',.52*rise*(1-drop),h*.74)
    c.save()
    c.beginPath();c.rect(X-150,Y-h-55,370,h+57);c.clip()
    at(c,X,Y,a,1,()=>{
      c.translate(0,shift-seat)
      shard(c,i,h,w)
    })
    c.restore()
    if(H>0)sparkle(c,X+dx,Y-dy,5+23*pulse(t,lock-.12,lock+.02,lock+.37),ivory,.28*t)
    sparks(c,X,Y,t-start-.04,'#afffec',14,189,6*i)
    if(i<7){
      const u=(t-start)/.117
      streamer(c,v=>[X+103*v,Y-11*Math.sin(Math.PI*v)],u,'#05b28b',ivory,.56,7)
    }
  }
  const rebound=1.636
  streamer(c,trajectory(release(rebound),contact.x,contact.y,318,54),
    (t-rebound)/(impact-rebound),'#04cfd0',ivory,.48,9)
}

function wing(c,sign,t,alt){
  const root=gate(t,.64,1.31,2.52,3.26)
  const down=pulse(t,1.35,1.66,2.04)
  c.save();c.scale(sign,1)
  c.rotate(.19-.48*root+(alt?.47:.28)*down)
  for(let j=0;j<8;j++){
    const delay=.051*j
    const feather=gate(t,.79+delay,1.35+delay,2.51+delay,3.18+delay)
    const flight=pulse(t,1.46+delay,1.77+delay,2.24+delay)
    const d=(.21+j*.14)*feather-(alt?.3:.17)*flight
    at(c,49-4*j,12+j*7,.65-d,1-j*.064,()=>{
      shape(c,'M-22 14C104 -13 214 -17 310 -103Q273 7 198 38Q110 78 -22 14Z',j%2?'#f8dfff':'#fff8dd','#ba8bb8',3.6)
      shape(c,'M13 14C138 39 248 -21 299 -88Q244 25 134 43Z','#e0bde5')
      line(c,[[22,15],[124,11],[213,-16]],gold,2)
    })
  }
  c.restore()
}
function dawn(c,{t,plan}){
  const rise=gate(t,.48,1.71,2.54,3.7)
  if(!rise)return
  tint(c,rise,()=>{
    const y=425-rise*94+(plan.alt?68*pulse(t,1.18,1.73,2.04)-55*pulse(t,1.92,2.36,2.87):0)
    glow(c,841,y,489,'#ffe37c',.96)
    rays(c,841,y,530,t,gold,24)
    at(c,841,y,0,.28+.72*rise,()=>{
      seal(c,0,0,161,t*.6,'#fff4b1',gold,10)
      for(const sign of [-1,1])wing(c,sign,t,plan.alt)
      oval(c,0,0,88,88,'#853f5d',gold,7)
      oval(c,0,0,74,74,'#431d52','#ffefb6',3)
      knight(c,0,19,2.91)
      gem(c,0,95,16,'#5ad9ff')
      sparkle(c,0,-86,31,ivory,t)
    })
    for(let i=0;i<31;i++){
      const n=901*i
      const u=(t*.46+noise(n))%1
      const x=198+noise(n+1)*1250+86*Math.sin(u*7+n)
      const yy=552-516*(plan.alt?1-u:u)
      at(c,x,yy,u*6+i,.47+.7*noise(n+2),()=>{
        shape(c,'M-5 19Q-17 -5 5 -35Q22 -11 -5 19Z','#fff1df',gold,1.8)
        line(c,[[-9,26],[5,-20]],gold,1.5)
      })
    }
  })
}
// The last star is a cue to open the heavens. The beam lands behind
// the opponent so their reaction is always visible through the light.
function pillar(c,{plan,t,contact}){
  const start=pillarStart(plan),age=t-plan.impact
  if(age<-.68||age>1.32)return
  const {x,floor:y}=contact
  const k=gate(age,-.65,-.14,.49,1.26)
  const white='#fffcc9'
  tint(c,k,()=>{
    const radius=190+12*Math.sin(7*age)
    glow(c,x,y,326,gold,.9,61)
    at(c,x,y,0,1,()=>{
      c.scale(1,.177)
      seal(c,0,0,radius,t*.94,gold,white,7)
    })
    glow(c,x,5,360,'#ffba37',.71,171)
    for(let i=0;i<7;i++){
      const dx=44*(i-3)
      const h=(i%2?152:68)*ease(age,-.56,-.16)
      line(c,[[x+dx,0],[x+dx*.83,h]],'#ffdb8389',i%2?2:4)
      sparkle(c,x+dx*.83,h,8+3*(i%2),white)
    }
  })
  const phase=(t-start)/1.5
  if(phase<0||phase>=1)return
  const beam=gate(phase,0,.14,.68,.96)
  const size=(y+22)/194
  const front=y*(1-clamp(1-5*phase)**2)
  glow(c,x,front/2,276,'#ff991b',beam*.77,498)
  if(!stamp(c,'pillar',phase,x,y,size)){
    tint(c,beam,()=>{
      const w=72*beam
      c.fillStyle=gradient(c,x-w,0,x+w,0,[[0,'#ffbe3100'],[.39,white],[.61,white],[1,'#ffbe3100']])
      c.fillRect(x-w,0,w*2,front)
    })
  }
  // The halo descends through the outer fibres and rebounds at contact.
  tint(c,beam,()=>{
    const h=age<=0?front:y-424*ease(age,0,.65)
    const r=82+64*ease(age,0,.7)
    oval(c,x,h,r,r*.14,null,gold,4)
    oval(c,x,h-6,r,r*.14,null,ivory,1.5)
    glow(c,x,h,232,white,.52,37)
    if(age>0){
      for(let j=0;j<25;j++){
        const n=j*37
        const u=(age*1.19+noise(n))%1
        const dx=(j%2?1:-1)*(80+96*noise(n+1))*(1-u*.36)
        const Y=y-u*495
        tint(c,Math.sin(u*Math.PI),()=>{
          line(c,[[x+dx,Y],[x+dx,Y+16]],'#ffdf8b9a',2)
          sparkle(c,x+dx,Y,6+8*noise(n+4),ivory)
        })
      }
    }
  })
  shock(c,x,y,age,'#ffd158',338)
}
function crown(c,scene){
  const {t,plan,release}=scene
  const rise=gate(t,.62,1.57,2.24,3.12)
  tint(c,rise,()=>{
    const x=835,y=322
    glow(c,x,y,596,'#8c2fff',.76)
    const joins=[[-102,74],[-147,-61],[-68,3],[0,-139],[68,3],[147,-61],[102,74]]
    const times=plan.alt?[.89,1.07,1.17,1.39,1.485,1.644,1.712]:[.83,.992,1.119,1.274,1.41,1.49,1.697]
    // The conjured points come from seven distinct samples of the hand.
    // Two arcs of stardust feed the shape, thinning as each point seats.
    for(let j=0;j<2;j++){
      let prev
      for(let i=0;i<31;i++){
        const r=94+Math.pow(i/30,1.36)*322
        const a=j*Math.PI+t*(plan.alt?-1:1)+i*.161
        const X=x+r*Math.cos(a),Y=y+.63*r*Math.sin(a)
        if(prev)line(c,[prev,[X,Y]],'#ffc4ff5a',1.35)
        prev=[X,Y]
        sparkle(c,X,Y,3+9*noise(j*41+i),i%4?'#ffc9ff':gold,a)
      }
    }
    for(let i=0;i<7;i++){
      const j=plan.alt?6-i:i
      const [X,Y]=joins[j]
      const u=(t-times[i])/.44
      const path=trajectory(release(times[i]),x+X,y+Y,170*Math.sin(1.72*j),77)
      streamer(c,path,u,'#c576ff',ivory,.39,6)
      if(u<0)continue
      const [cx,cy]=path(u)
      const seat=pulse(u,.78,1,1.42)
      const radius=15+16*seat
      glow(c,cx,cy,64,'#ab8cff',.7)
      sparkle(c,cx,cy,radius,ivory,t*.61)
      if(i){
        const old=joins[plan.alt?j+1:j-1],f=ease(u,.68,1)
        const pts=[[x+old[0],y+old[1]],[x+mix(old[0],X,f),y+mix(old[1],Y,f)]]
        line(c,pts,'#5ccfff',7);line(c,pts,ivory,2.8)
      }
    }
    at(c,x,y,0,1,()=>{
      seal(c,0,0,213,t*.59,'#e8adff',gold,7)
      rays(c,0,0,314,t,'#ec85ff',17)
      const lock=ease(t,1.81,2.18)
      if(plan.alt){
        if(lock){
          line(c,[[102,74],[102-204*lock,74]],'#5ccfff',8)
          line(c,[[102,74],[102-204*lock,74]],ivory,2.7)
          gem(c,0,4,28*lock,'#7bf4ff',t*.23)
        }
        return
      }
      if(!lock)return
      c.globalAlpha*=lock
      const fill=gradient(c,0,-112,0,87,[[0,'#fff9bf'],[.53,'#ffb91f'],[1,'#cd4b1f']])
      oval(c,0,15,237,66,null,'#f495ff',7,-.24)
      oval(c,0,15,240,72,null,ivory,2,-.24)
      shape(c,'M-102 74L-147 -61 -68 3 0 -139 68 3 147 -61 102 74 Q0 49 -102 74Z',fill,ivory,6)
      shape(c,'M-89 47L-114 -28 -68 21 -6 -110 -48 34Z','#ffef8c')
      shape(c,'M-92 30Q0 10 92 30L92 51Q0 30 -92 51Z','#831055',gold,2)
      gem(c,0,6,38,'#a752ff')
      for(const i of [-1,1])gem(c,i*76,31,13,'#ff3867')
      for(const [X,Y] of [[0,-145],[151,-61],[-151,-61]])sparkle(c,X,Y,31,ivory,t)
      sparks(c,0,54,t-2.06,gold,65,291,31,268)
    })
  })
  pillar(c,scene)
}
export const heroMagic=[kindle,buckler,cross,standard,prism,dawn,crown]
