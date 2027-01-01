import {strict as assert} from 'node:assert'
import test from 'node:test'
import {playbackClock} from '../ui/cast/clock.mjs'
import {cast} from '../ui/kit.mjs'
import {frame,performancePlan} from '../ui/cast/performance.mjs'
import {skeletons} from '../ui/cast/skeletons.mjs'
import {pose} from '../ui/cast/motion.mjs'
import {stride,weaponPins} from '../ui/cast/kinematics.mjs'
import {tracking,trajectory,shieldFlight,skips} from '../ui/cast/flight.mjs'
import {orbitAt} from '../ui/cast/realms.mjs'
import {performanceEffects} from '../ui/cast/foley.mjs'

const rigs=cast.map(([,x0,y0,x1,y1,cx])=>({foot:[cx/2,y1/2],height:(y1-y0)/2}))
const clock=plan=>tracking(plan,[rigs[plan.hero],rigs[plan.enemy]])
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,`${a} was not within ${tol} of ${b}`)
const planOf=(id,take=0)=>id<7?performancePlan(id,id%4,'win',take):performancePlan(0,id-7,'loss',take)

test('Both takes have finite joints, planted soles and frame-rate independent release points',()=>{
  for(const id of skeletons.keys())for(const take of [0,1]){
    const plan=planOf(id,take),{release}=clock(plan)
    const reference=release(1.23)
    const launch=trajectory(reference,803,329,161)
    assert.deepEqual(launch(0),[reference.tip.x,reference.tip.y])
    assert.deepEqual(launch(1),[803,329])
    near(Math.hypot(reference.dx,reference.dy),1)
    let previous
    for(let n=0;n<=Math.round(plan.duration*60);n++){
      const t=n/60,actor=frame(plan,t).source
      const {p}=actor,r=skeletons[id]
      const pins=weaponPins(actor,rigs[id])
      assert.ok(pins.tip.x>0&&pins.tip.x<1672&&pins.tip.y>0&&pins.tip.y<650,plan.name)
      assert.ok(pins.hand.x>0&&pins.hand.y>0)
      if(previous){
        assert.ok(Math.hypot(pins.tip.x-previous.x,pins.tip.y-previous.y)<85,plan.name+' at '+t)
      }
      previous=pins.tip
      if(n%2===0)assert.deepEqual(pins,weaponPins(frame(plan,(n/2)/30).source,rigs[id]))
      if(!r.stance)continue
      for(const i of [0,1]){
        const joint=stride(id,p,i)
        const [x,y,ax,ay]=r.stance[i]
        const [kx,ky]=joint.knee
        near(Math.hypot(kx-joint.ankle[0],ky-joint.ankle[1]),Math.hypot(x-ax,y-ay))
        if(p.air===0){
          assert.equal(p.shift+0,0,plan.name+' sliding at '+t)
          near(joint.boot,0)
          assert.deepEqual(joint.ankle,[ax,ay])
        }
      }
    }
    assert.deepEqual(release(1.23),reference)
  }
})

test('Defenders recoil at contact and stop drifting when they land',()=>{
  for(const hero of [0,6])for(let world=0;world<4;world++)for(const mood of ['loss','win'])for(const take of [0,1]){
    const plan=performancePlan(hero,world,mood,take)
    const {contact}=clock(plan)
    const at=t=>frame(plan,plan.impact+t).target
    near(at(0).x+at(0).dir*24,contact.x)
    near(at(-.07).x,at(0).x)
    near(at(.35).x,at(.9).x)
    assert.ok(at(.12).p.air>0)
    assert.ok(at(.49).p.dark>0)
  }
})

test('The Squire releases once, loses altitude and spin at each skip, then catches the same shield',()=>{
  for(const take of [0,1]){
    const plan=planOf(1,take),{contact,release}=clock(plan)
    const times=skips(plan.alt)
    const pin=release(times[0])
    const point=t=>shieldFlight(pin,contact,plan.alt,t)
    near(point(times[0]).x,pin.tip.x);near(point(times[0]).y,pin.tip.y)
    near(point(plan.impact).x,contact.x);near(point(plan.impact).y,contact.y)
    assert.equal(times.at(-1),plan.impact)
    let last=Infinity
    for(let j=1;j<times.length;j++){
      const a=times[j-1],b=times[j],m=(a+b)/2
      const apex=(point(a).y+point(b).y)*.5-point(m).y
      assert.ok(apex<last)
      last=apex
      if(j<times.length-1){
        near(point(b).y+point(b).radius,contact.floor)
        assert.ok(point(b).angle-point(b-.001).angle>point(b+.001).angle-point(b).angle)
      }
    }
    const held=t=>!frame(plan,t).source.p.thrown
    assert.ok(held(1.22)&&!held(1.24)&&!held(plan.impact+.67)&&held(plan.impact+.69))
  }
})

test('Heavy flanges meet the floor twice and the hand leads the swing',()=>{
  for(const take of [0,1]){
    const plan=planOf(10,take),{release}=clock(plan)
    const leading=frame(plan,.93).source.p
    assert.ok(leading.arm>39&&leading.angle<-145)
    for(const when of [1.41,3.72]){
      const {tip}=release(when)
      near(tip.y+64,plan.floor,2)
      assert.ok(tip.y>release(when-.18).tip.y)
    }
  }
})

test('Orbital bodies stay on their tracks and depart in order',()=>{
  for(const alt of [false,true]){
    let previous=0
    for(const i of [0,1,2]){
      const {release}=orbitAt(i,0,alt)
      assert.ok(release>previous&&release<planOf(9,alt?1:0).impact)
      previous=release
      for(let t=.7;t<=release;t+=1/60){
        const {x,y,a,r,b}=orbitAt(i,t,alt)
        near(((x*Math.cos(a)+y*Math.sin(a))/r)**2+((y*Math.cos(a)-x*Math.sin(a))/b)**2,1)
      }
    }
  }
})

test('Short reactions leave no delayed displacement after the board returns to idle',()=>{
  for(const id of skeletons.keys())for(const show of ['react','move','strike']){
    const p=pose(id,9,show,.7,0),baseline=pose(id,9,null,0,0)
    for(const k of ['sway','fold','tipFold','air','train','arm','elbow','lean','angle','crouch']){
      near(p[k],baseline[k],.001)
    }
  }
})

test('Theatre follows sound, survives a stalled device and resumes silent playback without jumping',()=>{
  let seconds=-.04,stops=0
  const clock=playbackClock(0,()=>seconds,()=>stops++)
  near(clock.read(18),0)
  seconds=.017
  near(clock.read(56),seconds)
  seconds=2.55
  near(clock.read(3072),seconds)
  clock.resume(21150)
  near(clock.read(21160),seconds)
  seconds=2.56
  near(clock.read(21170),seconds)
  near(clock.read(21368),seconds)
  near(clock.read(21470),2.86)
  seconds=2.77
  near(clock.read(21570),2.96)
  assert.equal(stops,1)
  const silent=playbackClock(100)
  near(silent.read(97),0)
  near(silent.read(200),.1)
  silent.resume(2000)
  near(silent.read(2350),.45)
})

test('Every impact still has a matching scheduled sound on the shared timeline',()=>{
  for(const id of skeletons.keys())for(const take of [0,1]){
    const starts=[]
    const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
    const node=()=>({connect:n=>n,disconnect(){},frequency:param,Q:{},gain:param,pan:param,
      start:t=>starts.push(t),stop(){}})
    const ac={sampleRate:8000,createBuffer:()=>({getChannelData:()=>new Float32Array(1)}),
      createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node}
    const plan=planOf(id,take)
    const stop=performanceEffects(ac,node(),plan,10)
    for(const t of [plan.impact,...(id===10?[1.41,3.72]:id===1?[1.23,1.88]:[])]){
      assert.ok(starts.includes(10+t),plan.name+' sound at '+t)
    }
    stop(15)
  }
})
