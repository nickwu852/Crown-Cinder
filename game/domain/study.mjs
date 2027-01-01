import { Chess } from 'chess.js'
import { fenAt, names, opposite, points, side } from './chess.mjs'
import { suggest, why } from './teaching.mjs'
import { analyzeMove } from './coach.mjs'

const firstMoves = san => {
  const board=new Chess()
  for(const move of san.split(' '))board.move(move)
  return {fen:board.fen(),history:board.history({verbose:true})}
}
const library = [
  ['last-row','The last rank','Checkmate in one','6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1',
    'The black king has a wall of pawns in front of it. Find checkmate in one move.',
    'e1e8','e1e7 e1a1','Look along the row behind the three pawns. The king cannot flee through them.'],
  ['loose-queen','A loose queen','Capture','6k1/5pp1/8/3q4/8/8/6B1/6K1 w - - 0 1',
    'A black piece has wandered too far from its defenders. Win it in one move.',
    'g2d5','g2e4 g2f3','Trace the light squares from your bishop toward the middle of the board.'],
  ['swift','An open diagonal','Checkmate in one',firstMoves('f3 e5 g4'),
    'You have Black. Two advanced pawns have opened a path to the white king. Deliver mate.',
    'd8h4','f8c5 d8g5','The pawn from f2 is gone from the diagonal that leads to e1.'],
  ['fork','Two at once','Knight fork','r3k3/5ppp/8/3N4/8/8/6PP/6K1 w - - 0 1',
    'Find a knight move that checks the black king and threatens the rook at the same time.',
    'd5c7','d5f6 d5b6','Find the squares a knight could jump to from both a8 and e8.'],
  ['shelter','A safer home','Castling',firstMoves('e4 e5 Nf3 Nc6 Bc4 Bc5'),
    'Tuck your king behind its pawns and bring a rook toward the centre with one move.',
    'e1g1','h1f1 d2d3','When the king and rook have never moved, the king may move two safe squares toward that rook.'],
  ['gap','The weak pawn','Checkmate in one',firstMoves('e4 e5 Bc4 Nc6 Qh5 Nf6'),
    'The queen is attacked. Can you end the game instead of retreating?',
    'h5f7','c4f7 h5e5','The queen and bishop can both attack f7. Decide which piece needs to give check.'],
  ['pass','Passing through','En passant','6k1/8/8/3pP3/8/8/8/6K1 w - d6 0 25',
    'Black has just moved a pawn from d7 to d5. Can you take it this turn?',
    'e5d6','e5e6 g1f2','For one turn you may capture the pawn as though it had moved only to d6.'],
  ['smother','A crowded corner','Checkmate in one','6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    'The black king is boxed in by its own pieces. Find the only checkmate.',
    'h6f7','h6g8 h6g4','A knight can deliver check without needing an open file or diagonal.'],
  ['take-back','The undefended file','Checkmate in one','r5k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    'Both rooks share an open file. Use it to win immediately.',
    'a1a8','a1a7 a1e1','Look past the enemy rook. The king has no escape on the seventh rank.'],
  ['surprise','The unexpected crown','Underpromotion','8/4k1P1/7q/8/8/8/8/6K1 w - - 0 1',
    'Promote your pawn with check and attack the black queen in the same move.',
    'g7g8n','g7g8q g7g8r','The promotion square is a knight’s jump from both the enemy king and queen.']
]
const explanations={
  'last-row':'The rook checks along the eighth rank. The three black pawns keep the king from stepping forward, and nothing can get between the rook and the king.',
  'loose-queen':'Your bishop goes from g2 to d5 along the light squares. Neither black pawn guards d5, so you take the queen without losing the bishop.',
  swift:'The pawn moves f3 and g4 weakened White’s king. From h4 the queen gives check along g3, f2 and e1. No white piece can block that diagonal.',
  fork:'From c7 your knight attacks the king on e8 and the rook on a8. Black must deal with the check first, giving you time to take the rook.',
  shelter:'Your king goes from e1 to g1 while the rook slides from h1 to f1. The king is sheltered by pawns and the rook is closer to the centre.',
  gap:'The queen takes f7 with check. Your bishop on c4 guards f7, so the king cannot take the queen. All the escape squares are blocked or attacked.',
  pass:'Your pawn goes from e5 to d6 and takes the pawn on d5. En passant is available only on the move immediately after the two-square advance.',
  smother:'The knight jumps to f7 and attacks h8. Black’s own rook and pawns trap the king. A knight check cannot be blocked.',
  'take-back':'Your rook captures the rook on a8 and checks along the eighth rank. The three pawns block the black king’s escape.',
  surprise:'A knight on g8 attacks the king on e7 and the queen on h6. Black must move the king, so you can take the queen next. A queen on g8 would not give this check.'
}
export const puzzles = library.map(([id,name,topic,start,question,best,distractors,nudge])=>{
  const {fen,history=[]}=typeof start==='string'?{fen:start}:start
  return {id,name,topic,fen,history,question,best,distractors:distractors.split(' '),nudge,side:new Chess(fen).turn(),solution:explanations[id]}
})

export function classify(m,r) {
  if(r.missedMate)return 'Missed mate'
  if(r.allowedMate)return 'King safety'
  if(m.san.endsWith('#'))return 'Checkmate'
  const reply=r.reply[0]&&new Chess(m.after).move(r.reply[0])
  if(r.loss>.06&&reply?.captured){
    const after=new Chess(m.after)
    const guards=after.attackers(reply.to,m.color).filter(s=>s!==reply.to)
    if(!guards.length&&!reply.isEnPassant())return 'Loose '+names[reply.captured]
    if(points[reply.captured]>points[reply.piece])return 'Costly exchange'
  }
  const best=new Chess(m.before).move(r.bestLine[0])
  if(best.isKingsideCastle()||best.isQueensideCastle())return 'King safety'
  if(best.promotion)return 'Promotion'
  if(best.captured)return 'Capture'
  if(best.san.endsWith('+'))return 'Forcing move'
  if(r.ply<16 && ['b','n'].includes(best.piece))return 'Development'
  return 'Piece safety'
}
const prompts={
  'Missed mate':['There is a forced checkmate here. How would you begin?','Look at checks first. Which one takes away the most escape squares?'],
  'King safety':['Your king needs care. Find the move that gives you the best chances.','Look for checks your opponent could give next, then see if you can prevent them.'],
  'Checkmate':['Can you finish the game from here?','Find a check the king cannot escape, block or capture.'],
  'Costly exchange':['Find a stronger continuation before trading pieces.','Count what each side would have left after the captures.'],
  'Capture':['Find the strongest move available to you.','Look for an enemy piece you can take and check who guards it.'],
  'Forcing move':['Can you take the initiative in this position?','Look for a check that makes the opponent respond.'],
  'Development':['Find an improvement for one of your pieces.','Which knight or bishop could help control the centre?'],
  'Promotion':['Find the best move for your advanced pawn.','Consider all four promotion pieces.'],
  'Piece safety':['What would you play if you could try this position again?','Compare checks, captures and threats on both sides.']
}
export function exercise(game,report) {
  const m=report.ply
  const topic=report.topic||'Piece safety'
  const loose=topic.startsWith('Loose ')
  const [question,nudge]=loose?
    ['How could you improve your position before the next capture?','Check whether your '+topic.slice(6)+' is defended. You might also have a stronger threat.']:
    prompts[topic]||prompts['Piece safety']
  const fen=fenAt(game,m)
  const at=new Chess(fen)
  return {
    id:'retry-'+game.id+'-'+m, name:'Move '+(Math.floor(m/2)+1),topic,fen,side:game.color,
    question,nudge,best:at.move(report.bestLine[0]).lan,original:game.moves[m].lan,game,report
  }
}
export function revisit(game,minLoss=-1,limit=Infinity) {
  const items=(game.review||[]).filter(r=>r.loss>minLoss).sort((a,b)=>b.loss-a.loss||b.ply-a.ply)
  const tasks=[]
  for(const report of items){
    if(tasks.length>=limit)break
    if(new Chess(fenAt(game,report.ply)).moves().length>1)tasks.push(exercise(game,report))
  }
  return tasks
}
export function recurring(db) {
  const sample=db.games.filter(g=>g.review?.length).slice(0,5)
  const byTopic=new Map()
  for(const g of sample){
    const seen=new Set()
    for(const r of g.review){
      if(r.loss<=.06||!r.topic||seen.has(r.topic))continue
      seen.add(r.topic)
      const info=byTopic.get(r.topic)||{count:0,total:sample.length,topic:r.topic,game:g,report:r}
      info.count++
      byTopic.set(r.topic,info)
    }
  }
  return [...byTopic.values()].filter(x=>x.count>=2).sort((a,b)=>b.count-a.count)[0]
}
export function practiceQueue(db) {
  const list=[]
  for(const game of db.games){
    if(!game.review)continue
    list.push(...revisit(game,.06,3))
  }
  return list.sort((a,b)=>Number(!!db.drills[a.id]?.solved)-Number(!!db.drills[b.id]?.solved))
}
export function shortMove(m) {
  if(m.isKingsideCastle())return 'Castle kingside'
  if(m.isQueensideCastle())return 'Castle queenside'
  const piece=names[m.piece]
  return piece[0].toUpperCase()+piece.slice(1)+' '+m.from+' → '+m.to+
    (m.promotion?' · '+names[m.promotion]:'')
}
export async function choices(task,engine) {
  const board=new Chess(task.fen),list=board.moves({verbose:true})
  if(list.length<2)return []
  const preferred=[task.best]
  if(task.distractors)preferred.push(...task.distractors)
  else{
    if(task.original && task.original!==task.best)preferred.push(task.original)
    try{
      const answers=await engine.search(task.fen,{count:3,depth:11,priority:3})
      preferred.push(...answers.lines.map(s=>s.pv[0]))
    }catch{}
  }
  const selected=[...new Set([...preferred,...list.map(m=>m.lan)])]
    .map(s=>list.find(m=>m.lan===s)).filter(Boolean).slice(0,3)
  // The engine's top choice should not always be the first button.
  for(let j=selected.length-1;j>0;j--){
    const i=Math.floor(Math.random()*(j+1));[selected[i],selected[j]]=[selected[j],selected[i]]
  }
  return selected
}
// Feedback describes the attempted move, keeping the directional nudge
// and candidate moves exclusively behind the player's Hint switch.
function explainAttempt(task,m,after) {
  if(task.topic==='Checkmate in one'){
    if(!after.isCheck())return 'That move leaves the king out of check. A mate must put the king in check immediately.'
    const escape=after.moves({verbose:true})[0]
    return escape?side(escape.color)+' can still reply with '+shortMove(escape).toLowerCase()+'.':'The king still has a defence.'
  }
  if(task.topic==='Knight fork')return after.isCheck()?
    'You gave check, but the rook is safe. The goal is to attack both pieces in one move.':
    'That move doesn’t check the king. Look again for a double attack.'
  if(task.topic==='Underpromotion')return m.promotion?
    'The new '+names[m.promotion]+' does not give check and attack the queen at the same time.':
    'Your pawn is still waiting to be promoted.'
  if(task.topic==='Castling')return 'This move leaves the king in the centre. The goal is to move the king and rook together.'
  if(task.topic==='En passant')return 'The black pawn is still on d5. That capture is only available for one turn.'
  if(task.topic==='Capture')return 'The black queen is still on the board and can move away next turn.'
  return 'That move misses the tactical goal. You can try another move whenever you’re ready.'
}
export async function assess(task,lan,engine) {
  const board=new Chess(task.fen), m=board.move(lan)
  const exact=lan===task.best
  const win=m.san.endsWith('#') && (task.report||task.topic==='Checkmate in one')
  if(exact||win)return {correct:true,m,text:(exact&&task.solution)||why(m,task.side)||'That is the move Merlin found in this position.'}
  if(task.report){
    const r=await analyzeMove(engine,m,task.report.ply,4)
    // Accept alternative moves of comparable strength. The target is a
    // better position, not exact agreement with a short engine search.
    if(r.loss<=.035 && !r.missedMate && !r.allowedMate &&
      (!task.report.missedMate||r.reply.length===0||r.loss===0)){
      return {correct:true,m,text:'That also works in this position. '+(why(m,task.side)||'The evaluation is close to the best line.')}
    }
    const danger=r.reply[0]&&new Chess(m.after).move(r.reply[0])
    return {correct:false,m,text:danger?suggest(danger,task.side)+' Try a different idea.':'There is a stronger continuation in this position.'}
  }
  return {correct:false,m,text:explainAttempt(task,m,board)}
}
export function answerText(task){
  const move=new Chess(task.fen).move(task.best)
  return [suggest(move,task.side,false),task.solution||why(move,task.side)].filter(Boolean).join(' ')
}
export const turnString = task => side(task.side)+' to move'
