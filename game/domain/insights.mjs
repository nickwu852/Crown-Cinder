import {Chess} from 'chess.js'
import {names,points,opposite,side,timeline} from './chess.mjs'
import {realms} from './kingdoms.mjs'
import {why} from './teaching.mjs'
import {mateGuard,takers,escapeFrom} from './tactics.mjs'

const title=s=>s[0].toUpperCase()+s.slice(1)
const name=(board,sq)=>names[board.get(sq).type]+' on '+sq
const king=(board,color)=>board.findPiece({type:'k',color})[0]
const castle=m=>m.isKingsideCastle()||m.isQueensideCastle()
const squareTaken=m=>m.isEnPassant()?m.to[0]+m.from[1]:m.to
const recaptures=(board,m)=>board.moves({verbose:true}).filter(x=>x.captured&&squareTaken(x)===m.to)
const weight=n=>Math.abs(n)+' point'+(Math.abs(n)===1?'':'s')
const developed=m=>'bn'.includes(m.piece)&&m.from[1]===(m.color==='w'?'1':'8')&&m.from[1]!==m.to[1]
const centre=['e4','d4','e5','d5']
const owner=(color,viewer)=>color===viewer?'your':side(color)+'’s'
const place=m=>names[m.promotion||m.piece]+' on '+m.to
const marks=(from,to,tone='threat')=>[{from,to,tone}]
export function materialChange(moves,viewer){
  return moves.reduce((value,m)=>value+(m.color===viewer?1:-1)*
    ((points[m.captured]||0)+(m.promotion?points[m.promotion]-1:0)),0)
}
export function ledger(moves,color){
  const n=materialChange(moves,color)
  return n?'You '+(n>0?'gain ':'lose ')+weight(n):'No net change'
}
export function shortAction(m){
  if(castle(m))return m.isKingsideCastle()?'Castle kingside':'Castle queenside'
  return title(names[m.piece])+' '+m.from+' → '+m.to+(m.promotion?' = '+names[m.promotion]:'')
}
export function finishLabel(result,color){
  if(!result)return ''
  return result.winner?(result.winner===color?'You win':'You lose')+' · Checkmate':'Draw · '+result.reason
}

function targetList(board,source){
  const m=board.get(source)
  if(!m)return []
  return board.board().flat().filter(p=>p&&p.color!==m.color&&
    board.attackers(p.square,m.color).includes(source)&&takers(board,p.square,m.color).includes(source))
    .sort((a,b)=>value(b)-value(a))
}
const value=p=>p.type==='k'?Infinity:points[p.type]
const defenders=(board,p)=>board.attackers(p.square,p.color)
const loose=(board,p)=>!defenders(board,p).length
// A line piece can immobilise a defender in front of its own king.
// Trace the ray, then verify each square in the actual position.
function pin(board,m,viewer){
  const from=m.to,type=board.get(from)?.type
  if(!'brq'.includes(type))return null
  const enemy=opposite(m.color),to=king(board,enemy)
  const rank=from[1]===to[1]||from[0]===to[0]
  if(type==='r'&&!rank||type==='b'&&rank)return null
  const between=lane(from,to).filter(sq=>board.get(sq))
  if(between.length!==1)return null
  const square=between[0]
  if(board.get(square).color!==enemy)return null
  const tone=m.color===viewer?'plan':'threat'
  return {title:'A pin',text:title(owner(m.color,viewer))+' '+place(m)+' lines up with the king on '+to+'. The '+name(board,square)+' is pinned. It can’t leave that line and expose its king.',
    marks:[{from,to:square,tone},{from:square,to,tone:'control'}]}
}
function attackMessage(board,m,viewer){
  const targets=targetList(board,m.to)
  const danger=targets.filter(p=>p.type==='k'||value(p)>value(board.get(m.to))||loose(board,p))
  const two=danger.length>=2&&!board.moves({verbose:true}).some(x=>x.captured&&squareTaken(x)===m.to)
  if(!danger.length)return null
  const who=owner(m.color,viewer),whose=owner(opposite(m.color),viewer)
  const tone=m.color===viewer?'plan':'threat'
  const first=danger[0]
  const subject=title(who)+' '+place(m)
  if(two)return {title:'A fork',text:subject+' attacks '+whose+' '+name(board,first.square)+' and '+name(board,danger[1].square)+' at once. '+
    (first.type==='k'?'The check has to be answered first.':'Can both threats be answered in one move?'),
    marks:danger.slice(0,2).map(p=>({from:m.to,to:p.square,tone}))}
  if(first.type==='k')return null
  return {title:loose(board,first)?'An undefended target':'A new attack',
    text:subject+' attacks '+whose+' '+name(board,first.square)+'. '+
      (loose(board,first)?'No other '+side(first.color)+' piece guards '+first.square+'.':
        'The '+names[first.type]+' is worth more than the '+names[m.promotion||m.piece]+'.'),
    marks:marks(m.to,first.square,tone)}
}

function checkMessage(board,m,viewer){
  const to=king(board,board.turn())
  const attackers=board.attackers(to,m.color)
  const tone=m.color===viewer?'plan':'threat'
  const links=attackers.map(from=>({from,to,tone}))
  if(board.isCheckmate()){
    const guard=mateGuard(m,new Chess(m.before),board)
    if(guard)links.push({from:guard.defender,to:guard.checker,tone:'control'})
    return {title:'Checkmate',text:why(m,viewer).replace(/^Checkmate! /,''),marks:links}
  }
  const choices=board.moves({verbose:true})
  let text=title(owner(m.color,viewer))+' '+name(board,attackers[0])+' checks '+owner(board.turn(),viewer)+' king on '+to+'. '
  if(attackers.length>1)text='Two pieces check the king on '+to+' at once. '
  else if(!attackers.includes(m.to)&&!castle(m))text='Moving off '+m.from+' opens a line from the '+name(board,attackers[0])+' to the king on '+to+'. '
  const escapes=[]
  if(choices.some(x=>x.piece==='k'))escapes.push('move the king')
  if(choices.some(x=>x.isEnPassant()))return {title:'Check',text:text+'There’s even a pawn capture en passant among the replies.',marks:links}
  if(choices.some(x=>x.piece!=='k'&&attackers.includes(squareTaken(x))))escapes.push('take the attacker')
  if(choices.some(x=>x.piece!=='k'&&!attackers.includes(squareTaken(x))))escapes.push('block the check')
  if(choices.length===1)text+='There’s only one legal reply.'
  else if(escapes.length===1)text+='The only way out is to '+escapes[0]+'.'
  else text+='The defender can '+escapes.slice(0,-1).join(', ')+' or '+escapes.at(-1)+'.'
  return {title:'Check',text,marks:links}
}
function drawText(result){
  return {
    'Stalemate':'The player to move has no legal move and the king is safe. That makes this a draw.',
    'Threefold repetition':'This position has now appeared three times with the same side to move and the same rights. The game counts positions before the lesson too.',
    'Insufficient material':'Neither side has enough pieces left to give checkmate.',
    'Fifty-move rule':'Fifty moves by each side have passed without a pawn move or a capture.'
  }[result.reason]
}
function captureDescription(m,viewer,prev,playing){
  const board=new Chess(m.after)
  const victim=names[m.captured],taker=names[m.promotion||m.piece]
  const who=owner(m.color,viewer),other=opposite(m.color)
  const actor=title(who)+' '+names[m.piece]
  const capture=actor+' takes '+owner(other,viewer)+' '+victim+' on '+squareTaken(m)+'. '
  const returns=recaptures(board,m)
  if(m.isEnPassant())return {title:'En passant',text:capture+'The pawn lands on '+m.to+'. That capture was legal for this turn only.'}
  if(m.promotion)return {title:'Capture and promotion',text:capture+'On the last rank it becomes a '+taker+'.'}
  if(prev?.captured&&prev.to===m.to){
    const n=materialChange([prev,m],viewer)
    return {title:'Taking back',text:actor+' takes back on '+m.to+'. You traded a '+names[m.color===viewer?prev.captured:m.captured]+
      ' for a '+names[m.color===viewer?m.captured:prev.captured]+'. '+(n?'That exchange costs '+(n>0?side(opposite(viewer)):'you')+' '+weight(n)+' so far.':'That’s an even trade in points.')}
  }
  if(m.piece==='k')return {title:'A safe capture',text:capture+'The king can only capture there because '+m.to+' is outside the other side’s attacks.'}
  if(!returns.length)return {title:'No immediate recapture',text:capture+
    title(owner(other,viewer))+' pieces can’t legally take the '+taker+' back on '+m.to+'. The '+victim+' is worth '+weight(points[m.captured])+'.'}
  if(playing&&viewer===other)return {title:'A capture',text:capture+'The '+names[m.captured]+' is worth '+weight(points[m.captured])+'. Check what protects my '+taker+' on '+m.to+'.'}
  const ret=returns.sort((a,b)=>points[a.piece]-points[b.piece])[0]
  const text=capture+title(owner(other,viewer))+' '+names[ret.piece]+' on '+ret.from+' can take back on '+m.to+'.'
  return {title:'Count the trade',text,marks:marks(ret.from,m.to,other===viewer?'plan':'threat')}
}
function helps(board,m){
  const before=new Chess(m.before)
  return board.board().flat().filter(p=>p&&p.color===m.color&&p.type!=='k'&&p.square!==m.to&&
    board.attackers(p.square,m.color).includes(m.to)&&board.isAttacked(p.square,opposite(m.color))&&
    !before.attackers(p.square,m.color).includes(m.from)).sort((a,b)=>value(b)-value(a))[0]
}
function quietMessage(board,m,viewer){
  const who=owner(m.color,viewer)
  const tone=m.color===viewer?'plan':'threat'
  const before=new Chess(m.before)
  if(before.isCheck()){
    const from=before.attackers(king(before,m.color),opposite(m.color))[0]
    return {title:'Out of check',text:m.piece==='k'?'The king steps away from the attack and is safe on '+m.to+'.':
      title(who)+' '+place(m)+' blocks the line from the '+name(before,from)+' to the king.'}
  }
  if(castle(m))return {title:'Castling',text:why(m,viewer)}
  if(m.promotion)return {title:'Promotion',text:'The pawn reached the last rank. It’s now a '+names[m.promotion]+', worth '+weight(points[m.promotion])+'.'}
  const guard=helps(board,m)
  if(guard)return {title:'Adding a defender',text:title(who)+' '+place(m)+' now defends the '+name(board,guard.square)+'. Count the attackers and defenders there.',
    marks:marks(m.to,guard.square,'plan')}
  const escape=escapeFrom(m)
  if(escape){
    const {pin,source}=escape
    const piece=names[m.piece]
    if(pin)return {title:'A pinned attacker',text:'The '+name(before,pin.from)+' pins the '+name(before,source)+' to the king on '+pin.to+'. It couldn’t take the '+piece+' on '+m.from+'. The '+piece+' moves to '+m.to+'.',
      marks:marks(pin.from,source,'control'),pin}
    return {title:'Leaving danger',text:'The '+name(before,source)+' could take the '+piece+' on '+m.from+'. On '+m.to+', the '+piece+' is out of reach for now.',escape}
  }
  const controls=centre.filter(s=>board.attackers(s,m.color).includes(m.to))
  const effect=why(m,viewer).replaceAll('center','centre')
  if(effect)return {title:developed(m)?'Developing a piece':controls.length?'Central squares':'Improving the position',text:effect,
    marks:controls.slice(0,2).map(to=>({from:m.to,to,tone:'control'}))}
  const opens=centre.filter(s=>board.attackers(s,m.color).some(x=>x!==m.to&&!before.attackers(s,m.color).includes(x)))
  if(opens.length)return {title:'Opening a line',text:'Moving away from '+m.from+' lets another piece cover '+opens.join(' and ')+'. Look for a new path to the centre.'}
  const target=targetList(board,m.to)[0]
  if(target)return {title:'Pressure',text:title(who)+' '+place(m)+' looks at the '+name(board,target.square)+'. It’s defended, so count the trade before taking.',marks:marks(m.to,target.square,tone)}
  const guards=board.board().flat().filter(p=>p&&p.color===m.color&&p.type!=='k'&&board.attackers(p.square,m.color).includes(m.to)).sort((a,b)=>value(b)-value(a))
  if(guards.length)return {title:'Working together',text:'From '+m.to+' the '+names[m.piece]+' covers the '+name(board,guards[0].square)+'. Check who else protects it.',marks:marks(m.to,guards[0].square,'control')}
  const squares=board.board().flatMap(row=>row.map(p=>p?.square)).filter(Boolean)
  const oldControls=squares.filter(s=>s!==m.from&&s!==m.to&&before.attackers(s,m.color).includes(m.from)&&!board.attackers(s,m.color).includes(m.to))
  return {title:'A quiet move',text:oldControls.length?'The '+names[m.piece]+' has left '+m.from+' and no longer covers '+oldControls[0]+'. What has changed there?':
    'Follow the '+names[m.piece]+' from '+m.from+' to '+m.to+'. Which lines opened up behind it? Check both kings before you decide.'}
}
export function moveInsight(m,viewer,previous,result,playing=false){
  if(result?.winner===null)return {title:result.reason,text:drawText(result)}
  const board=new Chess(m.after)
  const threat=attackMessage(board,m,viewer)
  if(board.isCheckmate())return checkMessage(board,m,viewer)
  if(threat?.title==='A fork'&&!m.promotion){
    if(m.captured)threat.text='The '+names[m.captured]+' on '+squareTaken(m)+' falls. '+threat.text
    return threat
  }
  if(board.isCheck()){
    const message=checkMessage(board,m,viewer)
    if(m.captured)message.text='The '+names[m.captured]+' on '+squareTaken(m)+' falls with check. '+message.text
    return message
  }
  if(m.captured)return captureDescription(m,viewer,previous,playing)
  const pinned=pin(board,m,viewer)
  if(pinned)return pinned
  if(!m.promotion&&threat&&!new Chess(m.before).isCheck())return threat
  return quietMessage(board,m,viewer)
}

// Contrast a concrete reply in both positions. A move can be legal in
// both and still have a different effect (a block, escape or recapture).
function lane(from,to){
  const a=from.charCodeAt(0),b=+from[1],dx=to.charCodeAt(0)-a,dy=+to[1]-b
  if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return []
  return Array.from({length:Math.max(0,Math.abs(dx)-1,Math.abs(dy)-1)},
    (_,i)=>String.fromCharCode(a+(i+1)*Math.sign(dx))+(b+(i+1)*Math.sign(dy)))
}
function dangerAfter(move,reply,idea){
  if(!reply)return null
  const board=new Chess(move.after)
  const checked=reply.san.endsWith('#')||reply.san.endsWith('+')
  const victim=checked?king(board,move.color):reply.captured?squareTaken(reply):null
  const action=reply.san.endsWith('#')?'checkmate':checked?'check':null
  const open=victim&&lane(reply.to,victim).includes(move.from)
  const path=lane(reply.from,reply.to)
  const through=path.includes(move.from)
  const target=victim&&name(board,victim)
  const attacker=name(board,reply.from)
  const link=marks(reply.from,reply.to)
  if(action){
    const throughSquare=(open||through)&&move.piece!=='k'
    const pose=new Chess(reply.after)
    const direct=pose.attackers(victim,reply.color).includes(reply.to)
    const line=direct&&open?'The route from '+reply.to+' through '+move.from+' to your king on '+victim+' is open. ':
      through?'Leaving '+move.from+' clears the path to '+reply.to+'. ':''
    let blocked='',block=null
    if(action==='checkmate'&&idea){
      const safer=new Chess(idea.after)
      const same=safer.moves({verbose:true}).find(x=>x.lan===reply.lan)
      if(same?.san.endsWith('+')){
        const blocks=new Chess(same.after).moves({verbose:true}).find(x=>x.from===move.from&&x.piece===move.piece)
        if(blocks&&blocks.piece!=='k'&&!blocks.captured&&lane(reply.to,victim).includes(blocks.to)){
          block=blocks
          blocked='You needed the '+names[move.piece]+' on '+move.from+' to block the check on '+blocks.to+'. After moving to '+move.to+', it can’t get there.'
        }
      }
    }
    const taking=reply.captured?' and take your '+names[reply.captured]:''
    return {title:action==='checkmate'?'A route to mate':'A forcing check',text:line+'The '+attacker+' can move to '+reply.to+taking+' for '+action+'. '+
      (blocked||(action==='checkmate'?'Your king has no way out.':'You’ll have to deal with that check first.')),
      marks:link,block,focus:throughSquare?move.from:victim}
  }
  if(reply.captured){
    const boardAfter=new Chess(reply.after)
    const back=recaptures(boardAfter,reply)
    const before=new Chess(move.before)
    const leaves=move.to!==victim&&before.attackers(victim,move.color).includes(move.from)&&
      !board.attackers(victim,move.color).includes(move.to)
    const setup=through?'Moving off '+move.from+' opens the path to '+victim+'. ':
      leaves?'Your '+names[move.piece]+' was guarding '+victim+' from '+move.from+'. ':
      move.to===victim?'You landed on a square the '+names[reply.piece]+' attacks. ':''
    if(move.captured&&move.to===victim&&!move.promotion&&!reply.promotion){
      const net=materialChange([move,reply],move.color)
      const value=n=>names[n]+' ('+points[n]+')'
      const balance=net===0?'This would be even in points.':'That would '+(net>0?'gain':'cost')+' you '+weight(net)+' in two moves.'
      return {title:net<0?'A costly trade':'Count the trade',
        text:'You took the '+value(move.captured)+' on '+squareTaken(move)+'. The '+attacker+' can take your '+value(move.piece)+' on '+victim+'. '+balance,marks:link,focus:victim}
    }
    const cost=reply.piece==='k'?'The king can take safely.':!back.length?'You can’t take it back immediately.':
      points[reply.piece]<points[reply.captured]&&!reply.promotion?'Even a direct trade would favour '+side(reply.color)+'.':'Check what you can take back.'
    return {title:!back.length?'A piece at risk':'Count the trade',text:setup+'The '+attacker+' can take your '+target+'. '+cost,
      marks:link,focus:victim}
  }
  const attack=attackMessage(new Chess(reply.after),reply,move.color)
  if(attack)return {title:'Look one move ahead',text:'Watch the '+attacker+'. '+attack.text,
    marks:link,focus:reply.to}
  return null
}
// Relate an attack to a later event in this specific variation, even
// when the opponent first inserted a check or an intermediate capture.
export function linkedThreat(moves,index){
  const m=moves[index]
  if(!m||m.san.endsWith('#'))return ''
  const board=new Chess(m.after)
  const targets=targetList(board,m.to).filter(p=>p.type!=='k')
  for(const p of targets){
    const square=m.to
    for(let j=index+1;j<moves.length;j++){
      const next=moves[j]
      if(next.color!==m.color){
        if(next.from===p.square||next.captured&&squareTaken(next)===square)break
        if(castle(next)&&p.square===(next.isKingsideCastle()?'h':'a')+next.from[1])break
      }else{
        if(next.captured&&squareTaken(next)===p.square){
          if(next.from===square)
            return 'That puts the '+name(board,p.square)+' in reach. In this example the '+names[m.promotion||m.piece]+' takes it at step '+(j+1)+'.'
          break
        }
        if(next.from===square)break
      }
    }
  }
  return ''
}
function differentReply(move,bad,reply){
  if(!reply)return null
  const board=new Chess(move.after)
  if(board.isGameOver())return null
  const legal=board.moves({verbose:true})
  const same=legal.find(m=>m.lan===reply.lan)
  const before=new Chess(bad.after)
  const actor=name(before,reply.from)
  const piece=place(move)
  const plan=marks(move.from,move.to,'plan')
  const ownKing=king(board,move.color)
  if(reply.san.endsWith('#')&&!same?.san.endsWith('#')){
    if(same){
      const after=new Chess(same.after)
      const defence=after.moves({verbose:true})[0]
      if(!after.isCheck())return {title:'The check is gone',text:'Even if the '+actor+' goes to '+reply.to+', your king on '+ownKing+' is out of the line of fire.',marks:plan}
      if(defence)return {title:'A way out',text:'The '+actor+' can still give check on '+reply.to+'. You can answer with '+shortAction(defence)+'. That’s why it isn’t mate.',marks:plan,check:same,defence}
    }
    const closes=lane(reply.to,ownKing).includes(move.to)
    if(closes)return {title:'Closing the route',text:'Your '+piece+' blocks the line from '+reply.to+' to your king on '+ownKing+'. That mating attack no longer works.',marks:marks(reply.to,move.to,'plan')}
  }
  if((reply.captured||/[+#]$/.test(reply.san))&&move.captured&&squareTaken(move)===reply.from)
    return {title:'Remove the attacker',text:'You take the '+names[reply.piece]+' on '+reply.from+' before it can reach '+reply.to+'.',marks:plan}
  if(reply.captured){
    const target=squareTaken(reply)
    if(move.from===target&&!board.get(target)){
      const initial=new Chess(move.before)
      const ready=takers(initial,target,reply.color).includes(reply.from)
      const lead=ready?'The '+actor+' could take your '+names[move.piece]+' on '+target+'. ':
        'After '+shortAction(bad)+', the '+actor+' could take your '+names[move.piece]+' on '+target+'. '
      const safe=!takers(board,move.to,reply.color).length
      return {title:'Moving the target',text:lead+'You’ve moved it to '+move.to+
        (safe?', where it’s safe from capture for now.':'. Check who can reach the new square.'),
        marks:plan,escape:ready?{source:reply.from,stillExposed:!safe}:null}
    }
    if(board.get(target)?.color!==bad.color&&bad.to===target){
      const covers=board.attackers(target,reply.color).includes(reply.from)
      const reason=covers?'The '+actor+' still covers '+target+'. Your '+names[bad.piece]+' avoids that square.':
        'You keep your '+names[bad.piece]+' off '+target+', and the '+actor+' no longer covers it.'
      return {title:'Avoiding the capture',text:[reason,why(move,move.color)].filter(Boolean).join(' '),marks:plan}
    }
    if(same?.captured&&same.captured===reply.captured){
      const then=recaptures(new Chess(reply.after),reply)
      const now=recaptures(new Chess(same.after),same)
      if(!then.length&&now.length)return {title:'Ready to take back',text:'If the '+actor+' takes on '+reply.to+', your '+names[now[0].piece]+' on '+now[0].from+' can now take it back. In the other line it couldn’t.',marks:marks(now[0].from,reply.to,'plan')}
    }
  }
  if(!same&&board.isCheck())return {title:'You move first with check',text:'Your move gives check. The '+actor+' can’t go to '+reply.to+' because that would leave the king in check.',marks:checkMessage(board,move,move.color).marks}
  if(!same&&lane(reply.from,reply.to).includes(move.to))return {title:'Cutting off the reply',text:'Your '+piece+' blocks the '+actor+' from reaching '+reply.to+'.',marks:marks(reply.from,move.to,'plan')}
  if(same&&reply.san.endsWith('+')&&!same.san.endsWith('+')&&!same.san.endsWith('#'))
    return {title:'Avoiding the check',text:'This time '+shortAction(same)+' gives no check. Your king on '+ownKing+' stays out of that attack.',marks:plan}
  return null
}

// When a move drew a winning game, explain which legal reply keeps the
// alternative alive. A material ledger alone misses this distinction.
export function stalemateLesson(move,other,played=false){
  const shut=new Chess(move.after)
  if(!shut.isStalemate())return null
  const open=new Chess(other.after)
  if(open.isGameOver())return null
  const enemy=open.turn()
  const choices=open.moves({verbose:true})
  const only=choices.length===1?choices[0]:null
  const kingSquare=king(shut,enemy)
  const who=side(enemy)
  const reason='The king on '+kingSquare+' isn’t in check, but '+who+' has no legal move. That’s stalemate, a draw.'
  const first='Moving the '+names[other.piece]+' to '+other.to+' keeps the game going. '
  const detail=only?who+' has only one legal reply, '+shortAction(only)+'.':
    who+' now has '+choices.length+' legal replies.'
  const freed=only?.piece==='k'&&shut.get(other.from)?.type===other.piece&&
    new Chess(other.before).attackers(only.to,move.color).includes(other.from)&&
    shut.attackers(only.to,move.color).includes(other.from)&&
    !open.isAttacked(only.to,move.color)
  const info={king:kingSquare,only,freed,guard:other.from}
  if(played)return {title:'Stalemate',text:reason,stalemate:info,focus:kingSquare}
  const why=freed?'From '+other.from+', the '+names[other.piece]+' guarded '+only.to+'. On '+other.to+' it leaves that square open. ':''
  return {title:'Avoiding stalemate',text:(why||first)+detail+' This avoids the draw.',
    avoidsStalemate:info,marks:only?marks(only.from,only.to,'plan'):marks(other.from,other.to,'plan')}
}

export function contrast(comparison,route){
  const {start,played,alternative}=comparison
  const [bad,reply]=played.moves
  const line=comparison[route]
  const [move,next]=line.moves
  const firstResult=line.moves.length===1?line.result:null
  if(alternative&&played.result?.reason==='Stalemate'&&played.moves.length===1&&alternative.moves.length>1){
    const lesson=stalemateLesson(bad,alternative.moves[0],route==='played')
    if(lesson)return lesson
  }
  if(firstResult||!alternative)return moveInsight(move,start.game.color,null,firstResult)
  const idea=alternative.moves[0]
  const giveaway=idea.san.endsWith('#')&&!bad.san.endsWith('#')
  if(route==='played'){
    if(giveaway)return {title:'A missed checkmate',text:'You could end the game in one move. This lets '+side(next.color)+' move again. Switch to my idea and look at the squares around the king.'}
    const danger=dangerAfter(bad,reply,idea)
    const connection=linkedThreat(played.moves,1)
    if(danger&&connection)return {...danger,text:danger.text+' '+connection}
    if(danger)return danger
    const here=moveInsight(bad,bad.color)
    const there=moveInsight(idea,bad.color)
    const trade=idea.captured?'You also had a chance to take the '+names[idea.captured]+' on '+squareTaken(idea)+'.':
      developed(idea)&&!developed(bad)?'My idea brings the '+names[idea.piece]+' on '+idea.from+' into play now.':
      'Compare that with '+shortAction(idea)+'. '+there.text
    return {...here,text:here.text+' '+trade}
  }
  const difference=differentReply(idea,bad,reply)
  if(difference)return difference
  const hint=moveInsight(idea,idea.color)
  if(!next)return hint
  return {...hint,text:hint.text+' Watch how '+side(next.color)+' answers.'}
}

export function replySource(comparison,route){
  const {recorded,played,start,actual}=comparison
  if(route!=='played'||!actual)return 'One possible continuation'
  if(!recorded)return 'A possible reply after your game ended'
  const move=new Chess(played.moves[0].after).move(recorded.lan)
  const rival=realms[start.game.world].rival
  return played.moves[1]?.lan===move.lan?'In your game, '+rival+' played this reply.':
    'In your game, '+rival+' played '+shortAction(move)+'.'
}

export function exampleOutcome(line,color){
  if(line.result)return finishLabel(line.result,color)
  const n=materialChange(line.moves,color)
  if(n)return ledger(line.moves,color)+' in pieces'
  if(line.cp<-29000)return 'A mating threat against you'
  if(line.cp>29000)return 'A mating attack for you'
  return 'No net change in pieces'
}
export function comparisonSummary(comp){
  const {start,played,alternative,loss}=comp,color=start.game.color
  const count=alternative?Math.min(played.moves.length,alternative.moves.length):played.moves.length
  const original=materialChange(played.moves.slice(0,count),color)
  const improved=alternative&&materialChange(alternative.moves.slice(0,count),color)
  if(!alternative)return played.result?'That’s the finish. You can rewind to try another idea.':'This is the move I’d play too. Now you can carry the plan on yourself.'
  if(played.result?.winner===opposite(color)&&!alternative.result?.winner&&alternative.cp>-29000)
    return 'The first line ends in checkmate against you. My idea avoids that finish in this example.'
  if(alternative.result?.winner===color&&played.result?.winner!==color)return 'My line ends in checkmate for you. Follow the checks to see how the king runs out of squares.'
  if(Math.abs(played.cp-alternative.cp)<50&&loss<=.04&&played.cp>-29000&&alternative.cp<29000)return 'These moves look close in my search. You can try both and see which plan you prefer.'
  if(improved>original)return 'At step '+count+', you have '+weight(improved-original)+' more in pieces in my example. Other replies can change the trade.'
  if(played.cp<-29000&&alternative.cp>-29000)return 'I found a way to force mate against your move. My idea avoids that sequence in this search.'
  const info=contrast(comp,'alternative')
  return info.text
}

// Existing desktop profiles already contain these short lines. Give them
// the same plain-language first impression without regrading old games.
export function firstFeedback(game,report){
  const m=timeline(game)[report.ply]
  if(!m||report.loss<=.06||!report.bestLine?.length)return report.text
  const board=new Chess(m.after)
  const idea=new Chess(m.before).move(report.bestLine[0])
  if(idea.lan===m.lan)return report.text
  if(board.isStalemate()){
    const lesson=stalemateLesson(m,idea)
    if(lesson)return shortAction(m)+' left '+side(board.turn())+' with no legal move and no check. That’s stalemate. '+lesson.text
  }
  if(!report.reply?.length)return report.text
  const played=[m]
  for(const san of report.reply){
    if(board.isGameOver())break
    played.push(board.move(san))
  }
  const reply=played[1]
  const intro='On move '+m.before.split(' ')[5]+', you played '+shortAction(m)+'. '
  if(idea.san.endsWith('#'))return intro+'You had checkmate with '+shortAction(idea)+'. '+moveInsight(idea,m.color).text
  if(!reply||report.allowedMate>1||report.missedMate>1)return report.text
  const risk=dangerAfter(m,reply,idea)
  const improves=differentReply(idea,m,reply)
  if(!risk&&!improves)return report.text
  const result=risk?.text||'Watch '+shortAction(reply)+' in response.'
  const consequence=linkedThreat(played,1)
  const difference=improves?.text||moveInsight(idea,m.color).text
  return [intro+result,consequence,'Try '+shortAction(idea)+'. '+difference].filter(Boolean).join(' ')
}

// A small, optional prediction. Ask a factual question with an answer
// proved by legal moves, never whether the player guessed the engine's PV.
export function predict(line,index,viewer){
  const m=line.moves[index]
  if(!m||m.color===viewer||(line.result?.winner===null&&index===line.moves.length-1))return null
  const board=new Chess(m.after)
  const intro='Suppose I play '+shortAction(m)+'. '
  if(board.isCheck()){
    const escape=board.moves({verbose:true})[0]
    return {ask:intro+'Can you get out of check?',answer:!!escape,
      because:escape?'One escape is '+shortAction(escape)+'. That keeps your king safe from this check.':checkMessage(board,m,viewer).text}
  }
  if(m.captured&&m.piece!=='k'&&!board.isGameOver()){
    const back=recaptures(board,m)[0]
    return {ask:intro+'Can you capture my '+names[m.promotion||m.piece]+' on '+m.to+' straight away?',answer:!!back,
      because:back?'You can play '+shortAction(back)+' to take it back.':'No legal move takes my '+place(m)+' immediately. That capture costs you a '+names[m.captured]+' for now.'}
  }
  const capture=board.moves({verbose:true}).find(x=>x.san.endsWith('#')||x.san.endsWith('+'))
  return {ask:intro+'Can you give check immediately?',answer:!!capture,
    because:capture?'You could give check with '+shortAction(capture)+'. Remember to check whether it helps you.':'None of your legal replies gives check. Look for a capture or improve a piece instead.'}
}

export function nextGoal(state){
  const {board,result,moves,game}=state
  if(result)return 'Replay the last turns or try a different decision.'
  if(board.isCheck())return 'Get your king on '+king(board,game.color)+' out of check.'
  const last=moves.at(-1)
  if(last?.captured&&recaptures(board,last).length)return 'Can you take back safely, or is there a stronger reply?'
  if(last){
    const targets=targetList(board,last.to).filter(p=>loose(board,p)||value(p)>value(board.get(last.to)))
    if(targets.length)return 'Can you save the '+name(board,targets[0].square)+' and create a threat?'
  }
  if(state.history.length+moves.length<16){
    const ready=board.moves().some(san=>san.startsWith('O-O'))
    const active=board.board().flat().filter(p=>p?.color===game.color&&'nb'.includes(p.type)&&
      p.square[1]===(p.color==='w'?'1':'8'))
    const centreThreat=centre.find(sq=>board.get(sq)?.color===game.color&&board.isAttacked(sq,opposite(game.color)))
    if(centreThreat)return 'Count the attackers and defenders on '+centreThreat+'. Are you happy with the trade?'
    if(ready)return 'How safe is your king? Is this a good time to castle?'
    if(active.length)return 'Which of your pieces on the back rank could help control the centre?'
    return 'Which of my pieces is most active? Can you limit its options?'
  }
  const mine=board.board().flat().filter(p=>p?.color===game.color)
  const exposed=mine.find(p=>p.type!=='k'&&loose(board,p)&&takers(board,p.square,opposite(game.color)).length)
  if(exposed)return 'One of your pieces is attacked and unguarded. Can you spot it?'
  if(mine.length<=5)return 'Which move helps your king or a pawn advance safely?'
  return 'Look for a check or a capture. What would I play in reply?'
}

// Tie the first move to a later, visible result. A single early capture
// can be misleading if the attacker is traded back on the very next step.
export function turningPoint(line,color){
  const {moves,result}=line
  if(moves.length<3)return null
  if(result)return {step:moves.length,label:result.reason,text:finishLabel(result,color)}
  for(let i=2;i<moves.length;i++){
    const m=moves[i]
    if(!m.captured&&!m.promotion)continue
    const n=materialChange(moves.slice(0,i+1),color)
    const stays=moves.slice(i+1).every((_,k)=>{
      const later=materialChange(moves.slice(0,i+2+k),color)
      return n<0?later<=n:later>=n
    })
    if(!n||!stays||m.captured&&moves[i+1]?.captured&&moves[i+1].to===m.to)continue
    const target=m.captured?'the '+names[m.captured]+' on '+squareTaken(m)+' falls':
      'the pawn on '+m.to+' promotes'
    return {step:i+1,label:(m.captured?'Capture on ':'Promotion on ')+m.to,
      text:'At step '+(i+1)+', '+target+'. '+ledger(moves.slice(0,i+1),color)+' in pieces by then.'}
  }
  for(let i=2;i<moves.length;i++){
    const m=moves[i]
    if(!castle(m)&&!m.san.endsWith('+'))continue
    return {step:i+1,label:castle(m)?'Castling':'Check on '+m.to,
      text:side(m.color)+(castle(m)?' castles':' gives check with '+shortAction(m))+' at step '+(i+1)+'.'}
  }
  return null
}

// Carry the reason for the original lesson through a long continuation.
// A remembered observation describes the example, never a predicted result.
export function takeaway(comp){
  const {played,alternative,start}=comp
  const [bad,reply]=played.moves
  const [idea]=alternative?.moves||[]
  const viewer=start.game.color
  if(bad.san.endsWith('#'))return 'You finished with '+shortAction(bad)+'. Look for checks the king can neither escape nor block.'
  if(idea&&played.result?.reason==='Stalemate'&&played.moves.length===1&&alternative.moves.length>1)return contrast(comp,'alternative').text
  if(!idea)return 'Your '+shortAction(bad)+' was my choice too. Before playing it again, picture the most forcing reply.'
  if(idea.san.endsWith('#'))return 'You could mate with '+shortAction(idea)+'. Always scan the checks before taking material.'
  if(reply?.san.endsWith('#')){
    const difference=differentReply(idea,bad,reply)
    if(difference)return 'Try '+shortAction(idea)+' in the starting position. '+difference.text
    return 'After '+shortAction(bad)+', '+shortAction(reply)+' ends the game. Before moving, check where your king could escape or block an attack.'
  }
  if(reply?.captured){
    const n=materialChange([bad,reply],viewer)
    if(n<0)return 'After '+shortAction(bad)+', '+shortAction(reply)+' would cost you '+weight(n)+' in those two moves. Count both sides’ captures before committing.'
  }
  if(idea.captured)return 'Check what protects the '+names[idea.captured]+' on '+squareTaken(idea)+'. Count the recaptures before deciding whether to take it.'
  if(idea.san.endsWith('+'))return 'Giving check with '+shortAction(idea)+' forces a reply. See which pieces you can attack while the king is busy.'
  if(castle(idea))return 'Castling gets the king away from the centre and activates the rook. Check if you have time to do that before attacking.'
  if(developed(idea))return 'Your '+names[idea.piece]+' on '+idea.from+' could join the game on '+idea.to+'. Look for a way to develop a piece and attack at the same time.'
  if(alternative.moves.length>1)return contrast(comp,'alternative').text
  return 'Check your opponent’s threats before deciding what to play.'
}

// Only credit the defence the player actually made. Finishing the game
// and solving the starting tactic are different outcomes.
export function lessonRecap(state,practice=[]){
  const {game,ply,moves}=state
  const [first,answer,follow]=moves
  const original=timeline(game)[ply]
  if(!first||first.lan===original.lan)return null
  const report=game.review?.find(r=>r.ply===ply)
  const board=new Chess(original.after)
  if(board.isStalemate()){
    const change=stalemateLesson(original,first)
    if(change)return {step:1,text:shortAction(original)+' ended in stalemate. '+change.text}
  }
  const reply=report?.reply?.[0]?board.move(report.reply[0]):timeline(game)[ply+1]
  const opening='On move '+(Math.floor(ply/2)+1)+', '+shortAction(first)
  if(first.san.endsWith('#'))return {step:1,text:opening+' gave checkmate immediately. The king had no safe reply.'}
  if(reply?.san.endsWith('#')){
    const position=new Chess(first.after)
    const same=position.moves({verbose:true}).find(x=>x.lan===reply.lan)
    if(same?.san.endsWith('#')||answer?.san.endsWith('#'))return null
    if(same?.san.endsWith('+')&&answer?.lan===same.lan&&follow){
      const escape=follow.piece==='k'?'moved the king out of check':
        follow.captured?'answered the check with a capture':'blocked the check on '+follow.to
      const who=practice.some(x=>x.index===2)?'You':'The example'
      return {step:3,text:opening+' kept a defence available. '+who+' '+escape+' with '+shortAction(follow)+'. The same attack had been mate after '+shortAction(original)+'.'}
    }
    if(same?.san.endsWith('+'))return null
    return {step:1,text:opening+' stopped the mating check on '+reply.to+'. '+(same?'That move no longer gives check.':'The '+names[reply.piece]+' could no longer go from '+reply.from+' to '+reply.to+'.')}
  }
  if(reply?.captured&&answer&&!answer.san.endsWith('#')){
    const then=materialChange([original,reply],game.color)
    const now=materialChange([first,answer],game.color)
    if(then<0&&now>=0&&!recaptures(new Chess(reply.after),reply).length)
      return {step:2,text:'After '+shortAction(original)+', the '+names[reply.piece]+' could take your '+names[reply.captured]+' on '+squareTaken(reply)+'. That would cost you '+weight(then)+' in two steps. After '+shortAction(first)+' and '+shortAction(answer)+', '+(now?'you gained '+weight(now):'there was no net loss in pieces')+' over the same two steps.'}
  }
  if(!report||report.loss<=.06||!report.bestLine?.length)return null
  const idea=new Chess(first.before).move(report.bestLine[0])
  if(first.lan!==idea.lan)return null
  return {step:1,text:opening+' matched the idea from your review. '+moveInsight(first,game.color).text}
}

export function afterMyMove(state,note){
  const {moves,game}=state
  const [m,reply]=moves.slice(-2)
  if(!m||m.color!==game.color||!reply)return null
  if(note?.risk){
    const before=new Chess(m.before)
    const attack=reply.captured&&squareTaken(reply)
    if(attack===m.to){
      if(m.captured)return 'You took the '+names[m.captured]+' on '+squareTaken(m)+', but the '+names[reply.piece]+' on '+reply.from+' could take back.'
      return 'You landed on '+m.to+', which my '+names[reply.piece]+' on '+reply.from+' could reach.'
    }
    if(attack&&before.attackers(attack,m.color).includes(m.from)&&!new Chess(m.after).attackers(attack,m.color).includes(m.to))
      return 'Your '+names[m.piece]+' was guarding '+attack+' from '+m.from+'. Moving it removed that protection.'
    if(attack&&lane(reply.from,reply.to).includes(m.from))
      return 'When your '+names[m.piece]+' left '+m.from+', my '+names[reply.piece]+' could reach '+reply.to+'.'
    if(attack)return 'While you moved your '+names[m.piece]+', I could take the '+names[reply.captured]+' on '+attack+'.'
    if(reply.san.endsWith('+'))return 'That gave me time to check your king. You must answer the check before carrying on with your plan.'
    return 'After that move, I found a reply worth looking at together.'
  }
  if(reply.captured&&squareTaken(reply)===m.to)return null
  if(m.captured&&reply.captured){
    const n=materialChange([m,reply],game.color)
    return 'You took a '+names[m.captured]+', then I took a '+names[reply.captured]+'. '+(n?ledger([m,reply],game.color)+' over those two moves.':'That’s an even exchange in points.')
  }
  const insight=moveInsight(m,game.color,moves.at(-3))
  if(m.captured)return 'You picked up the '+names[m.captured]+' on '+squareTaken(m)+'. I didn’t take your '+names[m.promotion||m.piece]+' straight back.'
  if(m.san.endsWith('+'))return 'You gave check and forced me to answer it.'
  if(reply.to===m.to)return null
  return insight.text
}

// Compare the two boards after an equal number of turns. A checkmate
// takes precedence over the material count, even after a sacrifice.
export function outcomePair(comp){
  const {played,alternative,start}=comp
  if(!alternative)return null
  const color=start.game.color
  const limit=Math.min(played.moves.length,alternative.moves.length)
  const at=(line,step)=>{
    const last=line.moves[step-1]
    if(line.moves.length===step&&line.result){
      const winner=line.result.winner
      return {label:winner===null?'Draw':winner===color?'You give mate':'You’re mated',value:null}
    }
    const value=materialChange(line.moves.slice(0,step),color)
    const check=last.san.endsWith('+')?(last.color===color?'You give check':'You’re in check'):''
    return {value,label:check&&!value?check:value?(value>0?'+':'−')+weight(value):'No net change'}
  }
  function pair(step){
    const one=at(played,step),two=at(alternative,step)
    if(one.label===two.label)return null
    if(step===1&&played.result?.reason==='Stalemate'&&played.moves.length===1&&two.value!==null)two.label='Game continues'
    if(one.label==='You’re mated'&&two.value!==null)two.label=alternative.cp<-29000?'Game continues':'You avoid mate'
    if(two.label==='You give mate'&&one.value!==null)one.label='Game continues'
    return {step,played:one,alternative:two}
  }
  // Prefer a resolved exchange. Avoid implying that a piece has been
  // lost when the next move of the illustration takes it straight back.
  if(played.result&&played.moves.length===limit||alternative.result&&alternative.moves.length===limit)
    return pair(limit)
  for(let step=2;step<=limit;step++){
    const delta=pair(step)
    if(!delta||delta.played.value>=delta.alternative.value)continue
    if([played,alternative].some(({moves})=>moves[step]?.captured&&squareTaken(moves[step])===moves[step-1].to))continue
    const stable=Array.from({length:limit-step},(_,i)=>pair(step+1+i))
      .every(d=>d&&d.played.value<d.alternative.value)
    if(stable)return delta
  }
  return null
}
