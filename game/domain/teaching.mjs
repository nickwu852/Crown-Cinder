import {Chess} from 'chess.js'
import {names, opposite, points, side} from './chess.mjs'
import {mateGuard} from './tactics.mjs'

const centers=['e4','e5','d4','d5']
const title = text => text.charAt(0).toUpperCase()+text.slice(1)
const number = m => m.before.split(' ')[5]
const pieceAt = (g,square) => names[g.get(square).type]+' on '+square
const king = (g,color) => g.findPiece({type:'k',color})[0]
const owns = (color,viewer) => color===viewer?'your':side(color)+'’s'
const target = (m,viewer) => owns(opposite(m.color),viewer)+' '+names[m.captured]
const captureSquare = m => m.isEnPassant()?m.to[0]+m.from[1]:m.to
const castle = m => m.isKingsideCastle() || m.isQueensideCastle()

function castleDescription(m,viewer,played){
  const own=owns(m.color,viewer)
  const rank=m.from[1],short=m.isKingsideCastle()
  const rookFrom=(short?'h':'a')+rank,rookTo=(short?'f':'d')+rank
  const direction=short?'kingside':'queenside'
  if(played) return (m.color===viewer?'You':side(m.color))+' castled '+direction+'. The king moved from '+m.from+' to '+m.to+' and the rook moved from '+rookFrom+' to '+rookTo+'.'
  const start=m.color===viewer?'Castle':side(m.color)+' can castle'
  return start+' '+direction+' by moving '+own+' king from '+m.from+' to '+m.to+'. The rook moves from '+rookFrom+' to '+rookTo+'.'
}

// Use the actual legal move at this position, including the origin of a
// disambiguated piece, the captured square in en passant, and underpromotions.
export function played(m,viewer=m.color) {
  if(castle(m))return castleDescription(m,viewer,true)
  const subject=title(owns(m.color,viewer))+' '+names[m.piece]
  const path=' from '+m.from+' to '+m.to
  if(m.isEnPassant())return subject+' moved'+path+' and captured '+target(m,viewer)+' on '+captureSquare(m)+' en passant.'
  let sentence=subject+' moved'+path
  if(m.captured)sentence+=(m.promotion?', captured ':' and captured ')+target(m,viewer)
  if(m.promotion)sentence+=' and became a '+names[m.promotion]
  return sentence+'.'
}

export function suggest(m,viewer=m.color,includeCheck=true){
  if(castle(m))return castleDescription(m,viewer,false)
  const mine=m.color===viewer
  let text=(mine?'Move your ':side(m.color)+' can move the ')+names[m.piece]+' from '+m.from+' to '+m.to
  if(m.captured)text+=' and capture '+target(m,viewer)
  if(m.isEnPassant())text+=' on '+captureSquare(m)+' en passant'
  if(m.promotion)text+=' and promote to a '+names[m.promotion]
  if(includeCheck && m.san.endsWith('#'))text+=' for checkmate'
  else if(includeCheck && m.san.endsWith('+'))text+='. That puts '+owns(opposite(m.color),viewer)+' king in check'
  return text+'.'
}

function mateReason(m,after,viewer){
  const foe=opposite(m.color)
  const square=king(after,foe)
  const checkers=after.attackers(square,m.color)
  const guard=mateGuard(m,new Chess(m.before),after)
  if(guard){
    const {defender,checker,opened}=guard
    const protector=title(owns(m.color,viewer))+' '+pieceAt(after,defender)
    const attacker=(m.promotion && checker===m.to?'new ':'')+names[after.get(checker).type]
    if(opened)return 'With '+m.from+' clear, '+owns(m.color,viewer)+' '+pieceAt(after,defender)+' guarded '+checker+', so '+owns(foe,viewer)+' king couldn’t take the '+attacker+'.'
    return protector+' protected the '+attacker+' on '+checker+', so the king couldn’t capture it.'
  }
  if(checkers.length>1) return 'Two pieces attacked the king on '+square+' at once, and it had no safe square.'
  const checker=checkers[0]
  if(checker) return title(owns(m.color,viewer))+' '+pieceAt(after,checker)+' attacked the king on '+square+'. There was no way to escape, block the check or take the attacker.'
  return 'The king had no way out of check.'
}

export function why(m,viewer=m.color){
  const g=new Chess(m.after)
  const foe=opposite(m.color)
  if(g.isCheckmate())return 'Checkmate! '+mateReason(m,g,viewer)
  if(g.isStalemate())return 'Stalemate. '+side(foe)+' has no legal moves, but the king is safe.'
  if(g.isInsufficientMaterial())return 'Neither side has enough pieces left to give checkmate.'
  if(castle(m))return 'That gets the king out of the center and brings a rook into play.'
  if(g.isCheck())return 'That puts the king on '+king(g,foe)+' in check. '+side(foe)+' must deal with it immediately.'
  if(m.promotion)return 'A pawn that reaches the last row can become a queen, rook, bishop or knight.'
  if(new Chess(m.before).isCheck())return 'That gets the king out of check.'
  const targets=g.board().flat().filter(p=>p && p.color===foe && points[p.type]>points[m.piece] && g.attackers(p.square,m.color).includes(m.to))
    .sort((a,b)=>points[b.type]-points[a.type])
  if(targets.length>1)return 'The '+names[m.piece]+' attacks two pieces at once, the '+pieceAt(g,targets[0].square)+' and the '+pieceAt(g,targets[1].square)+'.'
  if(targets.length)return 'From '+m.to+', the '+names[m.piece]+' attacks the '+pieceAt(g,targets[0].square)+'.'
  if(m.captured&&m.piece==='k')return 'The king can take on '+m.to+' because no opposing piece attacks that square.'
  if(m.captured&&points[m.captured]>points[m.piece]) return 'Even if '+side(foe)+' takes the '+names[m.piece]+' back, the '+names[m.captured]+' is worth more.'
  const controls=centers.filter(s=>g.attackers(s,m.color).includes(m.to))
  const develops='bn'.includes(m.piece) && m.from[1]===(m.color==='w'?'1':'8')
  if(develops)return 'That brings the '+names[m.piece]+' into play'+(controls.length?' and helps control '+controls.join(' and '):'')+'.'
  if(centers.includes(m.to)&&m.piece==='p')return 'The pawn takes space in the center'+(controls.length?' and controls '+controls.join(' and '):'')+'.'
  if(controls.length)return 'From '+m.to+', the '+names[m.piece]+' helps control '+controls.join(' and ')+'.'
  const protectedPiece=g.board().flat().find(p=>p && p.color===m.color && p.square!==m.to && g.attackers(p.square,m.color).includes(m.to) && g.isAttacked(p.square,foe))
  if(protectedPiece)return 'The '+names[m.piece]+' helps defend the '+pieceAt(g,protectedPiece.square)+'.'
  if(new Chess(m.before).isAttacked(m.from,foe) && !g.isAttacked(m.to,foe))return 'That moves the '+names[m.piece]+' out of danger.'
  if(m.piece==='p'){
    const left=m.color==='w'?8-Number(m.to[1]):Number(m.to[1])-1
    if(left<=2)return 'The pawn is '+(left===1?'one row':'two rows')+' away from promotion.'
    const squares='abcdefgh'.split('').map(f=>f+String(Number(m.to[1])+(m.color==='w'?1:-1)))
      .filter(s=>g.attackers(s,m.color).includes(m.to))
    return 'From '+m.to+', the pawn guards '+squares.join(' and ')+'.'
  }
  return ''
}

export function describeNotation(m,viewer,actual=true){
  const signs=[]
  if(castle(m))signs.push(m.san.replace(/[+#]/,'')+' means castling '+(m.isKingsideCastle()?'kingside':'queenside'))
  else if(m.piece!=='p')signs.push(m.piece.toUpperCase()+' means '+names[m.piece])
  else if(m.captured)signs.push('The first letter tells you the pawn started in the '+m.from[0]+' column')
  else signs.push('A square by itself means a pawn moves there')
  if(m.captured)signs.push('x means capture')
  if(m.promotion)signs.push('='+m.promotion.toUpperCase()+' means the pawn becomes a '+names[m.promotion])
  if(m.san.endsWith('#'))signs.push('# means checkmate')
  if(m.san.endsWith('+'))signs.push('+ means check')
  return (actual?played(m,viewer):suggest(m,viewer,false))+'\n\n'+signs.join('. ')+'.'
}

export function lesson(m,report){
  const own=played(m)
  const best=new Chess(m.before).move(report.bestLine[0])
  const better=report.loss>.06 && best.lan!==m.lan
  const first='On move '+number(m)+', '
  const sentence=first+own[0].toLowerCase()+own.slice(1)
  if(!better){
    return [sentence,why(m)].filter(Boolean).join(' ')
  }
  const reply=report.reply[0] && new Chess(m.after).move(report.reply[0])
  let cost=''
  if(report.missedMate)cost='You had a forced checkmate in '+report.missedMate+'.'
  else if(reply?.san.endsWith('#'))cost=suggest(reply,m.color).replace(' can ',' could ')
  else if(report.allowedMate)cost=side(opposite(m.color))+' could force checkmate in '+report.allowedMate+' moves.'
  else if(reply?.captured && !reply.promotion && !reply.isEnPassant()){
    cost=side(reply.color)+'’s '+names[reply.piece]+' on '+reply.from+' could then take your '+names[reply.captured]+' on '+reply.to+'.'
  }else if(reply)cost=suggest(reply,m.color).replace(' can ',' could ')
  else cost=why(m)
  const proposal=suggest(best)
  const alternative='Instead, '+proposal[0].toLowerCase()+proposal.slice(1)
  const aim=best.san.endsWith('+')||best.san.endsWith('#')?'':why(best)
  return [sentence,cost].filter(Boolean).join(' ')+'\n\n'+[alternative,aim].filter(Boolean).join(' ')
}
