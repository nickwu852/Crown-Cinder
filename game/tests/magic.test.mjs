import {strict as assert} from 'node:assert'
import test from 'node:test'
import fs from 'node:fs'
import atlas from '../art/magic/atlas.json' with {type:'json'}
import {cell} from '../ui/cast/spell-art.mjs'
import {frame,performancePlan} from '../ui/cast/performance.mjs'
import {eclipseAt,eclipseTime,orbAt,pillarStart,rainAt,rainCount} from '../ui/cast/cues.mjs'
import {pose} from '../ui/cast/motion.mjs'
import {tracking} from '../ui/cast/flight.mjs'
import {allActions,review} from '../tools/pose-book.mjs'
import {cast} from '../ui/kit.mjs'

const rigs=cast.map(([,,y,,bottom,cx])=>({foot:[cx/2,bottom/2],height:(bottom-y)/2}))
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' does not match '+b)

test('All 144 effect cells stay inside their own sheet and stop at the last exposure',()=>{
  assert.deepEqual(Object.keys(atlas).sort(),['orb','pillar','void'])
  for(const [key,spec] of Object.entries(atlas)){
    const png=fs.readFileSync(new URL('../art/magic/'+key+'.png',import.meta.url))
    const W=png.readUInt32BE(16),H=png.readUInt32BE(20),used=new Set()
    for(let i=0;i<spec.count;i++){
      const a=cell(key,(i+.5)/spec.count)
      assert.ok(a.left>=0&&a.left+a.w<=W&&a.top>=0&&a.top+a.h<=H)
      assert.ok(a.x>0&&a.x<a.w&&a.y>0&&a.y<a.h)
      used.add(a.left+' '+a.top)
    }
    assert.equal(used.size,48)
    for(const t of [-.1,1,1.01,Infinity,NaN])assert.equal(cell(key,t),null)
  }
})

test('Both Lyra throws start at the moving gem and reach the orrery before the planets depart',()=>{
  for(const take of [0,1]){
    const plan=performancePlan(4,2,'loss',take)
    const cast=tracking(plan,[rigs[4],rigs[9]])
    const at=t=>orbAt({plan,t,...cast})
    const {arrive,launch,path}=at(1)
    const pin=cast.release(launch)
    near(pin.tip.x,path(0)[0]);near(pin.tip.y,path(0)[1])
    for(let t=.29;t<launch;t+=1/60){
      const {tip}=cast.sample(t)
      near(tip.x,at(t).x);near(tip.y,at(t).y)
    }
    assert.ok(arrive<1.62)
    near(at(arrive).x,850);near(at(arrive).y,326)
    assert.ok(at(arrive).size>at(launch).size)
  }
})

test('The eclipse implodes on the burst cue and distant rain always travels down and left afterwards',()=>{
  for(const take of [0,1]){
    const plan=performancePlan(6,3,'loss',take)
    const burst=eclipseTime(plan)
    assert.ok(burst>1.41&&burst<plan.impact)
    near(eclipseAt(plan,burst).phase,.9)
    for(let i=0;i<rainCount;i++){
      let prev,count=0
      for(let f=0;f<=252;f++){
        const t=f/60,m=rainAt(plan,t,i)
        if(!m)continue
        assert.ok(t>burst+.2&&m.angle>Math.PI*.5&&m.angle<Math.PI)
        if(prev)assert.ok(m.x<prev.x&&m.y>prev.y)
        prev=m;count++
      }
      assert.ok(count>20)
    }
  }
})

test('Both holy light columns land on the defender’s impact for each realm',()=>{
  for(let world=0;world<4;world++)for(const take of [0,1]){
    const plan=performancePlan(6,world,'win',take)
    const {contact}=tracking(plan,[rigs[6],rigs[7+world]])
    near(pillarStart(plan)+.2*1.5,plan.impact)
    near(contact.floor,frame(plan,plan.impact).target.y)
    assert.ok(pillarStart(plan)+1.5<plan.duration)
  }
})

test('Each action has exactly 16 ordered poses including the opening, contact and settled pose',()=>{
  const seen=new Set()
  for(const {id,world,action,take,times,plan,duration} of allActions()){
    assert.equal(times.length,16)
    assert.equal(times[0],0)
    assert.equal(times.at(-1),duration)
    for(let i=1;i<16;i++)assert.ok(times[i]>times[i-1],[id,world,action,take,i].join('/'))
    if(plan&&!plan.draw)assert.ok(times.includes(plan.impact))
    if(plan?.winner===10)for(const s of [1.41,eclipseTime(plan),3.72])assert.ok(times.includes(s))
    seen.add([id,world,action,take].join('/'))
  }
  assert.equal(seen.size,11*10+7*4*6)
  assert.equal(review(10,'defeat').plan.winner,6)
  assert.equal(review(9,'finale',1).plan.winner,9)
})

test('The second arm and fabric counterbalance the cast and rest after every board action',()=>{
  for(const id of [6,9,10]){
    const clip=review(id,'finale')
    assert.ok(clip.times.some(t=>frame(clip.plan,t).source.p.open>44))
    for(const action of ['move','react','strike']){
      const baseline=pose(id,8,null,0,0),last=pose(id,8,action,.7,0)
      for(const key of ['open','bend','hem','fringe','angle','rise','crouch'])near(last[key],baseline[key])
    }
  }
})
