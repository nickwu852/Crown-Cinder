import {lesson,step,follow} from './lesson.mjs'

export const strategy=[
  lesson('open-file','A rook on the seventh',
    'An open file is a column with no pawns. A rook can use it to reach the row where enemy pawns often still stand.',
    '5rk1/pp3ppp/8/8/8/7P/PP3PP1/R5K1 w - - 0 1','Rd1 h6 Rd7',[
      step('Use the rook to occupy the open file lined up with the d7 entry square.',
        'Take the open file that leads to d7.',
        'Look up from d1. Is there anything in the rook’s way?',
        'The path from d1 to d7 is clear. You now have a route into Black’s position.',
        'Rb1 Rc1','d1d7/plan',{Rb1:'Your own pawn on b2 blocks this file.',Rc1:'The c-file is open as well. Practise the entry from the d-file in this example.'}),
      follow('Black made an escape square for the king but left the d-file open.',
        'Enter on the seventh rank to threaten a pawn on each side.',
        'Reach both pawns from the seventh rank.',
        'Count seven rows from White’s side. Look sideways from d7.',
        'Your rook attacks b7 and f7. Black can defend f7, but now has to think about b7 too.',
        'Rd8 Rd5','d7b7/threat d7f7/threat',{
          'Rd5':'You have the file, but your rook is still two rows short of the two pawns.',
          Rd8:'Black’s rook can capture yours on d8. Look one row closer.'})
    ]),
  lesson('outpost','A knight outpost',
    'An outpost is a square where a piece can stay because enemy pawns cannot chase it away. Find one guarded by your pawns.',
    '5nk1/pp3ppp/3p4/4p3/2P1P3/8/PP3PPP/5NK1 w - - 0 1','Ne3 g6 Nd5',[
      step('Start a two-jump journey from the back row to d5.',
        'Set up a knight jump to d5 on your next turn.',
        'Work backwards. Which square is one knight jump from both f1 and d5?',
        'The knight on e3 is a jump away from d5. Two white pawns already guard that square.',
        'Ng3 Nd2','f1e3 e3d5/plan',{
          'Ng3':'This develops the knight but leaves it more than one jump away from the outpost on d5.',
          'Nd2':'This develops the knight but leaves it more than one jump away from the outpost on d5.'}),
      follow('Black’s g6 pawn controls f5 and h5, leaving the centre unchanged.',
        'Find the central outpost protected by both of your advanced pawns.',
        'Look for an outpost defended by both pawns.',
        'The enemy e-pawn has passed the point where it could challenge d5. There is no black c-pawn.',
        'Your pawns on c4 and e4 protect the knight on d5. Black cannot chase it with a pawn.',
        'Nf5 Ng4','c4d5/control e4d5/control',{
          'Ng4':'The knight on g4 has no friendly pawn protecting it. Look for a square guarded by two pawns.',
          Nf5:'The pawn that just moved to g6 can take your knight on f5.'})
    ]),
  lesson('pawn-chain','Undermine a pawn chain',
    'A pawn chain is a diagonal string of pawns that protect one another. Attack its support to weaken the pawns in front.',
    'e4 e6 d4 d5 e5','c5 c3 Nc6 Nf3 Qb6',[
      step('Use a flank pawn to challenge the pawn supporting White’s e5 pawn.',
        'Challenge the pawn holding up the chain.',
        'White’s d4 pawn holds up the chain. Look for a two-square pawn push that attacks it.',
        'Your c5 pawn attacks d4. Trading there could weaken White’s grip on e5.',
        'c6 f6','d4e5/control c5d4/threat',{
          'c6':'This supports your centre. To break up the chain, make contact with White’s pawn.',
          f6:'That challenges the front pawn. This plan targets the one supporting it.'}),
      follow('The new pawn on c3 supports d4, lengthening White’s chain.',
        'White reinforced d4. Develop a knight that also attacks it.',
        'Bring out a knight that puts more pressure on d4.',
        'The b8 knight can join the c5 pawn.',
        'Both your knight and your pawn attack d4. White must weigh the pressure before advancing.',
        'Nd7 a6','c6d4/threat c5d4/threat',{
          'Nd7':'The knight on d7 blocks your bishop without adding pressure to d4.',
          'a6':'This controls b5, away from the pawn chain. Your target is still defended on d4.'}),
      follow('White’s knight on f3 has added another defender to d4.',
        'Use your queen to target b2 and line up behind the pawn on c5.',
        'Line up the queen behind the c-pawn and target b2.',
        'Look along the diagonal that begins on d8 and passes through c7.',
        'The queen eyes b2. If the c5 pawn trades on d4, that same diagonal opens for the queen.',
        'Qd7 Bd7','b6b2/threat b6c5/control',{
          'Qd7':'The queen blocks the bishop and does not attack b2. Check the diagonal behind your c-pawn.',
          'Bd7':'You developed a bishop but there is still no pressure on b2.'})
    ]),
  lesson('long-diagonal','The long diagonal',
    'A bishop developed behind a side pawn is a fianchetto. Its long diagonal can put pressure on the centre from a distance.',
    'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3','Bg7 Nf3 c5 Be2 Nc6',[
      step('Put a bishop on the longest dark-square diagonal to attack d4.',
        'Use the diagonal opened by the g-pawn.',
        'There is an empty square where Black’s g-pawn began.',
        'The bishop on g7 bears down on d4. It can influence the centre without standing in it.',
        'Bd7 e6','g7d4/threat',{
          'Bd7':'This moves the light-squared bishop. The long diagonal through d4 is made of dark squares.',
          'e6':'The pawn can support d5, but you have yet to use the diagonal opened by your g-pawn.'}),
      follow('White’s knight on f3 helps protect the pawn your bishop attacks.',
        'Challenge d4 again, this time with a pawn from the side.',
        'Use a pawn to put more pressure on d4.',
        'Use the pawn on the c-file. Decide whether one step or two will attack d4.',
        'Now the bishop and c5 pawn both pressure d4. White must keep enough defenders nearby.',
        'c6 O-O','g7d4/threat c5d4/threat',{
          'c6':'This pawn would guard d5. Look one row farther for an attack on d4.',
          'O-O':'Castling is a sensible option. Try making contact with the white centre using a pawn.'}),
      follow('White is preparing to castle while the struggle for d4 continues.',
        'Bring out the remaining knight to add a third attacker.',
        'Develop the last knight to attack the same pawn.',
        'The b8 knight has one developing move that attacks d4.',
        'Three pieces now attack d4. Count defenders too before choosing to trade.',
        'Nd7 O-O','c6d4/threat g7d4/threat c5d4/threat',{
          'Nd7':'The knight cannot reach d4 from d7. Try a different route for this knight.',
          'O-O':'The king gets safer, but d4 is still attacked only twice.'})
    ]),
  lesson('majority','Turn two pawns into one',
    'A passed pawn has no opposing pawns ahead of it on its file or either neighbouring file. A local pawn majority can make one.',
    '6k1/5ppp/1p6/8/2P5/2K5/1P3PPP/8 w - - 0 1','b4 Kf8 c5 bxc5 bxc5',[
      step('Bring the lagging pawn level with its neighbour on the queenside.',
        'Bring the queenside pawns level with each other.',
        'Use the b-pawn’s first move to catch up with the pawn on c4. Your king on c3 supports both.',
        'The b4 pawn now protects c5. Your other pawn can step there and offer a trade.',
        'c5 b3','b4c5/control',{
          'b3':'That pawn guards its neighbour on c4. Bring them level to prepare the next advance.',
          c5:'Black can take on c5. Your other pawn is still too far away to take back.'}),
      follow('Black’s king has come one step closer to your two pawns.',
        'Offer the pawn trade your last move prepared.',
        'Advance where your other pawn can take back.',
        'Advance the c-pawn onto the square guarded by the b-pawn.',
        'Black can take your c5 pawn. You are ready to retake and eliminate the last black pawn on this wing.',
        'b5 f3','b4c5/control b6c5/threat',{
          'b5':'The b-pawns now block each other. Your b-pawn can no longer support c5.',
          'f3':'The trade is on the other side of the board. Which pawn can step onto a defended square?'}),
      follow('Black traded into c5 and briefly stopped your advance.',
        'Recapture to create a passed pawn.',
        'Recapture to leave one of your pawns a clear path.',
        'Follow the b-pawn’s diagonal to c5.',
        'The pawn on c5 is passed. Your king is close enough to help it advance before Black’s king can catch up.',
        'b5 f3','b4c5',{
          'b5':'That creates a race between two passed pawns. Try removing the black runner entirely.',
          'f3':'The black pawn on c5 can run too. Take it before it slips away.'})
    ])
]
