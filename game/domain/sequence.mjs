// A cue describes one position and one idea. All geometry is in chess
// coordinates. Never infer an arrow's direction from the order of words.
import {Chess} from 'chess.js'
import {names,opposite,side,points} from './chess.mjs'
import {escapeFrom} from './tactics.mjs'
import {materialChange} from './insights.mjs'

const taken=m=>m.isEnPassant()?m.to[0]+m.from[1]:m.to
const person=(color,viewer)=>color===viewer?'Your':side(color)+'’s'
const link=(from,to,tone='plan')=>({from,to,tone})
const tag=(sq,tone='plan')=>({sq,tone})
function cue(text,marks=[],squares=[],before=false){
  return {text,marks,squares,before}
}
const moveCue=(m,text,tone='plan')=>cue(text,[link(m.from,m.to,tone)])
const controls=(sq,board)=>board.get(sq)?names[board.get(sq).type]+' on '+sq:sq
const number=n=>Math.abs(n)+' point'+(Math.abs(n)===1?'':'s')
const closing=s=>s.split(/ Watch how (?:White|Black) answers\.| Compare that with | My idea brings | You also had a chance /)[0]
const intro=(m,viewer)=>{
  const who=person(m.color,viewer)
  if(m.isKingsideCastle())return who+' king castles kingside.'
  if(m.isQueensideCastle())return who+' king castles queenside.'
  if(m.promotion)return who+' pawn becomes a '+names[m.promotion]+' on '+m.to+'.'
  return who+' '+names[m.piece]+(m.captured?' takes the '+names[m.captured]+' on '+taken(m):' moves from '+m.from+' to '+m.to)+'.'
}

function pinned(before,m,pin){
  const attacker=names[before.get(pin.from).type]
  return cue('The '+names[before.get(pin.via).type]+' is pinned. Taking the '+names[m.piece]+' exposes '+side(opposite(m.color))+'’s king to the '+attacker+'.',
    [link(pin.from,pin.via,'control'),link(pin.via,pin.to,'line')],[tag(m.from,'gold')],true)
}

function stalemate(m,info,before){
  const closed=info.stalemate
  const opening=info.avoidsStalemate
  const enemy=side(opposite(m.color))
  if(closed){
    const steps=[moveCue(m,'The '+names[m.piece]+' moves to '+m.to+' without giving check.','gold')]
    if(closed.freed){
      const at=closed.guard,to=closed.only.to
      steps.push(cue('The '+controls(at,before)+' still guards '+to+'. The king can’t go there.',
        [link(at,to,'control')],[tag(closed.king,'gold')]))
    }
    steps.push(cue(enemy+' has no legal move. That’s stalemate, a draw.',[],[tag(closed.king,'gold')]))
    return steps
  }
  const {only,freed}=opening
  const steps=[]
  const pin=escapeFrom(m)?.pin
  if(pin)steps.push(pinned(before,m,pin))
  if(freed)steps.push(cue('The '+names[m.piece]+' on '+m.from+' keeps the king off '+only.to+'.',
    [link(m.from,only.to,'control')],[tag(only.from,'gold')],true))
  steps.push(cue('The '+names[m.piece]+' moves to '+m.to+(freed?', leaving '+only.to+' open.':'.'),
    [link(m.from,m.to)],freed?[tag(only.to,'gold')]:[]))
  if(only)steps.push(cue(enemy+' has one move, '+names[only.piece]+' to '+only.to+'. The game continues.',
    [link(only.from,only.to,'plan')]))
  else steps.push(cue(enemy+' still has a legal move. The game continues.',[],[tag(opening.king,'plan')]))
  return steps
}

function escape(m,viewer,info,before){
  const {pin,escape}=info
  const first=pin?pinned(before,m,pin):
    cue('The '+controls(escape.source,before)+' could take the '+names[m.piece]+' on '+m.from+'.',
      [link(escape.source,m.from,'threat')],[],true)
  if(pin)return [first,moveCue(m,intro(m,viewer))]
  const result=escape.stillExposed?cue('Who can take the '+names[m.piece]+' on '+m.to+' now?',[],[tag(m.to,'threat')]):
    cue('On '+m.to+', the '+names[m.piece]+' is safe from capture for now.',[],[tag(m.to)])
  return [first,moveCue(m,intro(m,viewer)),result]
}

function examples(m,next,info,viewer){
  const risk=info.marks?.find(x=>x.tone==='threat'&&x.from===next.from&&x.to===next.to)
  if(!risk)return null
  const arrow=link(next.from,next.to,'threat')
  const actor=controls(next.from,new Chess(m.after))
  const pair=[moveCue(m,intro(m,viewer),'gold')]
  if(next.san.endsWith('#')){
    pair.push(cue('The '+actor+' can give mate on '+next.to+'.',[arrow]))
    if(info.focus&&info.focus===m.from)pair.push(cue('Leaving '+m.from+' opened the attack.',[arrow],[tag(m.from,'gold')]))
    const block=info.block
    if(block)pair.push(cue('The '+names[block.piece]+' needed to stay on '+block.from+' to block on '+block.to+'.',
      [],[tag(block.from,'gold'),tag(block.to,'plan')]))
    return pair
  }
  if(next.san.endsWith('+'))return [...pair,cue('The '+actor+' can give check on '+next.to+'.',[arrow])]
  if(next.captured){
    const victim=taken(next)
    pair.push(cue('The '+actor+' can take your '+names[next.captured]+' on '+victim+'.',
      [arrow],victim!==next.to?[tag(victim,'threat')]:[]))
    if(m.captured&&victim===m.to&&!next.promotion&&!m.promotion){
      const n=materialChange([m,next],viewer)
      pair.push(cue('You trade '+number(points[m.piece])+' for '+number(points[m.captured])+'. '+
        (n===0?'Even in points.':'You '+(n>0?'gain ':'lose ')+number(n)+'.'),[arrow]))
    }
    return pair
  }
  return null
}

// The full, selectable explanation remains available in Details. Use
// meaningful sentences for uncommon moves and avoid unrelated decorations.
function plain(m,viewer,info){
  const text=closing(info.text)
  const sentences=text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(s=>s.trim()).filter(Boolean)||[]
  const links=info.marks||[]
  const marked=links.flatMap(x=>[x.from,x.to])
  const lines=sentences.map((s,i)=>{
    const coords=[...new Set(s.match(/\b[a-h][1-8]\b/g)||[])]
    const relevant=links.filter(x=>coords.includes(x.to)||coords.includes(x.from))
    const marks=relevant.length?relevant:i===0||sentences.length===1?links:[]
    const extras=coords.filter(x=>!marked.includes(x)).map(sq=>tag(sq,'gold'))
    if(!marks.length&&!extras.length){
      if(links.length)return cue(s,links)
      extras.push(tag(m.to,'gold'))
    }
    if(i===0&&info.focus&&!coords.includes(info.focus)&&!marked.includes(info.focus))extras.push(tag(info.focus,'gold'))
    return cue(s,marks,extras)
  })
  if(!lines.length)return [moveCue(m,intro(m,viewer))]
  if(lines.length===1&&!links.length&&lines[0].squares.every(x=>[m.from,m.to].includes(x.sq))){
    return [moveCue(m,lines[0].text,m.color===viewer?'plan':'gold')]
  }
  return lines
}

export function teachingSequence(m,viewer,info,reply=null){
  if(!m||!info?.text)return []
  const before=new Chess(m.before)
  if(info.avoidsStalemate||info.stalemate)return stalemate(m,info,before)
  if(info.escape||info.pin)return escape(m,viewer,info,before)
  if(info.check&&info.defence){
    const {check,defence}=info
    return [moveCue(m,intro(m,viewer)),
      moveCue(check,'The '+names[check.piece]+' can still give check on '+check.to+'.','threat'),
      moveCue(defence,'If that happens, your '+names[defence.piece]+' can answer on '+defence.to+'.')]
  }
  if(reply&&m.color===viewer){
    const warning=examples(m,reply,info,viewer)
    if(warning)return warning
  }
  const marks=info.marks||[]
  const after=new Chess(m.after)
  if(info.title==='Stalemate')return [
    moveCue(m,'The '+names[m.piece]+' moves to '+m.to+' without giving check.','gold'),
    cue(side(after.turn())+' has no legal move. Stalemate is a draw.',[],
      [tag(after.findPiece({color:after.turn(),type:'k'})[0],'gold')])]
  if(info.title==='Threefold repetition')return [
    moveCue(m,'This position has appeared three times.'),
    cue('Same turn, same legal options. The game is drawn.',[],[tag(m.to,'gold')])]
  if(marks.length===2&&info.title==='A fork'){
    return marks.map(({from,to,tone},i)=>cue(
      (i?'It also attacks the ':'The '+names[after.get(from).type]+' attacks the ')+controls(to,after)+'.',
      [link(from,to,tone)]))
  }
  if(info.title==='A pin'&&marks.length===2){
    return [cue('The '+names[m.piece]+' lines up with the king on '+marks[1].to+'.',marks),
      cue('Moving the '+controls(marks[0].to,after)+' off that line would expose its king.',marks)]
  }
  if(after.isCheckmate()&&marks.length){
    const [attack,support]=marks
    const first=cue('The '+controls(attack.from,after)+' gives check.',[attack])
    if(support&&support.tone==='control')return [first,
      cue('The '+controls(support.from,after)+' guards '+support.to+'. The king can’t take the attacker.',[support]),
      cue('No escape, block or capture. Checkmate.',[attack])]
    return [first,cue('There is no way out of check. Checkmate.',marks)]
  }
  if(m.isEnPassant()&&!after.isCheck()&&!after.isGameOver())return [
    cue('The pawn on '+taken(m)+' can be taken en passant.',[],[tag(taken(m),'threat'),tag(m.from,'gold')],true),
    moveCue(m,'The pawn leaves '+m.from+' and lands on '+m.to+'.')]
  if(m.captured&&!after.isCheck()&&!after.isGameOver()&&!m.promotion&&info.title!=='A costly trade'&&
    !marks.some(mark=>mark.from!==m.to&&mark.to!==m.to)&&!info.avoidsStalemate){
    const normal=plain(m,viewer,info)
    if(['Taking back','Count the trade','No immediate recapture','A safe capture'].includes(info.title)){
      return [cue('The '+names[m.piece]+' takes the '+names[m.captured]+' on '+m.to+'.',
        [link(m.from,m.to,m.color===viewer?'plan':'threat')],[],true),
        ...(normal.length>1?normal.slice(1):[moveCue(m,normal[0].text)])]
    }
  }
  return plain(m,viewer,info)
}
