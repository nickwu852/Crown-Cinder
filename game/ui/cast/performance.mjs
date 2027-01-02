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
    p.open+=11*offer-8*bow
    p.bend+=38*offer+62*bow
    p.arm+=15*offer
    p.elbow+=39*offer
    p.train+=6*offer-4*bow
    p.sway+=4*offer-3*bow
    p.fold+=4*hold(.43,1.35,1.99,2.75)-3*peak(2.15,2.93,3.74)
    p.tipFold+=4*hold(.6,1.5,2.13,2.9)-2*peak(2.34,3.05,3.8)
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
    const hit=peak(impact,impact+.13,impact+.63)
    const q=play('loss',Math.max(0,t-impact)*1.58)
    q.shift=-dir*(id===10?13:27)*up(impact,impact+.35)
    q.sway+=4*guard-8*hit
    q.air+=(id===10?7:18)*jump(impact,impact+.35)
    q.crouch+=(id===9?2:6)*peak(impact+.32,impact+.41,impact+.72)
    q.fold+=5*peak(impact+.08,impact+.34,impact+.74)
    q.tipFold+=5*peak(impact+.2,impact+.51,impact+.93)
    q.open+=15*guard+21*hit
    q.bend+=48*guard-6*hit
    q.arm+=guard*(id===10?10:13)
    q.elbow+=guard*(id===10?4:36)
    q.lean+=3*guard-4*hit
    q.nod-=6*guard
    q.train+=6*hit
    q.magic=.23*guard
    if(id===10){q.angle-=15*guard;q.lift=.24*guard}
    return q
  }
  // The fighter leads the effect. Every wind-up holds briefly, then the
  // shoulders, grip and weapon arrive on successive beats. A delayed fold
  // (and a later tip) remains in motion after the rigid parts have stopped.
  p.mood='win'
  const load=peak(.09,.51,.86),finish=up(2.83,3.81)
  const energy=hold(.21,1.19,2.33,3.56)
  const salute=hold(.39,1.01,2.61,3.43)
  const ripple=(start,length,force)=>{
    const lag=(d,a,b,c)=>peak(start+(a+d)*length,start+(b+d)*length,start+(c+d)*length)
    p.train+=force*(lag(0,0,.23,.63)-.55*lag(0,.33,.58,.87))
    p.fold+=force*(lag(.11,0,.23,.63)-.49*lag(.11,.33,.58,.87))
    p.tipFold+=force*(lag(.23,0,.23,.63)-.45*lag(.23,.33,.58,.87))
  }
  p.magic=energy+.26*peak(1.32,1.9,2.94)+.38*finish
  p.glint+=.42*energy
  p.blink=false
  p.nod+=4*load-4*salute-3*finish
  p.arm+=13*finish;p.elbow+=27*finish
  p.rise+=11*energy+14*finish
  switch(id){
    case 0:{
      // He raises his shoulder impatiently, brings the blade up late
      // and has to catch it on the way down after his second hop.
      const lift=hold(.25,.72,.96,1.28)
      const leap=jump(.54,1.41),again=jump(1.55,2.24)
      const hit=peak(1.11,1.32,1.69),follow=peak(1.23,1.47,1.91)
      const flick=peak(1.56,1.77,2.13)
      p.air+=83*leap+(alt?64:34)*again
      p.shift=43*leap+23*again
      p.sway=-7*lift+9*hit+6*flick
      p.crouch+=16*load+17*peak(1.31,1.45,1.6)+10*peak(2.15,2.29,2.53)
      p.lean+=6*load-7*lift+12*hit+5*flick-4*finish
      p.nod+=7*follow-7*flick
      p.arm+=35*hold(.08,.52,.86,1.32)+20*hit+23*flick+15*salute
      p.elbow+=39*lift+43*hit+50*flick+22*salute
      p.angle+=-35*hold(.47,.95,1.11,1.34)+65*peak(1.13,1.4,1.95)
        +(alt?67:-33)*peak(1.66,1.91,2.36)+20*peak(2.13,2.43,2.85)-11*finish
      p.lead=14*leap+10*again;p.heel=30*leap+22*again
      p.blink=leap>.96||peak(1.34,1.45,1.56)>.81
      ripple(.96,.98,9);ripple(2.11,.87,6)
      break
    }
    case 1:{
      // Buckler first, then the weight of the body over the front boot.
      const pull=hold(.23,.71,.94,1.19)
      const thrust=hold(.9,1.22,1.33,1.67),catchIt=peak(1.62,1.91,2.32)
      const rebound=peak(1.25,1.46,1.82)
      const jumpUp=jump(.64,1.23)
      p.thrown=t>=1.23&&t<impact+.68
      const catchShield=peak(impact+.57,impact+.69,impact+1.05)
      p.air=36*jumpUp;p.shift=21*jumpUp
      p.heel=21*jumpUp;p.lead=11*jumpUp
      p.arm+=-23*pull+39*hold(.79,1.13,1.3,1.77)+14*salute+(alt?23:10)*catchIt
      p.elbow+=-8*pull+41*thrust+15*salute+(alt?29:8)*catchIt
      p.sway=-8*pull+10*thrust-4*rebound-7*catchShield
      p.lean+=-6*pull+12*peak(1.02,1.28,1.64)-5*rebound+4*catchIt
      p.crouch+=13*load+15*peak(1.13,1.26,1.59)+6*catchIt
      p.angle+=-21*pull+25*thrust-14*rebound+(alt?19:-12)*catchIt
      p.nod+=4*rebound-4*catchIt+7*catchShield
      p.elbow+=24*catchShield;p.arm+=12*catchShield
      ripple(.96,.87,10);ripple(1.79,.8,6)
      break
    }
    case 2:{
      // First cut winds through the belt. The return stroke goes up.
      const draw=hold(.13,.74,1.02,1.22),turn=hold(.96,1.22,1.44,1.87)
      const cut=hold(1.12,1.38,1.62,1.86),back=hold(1.62,1.85,2.08,2.54)
      const hop=jump(.93,1.59)
      p.air+=24*hop;p.shift=32*hop;p.heel=19*hop;p.lead=6
      p.crouch+=11*load+8*peak(1.47,1.63,1.86)
      p.sway=-9*draw+11*turn-4*back
      p.lean+=-8*draw+14*turn-6*back-3*finish
      p.nod+=-4*draw+6*turn-4*back
      p.arm+=20*draw+47*hold(1.01,1.28,1.49,1.87)+27*back+9*salute
      p.elbow+=64*draw+15*cut+59*back+17*salute
      p.angle+=-32*draw+(alt?92:110)*cut-(alt?30:18)*back+9*peak(2.25,2.58,2.93)-10*finish
      ripple(1.03,.97,7);ripple(1.64,1.07,-6)
      break
    }
    case 3:{
      const brace=hold(.18,.52,.73,1.04)
      const plant=peak(.94,1.23,1.56),order=hold(1.47,1.86,2.19,2.7)
      p.sway=-6*brace+7*plant+4*order
      p.lean+=-4*brace+6*plant+3*order-3*finish
      p.crouch+=9*load+12*plant+5*peak(1.69,1.88,2.17)
      p.arm+=13*salute+18*brace+17*plant+(alt?24:15)*order
      p.elbow+=27*salute+61*hold(.25,.72,.93,1.19)-28*plant+(alt?21:38)*order
      p.angle+=-12*brace+6*plant+(alt?14:-8)*order
      p.nod+=7*plant-3*order
      ripple(1.06,1.12,7);ripple(1.84,1.32,-4)
      break
    }
    case 4:{
      const rise=hold(.32,.77,.91,1.24)
      const cut=hold(.93,1.24,1.44,1.88)
      const lock=hold(1.57,1.83,2.32,2.91)
      const float=hold(.52,1.06,2.12,2.53)
      p.air=39*float;p.shift=36*float;p.lead=4+7*cut;p.heel=12*float
      p.lean+=3*load-6*rise+11*cut-4*lock-3*finish
      p.sway=-4*rise+8*cut-4*lock
      p.crouch+=8*load+8*peak(2.42,2.57,2.8)
      p.arm+=29*rise+21*cut+(alt?36:15)*lock+13*salute
      p.elbow+=49*rise+21*salute+(alt?29:50)*lock
      p.angle+=-24*rise+99*cut+(alt?26:-15)*lock-8*finish
      p.nod+=6*cut-3*lock
      p.train+=8*rise-8*lock
      ripple(.95,.89,8);ripple(1.68,1.02,-6)
      break
    }
    case 5:{
      const open=hold(.23,.91,1.24,1.88)
      const beat=peak(1.22,1.55,2.04),hover=hold(.52,1.68,2.65,3.66)
      const fold=peak(2.61,3.11,3.72)
      p.air=83*hover+23*beat+(alt?19:9)*peak(2.11,2.4,2.72)
      p.shift=24*hover;p.heel=14*hover;p.lead=6*hover
      p.arm+=16*open+18*salute+(alt?28:11)*beat
      p.elbow+=46*salute+21*open-23*beat+12*fold
      p.lean+=4*load-5*open+5*beat-2*hover
      p.crouch+=9*load+8*peak(3.49,3.68,4)
      p.rise+=33*open+16*hover-9*beat
      p.angle=5*hover+11*beat-4*fold
      p.salute=open-beat
      p.train+=14*open-7*beat+7*hover-8*fold
      p.fold+=8*hold(.51,1.27,1.52,2.08)-6*peak(2.84,3.32,3.88)
      p.tipFold+=10*hold(.78,1.48,1.83,2.37)-5*peak(3.08,3.57,4.05)
      break
    }
    case 6:{
      const hover=hold(.42,1.6,2.68,3.73)
      const draw=hold(.67,1.01,2.18,2.55)
      const sign=alt?-1:1
      const trace=sign*draw*Math.sin(2*Math.PI*(t-.88)/.83)
      const out=sign*draw*Math.cos(2*Math.PI*(t-.88)/.83)
      // Draw the stars, draw the open palm back, then bring both hands
      // down to call the pillar. The lower hem finishes after the boots.
      const reach=hold(.45,1.09,1.66,2.06)
      const call=peak(1.61,2.1,2.39)
      const command=peak(2.07,2.39,3.09)
      const bow=peak(3.38,3.75,4.18)
      p.air=94*hover+8*peak(.74,1.15,1.52)-24*command
      p.shift=(21+12*reach-17*call+35*command)*hover
      p.heel=hover*(15+15*command);p.lead=hover*(3+10*call)
      p.arm+=28*salute+21*out+11*trace+40*call-14*command
      p.elbow+=34*salute-22*trace+26*call-18*command
      p.angle=5*draw+9*out+36*command
      p.open+=30*reach+66*call+21*command-9*bow
      p.bend+=45*reach+31*command+52*finish
      p.lean+=5*load-5*hover+3*out-8*call+15*command+5*bow
      p.sway+=-7*load+10*reach+9*command
      p.nod+=-4*call+6*command+6*bow
      p.crouch+=12*load+11*bow
      p.salute=.46*draw+out+.55*command
      p.rise+=24*salute-14*trace+11*call-28*command
      p.train+=5*hover+6*call-7*command
      ripple(.41,1.86,7);ripple(2.13,1.14,8);ripple(3.29,.89,-5)
      break
    }
    case 7:{
      // Pip tucks both legs before the spirit unfurls. His second hop
      // has a separate landing, and the tip of his brush follows last.
      const first=jump(.55,1.42),second=jump(1.53,2.26)
      const tuck=hold(.59,.96,1.01,1.2),send=peak(.99,1.18,1.39)
      const hop=peak(1.56,1.87,2.22),land=peak(1.32,1.46,1.61)
      p.air+=100*(first+second*(alt?.82:.39))
      p.shift=-66*first-26*second
      p.lead=18*first+10*second;p.heel=32*first+22*second
      p.crouch+=15*load+16*land+11*peak(2.17,2.3,2.54)
      p.lean+=4*load-8*tuck+9*send+6*land+3*hop
      p.sway=-6*tuck+6*send
      p.arm+=19*salute-9*tuck+19*send+15*hop
      p.elbow+=32*salute+28*tuck+28*peak(1.09,1.26,1.54)+34*hop
      p.angle+=-21*tuck+55*peak(1.05,1.3,1.58)+(alt?63:-17)*hop-11*finish
      p.train+=16*first-12*second-7*land
      p.nod+=5*land+6*peak(2.15,2.34,2.69)
      p.blink=first>.96||land>.91
      ripple(1.04,.99,-13);ripple(1.88,1.09,11)
      break
    }
    case 8:{
      const set=hold(.62,1.03,1.17,1.45),drive=hold(1.21,1.5,1.79,2.13)
      const resist=peak(1.52,1.87,2.27),holdLine=hold(1.8,2.04,2.68,3.39)
      p.crouch+=8*load+11*set+6*peak(1.48,1.64,1.99)+8*resist
      p.sway=-9*set+10*drive-4*resist
      p.lean+=-7*set+8*drive-4*resist-3*finish
      p.arm+=12*salute-21*set+29*drive+(alt?18:9)*holdLine
      p.elbow+=35*salute-25*set+18*peak(1.32,1.53,1.87)+(alt?20:5)*holdLine
      p.nod+=4*set-5*peak(1.41,1.58,1.93)+6*peak(2.53,3.03,3.65)
      p.angle+=-12*set+11*peak(1.39,1.54,1.8)-6*resist
      ripple(1.31,1.54,-7);ripple(2.68,1.22,4)
      break
    }
    case 9:{
      const hover=hold(.38,1.53,2.72,3.72)
      // The eyes lead the lift. Draw the staff back, cast, then recoil
      // as the three planets break free. The off hand conducts the orbit.
      const delay=alt?.09:0
      const gather=hold(.29,.84,.93+delay,1.22+delay)
      const send=peak(.93+delay,1.21+delay,1.54+delay)
      const recoil=peak(1.19+delay,1.54+delay,1.84+delay)
      const release=peak(1.53,1.9,2.37)
      const land=peak(3.48,3.74,4.14)
      p.shift=hover*(23*gather-49*send+17*recoil-51*release-10)
      p.air+=76*hover+24*peak(.47,.99,1.37)+13*recoil-18*release
      p.lean+=-7*gather+9*send-4*recoil+7*release+4*land
      p.arm+=24*salute-9*gather+22*send+17*release
      p.elbow+=25*salute+22*gather-28*send+19*recoil-14*release
      p.angle+=-8*gather+(alt?39:29)*send+(alt?43:34)*hold(1.45,1.76,1.91,2.41)-6*peak(2.24,2.57,3.02)
      p.nod+=-6*gather+5*send-3*recoil+6*release+6*land
      p.open+=14*gather+48*send+40*recoil+31*release+10*land
      p.bend+=49*gather+9*send+26*recoil+(alt?69:48)*release+35*finish
      p.crouch+=6*peak(0,.31,.63)+4*land
      p.rise+=17*hover+9*gather-13*send
      p.salute=gather-send+recoil-release
      // The silk initially trails the cast, then passes under the belt
      // after Lyra has already stopped moving.
      p.hem+=5*gather-12*peak(1.08+delay,1.33+delay,1.68+delay)+8*recoil-7*release
      p.fringe+=7*peak(.79,1.11,1.4)-10*peak(1.28+delay,1.55+delay,1.91+delay)+6*land
      p.train-=8*gather-12*send+8*recoil-9*release
      ripple(1.01,1.46,9);ripple(2.6,1.39,-6)
      break
    }
    case 10:{
      // Hand begins the lift and drives the downswing before the flanges.
      // Hold at the apex. The head strikes stone on the two armour cues.
      const high=hold(.24,.96,1.07,1.41)
      const pull=hold(.13,.84,.99,1.35)
      const slam=peak(1.09,1.4,1.74)
      const aim=hold(1.42,1.81,2.93,3.72)
      const point=hold(1.35,1.72,2.79,3.53)
      const echo=peak(1.64,1.99,2.46)
      const plant=peak(3.51,3.72,4.03)
      p.arm=42*pull+22*point+14*slam+6*echo
      p.elbow=18*pull+10*point+7*slam
      p.angle=0-155*high-(alt?76:91)*aim-(alt?25*echo:0)
      p.lift=.33*high+(alt?.34:.15)*aim
      p.crouch=2*pull+17*slam+10*plant
      p.lean=-5*pull+4.5*slam+1.5*point
      p.sway=-6*pull+7*slam+4*point
      p.nod+=-3*pull+9*slam+9*plant
      p.magic+=.66*slam+.79*plant
      const brace=peak(.03,.24,.51)
      const wrench=peak(.92,1.16,1.39)
      const release=peak(1.65,alt?2:1.88,2.21)
      const recoil=peak(1.89,2.24,2.78)
      const drag=peak(2.61,3.05,3.59)
      p.open+=17*brace+36*pull+25*wrench+21*slam+55*release+26*drag
      p.bend+=22*brace+63*pull+9*slam+41*point-34*release+22*recoil+11*finish
      // Loading passes through the knees. Hip, shoulder and head reverse
      // in sequence. These accents leave both mace contacts untouched.
      p.sway+=-13*brace-7*pull+13*wrench+11*release-9*recoil-7*drag
      p.lean+=2*brace-3*pull+3*wrench+3*release-2.5*recoil-2*drag
      p.nod+=5*brace-4*pull-6*release+6*recoil+4*drag
      p.crouch+=13*brace-4*pull+7*wrench-7*release+6*recoil-4*drag
      p.train=3*pull+4*point-7*brace+8*release-3*drag
      ripple(1.11,1.38,9);ripple(1.77,1.38,-6);ripple(3.36,.84,6)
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
