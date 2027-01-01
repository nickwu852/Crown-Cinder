import {lesson,step,follow} from './lesson.mjs'

export const defence=[
  lesson('stop-scholar','Stop Scholar’s Mate',
    'When a queen and a bishop target the same pawn near your king, check for mate before chasing either piece.',
    'e4 e5 Bc4 Nc6 Qh5','g6 Qf3 Nf6',[
      step('Break the queen’s path to f7 with a pawn that attacks her too.',
        'Attack the queen while cutting off her route to f7.',
        'Follow the diagonal from h5 to f7. Can a pawn step into the middle?',
        'The pawn on g6 cuts off the queen and attacks her. The knight on c6 still defends e5.',
        'Nf6 Qe7','g6h5/threat c6e5/control',{
          Nf6:'That attacks the queen, but she can take f7 with checkmate before you get another turn.',
          Qe7:'The queen protects f7 too. This time, look for a way to attack and defend with one pawn.'}),
      follow('From f3, White’s queen threatens f7 again, this time straight up the file.',
        'Can you block the new threat with a knight?',
        'Develop a piece that breaks the queen’s line.',
        'Look down the f-file. Which square on the queen’s route can your king’s knight reach?',
        'The knight on f6 blocks the queen. You stopped the same threat twice while bringing a new piece into play.',
        'Bg7 d6','f3f6/control f6f7/line')
    ]),
  lesson('air','An escape square',
    'When your king is trapped behind three pawns, one small pawn move can give it a way out. Players call this luft, or air.',
    '1r4k1/p4ppp/8/8/8/R3B3/5PPP/6K1 w - - 0 1','h3 Rb1+ Kh2',[
      step('Give your king an escape in the h-file with the smallest pawn move.',
        'Make an exit for the king with a single pawn step.',
        'Imagine the black rook on b1. Vacate the square beside your g-pawn.',
        'The pawn on h3 leaves h2 free. Now a back-rank check will cost you neither a piece nor the game.',
        'Rxa7 Bxa7','g1h2/plan b8b1/threat',{
          Rxa7:'Black can check on b1. The bishop would have to block on c1 and be lost.',
          Bxa7:'Black can check on b1. The king still has no exit.'}),
      follow('The black rook checks along the back rank, just as you anticipated.',
        'Black checks. Use the exit without giving up a piece.',
        'Use the escape square you just made.',
        'The square your pawn left is clear. Move the king one step diagonally.',
        'Your king reaches h2 with both pieces intact. Before grabbing a pawn, check your back rank.',
        'Bc1','g1h2',{Bc1:'That blocks the check, but the rook can take the bishop on c1.'})
    ]),
  lesson('interpose','Block a check',
    'A bishop, rook or queen needs an open line to give check from a distance. Blocking can also develop a piece.',
    'e4 e5 d4 exd4 Nf3 Bb4+','Bd2 Bxd2+ Nbxd2',[
      step('Block the diagonal with a bishop that attacks the checking piece.',
        'Block the check while attacking the bishop.',
        'Look along the line from b4 to e1. Your c1 bishop can reach one of those squares.',
        'The bishop on d2 shields the king and attacks b4. You kept the right to castle.',
        'Ke2 Nbd2','d2b4/threat d2e1/line',{
          'Nbd2':'That stops the check. Can you block with a piece that also attacks the bishop on b4?',
          Ke2:'This escapes check, but moving the king gives up castling rights.'}),
      follow('Black captured your blocking bishop with check.',
        'Recapture with a knight that is still on its starting square.',
        'Take back with a knight that has yet to move.',
        'Both knights can take. Bring the one from the back row into play.',
        'Your b1 knight joins the game. White escaped two checks and developed a piece without moving the king.',
        'Nfxd2 Kxd2','b1d2',{
          'Kxd2':'The king takes the bishop, but you lose castling rights. Try a recapture that develops a piece.',
          Nfxd2:'This recaptures, but it moves an active knight twice. Your other knight is still waiting on b1.'})
    ]),
  lesson('break-pin','Break a pin',
    'If a bishop pins your knight to the queen, put a new defender between them. Then the knight can move freely.',
    'e4 e5 Nf3 d6 d4 Bg4','Be2 Nf6 O-O',[
      step('Use a bishop to interrupt the line between Black’s bishop and your queen.',
        'Put a bishop between the knight and queen.',
        'Only one empty square lies between the knight on f3 and your queen on d1.',
        'The bishop on e2 interrupts the pin. If the knight moves, the black bishop no longer sees your queen.',
        'Nc3 h3','g4f3/threat e2d1/control',{
          'Nc3':'This develops the other knight. The pin on f3 remains.',
          'h3':'You attacked the bishop, but it could retreat to h5 and keep the pin.'}),
      follow('Black’s knight moved to f6, putting pressure on e4.',
        'Your bishop cleared its starting square. Get the king to safety.',
        'Use the path you cleared for the king.',
        'Check the two squares between the king and its nearest rook.',
        'Castling brought the king to g1. The rook on f1 is already close to the centre.',
        'h3 Nc3','e1g1 h1f1',{
          'h3':'The path is clear, but the king is still in the centre. Try using the rook as part of your move.',
          'Nc3':'The path is clear, but the king is still in the centre. Try using the rook as part of your move.'})
    ]),
  lesson('gain-time','Attack while developing',
    'When an opponent brings the queen out early, try developing with tempo. That means making a useful move that demands an answer.',
    'e4 d5 exd5 Qxd5','Nc3 Qa5 d4',[
      step('Develop a knight and make the queen move again.',
        'Bring a knight into play with a threat to the queen.',
        'Which knight can reach a square that attacks d5?',
        'Your knight on c3 attacks the queen. While Black spends another turn moving her, your knight stays active.',
        'Nf3 c4','c3d5/threat',{
          'Nf3':'That develops a knight but lets Black leave the queen in the centre.',
          c4:'That attacks the queen too. This time, bring a knight out while you do it.'}),
      follow('Black moved the queen for a second time while you brought out a new piece.',
        'Use the time you gained to put a pawn in the centre and free a bishop.',
        'Choose a pawn push that frees a bishop.',
        'Your e-pawn has gone. Which pawn can take two steps and clear a route out of c1?',
        'The pawn on d4 opens a path for the bishop and controls e5. Chasing a queen paid off because you improved your position too.',
        'a3 Nf3','d4e5/control c1f4/plan',{
          'a3':'This controls b4. It leaves both central squares empty and the c1 bishop blocked.',
          'Nf3':'Another useful developing move. This time take space with a pawn while you have time.'})
    ])
]
