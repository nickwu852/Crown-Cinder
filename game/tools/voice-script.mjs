// Read only published lesson data. No player profile, network or engine access.
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {Chess} from 'chess.js'
import {courses,getLesson,assessStep} from '../domain/courses/index.mjs'

function bank(){
  const lines=new Map()
  function add(text,course,lesson,step,kind,move=''){
    if(!text?.trim())return
    text=text.trim()
    if(!lines.has(text)){
      // Stable text IDs let an editor reuse audio across lessons and updates.
      const id=createHash('sha256').update(text).digest('hex').slice(0,16)
      lines.set(text,{id,text,uses:[]})
    }
    lines.get(text).uses.push({course,lesson,step,kind,move})
  }
  return {add,list:()=>[...lines.values()]}
}

function* positions(){
  for(const course of courses)for(const entry of course.lessons){
    const lesson=getLesson(entry.id)
    for(const [i,task] of lesson.steps.entries())yield {course,lesson,task,i}
  }
}
function prompts(add,{course,lesson,task,i}){
  // In Chess essentials the principle repeats the question.
  if(!lesson.classic&&!i)add(lesson.principle,course.id,lesson.id,0,'principle')
  for(const kind of ['reply','question','solution','nudge'])
    add(task[kind],course.id,lesson.id,i+1,kind)
}
export function recordingScript(){
  const {add,list}=bank()
  for(const pos of positions()){
    const {course,lesson,task,i}=pos
    prompts(add,pos)
    // A retry can be the second half of a longer, generated sentence.
    add(task.retry,course.id,lesson.id,i+1,'retry')
    for(const [move,note] of Object.entries(task.feedback||{}))
      add(note,course.id,lesson.id,i+1,'feedback',move)
  }
  return list()
}

// Optional larger bank, evaluated with the same rules as the actual lesson.
// Replace retry fragments with complete lines. Only preset positions have a
// finite set of answers we can check this way. Real reviews stay dynamic.
export async function allCourseSpeech(){
  const {add,list}=bank()
  for(const pos of positions()){
    const {course,lesson,task,i}=pos
    prompts(add,pos)
    const board=new Chess(task.fen)
    for(const {lan} of board.moves({verbose:true})){
      const response=await assessStep({lesson,task},lan)
      const kind=response.correct?'success':'attempt'
      add(response.text,course.id,lesson.id,i+1,kind,lan)
    }
  }
  return list()
}

export function counts(phrases){
  return {
    clips:phrases.length,
    words:phrases.reduce((n,p)=>n+p.text.split(/\s+/u).length,0),
    characters:phrases.reduce((n,p)=>n+Array.from(p.text).length,0)
  }
}
// Preserve the caption and clip ID. The separate narration column is a
// reading aid for English TTS. Some engines read a bare A as an article.
const numbers=['','one','two','three','four','five','six','seven','eight']
export function spokenText(text){
  return text.replace(/\b([a-h])([1-8])\b/g,(_,file,rank)=>
    file.toUpperCase()+(file==='a'?'- ':' ')+numbers[rank]).replaceAll(' → ',' to ')
}
export function sheet(list,spoken=false){
  const rows=[['Clip','Course','Lesson','Step','Role','Move','References','Text'],
    ...list.map(({id,text,uses})=>{
      const {course,lesson,step,kind,move}=uses[0]
      return [id,course,lesson,step,kind,move,uses.length,text]
    })]
  if(spoken){
    rows[0].push('Say')
    for(const row of rows.slice(1))row.push(spokenText(row.at(-1)))
  }
  const csv=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
  return '\uFEFF'+csv+'\r\n'
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2)
  const full=args.includes('--all-moves')
  const spoken=args.includes('--spoken')
  const paths=args.filter(arg=>arg!=='--all-moves'&&arg!=='--spoken')
  if(paths.length>1||paths.some(p=>p.startsWith('--')))
    throw Error('Usage: node tools/voice-script.mjs [--all-moves] [--spoken] [output.csv]')
  const [file]=paths
  const list=full?await allCourseSpeech():recordingScript()
  const core=['question','solution']
  const firstRun=[...core,'principle','reply']
  const select=fields=>list.filter(p=>p.uses.some(u=>fields.includes(u.kind)))
  const stats=items=>{
    const result=counts(items)
    if(spoken){
      const audio=counts(items.map(p=>({text:spokenText(p.text)})))
      result.spokenWords=audio.words
      result.spokenCharacters=audio.characters
    }
    return result
  }
  console.table({questionsAndSolutions:stats(select(core)),firstPass:stats(select(firstRun)),
    [full?'allCourseSpeech':'authored']:stats(list)})
  if(file)writeFileSync(file,sheet(list,spoken))
}
