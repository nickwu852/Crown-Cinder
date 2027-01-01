import {pose} from './motion.mjs'

// Stage coordinates match the five scenery plates. All beats use the same
// seconds as the score, including impact, the defender's recoil and landing.
export const width=1672,height=941
export const clamp=x=>Math.max(0,Math.min(1,x))
export const mix=(a,b,x)=>a+(b-a)*x
export function ease(t,a,b){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export const pulse=(t,a,b,c)=>ease(t,a,b)-ease(t,b,c)
export const gate=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
export function arc(t,a,b){
  const u=clamp((t-a)/(b-a))
  return 4*u*(1-u)
}
export const signatures=[
  ['First Spark','Kindling Strike','#ffae41','#fff2ac'],
  ['Skipping Shield','Copper Volley','#e9813d','#ffdb79'],
  ['Silver Cross','Crescent Edge','#5697ff','#d6f9ff'],
  ['Royal Standard','The King’s Guard','#eb3155','#ffda70'],
  ['Prism Break','Crystal Guard','#14dccc','#daffff'],
  ['Wings of Dawn','Sunfall','#ffac3d','#fffadc'],
  ['Crown of Stars','The Last Constellation','#b651ff','#ffe796'],
  ['Spirit of the Wood','Foxfire Trail','#81dc4d','#fff393'],
  ['Citadel Rising','The Highspire Guard','#478cfa','#ffdc76'],
  ['Dance of the Spheres','Astral Alignment','#b478ff','#ffde96'],
  ['Eclipse Barrage','The Cinderfall','#ff451e','#ffcf56']
]
const sizes=[276,298,322,329,346,355,350,288,332,340,392]
const floors=[547,542,525,558]
const drawNames=['A Meeting of Kings','An Oath of Peace']

export function performancePlan(hero,world,mood,take=0){
  const alt=take%2===1,draw=mood==='draw',enemy=world+7
  const winner=draw?null:mood==='win'?hero:enemy
  const name=(draw?drawNames:signatures[winner])[Number(alt)]
  const impact=(winner===10?2.76:winner===7?2.47:2.55)+(alt?.12:0)
  return {hero,enemy,world,mood,alt,draw,winner,name,impact,floor:floors[world],duration:draw?3.8:4.2}
}

function resultPose(id,t,plan){
  const {winner,draw,alt,impact}=plan
  const dir=id<7?1:-1
  const play=(event,age=t)=>pose(id,t+2,event,age,Number(alt))
  const p=play(null)
  const peak=(a,b,c)=>pulse(t,a,b,c)
  const hold=(a,b,c,d)=>gate(t,a,b,c,d)
  const jump=(a,b)=>arc(t,a,b)
  const up=(a,b)=>ease(t,a,b)
  p.shift=0
  if(draw){
    const offer=hold(.21,1.1,1.85,2.53)
    const bow=peak(1.96,2.68,3.68)
    const nod=peak(.03,.42,.84)
    p.mood='draw'
    p.lean+=4*nod+6*bow
    p.nod+=9*nod+13*bow
    p.crouch+=12*bow
    p.arm+=15*offer
    p.elbow+=39*offer
    p.train+=6*offer-4*bow
    p.magic=.93*offer+.22*bow
    p.rise+=16*offer
    p.blink||=bow>.78
    if([0,2,4,7].includes(id))p.angle+=(alt?34:18)*offer+38*bow
    if([1,3,8].includes(id))p.elbow+=19*offer
    if(id===5||id===6||id===9)p.air+=27*offer
    if(id===10){
      p.lean*=.32;p.nod*=.82
      p.crouch*=.33;p.arm=29*offer;p.elbow=9*offer
      p.angle=-(alt?61:85)*offer;p.lift=.32*offer
    }
    return p
  }
  if(id!==winner){
    // Track the approaching spell and brace before the actual hit.
    const guard=hold(.51,1.55,impact-.18,impact+.1)
    const hit=peak(impact-.08,impact+.13,impact+.63)
    const q=play('loss',Math.max(0,t-impact)*1.58)
    q.shift=-dir*(32*hit+12*up(impact,impact+.55))
    q.air+=13*jump(impact,impact+.35)
    q.arm+=guard*(id===10?10:13)
    q.elbow+=guard*(id===10?4:36)
    q.lean+=3*guard-4*hit
    q.nod-=6*guard
    q.train+=6*hit
    q.magic=.23*guard
    if(id===10){q.angle-=15*guard;q.lift=.24*guard}
    return q
  }
  // New full-body winner poses lead into the same resting state as the card.
  p.mood='win'
  const crouch=peak(.12,.54,.92),raise=hold(.45,1.06,2.87,3.71)
  const cast=hold(1.04,1.5,2.56,3.24),recover=up(2.84,3.82)
  const swing=peak(1.05,1.49,1.91),echo=peak(1.6,1.96,2.4)
  const strength=peak(.22,1.73,3.6)
  p.crouch+=13*crouch+7*peak(2.56,2.83,3.25)
  p.lean+=4*crouch-5*raise+7*swing-3*recover
  p.nod+=6*crouch-8*raise+7*swing-4*recover
  p.arm+=19*raise+12*swing+12*recover
  p.elbow+=30*raise+28*cast+28*recover
  p.train+=10*strength-4*echo
  p.magic=1.2*strength+.46*recover
  p.glint+=.41*strength
  p.rise+=22*strength+14*recover
  p.shift=0
  switch(id){
    case 0:case 7:{
      // A low second hop for the fox, a wooden blade raised at the landing.
      const first=jump(.55,1.42),second=jump(1.53,2.26)
      const height=id===7?100:76
      p.air+=height*(first+second*(alt?.95:.47))
      p.shift=dir*((id===7?66:39)*first+26*second)
      p.crouch+=11*peak(1.28,1.44,1.58)
      p.angle+=-30*raise+76*swing+(alt?71:-22)*echo-11*recover
      p.elbow+=12*first+16*second
      p.trail=.92*swing+.7*echo
      p.train+=(id===7?10:5)*(first-second)
      p.blink||=first>.94
      break
    }
    case 1:case 3:case 8:{
      const bash=peak(.81,1.28,1.66),again=peak(1.62,1.95,2.31)
      p.elbow+=12*raise+12*bash+(alt?20:7)*again
      p.arm+=-9*raise-10*again
      p.angle+=-18*crouch+10*bash-14*again
      p.lean+=6*bash+(alt?9:3)*again
      if(id===1){p.air+=48*jump(.59,1.35);p.shift=27*jump(.59,1.35)}
      if(id===3)p.train+=4*echo
      if(id===8)p.nod+=6*peak(2.52,3.01,3.74)
      break
    }
    case 2:case 4:{
      const slash=hold(1.04,1.38,1.65,1.98)
      p.angle+=-24*raise+98*slash+(alt?-14:12)*echo-19*recover
      p.trail=peak(1,1.27,1.61)+peak(1.63,1.84,2.09)
      p.lean+=6*slash-3*echo
      p.elbow+=16*raise-29*slash
      p.air+=id===4?40*hold(.58,1.28,2.12,2.62):26*jump(.84,1.63)
      p.shift=44*arc(t,.84,2.06)
      break
    }
    case 5:case 6:case 9:{
      const hover=hold(.37,1.48,2.76,3.66)
      const wave=Math.sin((t-.7)*6.1)*hover
      p.air+=(id===6?99:id===5?87:76)*hover+7*wave
      p.angle=7*swing+(alt?-1:1)*11*wave
      p.salute=wave+.5*cast
      p.rise+=31*raise+14*wave
      p.train+=id===5?6*hover+5*wave:id===9?-12*raise:2*wave
      p.elbow-=id===9?13*cast:0
      p.nod-=3*hover
      p.shift=dir*25*hover
      break
    }
    case 10:{
      // Heavy overhead wind-up → sweeping cut → hold the mace level
      // toward the opponent → draw it back and plant it beside the boot.
      const heft=hold(.17,.99,1.05,1.42)
      const aim=hold(1.22,1.69,2.92,3.74)
      const cut=peak(1.03,1.42,1.77)
      const plant=peak(3.55,3.76,4.08)
      p.arm=39*heft+22*aim+17*cut+6*echo
      p.elbow=17*heft+10*aim+13*cut
      p.angle=-153*heft-(alt?74:91)*aim+10*cut-(alt?27*echo:0)
      p.lift=.18*heft+.1*cut+(alt?.36:.17)*aim
      p.crouch=-8*heft+10*cut+6*plant
      p.lean=-5*heft+4.8*cut+1.5*aim
      p.nod+=-4*heft+5*cut+9*plant
      p.magic+=.68*cut+.72*plant
      p.train=3*heft+11*cut+4*aim+7*plant
      break
    }
  }
  return p
}

export function frame(plan,t){
  const player=id=>id<7
  const actors=[plan.hero,plan.enemy].map(id=>{
    const p=resultPose(id,t,plan)
    const x=player(id)?(id===6?324:243):(id===10?1390:1416)
    return {id,p,x:x+p.shift,y:plan.floor,size:sizes[id],dir:player(id)?1:-1}
  })
  const [hero,enemy]=actors
  const source=plan.draw?null:plan.winner===plan.hero?hero:enemy
  const target=plan.draw?null:source===hero?enemy:hero
  return {plan,t,actors,hero,enemy,source,target}
}
