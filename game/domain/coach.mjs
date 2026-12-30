import {Chess} from 'chess.js'
import {line, moveNumber, names, opposite, points, replay, side} from './chess.mjs'
import {describeNotation, lesson, played, suggest, why} from './teaching.mjs'

const chance = cp => 1/(1+Math.exp(-cp/310))
const opponent = color => side(opposite(color))
const meter = cp => (cp>0?'+':'')+(cp/100).toFixed(1)

function evaluate(cp,color) {
  if(Math.abs(cp)>29000) {
    const winner = cp>0?side(color):opponent(color)
    return winner+' has a forced mate in '+(30000-Math.abs(cp))+'.'
  }
  if(Math.abs(cp)<50) return 'The position looks roughly even.'
  const favorite=cp>0?side(color):opponent(color)
  return favorite+(Math.abs(cp)>220?' has a clear advantage':' has the edge')+' ('+meter(Math.abs(cp))+' from '+favorite+'’s side).'
}

function material(g){
  const balance=g.board().flat().reduce((sum,p)=>p ? sum+(p.color==='w'?1:-1)*points[p.type]:sum,0)
  if(!balance) return 'Material is level.'
  return (balance>0?'White':'Black')+' leads by about '+Math.abs(balance)+' point'+(Math.abs(balance)===1?'':'s')+' of material.'
}

// Presentation is derived from the saved legal moves. A mate played on the
// board takes precedence over an engine's different, equally winning mate.
function writtenReport(m,report){
  const updated={...report,played:m.san}
  if(m.san.endsWith('#')){
    updated.bestLine=[m.san]
    updated.best=m.san
    updated.grade='Best'
    updated.loss=0
  }
  updated.text=lesson(m,updated)
  return updated
}

export async function analyzeMove(engine, m, ply, priority=0){
  const [a,b]=await Promise.all([m.before,m.after].map(fen=>engine.search(fen,{priority})))
  const before=a.lines[0], after=b.lines[0]
  const bestLine=line(m.before,before.pv)
  const match=m.lan===before.pv[0] || m.san.endsWith('#')
  const loss=match ? 0 : Math.max(0,chance(before.cp)-chance(-after.cp))
  const grade = match?'Best':loss>.27?'Blunder':loss>.13?'Mistake':loss>.06?'Inaccuracy':'Good'
  const move=moveNumber(ply)+' '+m.san
  const missedMate=before.mate>0 && (after.mate===null || after.mate>0) && !match ? before.mate:null
  const allowedMate=after.mate>0 && !(before.mate<0)?after.mate:null
  return writtenReport(m,{ply,move,grade,loss,best:bestLine[0],bestLine,
    missedMate,allowedMate,reply:line(m.after,after.pv,3)})
}

function reviewMessage(report){
  const {ply,text,played,bestLine,loss}=report
  if(loss<=.06)return {text,ply,line:[played],kind:'played'}
  return {text,ply,line:bestLine,kind:'alternative'}
}

export function takeaways(reports) {
  if(!reports.length) return {text:'You didn’t make a move in this game. In the next one, try to control the center, develop both knights and bishops, and castle early.'}
  const worst=reports.reduce((a,b)=>a.loss>b.loss?a:b)
  const focus=worst.loss>.06?worst:reports.findLast(r=>r.grade==='Best')||worst
  const summary=reviewMessage(focus)
  if(worst.loss<=.06 && !focus.played.endsWith('#'))summary.text='No major mistakes stood out. '+summary.text
  return summary
}

// Refresh only generated explanations when opening a pre-update game.
// Preserve chat history, timestamps, grades and lines without running a new search.
export function refreshLessons(match){
  if(!match.review?.length || match.review.every(r=>r.played))return
  const history=replay(match).history({verbose:true})
  const old=match.review
  match.review=old.map(r=>writtenReport(history[r.ply],r))
  for(const item of match.chat){
    if(item.by==='review')Object.assign(item,takeaways(match.review))
    if(item.by!=='coach')continue
    const i=old.findIndex(r=>r.ply===item.ply && item.text.includes(r.text))
    if(i!==-1)Object.assign(item,reviewMessage(match.review[i]))
  }
}

function findReport(match, query,ply) {
  const reports=match.review||[]
  const num=query.match(/(?:move\s*#?|\b)(\d+)\s*(?:\.|\b)/)?.[1]
  if(num) return reports.find(r=>Math.floor(r.ply/2)+1===Number(num))
  if(/strong|did (?:i|we) (?:do )?(well|right)|good move|best (?:move of|moment|play)|praise/.test(query))
    return reports.findLast(r=>r.grade==='Best')||reports.findLast(r=>r.grade==='Good')
  if(/blunder|mistake|worst|improve|better|wrong|key moment|turning|lose|lost|miss|review|weak/.test(query))
    return reports.slice().sort((a,b)=>b.loss-a.loss)[0]
  return reports.find(r=>r.ply===ply)||reports.find(r=>r.ply+1===ply)
}

const openings=[
  ['e4 e5 Nf3 Nc6 Bb5','Ruy López','White puts pressure on the knight that defends e5.'],
  ['e4 e5 Nf3 Nc6 Bc4','Italian Game','The bishop eyes f7, which starts out defended only by the king.'],
  ['e4 e5 Nf3 Nc6 d4','Scotch Game','White immediately opens the center.'],
  ['e4 e5 Nf3 Nf6','Petrov Defense','Black counterattacks e4 instead of defending e5.'],
  ['e4 e5 f4','King’s Gambit','White offers a pawn to draw Black’s e-pawn away from the center.'],
  ['e4 c5','Sicilian Defense','Black fights for d4 from the flank.'],
  ['e4 c6','Caro-Kann Defense','Black prepares to challenge e4 with ...d5.'],
  ['e4 e6','French Defense','Black prepares ...d5 and a counterattack on White’s central pawns.'],
  ['e4 d5','Scandinavian Defense','Black immediately challenges the e4 pawn.'],
  ['d4 d5 c4','Queen’s Gambit','White attacks d5 with a flank pawn to win more central space.'],
  ['d4 Nf6 c4 e6 Nc3 Bb4','Nimzo-Indian Defense','The bishop pins the c3 knight and helps control e4.'],
  ['d4 Nf6','Indian Defense','Black uses the knight to control e4.'],
  ['e4 e5','Open Game','Both sides stake out the center and open lines for their bishops.'],
  ['e4','King’s Pawn Opening','White opens lines for the queen and the f1 bishop.'],
  ['d4','Queen’s Pawn Opening','The queen supports the pawn on d4.'],
  ['c4','English Opening','White uses a flank pawn to control d5.'],
  ['Nf3','Réti Opening','White develops a knight and controls e5 and d4.']
]
function openingTip(g) {
  const history=g.history().join(' ')+' '
  const opening=openings.find(([moves])=>history.startsWith(moves+' '))
  return opening ? 'The game started with the '+opening[1]+'. '+opening[2] : 'Try to influence d4, e4, d5 and e5. Develop knights and bishops, then castle before opening the center.'
}

// The user may be looking at the most recent chat diagram while the main
// board is still showing an entirely different position.
function readDiagram(match,query,matchesCode){
  const previous=match.chat?.findLast(item=>['coach','review'].includes(item.by) && item.kind && item.line?.length)
  if(!previous || /\b(?:last|move\s*#?\d)/.test(query))return
  const {ply,line,kind,focus=0}=previous
  const pos=replay(match,ply)
  for(const san of line.slice(0,focus))pos.move(san)
  const move=pos.move(line[focus])
  if(matchesCode && !matchesCode(move))return
  return {text:describeNotation(move,match.color,kind==='played'),ply,line,kind,focus}
}

export async function answer(engine,match,question,ply,variation=[]){
  const q=question.trim().toLowerCase()
  const g=replay(match,ply)
  for(const san of variation) g.move(san)
  const offset=ply+variation.length
  const result=match.result
  const report=findReport(match,q,ply)
  const moveCode=question.match(/\b(?:[a-h][1-8][a-h][1-8][qrbn]?|[KQRBN]?[a-h1-8]?x?[a-h][1-8](?:=[QRBN])?|O-O(?:-O)?)\b/i)?.[0]
  const candidate=moveCode?.toLowerCase()
  const matchesCode=m=>m.san.replace(/[+#]/,'').toLowerCase()===candidate || m.lan===candidate
  const notationQuestion=/mean|notation|how (?:do i |to )?read|understand|decode|which piece|simpler|confus|don’t get|don't get|explain (?:that|this)\b/.test(q)
  const ruleQuestion=/\b(?:castl\w*|en passant|opening|checkmate|stalemate)\b/.test(q)
  if((notationQuestion && !ruleQuestion) || (moveCode && /explain|mean/.test(q))){
    const previous=readDiagram(match,q,moveCode?matchesCode:null)
    if(previous)return previous
    const history=replay(match).history({verbose:true})
    const idx=moveCode?history.findLastIndex(matchesCode):/move\s*#?\d/.test(q)?report?.ply:ply-1
    if(history[idx] && !variation.length){
      const m=history[idx]
      return {text:describeNotation(m,match.color),ply:idx,line:[m.san],kind:'played'}
    }
    const move=moveCode && g.moves({verbose:true}).find(matchesCode)
    if(move)return {text:describeNotation(move,match.color,false),ply,line:[...variation,move.san],focus:variation.length,kind:'example'}
  }
  if(result?.reason==='Checkmate' && !variation.length && /\b(?:mate|checkmate)\b/.test(q) && !/move\s*#?\d|missed|mistake/.test(q)){
    const last=replay(match).history({verbose:true}).at(-1)
    return {text:played(last,match.color)+' '+why(last,match.color),ply:match.moves.length-1,line:[last.san],kind:'played'}
  }
  const reviewQuestion=/review|did i|why|what went|how was|blunder|mistake|wrong|improve|better|strong|worst|best moment|good move|turning|key moment|move\s*#?\d|lose|lost|weak|missed|checkmate|last move/.test(q)
  if(offset && /\blast move\b/.test(q) && !/my last move/.test(q)){
    return lastMove(g,match.color,ply,variation)
  }
  const summaryQuestion=/^(?:key mistake|what did i do well\??)$/.test(q)
  if(result && (!variation.length || summaryQuestion) && reviewQuestion){
    if(!report && match.review?.length && /did i do well|good move|strongest/.test(q)){
      const best=match.review.slice().sort((a,b)=>a.loss-b.loss)[0]
      return {...reviewMessage(best),text:'Here’s a position to build on. '+best.text}
    }
    if(report) {
      const intro=report.loss<=.06 && /blunder|worst|mistake|wrong|improve|better/.test(q)?'I didn’t find a major mistake there. ':''
      return {...reviewMessage(report),text:intro+report.text}
    }
    if(/move\s*\d+/.test(q)) return {text:'I don’t have a review for that move of yours. Pick a move from the move list and ask about it.'}
    return match.review ? takeaways(match.review) : {text:'I’m checking your moves with Stockfish. The review will appear here when it’s ready.'}
  }
  if(/^(hi|hello|hey|good luck|gl|ready)\b/.test(q))
    return {text:'Hi! You’re playing '+side(match.color)+'. '+(result?'Let’s look at your game. Ask about a move by number.':'Ask for a hint or try “What if Nf3?” to explore a move.')}
  if(/^(gg|good game|thank|thanks|nice game)\b/.test(q)) return {text:result?'Good game! We can revisit a move together, or you can start another game.':'You’re welcome! Take your time with the next move.'}
  if(/who are you|chatgpt|real person|are you (a )?(bot|ai)|stockfish/.test(q))
    return {text:'I’m Merlin, the built-in chess coach. I use Stockfish and chess rules to answer position questions. Everything runs locally on this computer.'}
  if(/en passant/.test(q)) return {text:'If a pawn advances two squares and lands beside your pawn, you may capture it as if it had moved just one square. You have to do it on your very next move.'}
  if(/castl/.test(q)){
    const choices=g.moves({verbose:true}).filter(m=>m.san.startsWith('O-O'))
    const move=choices.find(m=>q.includes('queenside')?m.isQueensideCastle():m.isKingsideCastle())||choices[0]
    if(move)return {text:suggest(move,match.color)+' '+why(move,match.color),ply,line:[...variation,move.san],focus:variation.length,kind:'suggestion'}
    return {text:'Castling is not available to '+side(g.turn())+' here. Move the king two squares toward a rook to castle. Neither piece can have moved, the path must be clear, and the king can’t start in, pass through or land in check.'}
  }
  if(/how (do|can|to) (i )?(play|move)|rules|controls/.test(q))
    return {text:'Click a piece, then a highlighted square, or drag it there. The aim is checkmate — attacking the king so it has no legal escape. Use the move list to replay the game.'}
  if(/opening|how (should|do) i start|begin/.test(q)) return {text:openingTip(g)}
  if(/why|last move|explain (?:that|your|my) move|what did/.test(q) && offset)return lastMove(g,match.color,ply,variation)
  if(g.isGameOver()){
    if(result && match.review) return takeaways(match.review)
    return {text:g.isCheckmate()?'Checkmate. The king is in check and there are no legal replies.':'This position is a draw.'}
  }
  const current=g.turn()
  const preview={ply,focus:variation.length,kind:'suggestion'}
  if(candidate){
    const m=g.moves({verbose:true}).find(matchesCode)
    if(!m) return {text:moveCode+' isn’t a legal move for '+side(current)+' here. Tap a piece to see where it can go.'}
    const [a,b]=await Promise.all([g.fen(),m.after].map(fen=>engine.search(fen,{priority:3})))
    const score=-b.lines[0].cp
    const gap=chance(a.lines[0].cp)-chance(score)
    const best=new Chess(g.fen()).move(a.lines[0].pv[0])
    const reply=line(m.after,b.lines[0].pv,3)
    const analysis=[suggest(m,match.color,false),why(m,match.color)]
    if(reply.length && gap>.09 && best.lan!==m.lan){
      const danger=new Chess(m.after).move(reply[0])
      analysis.push('There’s a risk.',suggest(danger,match.color),'A safer option is to move the '+names[best.piece]+' from '+best.from+' to '+best.to+'.')
    }else if(reply.length) analysis.push(evaluate(score,current))
    return {...preview,text:analysis.filter(Boolean).join(' '),line:[...variation,m.san,...reply],kind:'example'}
  }
  if(/hint|advice|suggest|plan|next|should|best|threat|position|evaluat|ahead|winning|win|help|strategy|attack|defend|tip|check|what (can|do|to)|explain|move|line|idea|analysis|analy[sz]e|mate|play|challenge/.test(q)) {
    const best=(await engine.search(g.fen(),{priority:3})).lines[0]
    const moves=line(g.fen(),best.pv,4)
    const overview=/position|evaluat|ahead|winning|threat|analysis|analy[sz]e/.test(q)
    const lead=(g.isCheck()?side(current)+' is in check. ':'')+(overview?material(g)+' '+evaluate(best.cp,current)+' ':'')
    const move=g.move(moves[0])
    const analysis=[lead+suggest(move,match.color,false),why(move,match.color)]
    if(moves[1] && !overview && current===match.color)analysis.push(suggest(g.move(moves[1]),match.color))
    return {...preview,text:analysis.filter(Boolean).join(' '),line:[...variation,...moves]}
  }
  return {text:'I can help with the board, hints and game reviews. Try “What’s the best move?”, “What if e4?” or “Explain the opening.”'+(result?' You can also ask about a move by number.':'')}
}

function lastMove(g,color,ply,variation){
  const last=g.history({verbose:true}).at(-1)
  return {text:[played(last,color),why(last,color)].filter(Boolean).join(' '),
    ply:variation.length?ply:ply-1,line:variation.length?variation:[last.san],
    focus:Math.max(0,variation.length-1),kind:variation.length?'example':'played'}
}
