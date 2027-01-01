import {lesson,step,follow} from './lesson.mjs'

export const mates=[
  lesson('ladder','The rook ladder',
    'One rook cuts off a row while the other gives check. Take turns until the king reaches the edge.',
    '8/8/3k4/R7/1R6/8/8/7K w - - 0 1','Rb6+ Kd7 Ra7+ Kd8 Rb8#',[
      step('Keep the fifth rank covered. Check the king on the sixth rank.',
        'Keep row five sealed and give check along row six.',
        'The rook on a5 holds the barrier. Advance its partner on the b-file.',
        'The rook on b6 checks along row six. Its partner guards row five, so the king must retreat to row seven.',
        'Ra6+ Rb7','b6d6/threat a5e5/control',{
          'Rb7':'You have skipped over the king’s row. To force it back, give check.',
          'Ra6+':'Your check allowed the king to return to row five. Leave a guard there.'}),
      follow('The king has given up the sixth rank.',
        'Keep the sixth rank covered and force the king to the edge.',
        'Keep row six sealed and give check along row seven.',
        'Swap the rooks’ jobs. Bring the lower rook up the a-file.',
        'The rook on a7 gives check. The b6 rook keeps the king from slipping back.',
        'Rb7+ Ra8','a7d7/threat b6e6/control',{
          'Rb7+':'The second rook leaves the sixth rank free. Black can step back to d6.',
          'Ra8':'You have cut off the eighth rank but the king can stay on the seventh.'}),
      follow('Black has reached the edge and has no more rows to retreat to.',
        'One rook seals the seventh rank. Give checkmate with the other.',
        null,
        'Use the b-file again. The king has run out of rows.',
        'The king cannot leave the back row or escape the check along it. That is ladder mate.',
        'Ra8+ Rc7','b8d8/threat a7e7/control')
    ]),
  lesson('decoy','Draw away the defender',
    'A back-rank mate often fails because one rook guards the last row. Bring a second attacker to the very same square.',
    '3r2k1/5ppp/8/8/Q7/8/5PPP/4R1K1 w - - 0 1','Qe8+ Rxe8 Rxe8#',[
      step('Give a queen check that forces Black’s rook onto the e-file.',
        'Use the queen to draw the defending rook away.',
        'Follow the diagonal from a4 to the last rank. Your rook supports the landing square.',
        'Black’s king has no exit. Its rook must capture the queen on e8, right in front of your rook.',
        'Re8+ Qd7','e8g8/threat e1e8/control',{'Re8+':'That also leads to mate. For this version, send the queen first and keep the rook for the finish.'}),
      follow('Black’s only legal reply put the defending rook in the path of your second attacker.',
        'The defending rook moved. Deliver checkmate in one.',
        null,
        'Follow the e-file to the square where you gave up your queen.',
        'Your rook replaces the queen. The pawns seal the seventh rank, and the last defender is gone.',
        'Re7 Rd1','e8g8/threat')
    ]),
  lesson('anastasia','Anastasia’s mate',
    'A knight can fence in a king. Open the edge of the board for a rook while the knight covers the escape squares.',
    '5r1k/4N1pp/8/8/8/3Q4/8/1K2R3 w - - 0 1','Qxh7+ Kxh7 Rh1#',[
      step('Remove a pawn with check to pull the king onto the h-file’s seventh rank.',
        'Open the edge of the board with a checking capture.',
        'The knight covers g8 and g6. Look for a queen sacrifice on the diagonal from d3.',
        'The king must take the queen on h7. Your knight rules out g8 and g6, and Black’s own pawn blocks g7.',
        'Ng6+ Qd8','e7g8/control e7g6/control h7h8/threat'),
      follow('The king was forced to capture on h7, clearing the rest of the h-file.',
        'Use the newly opened edge of the board to finish the game.',
        null,
        'Slide the rook across the first row to check up the h-file.',
        'The rook checks along the open h-file. The knight and Black’s own pawn close every exit.',
        'Ng6 Rc1','h1h7/threat e7g6/control e7g8/control')
    ]),
  lesson('smothered-net','Smothered mate',
    'A knight can jump over a wall of pieces. Build that wall by making the opponent’s rook block the last escape.',
    '5rk1/5Npp/8/8/8/1Q6/6PP/6K1 w - - 0 1','Nh6+ Kh8 Qg8+ Rxg8 Nf7#',[
      step('Give check with two pieces at once. Keep the knight near the h-file.',
        'Try making both pieces give check at once.',
        'Any knight move uncovers the queen. Which jump also checks the king from the edge?',
        'Both queen and knight give check. Only a king move can answer both threats, and h8 is the only exit.',
        'Nd8+ Ne5+','b3g8/threat h6g8/threat',{
          'Nd8+':'The queen gives check, but the knight is not checking too. Black has more ways out.',
          'Ne5+':'The queen gives check, but the knight is not checking too. Black has more ways out.'}),
      follow('The double check drove the king into the corner.',
        'Offer the queen with check so the rook blocks the king in.',
        'Force the rook to block the king’s last exit.',
        'The knight guards g8. If the queen lands there, the king cannot take it.',
        'The knight protects g8. Black’s rook has to take the queen, filling the last empty square beside the king.',
        'Nf7+ Ng4','g8h8/threat h6g8/control',{
          'Ng4':'That brings the knight away from the square that keeps the king trapped in the corner.',
          'Nf7+':'The rook can take that knight. Try forcing the rook to block the king first.'}),
      follow('Black’s rook took your queen and trapped its own king.',
        'The king is surrounded. Deliver a check that cannot be blocked.',
        null,
        'Ignore the rook. A knight on f7 can reach the corner.',
        'The knight checks over the wall of black pieces. The rook that took your queen now traps its own king.',
        'Nxg8 Nf5','f7h8/threat')
    ]),
  lesson('legal-trap','Légal’s trap',
    'A pin to a queen can be broken legally. Calculate the checks that follow before offering something valuable.',
    'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6','Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',[
      step('Use the knight in front of your queen to capture a central pawn.',
        'Try taking a central pawn with the pinned knight.',
        'The bishop on g4 pins the f3 knight to a queen. Look at what the knight could attack from e5.',
        'The knight attacks f7 and g4. Black can decline the queen. In this example Black falls into the trap.',
        'Bxf7+ h3','e5f7/threat e5g4/threat',{
          'h3':'That attacks the bishop, but it can retreat and keep the pin. Calculate what happens if the knight moves.'}),
      follow('Black chose the queen over a safer defence, giving you time to attack.',
        'Black took the bait. Give a protected bishop check beside the king.',
        'Look for a bishop check protected by a knight.',
        'Your knight on e5 guards f7. Bring the other attacker onto that square.',
        'The knight guards the bishop on f7. The king cannot capture it and has to come out to e7.',
        'Nxf7 Bb5+','f7e8/threat e5f7/control',{
          'Nxf7':'Your knight attacks the queen, but the king is out of check. Black has time to defend.',
          'Bb5+':'Black can block with the c-pawn. Look for a closer check that the knight supports.'}),
      follow('Black’s king was forced out into the middle of the board.',
        'Use your other knight to give mate in the middle of the board.',
        null,
        'The knight on c3 can attack e7 from a central square.',
        'The second knight delivers mate. The queen sacrifice worked because Black chose the greedy reply.',
        'Nc6+ Nxg6+','d5e7/threat')
    ])
]
