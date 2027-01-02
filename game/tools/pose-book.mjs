import {performancePlan} from '../ui/cast/performance.mjs'
import {skeletons} from '../ui/cast/skeletons.mjs'
import {ranks,realms} from '../domain/kingdoms.mjs'

export const actors=[...ranks.map(r=>r.name),...realms.map(r=>r.rival)]
export const options=[
  ['finale','Victory scene'],['truce','Draw scene'],['defeat','Defeat scene'],
  ['idle','Idle'],['move','Move'],['strike','Check or capture'],['react','Reaction'],
  ['win','Victory pose'],['draw','Draw pose'],['loss','Defeat pose']
]
const short=[0,.04,.08,.105,.13,.165,.19,.215,.24,.275,.31,.36,.425,.5,.59,.7]
const result=[0,.1,.22,.32,.42,.53,.62,.72,.83,.95,1.1,1.28,1.43,1.62,1.91,2.14]
const truce=[0,.24,.42,.56,.84,1.1,1.32,1.48,1.85,2.04,2.34,2.68,2.86,3.12,3.49,3.8]
const endings={
  0:[0,.2,.48,.68,.87,1.07,1.25,1.41,1.64,1.99,2.24],
  1:[0,.34,.53,.77,1,1.16,1.23,1.54,1.88,2.08,2.32],
  2:[0,.22,.43,.72,.88,1.09,1.28,1.46,1.7,1.91,2.24],
  3:[0,.26,.5,.81,1,1.15,1.39,1.58,1.82,2.06,2.32],
  4:[0,.32,.52,.77,.93,1.13,1.24,1.44,1.66,1.84,2.23],
  5:[0,.23,.52,.91,1.22,1.37,1.55,1.68,1.94,2.11,2.4],
  7:[0,.31,.55,.77,.99,1.18,1.42,1.53,1.87,2.06,2.26],
  8:[0,.37,.62,.91,1.03,1.17,1.37,1.5,1.64,1.87,2.29]
}
// A constant step loses both mace contacts. Sample the holds, releases,
// impact and recovery explicitly. The player remains on the continuous clock.
export function samples(plan){
  const {draw,alt,winner,impact}=plan
  if(draw)return truce
  if(winner===6)return [0,.49,.87,1.13,1.41,1.71,1.93,2.1,2.22,impact-.14,impact,impact+.23,impact+.55,3.41,3.74,4.2]
  if(winner===9){
    const d=alt?.09:0,k=alt?.04:0
    return [0,.31,.71,.91+d,1.1+d,1.21+d,1.32+d,1.52+.07*Number(alt),1.62+k,1.734+k,1.86+k,2.17,impact,2.99,3.74,4.2]
  }
  if(winner===10){
    const burst=impact-.88
    return [0,.24,.68,.96,1.16,1.29,1.41,1.57,burst-.22,burst,burst+.38,impact-.16,impact,impact+.27,3.72,4.2]
  }
  return [...endings[winner],impact,impact+.17,impact+.48,impact+.79,4.2]
}
export function review(id,action,take=0,opponent=null){
  const enemy=id>=7
  const hero=enemy?(opponent??[0,2,4,6][id-7]):id
  const world=enemy?id-7:(opponent??[0,1,1,1,2,2,3][id])
  const resultMode=['win','draw','loss'].includes(action)
  const win=action==='finale'
  const cinematic=win||action==='truce'||action==='defeat'
  if(cinematic){
    const mood=action==='truce'?'draw':win!==enemy?'win':'loss'
    const plan=performancePlan(hero,world,mood,take)
    return {id,action,take,world,hero,plan,title:plan.name,times:samples(plan),duration:plan.duration}
  }
  const {period,speed}=skeletons[id]
  const times=action==='idle'?Array.from({length:16},(_,i)=>i*period/15):
    resultMode?result.map(t=>t/speed):short
  const title=options.find(([key])=>key===action)[1]
  return {id,action,take,world,hero,times,title,duration:times.at(-1)}
}

export function* allActions(){
  for(const id of actors.keys())for(const [key] of options.slice(3)){
    yield review(id,key)
    if(['win','draw','loss'].includes(key))yield review(id,key,1)
  }
  for(let hero=0;hero<7;hero++)for(let world=0;world<4;world++){
    for(const key of ['finale','defeat','truce'])for(const take of [0,1]){
      yield review(hero,key,take,world)
    }
  }
}
