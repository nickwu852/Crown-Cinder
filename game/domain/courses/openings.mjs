import {lesson,step,follow} from './lesson.mjs'

export const openings=[
  lesson('italian','The Italian Game',
    'Bring pieces off the back row with a purpose. In the Italian Game your knight and bishop each target a pawn.',
    'e4 e5','Nf3 Nc6 Bc4 Bc5 O-O',[
      step('Bring out a knight that attacks the black pawn in the centre.',
        'Look for a knight move that also attacks a central pawn.',
        'Which knight can reach the e5 pawn from its new square?',
        'Your knight on f3 attacks e5. Black can defend the pawn by developing a knight too.',
        'Nc3 d3','f3e5/threat',{
          'd3':'Your pawn protects e4, but the two knights are still at home. Look for an attack on e5.',
          Nc3:'The knight on c3 protects e4. Can you develop a knight that attacks instead?'}),
      follow('Black’s knight now guards the e5 pawn you attacked.',
        'Develop a bishop that points at the pawn beside Black’s king.',
        'Aim a bishop at a pawn near the black king.',
        'The king is the only defender of f7. Look along the light squares.',
        'The bishop on c4 aims at f7. Moving both pieces also cleared a path for your king.',
        'Bb5 Be2','c4f7/threat',{
          'Be2':'The bishop is out, but the diagonal from e2 misses the pawn beside the king.',
          Bb5:'That starts the Spanish Opening. It attacks the knight. In the Italian Game your target is a pawn.'}),
      follow('Black’s bishop eyes f2, just as yours eyes f7.',
        'Move your king to safety and bring a rook into play in one turn.',
        'Use one move to bring out the rook and protect the king.',
        'The squares between your king and the rook on h1 are clear and safe.',
        'Castling puts your king on g1 behind three pawns. Your rook is ready to move towards the centre.',
        'd3 Nc3','e1g1 h1f1',{
          'd3':'A useful move for development. Your king and nearest rook are both still on their starting squares.',
          'Nc3':'A useful move for development. Your king and nearest rook are both still on their starting squares.'})
    ]),
  lesson('queen-gambit','The Queen’s Gambit',
    'A gambit offers material for another advantage. Here a side pawn challenges a central pawn.',
    'd4 d5','c4 e6 Nc3 Nf6 Bg5',[
      step('Use a pawn from the side to challenge Black’s d5 pawn.',
        'Challenge d5 with a pawn from the side.',
        'Choose a pawn that could trade itself for the pawn on d5.',
        'Your c4 pawn challenges d5. If Black takes, its pawn leaves the centre and you may build a bigger one.',
        'c3 Nf3','c4d5/threat',{
          'Nf3':'This develops a knight and protects d4. A gambit offers a pawn to challenge the centre.',
          c3:'That supports d4, but it puts no pressure on d5.'}),
      follow('Black’s e6 pawn protects d5 and opens a path for the f8 bishop.',
        'Black supports d5. Develop a knight that adds a second attack.',
        'Bring a second attacker to bear on d5.',
        'The b1 knight can join the c4 pawn in attacking d5.',
        'Your knight and pawn both attack d5. Black has to consider that pressure when developing.',
        'Nf3 e3','c3d5/threat c4d5/threat',{
          'Nf3':'This guards d4. You are trying to add pressure to Black’s pawn on d5.',
          'e3':'Your pawn reinforces d4 and frees a bishop, but there is still just one attack on d5.'}),
      follow('Black’s knight adds another defender to d5.',
        'Pin the knight that just came out to its queen with your bishop.',
        'Try lining up the bishop with the knight and queen.',
        'Move the bishop from c1 so the knight on f6 stands between it and the queen.',
        'The knight can legally move, but then your bishop could take the queen. This is a relative pin.',
        'Bf4 e3','g5f6/control f6d8/line',{
          'Bf4':'This bishop does not line up with the knight and queen. Follow their diagonal.',
          'e3':'This shuts in the c1 bishop before it can create a pin.'})
    ]),
  lesson('london','The London System',
    'Think about which pieces a pawn move would block. In this opening the dark-squared bishop gets out early.',
    'd4 d5 Nf3 Nf6','Bf4 e6 e3 c5 c3',[
      step('Develop the bishop on the queen’s side so it controls e5.',
        'Give e5 a second defender before closing the diagonal.',
        'Your knight already guards e5. Find a square where the c1 bishop can help.',
        'The bishop reaches f4 before the pawn on e2 closes its way out. Both pieces now control e5.',
        'Bg5 e3','f4e5/control f3e5/control',{
          'Bg5':'The bishop attacks a knight on f6, but it cannot help guard e5 from here.',
          e3:'This blocks the bishop’s diagonal from c1. Try bringing it out first.'}),
      follow('Black’s e6 pawn protects d5 but blocks the c8 bishop’s long diagonal.',
        'Support d4 with a pawn and open a path for the other bishop.',
        'Support d4 while clearing a path for a bishop.',
        'Look at the pawn in front of your king. It needs one small step.',
        'The pawn on e3 protects d4 and clears e2. Your light-squared bishop has a way out.',
        'c3 Nc3','e3d4/control f1d3/plan',{
          'c3':'This supports d4, but your bishop on f1 is still blocked on both sides.',
          'Nc3':'That develops a knight. It also occupies the square you will need for the pawn triangle.'}),
      follow('Black has challenged your d4 pawn from the flank.',
        'Black challenges d4 with a pawn. Complete your pawn triangle.',
        'Give d4 a second pawn defender.',
        'Give d4 a second pawn defender from the other side.',
        'The pawns on c3 and e3 support d4 from both sides. Your central pawn has two ways to be replaced.',
        'Nc3 Be2','c3d4/control e3d4/control',{
          'Nc3':'This blocks your c-pawn. You need a second pawn supporting d4.',
          'Be2':'The bishop develops, but d4 still has only one pawn defender.'})
    ]),
  lesson('sicilian','The Sicilian Defence',
    'Black can fight for the centre from the side. A half-open file has no pawns of your colour on it.',
    'e4','c5 Nf3 d6 d4 cxd4 Nxd4 Nf6',[
      step('Play as Black. Control d4 with a pawn from the c-file.',
        'Challenge d4 from the side with a pawn.',
        'Move the c-pawn two squares so it attacks a central square.',
        'The pawn on c5 attacks d4 from the side. White must consider a trade before building a pawn centre.',
        'e5 c6','c5d4/control',{
          'c6':'This is a Caro-Kann idea. The pawn guards d5, one row away from the target.',
          e5:'A sound reply. For this opening, try controlling d4 with a pawn from outside the centre.'}),
      follow('White’s knight now controls d4 and e5.',
        'Use a pawn to guard e5 before you develop your knight.',
        'Keep the white pawn off e5 using a pawn of your own.',
        'Use the pawn on d7. Advance just one square to guard e5.',
        'The d6 pawn controls e5. If White pushes there, the pawn can take it.',
        'Nc6 e6','d6e5/control',{
          'Nc6':'That develops a knight and also guards e5. For this Sicilian line, practise guarding it with a pawn.',
          'e6':'This is another Sicilian setup. The e6 pawn controls d5 and f5 instead of e5.'}),
      follow('White has put two pawns side by side in the centre.',
        'Trade your c-pawn for White’s new central pawn.',
        'Make the pawn trade before White advances.',
        'The two pawns meet diagonally. Take the one on d4.',
        'The trade removes a white central pawn and clears the c-file for a black rook later.',
        'Nf6 Nc6','c5d4',{
          'Nf6':'The knight develops but the two pawns are still in contact. Try the trade while you can.',
          'Nc6':'The knight develops but the two pawns are still in contact. Try the trade while you can.'}),
      follow('White’s knight has taken back on d4, leaving the e4 pawn behind.',
        'Develop a knight that attacks White’s remaining central pawn.',
        'Bring out a knight with a threat to the central pawn.',
        'Which knight can attack the pawn on e4?',
        'The knight on f6 attacks e4. White often brings out the other knight to protect it.',
        'Nc6 g6','f6e4/threat',{
          'Nc6':'That knight challenges d4. Aim for the white pawn that remains in the centre.',
          'g6':'You prepared a bishop move, but e4 is still unchallenged.'})
    ]),
  lesson('caro-kann','The Caro-Kann Defence',
    'Support a central pawn before advancing it. See how the choice of supporting pawn affects your bishop.',
    'e4','c6 d4 d5 e5 Bf5',[
      step('Use a pawn to support a future advance to d5. Leave the c8 bishop a way out.',
        'Support d5 while keeping the bishop’s diagonal clear.',
        'The c-pawn can support d5 after a single step.',
        'The pawn on c6 guards d5. Your c8 bishop still has a clear diagonal once the d-pawn moves.',
        'e6 c5','c6d5/control',{
          'c5':'This is the Sicilian Defence. Here we want the c-pawn to support a neighbour on d5.',
          e6:'That prepares d5 too, but closes the c8 bishop in. This course is practising the Caro-Kann.'}),
      follow('White has occupied the centre with two pawns.',
        'Attack White’s e4 pawn with the pawn you prepared to advance.',
        'Challenge the central pawn with a pawn of your own.',
        'Your c6 pawn is ready to support a neighbour two squares ahead of its start.',
        'The d5 pawn attacks e4. Your c6 pawn can recapture if White trades.',
        'd6 e6','c6d5/control d5e4/threat',{
          'd6':'Your pawn can attack e5 from d6. The white pawn is a row further away.',
          'e6':'This blocks your c8 bishop. Your c6 pawn already supports the planned advance.'}),
      follow('White has gained space on e5, leaving your c8 bishop a clear diagonal.',
        'White pushed past. Develop the c8 bishop to control e4.',
        'Develop the bishop where it can control e4.',
        'Find a square outside the pawn chain, on the diagonal towards c2.',
        'From f5 the bishop controls e4. It has escaped before your e-pawn closes the diagonal.',
        'e6 Bd7','f5e4/control',{
          'e6':'Your bishop would be stuck behind the pawn chain. Find a way to get it out first.',
          'Bd7':'The bishop stays inside the pawn chain. It cannot see e4 from d7.'})
    ])
]
