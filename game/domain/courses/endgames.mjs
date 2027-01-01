import {lesson,step,follow} from './lesson.mjs'

export const endgames=[
  lesson('queen-finish','Bring the king along',
    'Your queen can confine a lone king. Bring your own king close enough to protect the queen on the mating square.',
    'k7/8/8/2K5/8/1Q6/8/8 w - - 0 1','Kc6 Ka7 Qb7#',[
      step('Leave the queen in place. Move the king so it can guard b7.',
        'Keep the queen still and bring the king closer.',
        'Which step towards the eighth rank puts the king diagonally next to b7?',
        'The king on c6 guards b7. The queen keeps the black king on the a-file with just one move.',
        'Qb6 Qb7+','c6b7/control b3b8/control',{
          Qb6:'Stalemate. The queen seals a7, b7 and b8 without giving check. Black has no legal move.',
          'Qb7+':'Black can take the queen. It needs protection before moving that close.'}),
      follow('The lone king could only move along the edge to a7.',
        'Give checkmate with the queen on a square your king protects.',
        null,
        'Put the queen next to the black king where it cannot be captured.',
        'Your king on c6 protects the queen on b7. The black king cannot take her or reach a safe square.',
        'Qb8+ Qb6+','c6b7/control b7a7/threat')
    ]),
  lesson('opposition','Take the opposition',
    'Two kings facing each other with one square between them are in opposition. The player who must move often has to give way.',
    '8/4k3/8/3K4/4P3/8/8/8 w - - 0 1','Ke5 Kd7 Kf6 Ke8 e5',[
      step('Face the other king directly with one empty square between you.',
        'Face the other king with just one square between you.',
        'Move your king in front of the pawn. The kings should share a file.',
        'The kings face each other across e6. Black cannot move closer and must give ground or step aside.',
        'e5 Kc5','e5e6/control e7e6/threat',{
          'Kc5':'The kings are offset. Black can step in front of the pawn and hold you back.',
          e5:'Pushing too soon gives Black control of the squares in front of the pawn.'}),
      follow('Black moved onto the d-file, leaving room on the other side.',
        'Lead your pawn by gaining a rank on the other side.',
        'Use the space on the other side to gain a rank.',
        'Try reaching the sixth rank on the f-file.',
        'The king on f6 guards e5, e6 and e7. It can escort the pawn from the side.',
        'Kf5 Kd5','f6e6/control f6e7/control',{
          'Kf5':'You stepped to the side but stayed on the fifth rank. Try to gain a row as well.',
          'Kd5':'That keeps the opposition. This exercise takes the chance to advance on the other side.'}),
      follow('Black retreated to the eighth rank and your king still guards the pawn’s route.',
        'Keep the king ahead and bring the pawn one step closer.',
        'Advance the pawn while your king leads the way.',
        'Which pawn move stays under your king’s protection?',
        'Your pawn advances safely to e5. Getting the king in front first won space for the pawn.',
        'Ke5 Kg5','f6e5/control',{
          'Ke5':'Your king was already covering the route. Bring your pawn closer while it has that protection.',
          'Kg5':'Your king was already covering the route. Bring your pawn closer while it has that protection.'})
    ]),
  lesson('square-rule','Win the pawn race',
    'Count the turns to promotion and compare that distance with the enemy king’s route. Remember the first two-square pawn move.',
    '8/8/6k1/8/8/8/P7/7K w - - 0 1','a4 Kf6 a5 Ke6 a6 Kd6 a7 Kc7 a8=Q',[
      step('Give the pawn the fastest possible start before the king gets close.',
        'Give the pawn as much of a head start as possible.',
        'A pawn still on its starting square has a choice of two distances.',
        'Four moves left to promote. The black king needs six steps to reach a8, so it cannot catch up in time.',
        'a3 Kg2','a2a4',{
          'Kg2':'Your king is too far away to help. Black gains a turn in the race.',
          a3:'A single step gives the king time to catch you. You can save one turn right now.'}),
      follow('Black is five steps from a8 and your pawn is four pushes away.',
        'Keep racing. Reduce the distance to promotion to three moves.',
        'Remember that every pawn push saves a turn.',
        'Keep the pawn moving up the a-file.',
        'From a5 it takes three more pushes. The king is still five steps from a8.',
        'Kg2 Kh2','',{
          'Kg2':'That gives the enemy king a free step towards the promotion square.',
          'Kh2':'That gives the enemy king a free step towards the promotion square.'}),
      follow('The king is four steps from a8 while your pawn needs three pushes.',
        'Keep your lead in the race to a8.',
        'Compare the turns left for the king and the pawn.',
        'The pawn still has a clear path.',
        'Two pushes left. The king would need four steps from e6 to reach a8.',
        'Kg2 Kg1','',{
          'Kg2':'The pawn loses a turn. The other king can use it to enter the square of the pawn.',
          'Kg1':'The pawn loses a turn. The other king can use it to enter the square of the pawn.'}),
      follow('The black king now needs three steps to reach a8.',
        'Put the pawn one move away from promotion.',
        'Keep the pawn moving while you are ahead.',
        'A pause now lets the enemy king gain ground.',
        'One more step. Black cannot get close enough to capture the new piece.',
        'Kg2 Kh2','',{
          'Kg2':'A lost turn lets Black reach c7 while the pawn is still on a6.',
          'Kh2':'A lost turn lets Black reach c7 while the pawn is still on a6.'}),
      follow('Black’s king is two steps from a8 and your pawn is only one move away.',
        'Promote to the piece that can move both straight and diagonally.',
        'Choose the piece that moves both straight and diagonally.',
        'Choose the piece that combines the powers of a rook and a bishop.',
        'Your queen is safe on a8. The two-square start made the difference in this race.',
        'a8=N+ a8=R','a7a8',{'a8=R':'A rook can win too. Finish this race with the most mobile piece.'})
    ]),
  lesson('catch-runner','Catch the runaway pawn',
    'You can save a draw even when a pawn reaches the last row. Get close enough to capture the piece it becomes.',
    '7k/8/8/8/1p6/8/5K2/8 w - - 0 1','Ke2 b3 Kd2 b2 Kc2 b1=Q+ Kxb1',[
      step('Head towards the pawn, keeping your king on the second rank.',
        'Reduce the distance to b1 along the second rank.',
        'Take one step along the second rank towards the b-file.',
        'You moved closer to the pawn’s destination. Keep the promotion square in mind.',
        'Kf3 Kg2','',{
          'Kf3':'That leaves your king too many steps from b1. Count the pawn pushes remaining.',
          'Kg2':'That leaves your king too many steps from b1. Count the pawn pushes remaining.'}),
      follow('Black’s pawn on b3 needs only two more moves to promote.',
        'Keep closing the distance along the second rank.',
        'Reduce the distance to b1 along the second rank.',
        'Move one file closer to b1 without changing rows.',
        'The king is two steps from b1. When the pawn advances, you can step beside its destination.',
        'Ke3 Kf2','',{
          'Ke3':'You are running out of time to reach b1. Your next step needs to bring you closer.',
          'Kf2':'You are running out of time to reach b1. Your next step needs to bring you closer.'}),
      follow('Black now needs just one move to promote.',
        'Get close enough to take the new piece the moment it appears.',
        'Get close enough to cover the promotion square.',
        'The pawn attacks c1. Reach the safe square directly above it.',
        'Your king controls b1. Even a promotion with check will not save the new queen.',
        'Kc3 Kd3','c2b1/control',{
          'Kd3':'Your king is still two steps from b1. The pawn needs just one.',
          Kc3:'That follows the pawn from behind. The new queen on b1 would be two rows away.'}),
      follow('The new queen gives check, but the black king is far away.',
        'Can you secure a draw in one move?',
        'Look for a capture that can save the draw.',
        'Is the new queen protected by anything?',
        'Only the two kings remain. Neither side can ever give mate, so the game is drawn.',
        'Kc3 Kd2','c2b1',{
          'Kc3':'That escapes check, but Black keeps a winning queen. A check can also be answered by a capture.',
          'Kd2':'That escapes check, but Black keeps a winning queen. A check can also be answered by a capture.'})
    ]),
  lesson('rook-promotion','Leave one way out',
    'If the other king has no legal move and is outside check, the game is drawn. Check for an escape before promoting.',
    '8/1P6/k7/8/K7/8/8/8 w - - 0 1','b8=R Ka7 Rb4',[
      step('Promote to a piece that can win with your king while leaving a7 free.',
        'Choose a winning piece that leaves Black an exit.',
        'A queen would cover a7 diagonally. Which piece controls the file but leaves that diagonal open?',
        'Your rook controls the b-file but leaves a7 free. Black has one move, so you avoid stalemate.',
        'b8=Q b8=N+','b8b5/control a6a7/plan',{
          'b8=Q':'Stalemate. The queen covers a7 as well as the b-file. Your king covers a5 and Black has no move.',
          'b8=N+':'A knight gives check, but a lone knight and king cannot mate a lone king.',
          'b8=B':'A lone bishop and king cannot mate a lone king.'}),
      follow('Black used the only escape and now threatens your rook on b8.',
        'Black attacks the rook. Slide it down beside your king on the same row.',
        'Bring the rook to safety beside your king.',
        'Stay on the b-file and choose the square directly next to the king on a4.',
        'On b4 the rook is safe and keeps the king on the a-file. You have a winning king and rook ending.',
        'Rb7+ Kb5','a4b4/control b4b8/control',{
          'Kb5':'Black can take the rook on b8. Rescue the rook before you move your king.',
          'Rb7+':'The black king can take the rook on b7. A check needs protection too.'})
    ])
]
