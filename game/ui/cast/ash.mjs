import {trajectory} from './flight.mjs'
import {mix,clamp,ease,gate} from './performance.mjs'
import {tau,ivory,gold,at,tint,line,shape,noise,oval,sparkle,seal,sparks,glow,shock,gradient,streamer} from './effects.mjs'

const coal='#2f1120',red='#ff4112',amber='#ff971b'
function comet(c,x,y,r,angle,t,seed){
  // Direction of travel is local positive X. The tail is a set of curling
  // tongues around an incandescent outer shell and a cooler spinning core.
  at(c,x,y,angle,r/30,()=>{
    glow(c,-76,0,235,red,.76,58)
    for(let j=0;j<8;j++){
      const sign=j%2?1:-1,q=(j+1)/8
      const a=t*(17+j)+seed+j*3
      const length=166+154*(1-q)+31*Math.sin(a)
      const d=sign*(10+14*q)
      const y0=sign*(9+20*q)+6*Math.sin(a+1)
      const w=15+5*Math.sin(a*.6)
      const g=gradient(c,-length,0,0,0,[[0,red+'00'],[.5,red+'d3'],[.77,amber],[1,'#fff7ad']])
      c.beginPath()
      c.moveTo(-9,d+w)
      c.quadraticCurveTo(-124,y0+w*.46,-length,sign*(6+14*q)+19*Math.sin(a-.5))
      c.quadraticCurveTo(-133,y0-w*.71,-9,d-w)
      c.fillStyle=g;c.fill()
    }
    for(let i=0;i<16;i++){
      const n=seed+i*311,u=(noise(n)+t*(.7+noise(n+4)))%1
      const dy=(i%2?1:-1)*(11+19*noise(n+5)+24*u)
      const dx=-u*295
      tint(c,1-u,()=>line(c,[[dx,dy],[dx-8-24*noise(n+2),dy+4*noise(n+3)]],i%2?gold:amber,1+noise(n+1)*4))
    }
    glow(c,0,0,93,amber,.93)
    oval(c,0,0,34,32,'#ffde67',red,2)
    at(c,0,0,seed+t*3.7,1,()=>{
      shape(c,'M-26 -9L-17 -22 -4 -27 12 -24 26 -10 28 4 19 21 0 27 -21 19 -28 4Z',coal,'#fff6a1',3)
      shape(c,'M-25 -8 L-13 -21 -1 -24 4 -14 -11 1Z','#9c2f2a')
      shape(c,'M4 2L15 -18 25 -8 20 7 12 9Z','#662133')
      shape(c,'M-21 12L-8 5 2 13 7 23 -12 19Z','#521525')
      shape(c,'M-25 9L-4 -2 -12 -14 -1 -3 9 -6 16 -19 12 -4 2 1 21 14 3 6 0 24 -5 3Z',amber)
      line(c,[[-22,9],[-3,0],[12,-6],[16,-17]],'#fff7b4',1.6)
    })
    oval(c,0,0,32,32,null,ivory,4,0,-1.67,1.57)
  })
}

function eruption(c,x,y,age,size,seed){
  if(age<0||age>.95)return
  const u=clamp(age/.95),fade=1-ease(u,.15,1)
  at(c,x,y,0,size,()=>{
    glow(c,0,-18,171,red,fade,79)
    for(let i=0;i<15;i++){
      const n=seed+i*3
      const a=noise(n)*3.1-.1,r=(30+82*noise(n+2))*Math.sqrt(u)
      const x0=r*Math.cos(a),y0=-r*Math.sin(a)-36*u
      const s=(11+noise(n+1)*36)*Math.sqrt(u*3)
      tint(c,fade*.86,()=>{
        oval(c,x0,y0,s,s*.89,'#48192a')
        oval(c,x0,y0+s*.23,.82*s,.71*s,'#8f2723')
        glow(c,x0*.83,y0*.67,s*1.55,amber,.93-u*.73)
      })
    }
    glow(c,0,-33,112,'#ffac25',fade)
    for(let i=-3;i<=3;i++){
      const dx=(34+98*u)*i/3
      const dy=-(226-37*Math.abs(i))*(1-(1-u)**2)*(.65+.32*noise(i+seed))
      tint(c,fade,()=>{
        line(c,[[dx*.11,0],[dx*.5,dy*.56],[dx,dy]],amber,7*(1-u)+1.3)
        line(c,[[dx*.11,0],[dx*.5,dy*.56],[dx,dy]],'#fff8b1',2.7*(1-u)+.8)
      })
    }
    sparks(c,0,-16,age,amber,41,217,seed,569)
    shock(c,0,0,age,gold,154)
  })
}
function eclipse(c,t,alt){
  const open=gate(t,.73,1.66,3.08,3.85)
  if(open<=0)return
  const x=847.55,y=83.65
  tint(c,open,()=>{
    glow(c,x,y,226,red,.61)
    seal(c,x,y,65+37*open,t*(alt?-.6:.45),amber,gold,8)
    for(let i=0;i<23;i++){
      const a=i*2.4+t*.36
      const u=(noise(i+5)+t*.84)%1
      const R=53+100*u
      const xx=x+Math.cos(a)*R,yy=y+Math.sin(a)*R
      sparkle(c,xx,yy,3+4*(1-u),amber,a)
    }
    oval(c,x,y,56,55,'#170c19','#ffcb65',3)
    oval(c,x,y,59,58,null,red,3)
    const s=gate(t,1.24,1.81,2.99,3.58)
    if(s>0)at(c,x,y,0,s,()=>{
      // Mirror the dark lord's visor on the eclipsed sun.
      shape(c,'M-39 -19 L0 -6 39 -19 35 -7 6 3 4 27 0 38 -4 27 -6 3 -35 -7Z',amber,gold,2)
      glow(c,0,0,54,red,.59)
    })
  })
}
function cracks(c,x,y,t){
  if(t<0||t>1.35)return
  tint(c,1-ease(t,.38,1.35),()=>{
    at(c,x,y,0,1,()=>{
      c.scale(1,.22)
      for(let i=0;i<9;i++){
        const a=i*tau/9,limit=clamp(t*3.5)
        const points=[[0,0]]
        for(let j=1;j<=6;j++){
          const k=a+.28*(noise(i*12+j)-.5)
          const r=j*limit*29
          points.push([r*Math.cos(k),r*Math.sin(k)])
        }
        line(c,points,'#460d24',15)
        line(c,points,red,9)
        line(c,points,gold,4)
      }
    })
  })
}
export function barrage(c,scene){
  const {t,plan,contact,release}=scene,{alt,impact}=plan
  eclipse(c,t,alt)
  // Each tremor remains planted where the lower flange struck. The air
  // between the two hits is deliberately still around the boots.
  for(const beat of [1.41,3.72]){
    const age=t-beat
    if(age<0||age>.95)continue
    const x=release(beat).tip.x,y=contact.floor
    const size=beat===1.41?1:.74
    tint(c,1-ease(age,.13,.83),()=>{
      at(c,x,y,0,size,()=>cracks(c,0,0,age))
      glow(c,x,y,106,red,1-ease(age,.06,.36),24)
    })
    sparks(c,x,y,age,amber,37,212,19,619)
    shock(c,x,y,age,'#ff9635',173*size)
    for(let i=0;i<8;i++){
      const v=age/(.35+.35*noise(i))
      if(v>=1)continue
      const dx=(i%2?1:-1)*(42+78*noise(i+2))*v
      const Y=y-4*v*(1-v)*(21+42*noise(i+4))
      at(c,x+dx,Y,v*(2+i),size*(.48+.42*noise(i+9)),()=>{
        shape(c,'M-9 0L-4 -7 7 -5 11 4 -3 7Z','#54243a','#230e1c',2)
        shape(c,'M-8 0L-4 -7 7 -5 1 -1Z','#fa7740')
      })
    }
  }
  // Three depths, with the smaller bodies striking behind the bridge.
  for(let i=0;i<23;i++){
    const n=i*27+(alt?5:10)
    const x=130+1430*noise(n),y=190+375*noise(n+1)
    const vx=(alt?x<836?-1:1:-1)*(116+266*noise(n+2))
    const start=1.67+1.01*noise(n+3)
    const seconds=.45+.38*noise(n+4)
    const u=(t-start)/seconds
    const s=4+11*noise(n+6)
    if(u>0&&u<1){
      const v=.61*u+.39*u*u
      comet(c,x-vx*(1-u),mix(-50,y,v),s,Math.atan2((y+50)*(.61+.78*u),vx),t,n)
    }
    if(i%2)eruption(c,x,y,t-start-seconds,s/35,n)
  }
  // The lead comet travels in front of the castle but behind both fighters.
  const x=contact.x+19,y=contact.floor-20
  const u=(t-impact+.88)/.88
  if(u>0&&u<1){
    const pos=alt?1090:847.55
    const dx=x-pos
    const X=pos+dx*u,Y=83+u*u*(y-83)
    comet(c,X,Y,16+37*u,Math.atan2(2*u*(y-83),dx),t,83)
    glow(c,X,Y,196,'#ff4209',.52)
  }
  eruption(c,x,y,t-impact,1.48,9)
  cracks(c,x,contact.floor,t-impact)
  if(alt){
    for(const i of [0,1,2]){
      const v=(t-impact+.6-i*.17)/.75
      const X=588+i*262,Y=554+i*26
      if(v>0&&v<1)comet(c,X+(1-v)*230,mix(-80,Y,v*v),24,-3.9,t,100+i)
      eruption(c,X,Y,t-impact-.15-i*.17,1,31+i)
    }
  }
}
export function castFire(c,scene,tip){
  const {t,plan}=scene,{alt}=plan
  const burn=gate(t,.37,.95,2.76,3.6)
  if(!burn)return
  const {x,y}=tip
  glow(c,x,y,122,red,.62*burn)
  const a=gate(t,1.46,1.82,2.48,2.96)
  tint(c,a,()=>{
    seal(c,x,y,71+58*a,-t,red,gold,8)
    glow(c,x,y,53,amber,.45)
    sparkle(c,x,y,20+8*a,ivory)
  })
  for(let i=0;i<3;i++){
    const n=i-1
    const start=1.53+i*.035
    const path=trajectory(scene.release(start),847,87,(alt?74:45)+n*62,115)
    streamer(c,path,(t-start)/.36,red,gold,.43,11)
  }
  const origin=scene.release(1.59).tip
  sparks(c,origin.x,origin.y,t-1.59,amber,33,112,32)
}
