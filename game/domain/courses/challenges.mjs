import {lesson,step,follow} from './lesson.mjs'

// One less guided exercise closes each multi-move chapter. The title and
// first question deliberately omit the name of the pattern being tested.
function test(course,principle,...params){
  return {...lesson(course+'-challenge','Course challenge',principle,...params),challenge:true}
}
export const challenges={
  openings:test('openings','You have Black against a familiar opening. Find a way to develop with a threat, then secure your king.',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O','Nf6 d3 O-O',[
      step('Which developing move puts immediate pressure on White’s centre?',
        'Try developing a piece while attacking a central pawn.',
        'Your last knight on the back row can threaten the e4 pawn.',
        'From f6 your knight attacks e4. The last piece between your king and the h8 rook is out of the way.',
        'd6 Nh6','f6e4/threat',{
          'Nh6':'That clears the castling path, but the knight on the edge cannot reach White’s central pawn.',
          d6:'This frees your other bishop, but it puts no new pressure on e4.'}),
      follow('The d3 pawn now guards the pawn you attacked on e4.',
        'White defended the pawn. Finish the plan for your king.',
        'Use the path you cleared for the king.',
        'Look between the king and the rook it started closest to.',
        'Both sides have castled. You used the same ideas as in the Italian Game, this time playing Black.',
        'd6 h6','e8g8 h8f8',{
          'd6':'This is a pawn move. Can you tuck the king away now that the path is clear?',
          'h6':'This is a pawn move. Can you tuck the king away now that the path is clear?'})
    ]),
  tactics:test('tactics','White has a rook against your knight. Find a forcing move that changes the balance.',
    '8/5pk1/6p1/8/3n4/8/6PP/R3K3 b - - 0 1','Nc2+ Kd2 Nxa1',[
      step('Black to play. How can you win material in two moves?',
        'Look for a move that creates two threats at once.',
        'The white king and rook are on the same rank. Try to attack both at once.',
        'Your knight forks the king and rook. Only the check needs an immediate answer.',
        'Nf3+ Nb5','c2e1/threat c2a1/threat',{
          'Nb5':'This knight jump attacks neither the king nor the rook. Look for a forcing move.',
          'Nf3+':'The king is in check but the rook is safe. The pawn on g2 can even take this knight.'}),
      follow('The check forced White to spend a turn moving the king.',
        'Finish the combination.',
        'Pick up the material you just attacked.',
        'White moved the king. What did the knight attack as well?',
        'You won the rook and kept your knight. Each side still has two pawns.',
        'Nb4 Nd4','c2a1',{
          'Nb4':'The knight leaves the fork behind and White has time to save the rook.',
          'Nd4':'The knight leaves the fork behind and White has time to save the rook.'})
    ]),
  defence:test('defence','Work out what your opponent wants before choosing a reply. A successful defence can turn into an attack.',
    '6k1/5ppp/3b4/8/7q/8/5PPP/3Q2K1 w - - 0 1','Qxd6 Qc4 Qd8#',[
      step('Stop the threat to your king and restore material equality.',
        'Defend your king and win back a piece in one move.',
        'What protects the queen if she takes h2? Look for a way to remove that defender.',
        'Your queen took the bishop and now guards h2. You can capture Black’s queen if she goes there.',
        'g3 h3','d1d6 d6h2/control',{
          'h3':'The immediate threat is gone, but Black still has an extra bishop. Can you take it safely?',
          g3:'You stopped the threat, but Black still has an extra bishop. Look for a way to win it.'}),
      follow('Black’s queen moved to c4, leaving the king with no piece on the back rank to shield it.',
        'Black slipped up. Can you end the game on this move?',
        null,
        'Scan the back rank for a check the queen on c4 cannot block.',
        'A back-rank mate. Black’s queen cannot reach e8 or f8 in time. The pawns block the king’s exit.',
        'Qb8+ Qe7','d8g8/threat')
    ]),
  strategy:test('strategy','The pawn structure looks almost symmetrical. Find a route into the white position before White does the same to you.',
    'r5k1/ppp1pppp/8/8/8/8/PPP1PPPP/5RK1 b - - 0 1','Rd8 h3 Rd2',[
      step('Which rook move gives you the clearest route forward?',
        'Seek a route with no pawns on either side.',
        'Look for a file with no pawns on it, from either side.',
        'You took the only open file. The white pawns on the second rank are now within reach.',
        'Re8 Rc8','d8d2/plan',{
          'Re8':'Your own pawn on e7 stands in the rook’s way.',
          'Rc8':'Your own pawn on c7 blocks the rook.'}),
      follow('White made an escape square on h2 and left your file open.',
        'Threaten two white pawns with the same rook move.',
        'Line up the rook with two white pawns.',
        'When playing Black, the second rank is the equivalent of White’s seventh.',
        'The rook attacks c2 and e2 from the side. White cannot hold both pawns with a single rook move.',
        'Rd1 Rd5','d2c2/threat d2e2/threat',{
          'Rd5':'The rook is halfway there, but it attacks neither pawn. Look farther down the file.',
          Rd1:'The white rook on f1 can capture your rook on d1.'})
    ]),
  mates:test('mates','Drive the king towards the edge. Keep your pieces safe while closing off the way back.',
    '7k/8/8/r7/1r6/3K4/8/8 b - - 0 1','Ra3+ Kd2 Rb2+ Kd1 Ra1#',[
      step('Check the king so it has to step towards the first rank.',
        'Keep the fourth rank covered while forcing the king back.',
        'One rook already covers the fourth rank. Keep it there and use its partner.',
        'The a3 rook checks while the b4 rook blocks retreat to the fourth rank. The ladder has begun.',
        'Rb3+ Rd5+','a3d3/threat b4e4/control',{
          'Rb3+':'The check leaves row four unguarded. White can step back to d4.',
          'Rd5+':'The king can go sideways to c3. The check needs to cover the whole third rank.'}),
      follow('White’s king has given up the third rank.',
        'Keep the king moving towards the edge.',
        'Force the king towards the edge with the other rook.',
        'Let the checking rook hold the third rank. Use the other rook.',
        'Now the second rank is under attack and the third is sealed. Only the first remains.',
        'Ra2+ Rd4+','b2d2/threat a3e3/control',{
          'Ra2+':'The king can retreat to d3 because neither rook guards that row now.',
          'Rd4+':'This check leaves White free to move sideways. Keep the third rank closed off.'}),
      follow('White has run out of ranks to retreat to.',
        'Finish the game.',
        null,
        'Check along the first rank without leaving the second unguarded.',
        'Ladder mate. Your rooks took turns until the king ran out of space.',
        'Rb1+ Rc2','a1d1/threat b2e2/control')
    ]),
  endgames:test('endgames','Black can force mate in two. Play carefully enough to keep the game alive until then.',
    '8/8/1q6/8/3k4/8/8/K7 b - - 0 1','Kc3 Ka2 Qb2#',[
      step('Find a quiet first move that leaves White just one reply and sets up mate.',
        'Leave White exactly one escape while preparing mate.',
        'Bring your king into range of b2. Keep the queen on the b-file.',
        'The black king now protects b2. The queen seals the b-file, leaving a2 as the only escape.',
        'Qb3 Qb2+','c3b2/control b6b1/control',{Qb3:'The queen on b3 covers a2 as well as b1 and b2. That is stalemate.'}),
      follow('White’s king was forced to a2 and your king now covers the key square.',
        'Can you now deliver mate?',
        null,
        'Give check beside the king on the square your own king just protected.',
        'The queen checks from b2 and the king guards her. You left White one move, then took every escape away.',
        'Qb3+ Qb1+','c3b2/control b2a2/threat')
    ])
}
