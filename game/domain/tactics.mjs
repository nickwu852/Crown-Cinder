// Both the coach and the diagram must point to the same protector when
// several pieces guard the square. Favor a line opened by the mating move.
export function mateGuard(m,before,after){
  if(!m.san.endsWith('#'))return null
  const foe=after.turn()
  const king=after.findPiece({type:'k',color:foe})[0]
  for(const checker of after.attackers(king,m.color)){
    if(!after.attackers(checker,foe).includes(king))continue
    const defenders=after.attackers(checker,m.color)
    if(!defenders.length)continue
    const previous=before.attackers(checker,m.color)
    const defender=defenders.find(d=>!previous.includes(d))||defenders[0]
    const opened=!previous.includes(defender) && ['q','r','b'].includes(after.get(defender).type)
      && defender!==m.to && !m.isKingsideCastle() && !m.isQueensideCastle()
    return {defender,checker,opened}
  }
  return null
}
