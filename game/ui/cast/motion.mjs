import {skeletons} from './skeletons.mjs'

// Timings are measured in seconds. Arm joints and the angle of the item
// held in the hand are independent. Positive reach is toward the board.
const tau=2*Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const pulse=(t,a,b,c)=>ramp(t,a,b)-ramp(t,b,c)
const flight=(t,a,b)=>{const x=clamp((t-a)/(b-a));return 4*x*(1-x)}
const guard=[15,8,12,8,10,10,8,20,10,12,0]
const grip=[10,2,6,5,12,0,-4,19,1,0,0]
const blade=[17,0,12,0,12,0,0,23,0,8,0]
const style=[
  'trainee','guard','duelist','guard','duelist','wing','star','fox','guard','star','lord'
]
const light=[1,.72,.64,.52,1,.97,1.1,1.12,.67,1.1,1.3]
export function pose(id,seconds,event,age,variant,armed=true){
  const r=skeletons[id],k=style[id],a=seconds*tau/r.period+id*1.47
  const windAt=lag=>Math.sin(a-.64-lag)*.67+Math.sin((a-lag)*1.91-1.2)*.33
  const wind=windAt(0)
  const breath=Math.sin(a)
  const resting=k==='fox'?4.2:k==='lord'?2.35:3
  const p={
    lean:Math.sin(a+.5)*.72, crouch:resting*breath, air:id===9?3+Math.cos(a)*3:0,
    nod:Math.sin(a-.33)*1.7+Math.sin(a/2)*1.1, look:0, train:wind*r.clothAngle*.67,
    fold:r.clothAngle*(windAt(.58)-wind*.72),tipFold:r.clothAngle*(windAt(1.14)-windAt(.58)*.6),
    hem:2.5*windAt(.94),fringe:2.6*windAt(1.61),
    open:2.7+2.3*wind,bend:3.3+2.2*Math.sin(a-1.6),
    sway:0,heel:k==='fox'?19:12,lead:k==='fox'?13:8,
    arm:(armed?guard[id]:0)+1.8*wind, elbow:(armed?grip[id]:0)+1.4*Math.sin(a-.25),
    angle:blade[id]+2*wind, magic:0, burst:0, lift:0, rise:Math.sin(a)*3,
    glint:.35+.23*Math.sin(1.7*a), blink:seconds>0&&((seconds+id*.87)%(3.6+id%4*.41)<.122),
    accent:0,mood:event, time:seconds, phase:a, trail:0, dark:0, salute:0
  }
  if(id===10){p.arm=p.elbow=0;p.angle=0}
  if(!event||age<0)return p
  const alt=variant%2===1
  const action=event==='move'||event==='strike'||event==='react'
  const t=age*(action?1:r.speed)
  const f=(a,b,c)=>pulse(t,a,b,c)
  const h=(a,b)=>ramp(t,a,b)
  const burst=(start,duration=.87)=>{p.burst=clamp((t-start)/duration)}
  if(action){
    const power=event==='strike'?1.36:1
    const load=f(0,.105,.2)*power
    const push=f(.09,.24,.64)*power
    const recover=f(.22,.34,.62)
    if(event==='react'){
      const recoil=f(0,.18,.65)
      p.lean-=4.8*recoil;p.nod-=6*recoil;p.crouch+=7*recoil
      p.train+=r.clothAngle*recover;p.blink||=recoil>.95
      if(k==='guard'){p.arm+=6*recoil;p.elbow+=42*recoil}
      if(k==='star'){p.rise+=8*recoil;p.magic+=.32*recoil}
    }else{
      p.lean+=3.2*push-2*load;p.nod+=4.7*push-3*load
      p.train+=r.clothAngle*(load-1.2*recover)
      p.crouch+=6*load+3*recover
      p.magic+=.57*push;p.trail=f(.1,.19,.45)*power
      p.accent=clamp((t-.1)/.35)
      p.arm+=9*push-5*load
      p.elbow+=17*push
      const swing=17*push-15*load
      p.angle+=k==='guard'||k==='wing'||k==='star'?swing*.25:swing
      if(k==='trainee'||k==='fox')p.air+=7*flight(t,.09,.37)*power
      if(k==='duelist'){p.elbow+=17*load;p.angle-=12*load}
      if(k==='guard'){p.elbow+=20*push;p.arm-=8*load}
      if(k==='wing'||k==='star'){p.air+=5*push;p.rise+=12*push}
      if(event==='strike'){
        if(k==='trainee'||k==='fox')p.air+=13*flight(t,.09,.37)
        if(k==='duelist')p.angle+=24*push-14*load
        if(k==='guard')p.elbow+=9*recover
        if(k==='wing'||k==='star'){p.salute=push-recover;p.rise+=11*recover}
      }
      if(k==='lord'){
        p.arm=8*load+5*push;p.elbow=7*push;p.angle=-7*load-12*push;p.lift=.47*load+.14*push
        p.crouch+=-8*load+5*push;p.lean+=1.2*push;p.nod+=4*push
      }
    }
    // Give the board actions the same weight shifts and trailing hems.
    // All transient channels decay before the board returns to idle.
    const hit=event==='react'
    const accent=hit?-1:1
    const lag=f(.16,.32,.56)-.48*f(.32,.51,.69)
    // Counterbalance the working hand, then let the elbow settle later.
    if(id===9){
      p.hem+=6*accent*lag
      p.fringe+=7*accent*f(.21,.43,.68)
    }
    p.open+=power*((hit?19:27)*f(.066,.24,.56)-7*load)
    p.bend+=power*((hit?47:34)*f(.01,.145,.4)+12*f(.25,.39,.64))
    p.sway+=accent*(k==='lord'?3:5)*f(.04,.23,.62)*power
    p.fold+=accent*(k==='fox'?11:5)*lag
    p.tipFold+=accent*(k==='fox'?15:7)*(f(.22,.4,.61)-.4*f(.38,.54,.68))
    if(!hit){
      if(k==='guard'){p.arm+=11*f(.04,.17,.35);p.elbow-=13*f(.03,.13,.25)}
      if(k==='duelist')p.lean+=3.8*f(.04,.14,.38)-2.7*f(.24,.37,.61)
      if(k==='wing')p.train+=7*f(.01,.18,.45)
      if(k==='trainee')p.angle+=13*f(.22,.32,.51)-5*f(.32,.51,.66)
      if(k==='fox')p.train+=11*f(.04,.16,.37)-10*f(.24,.37,.55)
      const snap=f(.13,.275,.46)
      const pull=f(.025,.125,.215)
      if(id===9){
        p.angle+=(event==='strike'?26:14)*snap-9*pull
        p.elbow+=21*pull-9*snap
        p.rise+=15*pull-6*snap
        p.lean-=3*f(.27,.43,.65)
      }
      if(id===6){
        p.arm+=26*pull+10*snap
        p.angle+=24*snap-8*pull
        p.heel+=12*snap
        p.rise+=12*pull-9*snap
        p.train+=6*snap
      }
      if(id===10){
        p.angle-=(event==='strike'?18:10)*snap
        p.arm+=12*pull+5*snap
        p.lean+=-2.8*pull+2*f(.24,.35,.59)
        p.nod+=6*f(.2,.31,.5)
        p.crouch+=8*f(.23,.34,.55)
      }
    }
    return p
  }

  // Each ending has an opening anticipation, an accent and a held pose.
  // The second take changes the sequence, rather than mirroring the first.
  const prep=f(0,.22,.45),up=h(.2,.68),settle=h(.83,1.5)
  if(event==='win'){
    const flourish=f(.17,.6,1.47),lift=f(.16,.53,.95)
    const again=f(.82,1.11,1.43)
    p.crouch+=10*prep+4*f(.85,1,1.35)
    p.lean+=4*prep-3.5*up
    p.nod+=6*prep-7*up+3*settle
    p.arm+=12*up+6*lift
    p.elbow+=27*up+27*flourish
    p.train+=r.clothAngle*2.1*f(.25,.74,1.84)
    p.magic+=up*.45+flourish*.68
    p.rise+=16*up+10*lift
    burst(.48)
    if(k==='trainee'||k==='fox'){
      // The apprentice bounds up to present the blade. Pip springs twice
      // on the alternate take and fans his tail on both landings.
      p.air+=r.jump*flight(t,.29,.87)+(alt?r.jump*.63*flight(t,.92,1.4):0)
      p.elbow+=23*lift+(alt?42*again:0)
      p.angle+=alt?21*lift-39*again-12*up:-31*flourish+9*again
      p.train+=k==='fox'?11*again:3*again
      p.blink||=lift>.91
      p.trail=f(.25,.54,.82)+(alt?again:0)
    }else if(k==='duelist'){
      // Blade salute or a rising cut and return to guard.
      p.angle+=alt?-63*f(.1,.39,.7)+26*f(.46,.73,1.01)-10*up:-27*lift-9*up
      p.elbow+=alt?36*f(.3,.64,1.11):20*lift
      p.trail=alt?f(.42,.61,.95):.62*lift
      p.air+=r.jump*flight(t,.31,.91)*(alt?.9:.3)
      if(id===4)p.magic+=f(.91,1.26,1.67)
    }else if(k==='guard'){
      // Shield high or two beats of the buckler.
      p.angle+=(alt?13:-7)*lift+4*up
      p.arm-=alt?14*again:7*flourish
      p.elbow+=alt?26*again-18*f(.6,.82,1.04):24*lift
      p.lean+=alt?5*again:0
      if(id===1)p.air+=r.jump*flight(t,.29,.83)
      if(id===8)p.nod+=8*f(.88,1.31,1.85)
    }else if(k==='wing'||k==='star'){
      // Catch a conjured piece or send it into a brief orbit.
      p.air+=r.jump*(alt?f(.25,.91,1.99):f(.22,.63,1.66))
      p.rise+=(alt?37:21)*flourish
      p.elbow+=alt?17*again:10*lift
      p.angle=alt?16*lift-15*again:6*flourish
      p.salute=alt?flourish:-flourish
      if(k==='wing')p.train+=7*lift+5*again
      if(id===9)p.train-=11*lift
    }else if(k==='lord'){
      // The heavy mace rises about the wrist, then plants with an impact.
      const raise=alt?f(.05,.6,1.27):f(.05,.7,.92)
      const slam=alt?f(1.05,1.28,1.7):f(.78,.94,1.35)
      p.air=0;p.lean=-3.5*raise+1.2*slam
      p.crouch=-10*raise+6*slam
      p.arm=22*raise;p.elbow=10*raise;p.angle=(alt?-3.6:-2.6)*raise;p.lift=raise
      p.nod+=11*slam-4*raise
      p.magic+=1.1*slam
      p.train+=7*slam
      burst(alt?1.22:.885,1.09)
    }
  }else if(event==='draw'){
    // A courteous bow, or a raise and lower of the guard followed by a nod.
    const bow=alt?f(.72,1.2,1.93):f(.12,.61,1.31)
    const offer=alt?f(.02,.48,1.27):f(.61,1.12,1.81)
    p.lean+=5*bow;p.nod+=12*bow+3*settle;p.crouch+=7*bow
    p.arm+=9*offer-4*bow;p.elbow+=30*offer+9*settle
    p.angle+=-16*offer+16*bow;p.magic+=.46*offer+.1*settle
    p.train+=r.clothAngle*.8*offer;p.blink||=bow>.82
    if(k==='fox')p.train+=10*bow
    if(k==='guard'){p.arm-=7*offer;p.elbow+=21*offer;p.angle*=.21}
    if(k==='duelist')p.angle-=22*offer
    if(k==='wing'||k==='star'){p.rise+=19*offer-8*bow;p.angle*=.36;p.salute=offer*.46}
    if(k==='lord'){p.arm=p.elbow=0;p.angle=2*offer;p.lean=1.1*bow;p.crouch=-1.5*offer;p.nod+=5*bow}
  }else if(event==='loss'){
    // Stagger into a low guard, or slowly lower the weapon in concession.
    const recoil=alt?f(0,.37,.93):f(0,.18,.55)
    const fall=alt?h(.32,1.49):h(.18,.91)
    const drop=alt?f(.96,1.4,1.98):f(.58,.91,1.4)
    p.crouch+=fall*(alt?13:21)+drop*4
    p.nod+=14*fall-7*recoil+4*drop
    p.lean+=5*fall-(alt?3:6)*recoil
    p.arm+=2*recoil-7*fall;p.elbow+=17*recoil-7*fall
    p.angle+=((alt?99:111)-p.angle)*fall-13*recoil
    p.train-=r.clothAngle*(.86*fall+drop)
    p.rise-=13*fall;p.dark=fall;p.blink||=drop>.85
    if(k==='fox'){p.train+=19*fall;p.nod+=2*drop}
    if(k==='guard'){p.angle=(alt?-14:14)*fall;p.arm+=6*fall}
    if(k==='star'||k==='wing'){p.angle*=.18;p.rise-=8*fall;p.air*=1-fall}
    if(id===9){p.crouch*=.24;p.lean*=.65;p.nod*=.74}
    if(k==='lord'){
      p.arm=0;p.elbow=0;p.angle=-3*fall+3*recoil;p.lean=1.5*fall
      p.crouch=3*fall;p.nod+=5*fall;p.train-=3*drop
    }
  }
  if(event==='loss'){
    p.open+=23*f(0,.26,.81)+7*h(.23,.83)
    p.bend+=28*f(.06,.22,.86)+32*h(.51,1.29)
  }else{
    const sweep=f(.18,.69,1.53)
    p.open+=(event==='win'?31:9)*sweep
    p.bend+=16*h(.3,1.08)+32*f(.27,.99,1.74)
  }
  const settleCloth=event==='loss'?f(.17,.48,1.11):f(.21,.74,1.44)
  p.fold+=r.clothAngle*(settleCloth-.63*f(.83,1.21,1.83))
  p.tipFold+=r.clothAngle*(f(.34,.9,1.65)-.67*f(1,1.51,2.1))
  if(event==='loss')p.sway+=-6*f(.02,.24,.65)+4*h(.34,1.1)
  p.hem+=6*settleCloth-.48*p.lean
  p.fringe+=4*f(.24,.92,1.71)
  p.magic*=light[id]
  return p
}
