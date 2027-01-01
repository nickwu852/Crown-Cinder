import {Chess} from 'chess.js'

// A lesson is a short, authored line. Every other move is the student's.
// Keep positions and hints legal by deriving each step from the same board.
export function lesson(id,name,principle,start,line,steps){
  return {id,name,principle,start,line:line.split(' '),steps}
}
export function step(question,retry,nudge,solution,options,links='',feedback={}){
  return {question,retry,nudge,solution,options:options.split(' '),links,feedback}
}
export function follow(reply,...args){
  return {reply,...step(...args)}
}
export function compile(entry){
  const {id,name,principle,start,line}=entry
  if(entry.steps.length===0||line.length!==entry.steps.length*2-1)throw Error(id+' needs one reply between decisions')
  const board=start.includes('/')?new Chess(start):new Chess()
  if(!start.includes('/')&&start)for(const san of start.split(' '))board.move(san)
  const side=board.turn(),steps=[]
  for(const [i,text] of entry.steps.entries()){
    const fen=board.fen(),history=board.history({verbose:true})
    const legal=board.moves({verbose:true})
    const find=key=>{
      const m=legal.find(m=>m.san===key||m.lan===key)
      if(!m)throw Error(id+' step '+(i+1)+' — '+key+' unavailable. '+legal.map(m=>m.san).join(' '))
      return m
    }
    const best=find(line[2*i])
    const distractors=text.options.map(key=>find(key).lan)
    const feedback=Object.fromEntries(Object.entries(text.feedback).map(([key,note])=>[find(key).lan,note]))
    const marks=text.links?text.links.split(' ').map(spec=>{
      const [squares,tone='plan']=spec.split('/')
      return {from:squares.slice(0,2),to:squares.slice(2,4),tone}
    }):[{from:best.from,to:best.to,tone:'plan'}]
    const {question,retry,nudge,solution,reply}=text
    const task={id,name,side,fen,history,previous:history.at(-1),reply,question,retry,nudge,solution,distractors,feedback,best:best.lan,marks,mate:best.san.endsWith('#')}
    steps.push(task)
    board.move(best.lan)
    if(i<entry.steps.length-1)board.move(line[2*i+1])
  }
  return {id,name,principle,side,steps}
}
