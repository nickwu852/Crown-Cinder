import {mix,clamp,pulse,gate} from './performance.mjs'
import {at,glow,tint,shape,gradient,oval,line,seal,ring,streamer,tau,gold,ivory,gem,sparkle,leaves,noise,sparks,rays} from './effects.mjs'

// A fox made of light bounds from stump to stump. Its legs cycle through
// gathering and extension, with the three tails trailing the body.
function spirit(c,x,y,t,scale,angle){
  const green='#8afaab',pale='#fff6af'
  glow(c,x,y,228,green,.53,117)
  at(c,x,y,angle,scale,()=>{
    for(let i=-1;i<=1;i++){
      const curl=i*.47+.16*Math.sin(8*t+i)
      at(c,51,3,curl,1-Math.abs(i)*.18,()=>{
        const color=gradient(c,21,7,182,-14,[[0,'#0ec387'],[.58,'#c6ff7d'],[1,'#ffffba']])
        shape(c,'M-21 -14 C52 -97 107 24 184 -51 Q125 62 55 25 Q4 2 -12 27Z',color,pale,2.6)
        shape(c,'M101 0L125 -12 118 -4 Q155 -3 181 -47 Q150 9 104 22 L118 9 94 11Z',ivory)
        shape(c,'M-11 4 Q39 -33 75 -9 Q93 -1 114 0 Q56 -5 50 -9 Q26 -13 -11 4Z','#248f7a')
      })
    }
    const stride=Math.sin(16*t)
    for(let i=0;i<2;i++){
      const far=i===0
      const color=far?'#20aa86':'#9cffbf'
      const step=stride*(far?.57:1)+(far?-.38:.24)
      at(c,-39,18,.67+.62*step,1,()=>{
        shape(c,'M-17 -7L9 -7 6 24 -14 54 Q-23 64 -33 58L-32 52 -23 50 -12 20Z',color,pale)
      })
      at(c,56,15,-.52-.68*step,1,()=>{
        shape(c,'M-20 -10L19 -10 11 16 31 36 36 50 20 50 17 42 -9 28 -16 22Z',color,pale)
      })
      if(far){
        shape(c,'M-65 -25 Q-25 3 31 -22 Q80 -41 82 10L62 35Q-2 17 -23 34L-45 41 -73 29Z','#41cb87',pale,3)
        shape(c,'M-54 -12 Q7 12 66 -23L29 7 -37 29Z','#aeff9d')
      }
    }
    at(c,-59,-16,-.14+.08*stride,1,()=>{
      shape(c,'M-48 7 L-39 -14 -43 -63 -9 -35 36 -65 27 -20 43 -3 25 -5 35 11 16 13 8 42 -5 35 -12 46 -36 27 -65 19 -72 10Z','#7cfba5','#fffcd1',3)
      shape(c,'M-43 4L-17 11 28 -4 8 16 16 16 -12 43 -29 27 -62 18 -69 10Z',ivory)
      shape(c,'M-37 -52 L-18 -32 -34 -29ZM10 -29L30 -54 21 -21Z','#0e7365')
      shape(c,'M-41 -8Q-30 0 -14 -6 Q-26 12 -41 -8 M-70 10 L-58 9 -64 16Z','#165747')
      sparkle(c,-22,-22,8,ivory)
    })
  })
}

export function wood(c,{t,plan,target}){
  const {impact,alt}=plan
  leaves(c,t,alt)
  const start=alt?.94:1.12
  const u=clamp((t-start)/(impact-start)),pos=v=>{
    const hop=alt?Math.sin(Math.PI*v*2)**2:Math.sin(Math.PI*v)
    return [mix(1354,target.x+40,v),410-202*hop+18*v]
  }
  for(let j=-1;j<=1;j++){
    streamer(c,v=>{const [x,y]=pos(v);return [x,y+j*31+17*Math.sin(v*9+j)]},
      (t-start)/(impact-start),'#1ef39a','#fcffb6',.55,5)
  }
  const [x,y]=pos(u)
  tint(c,gate(t,start,start+.34,impact-.1,impact+.06),()=>{
    const tilt=Math.atan2(pos(u-.01)[1]-pos(u+.01)[1],22)*.51
    spirit(c,x,y,t,1.26+.26*Math.sin(Math.PI*u),tilt)
    if(alt)spirit(c,x+192,y-50,t-.22,.67,-tilt)
  })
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
function tower(c,x,y,height,s,light,central){
  if(height<1)return
  at(c,x,y,0,s,()=>{
    const h=height/s,w=central?80:50
    c.beginPath();c.rect(-w-28,-h-130,2*w+57,h+132);c.clip()
    c.translate(0,-h)
    const blue='#143a82',dark='#132559'
    const fill=gradient(c,-w,0,w,0,[[0,dark],[.15,blue],[.42,'#3580d9'],[.57,blue],[1,dark]])
    c.fillStyle=fill;c.fillRect(-w,0,w*2,h)
    line(c,[[-w,h],[-w,0],[w,0],[w,h]],light,4)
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
      shape(c,'M0 -103 Q34 -113 69 -96L51 -83 63 -68 Q29 -85 0 -70Z','#1752be',gold,2)
      sparkle(c,0,-112,14,ivory)
    }
  })
}
export function citadel(c,{t,plan,target}){
  const {alt,impact}=plan
  const glowUp=gate(t,.74,1.58,2.72,3.65)
  const x=alt?848:901,y=552
  tint(c,glowUp,()=>{
    glow(c,x,366,535,'#57adff',.63)
    rays(c,x,369,493,t,'#94dbff')
    seal(c,x,336,210,t*.41,'#58b2ff',gold,12)
    for(let i=-3;i<=3;i++){
      const rank=alt?3-Math.abs(i):Math.abs(i)
      const rise=gate(t,.74+rank*.13,1.52+rank*.14,2.62+rank*.1,3.44+rank*.1)
      const h=(alt?155+62*Math.abs(i):303-39*Math.abs(i))*rise
      const X=x+i*126
      tower(c,X,y,h,.98-Math.abs(i)*.079,'#ddf8ff',i===0)
      sparks(c,X,y,t-.99-.14*rank,'#9fdaff',18,156,3+i)
      glow(c,X,y-h-20,66,'#affeef',.78)
    }
    ring(c,x,y,508,46,'#89cdff',t)
  })
  for(let i=0;i<3;i++){
    const u=(t-1.47-i*.095)/(impact-1.47)
    const X=mix(1310,target.x,clamp(u))
    const power=gate(u,0,.15,.94,1.13)
    tint(c,power,()=>{
      glow(c,X,462,91,'#559dff',.93,231)
      oval(c,X,427,48,129,null,'#92cfff',14,-.1)
      oval(c,X,427,48,129,null,ivory,4,-.1)
      if(alt)gem(c,X,427,29,ivory,t)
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

export function stars(c,{t,plan,target}){
  const {alt,impact}=plan,x=850,y=316
  const power=gate(t,.42,1.45,2.79,3.87)
  if(!power)return
  tint(c,power,()=>{
    glow(c,x,y,523,'#943cff',.56)
    const size=.6+.4*power
    at(c,x,y,t*.16,size,()=>{
      seal(c,0,0,238,-t*.31,'#b18fff','#ffe2a7',12)
      const orbit=alt?-.28:.42
      const objects=[]
      for(let i=0;i<3;i++){
        const a=i*Math.PI/3+t*orbit
        const r=364-i*41
        const k=(i%2?-1:1)*(t-1.56)*(1.7+i*.42)+i*.4
        oval(c,0,0,r,104,null,'#c384ff',5,a)
        oval(c,0,0,r,104,null,ivory,1.33,a)
        for(const h of [k,k+Math.PI]){
          const U=r*Math.cos(h),V=104*Math.sin(h)
          objects.push({x:U*Math.cos(a)-V*Math.sin(a),y:V*Math.cos(a)+U*Math.sin(a),z:Math.sin(h),
            a,col:['#fea54d','#72e6ff','#e584ff'][i]})
        }
      }
      const orbitBody=p=>planet(c,p.x,p.y,22+11*p.z,p.col,p.a-.63)
      objects.filter(p=>p.z<=0).forEach(orbitBody)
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
      objects.filter(p=>p.z>0).forEach(orbitBody)
    })
    for(let i=0;i<78;i++){
      const n=i*39
      const a=noise(n)*tau,r=133+510*noise(n+1)
      sparkle(c,x+r*Math.cos(a+t*.22),y+.7*r*Math.sin(a+t*.22),3+6*noise(n+2)*(1+Math.sin(9*t+n)),ivory,a)
    }
  })
  for(let i=-1;i<=1;i++){
    const u=(t-1.64-.135*Math.abs(i))/(impact-1.64)
    streamer(c,v=>[mix(x,target.x,v)+135*i*Math.sin(Math.PI*v),
      mix(y,target.y-127,v)+166*i*Math.sin(Math.PI*v)],u,'#b378ff','#fff2c8',.63,12)
  }
}
