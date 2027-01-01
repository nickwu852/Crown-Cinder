import {mix,clamp,gate} from './performance.mjs'
import {tau,gold,ivory,at,tint,shape,glow,gem,oval,rays,seal,line,gradient,sparks,sparkle,streamer,noise} from './effects.mjs'
import {knight} from './weapons.mjs'

function kindle(c,{t,plan,target}){
  const {impact,alt}=plan
  for(let j=0;j<(alt?5:3);j++){
    const start=1.04+j*.11,u=(t-start)/(impact-1.04)
    const path=v=>[mix(400,target.x,v),mix(324,target.y-127,v)-(148-j*64)*Math.sin(Math.PI*v)]
    streamer(c,path,u,'#ed4922','#ffe67d',.39,11)
    if(u<0||u>1)continue
    const [x,y]=path(u)
    const r=15+34*Math.sin(Math.PI*u)
    glow(c,x,y,r*2.5,'#ff7314',.86)
    at(c,x,y,t*.16,r/54,()=>{
      shape(c,'M-66 -19L-33 -11 -60 -39 Q-12 -30 -4 -43L-13 -58 Q68 -20 48 19 Q30 62 -24 37L-69 19 -33 15 -81 -2Z','#ec4d24',gold,3)
      shape(c,'M-34 -15Q-3 -7 3 -32Q49 -9 33 19Q15 37 -24 21L-5 11Z','#ffca35',ivory,2)
      sparkle(c,13,4,20,ivory)
    })
    sparks(c,x,y,t-start,'#ffdd6a',11,114,j*31)
  }
}
function buckler(c,{t,plan,target}){
  const {alt,impact}=plan
  const path=u=>[mix(361,target.x,u),mix(379,target.y-77,u)-163*Math.abs(Math.sin(Math.PI*(alt?3:2)*u))]
  const u=(t-1.05)/(impact-1.05)
  streamer(c,path,u,'#fe7d24','#ffe278',.38,13)
  for(let i=0;i<4;i++){
    const v=u-i*.079
    if(v<0||v>1)continue
    const [x,y]=path(v)
    const r=65-i*11
    tint(c,1-i*.19,()=>{
      glow(c,x,y,r*2,'#ffac3d',.83)
      at(c,x,y,12*t-i,1,()=>{
        oval(c,0,0,r,r,'#602338',ivory,5)
        oval(c,0,0,r*.84,r*.84,'#b44f2b',gold,4)
        for(let j=0;j<8;j++){
          c.rotate(tau/8)
          oval(c,0,r*.66,r*.09,r*.09,gold,ivory,1.5)
        }
        sparkle(c,0,0,r*.67)
      })
    })
  }
}
function cross(c,{t,plan,target}){
  for(const i of [-1,1]){
    const start=i===1?.94:1.36
    const u=clamp((t-start)/(plan.impact-start))
    if(u<=0)continue
    const x=mix(401,target.x,u)
    const y=380+Math.sin(u*4.8)*70*i
    tint(c,gate(t,start,start+.24,plan.impact,plan.impact+.31),()=>{
      at(c,x,y,(plan.alt?1.5-u*.75:.78)*i+u*.45,Math.min(1,Math.sin(Math.PI*u)*.5+.58),()=>{
        glow(c,0,0,173,'#3692ff',.88,259)
        for(let j=3;j>=0;j--){
          const color=['#f3fcff','#8cebff','#3781eb','#4e50cd'][j]
          at(c,-13*j,0,0,1,()=>shape(c,'M-69 -265 Q186 -47 38 159 Q-10 223 -89 251 Q66 116 45 -27 Q31 -160 -69 -265Z',color+'da',ivory,1.5))
        }
        sparkle(c,69,14,31)
        for(let j=0;j<18;j++){
          const n=j*43
          sparkle(c,-220*noise(n),420*noise(n+1)-215,3+14*noise(n+2),ivory,j+t)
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
      const x=820+i*(alt?241:190),y=524-(i===0?357:267)*rise
      c.save()
      c.beginPath();c.rect(x-162,0,324,546);c.clip()
      at(c,x,y,0,w/76,()=>{
        glow(c,0,106,264,'#ff6045',.76)
        const a=15*Math.sin(5*t+i)
        const b=14*Math.cos(4*t+i)
        line(c,[[-104,0],[104,0]],gold,8)
        line(c,[[0,-35],[0,Math.max(318,(545-y)*76/w)]],'#ffdf7a',6)
        gem(c,0,-37,19,'#ff4c42')
        const cloth=new Path2D()
        cloth.moveTo(-76,0);cloth.lineTo(76,0);cloth.bezierCurveTo(76+a,110,76-a,175,76+b,251)
        cloth.lineTo(b,318);cloth.lineTo(-76+b,251);cloth.bezierCurveTo(-76-a,175,-76+a,118,-76,0)
        shape(c,cloth,gradient(c,-72,0,78,0,[[0,'#741235'],[.34,'#d92c4a'],[1,'#670e2a']]),gold,5)
        shape(c,'M-63 17H63V231L0 285 -63 231Z',null,'#ffce71',2)
        at(c,0,146,0,1,()=>{c.scale(alt?-1:1,1);knight(c,0,0,2.63)})
        sparkle(c,0,48,23)
        for(const d of [-1,1])gem(c,d*100,0,8,ivory)
      })
      c.restore()
      sparks(c,x,537,t-.99,gold,44,182,i+7)
    }
    oval(c,823,542,349,46,null,gold,4)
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

function prism(c,{t,plan,target}){
  const {alt,impact}=plan
  for(let i=0;i<8;i++){
    const start=.81+i*.13
    const power=gate(t,start,start+.4,2.48+i*.05,3.16+i*.05)
    if(!power)continue
    const X=492+i*111,Y=547
    const h=power*(192+(alt?i*24:172*Math.sin(i*Math.PI/7)))
    const a=alt?i*.055-.23:.24
    const dx=h*Math.sin(a),dy=h*Math.cos(a)
    tint(c,power,()=>{
      glow(c,X+dx*.5,Y-dy*.5,142,'#16e7cf',.81,318)
      at(c,X,Y,a,1,()=>{
        c.scale(1,h/338)
        shape(c,'M-50 0L-43 -234 0 -346 43 -234 50 0Z','#157b95','#ecffef',4)
        shape(c,'M-49 -1L-43 -233 0 -344 -9 -198 20 -1Z','#86ffed')
        shape(c,'M0 -341L42 -234 -9 -198Z','#03cccd')
        shape(c,'M-49 0L-20 -250 -9 -199 -18 0Z','#edfff7')
        shape(c,'M-43 -208L44 -76 -38 -115Z','#25acbe')
        line(c,[[-39,-209],[39,-105],[13,-35]],ivory,2)
      })
      sparkle(c,X+dx,Y-dy,33,ivory,t)
    })
    sparks(c,X,Y,t-start-.05,'#a8fff4',21,219,6*i)
  }
  streamer(c,u=>[mix(372,target.x,u),355-174*Math.sin(Math.PI*u)],(t-1.26)/(impact-1.26),'#04cfd0',ivory,.66,14)
}

function wing(c,sign,t,spread){
  c.save();c.scale(sign,1);c.rotate(-.14-.15*Math.sin(5*t))
  for(let j=0;j<8;j++){
    const d=(.24+j*.119)*spread
    at(c,49-4*j,12+j*7,.62-d,1-j*.064,()=>{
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
    const y=431-rise*108+(plan.alt?63*Math.cos(3*t)*rise:0)
    glow(c,841,y,489,'#ffe37c',.96)
    rays(c,841,y,530,t,gold,24)
    at(c,841,y,0,.28+.72*rise,()=>{
      seal(c,0,0,161,t*.6,'#fff4b1',gold,10)
      for(const sign of [-1,1])wing(c,sign,t,.92+.3*rise)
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
function crown(c,{t,plan}){
  const rise=gate(t,.62,1.57,2.63,3.72)
  tint(c,rise,()=>{
    const x=835,y=322
    glow(c,x,y,596,'#8c2fff',.76)
    for(let j=0;j<4;j++){
      let prev
      for(let i=0;i<32;i++){
        const r=71+i*11
        const a=j*Math.PI/2+t*(plan.alt?-1:1)+i*.116
        const X=x+r*Math.cos(a),Y=y+.63*r*Math.sin(a)
        if(prev)line(c,[prev,[X,Y]],'#ffc4ff5a',1.25)
        prev=[X,Y]
        sparkle(c,X,Y,3+9*noise(j*41+i),i%4?'#ffc9ff':gold,a)
      }
    }
    at(c,x,y,0,.4+.6*rise,()=>{
      seal(c,0,0,213,t*.59,'#e8adff',gold,7)
      rays(c,0,0,314,t,'#ec85ff',17)
      if(plan.alt){
        // Seven stars for the seven ranks. Draw the crown in the night sky.
        const joins=[[-102,74],[-147,-61],[-68,3],[0,-139],[68,3],[147,-61],[102,74]]
        const lit=clamp((t-.96)*1.43)
        const count=Math.ceil(lit*7)
        for(let i=0;i<7;i++){
          const [X,Y]=joins[i],next=joins[(i+1)%7]
          if(i<count){
            const f=clamp(lit*7-i)
            const P=[mix(X,next[0],f),mix(Y,next[1],f)]
            line(c,[[X,Y],P],'#5ccfff',10)
            line(c,[[X,Y],P],ivory,3)
          }
          glow(c,X,Y,73,'#97e9ff',.89)
          sparkle(c,X,Y,18+5*Math.sin(5*t+i),ivory)
        }
        gem(c,0,4,28,'#7bf4ff',t*.23)
        return
      }
      const fill=gradient(c,0,-112,0,87,[[0,'#fff9bf'],[.53,'#ffb91f'],[1,'#cd4b1f']])
      oval(c,0,15,237,66,null,'#f495ff',7,-.24)
      oval(c,0,15,240,72,null,ivory,2,-.24)
      shape(c,'M-102 74L-147 -61 -68 3 0 -139 68 3 147 -61 102 74 Q0 49 -102 74Z',fill,ivory,6)
      shape(c,'M-89 47L-114 -28 -68 21 -6 -110 -48 34Z','#ffef8c')
      shape(c,'M-92 30Q0 10 92 30L92 51Q0 30 -92 51Z','#831055',gold,2)
      gem(c,0,6,38,'#a752ff')
      for(const i of [-1,1])gem(c,i*76,31,13,'#ff3867')
      for(const [X,Y] of [[0,-145],[151,-61],[-151,-61]])sparkle(c,X,Y,31,ivory,t)
      sparks(c,0,54,t-1.23,gold,65,291,31,268)
    })
  })
}
export const heroMagic=[kindle,buckler,cross,standard,prism,dawn,crown]
