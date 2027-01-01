import {lesson,step,follow} from './lesson.mjs'

export const tactics=[
  lesson('royal-fork','The royal fork',
    'A fork attacks two targets with one piece. A check forces the other player to deal with the king first.',
    '4k3/1q6/8/8/4N3/8/6PP/6K1 w - - 0 1','Nd6+ Kd7 Nxb7',[
      step('Check the king and attack the queen with the same knight move.',
        'Look for a check that also threatens the queen.',
        'Find a square one knight’s jump away from both b7 and e8.',
        'The knight on d6 attacks both pieces. The king must get out of check before Black can save the queen.',
        'Nf6+ Nc5','d6e8/threat d6b7/threat',{
          'Nf6+':'That checks the king. The queen is too far away for this knight to attack both targets.',
          Nc5:'Your knight attacks the queen, but the king is safe. Black can simply move the queen.'}),
      follow('Black spent a turn moving the king out of check.',
        'Collect the second target before it moves.',
        'Use the time you won to collect the queen.',
        'From d6, follow the other arm of the fork.',
        'You won the queen. Check bought you the time to finish the fork.',
        'Ne4 Nf5','d6b7',{
          'Ne4':'That takes your knight back to its starting square. Black can save the queen now.',
          'Nf5':'Black can move the queen out of reach now. A fork only wins material if you follow it up.'})
    ]),
  lesson('pawn-fork','A pawn against two pieces',
    'A pawn can threaten both diagonals at once. Try it when the two targets stand on the same row with a gap between them.',
    '2b3k1/5pp1/3pp3/8/2B1N3/8/5PPP/6K1 b - - 0 1','d5 Bb3 dxe4',[
      step('You have Black. Use a pawn to attack both white pieces at once.',
        'Aim at the two white pieces with one pawn.',
        'Which pawn can reach the gap just behind c4 and e4?',
        'The d5 pawn attacks both pieces. Your e6 pawn protects it if the bishop takes.',
        'e5 Bd7','d5c4/threat d5e4/threat',{
          'e5':'The e5 pawn attacks d4 and f4. White’s pieces stand on two different files.',
          'Bd7':'The bishop moves, but both targets can still retreat. Use a pawn to threaten them together.'}),
      follow('White’s bishop escaped the fork but the knight stayed on e4.',
        'Win the piece that stayed behind.',
        'Finish the fork before the other piece escapes.',
        'Look down the pawn’s other diagonal.',
        'The pawn takes the knight. When two targets line up, even a pawn can win a piece.',
        'd4 e5','d5e4',{
          'd4':'The knight is still on the board. White can save it if you give another turn away.',
          'e5':'The knight is still on the board. White can save it if you give another turn away.'})
    ]),
  lesson('pin-and-push','Add pressure to a pin',
    'A piece pinned to its king cannot move if that would expose the king. Use the time to bring in a cheaper attacker.',
    '4k3/7p/2n5/1B6/3P4/8/5PPP/6K1 w - - 0 1','d5 Kd7 dxc6+',[
      step('Your bishop pins the knight. Attack that knight with a pawn too.',
        'Use the pin to bring a cheaper attacker into the fight.',
        'Look down the bishop’s diagonal to the king. Can a pawn step up beside the knight?',
        'The pawn now attacks c6. The knight cannot jump away because your bishop would check the king.',
        'Bxc6+ Bc4','b5c6/control c6e8/line d5c6/threat',{
          'Bc4':'The bishop leaves the b5 to e8 diagonal, so the knight becomes free to move.',
          'Bxc6+':'That also wins the knight here. This exercise uses the pin to win it with a pawn instead.'}),
      follow('The king is off the diagonal now, so the knight is free to move next turn.',
        'Take the knight with the pawn and give check.',
        'Use the pawn to win the knight with check.',
        'The bishop can protect the pawn once it lands on c6.',
        'Your pawn checks the king. The bishop guards c6, so the king cannot take the pawn.',
        'Bxc6+ d6','c6d7/threat b5c6/control',{'Bxc6+':'Your bishop wins the knight too. Try leaving it behind the pawn to guard the capture square.'})
    ]),
  lesson('rook-skewer','A rook skewer',
    'A skewer attacks the more important target first. Once it steps away, the piece behind it is exposed.',
    '5r2/8/8/5k2/8/8/6PP/R5K1 w - - 0 1','Rf1+ Ke6 Rxf8',[
      step('Line your rook up with both the king and the rook behind it.',
        'Line up the two black pieces with a single check.',
        'Look along the file through the king on f5.',
        'Your rook checks the king from f1. When the king steps aside, it will uncover the rook on f8.',
        'Ra5+ g4+','f1f5/threat f5f8/line',{'Ra5+':'This check runs sideways. The black rook is behind the king on a vertical line.'}),
      follow('The king stepped off the f-file, opening the line behind it.',
        'Make use of the open file before the rook escapes.',
        'Take the target the king left behind.',
        'The king has cleared the path all the way up the f-file.',
        'The skewer won a rook. Before giving check, look for a second target behind the king.',
        'Rf6+ Re1+','f1f8',{
          'Re1+':'Another check just gives the king another move. The valuable target is already exposed.'})
    ]),
  lesson('discovered','Uncover a check',
    'In a discovered check, one piece steps away and another gives check. The moving piece can attack a second target.',
    'r3k3/7p/8/8/8/8/4B1PP/4R1K1 w - - 0 1','Bf3+ Kf7 Bxa8',[
      step('Uncover your rook’s check while aiming the bishop at Black’s rook.',
        'Clear the file and attack the rook at the same time.',
        'The bishop blocks the e-file. Move it to the long diagonal leading to a8.',
        'The rook checks from e1. While the king deals with that check, your bishop threatens the rook on a8.',
        'Bd3+ Bc4+','e1e8/threat f3a8/threat',{
          'Bd3+':'The rook gives check, but the bishop misses the rook on a8. Check the bishop’s new diagonal too.',
          'Bc4+':'The rook gives check, but the bishop misses the rook on a8. Check the bishop’s new diagonal too.'}),
      follow('The king escaped your rook’s check while the bishop stayed on its new diagonal.',
        'Which capture did your first move set up?',
        'Follow up on the threat to the rook.',
        'Follow the diagonal from f3 to the far corner.',
        'The bishop takes the rook. You created two threats by clearing one line and joining another.',
        'Bd5+ Bh5+','f3a8',{
          'Bd5+':'Another check may be tempting. The rook is already within reach. Take it while the diagonal is open.',
          'Bh5+':'Another check may be tempting. The rook is already within reach. Take it while the diagonal is open.'})
    ])
]
