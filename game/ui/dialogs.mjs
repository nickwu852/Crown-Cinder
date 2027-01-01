import {icon,esc,btn,portrait,tool,figure,thanks,signed,cap,mark,pressed} from './kit.mjs'
import {soundtrack} from './sound.mjs'
import {ranks,realms,playerScore,heroIndex} from '../domain/kingdoms.mjs'
import {resultWord} from './hall.mjs'
import {promoChoices} from './board.mjs'

function settings({db,scenery}){
  const [,track,bpm]=soundtrack[scenery]
  const toggle=(id,name,copy,ico)=>btn('setting',`${icon(ico,21)}<span><b>${name}</b><small>${copy}</small></span><i></i>`,'setting',id,pressed(db.settings[id]))
  return `<div class="settings">
    <label for="name">Your name</label>
    <form id="name-form"><input id="name" type="text" maxlength="22" value="${esc(db.name)}" autocomplete="off" required>
    <button class="plain" type="submit">Save</button></form>
    ${toggle('music','Background music',track+' · '+bpm+' BPM','Music2')}
    <label class="volume-control" for="volume">Music volume
      <input id="volume" type="range" min="0" max="100" value="${db.settings.volume}" ${db.settings.music?'':'disabled'}>
      <output for="volume">${db.settings.volume}%</output>
    </label>
    ${toggle('sound','Sound effects','Moves, captures, check and game results.','Volume2')}
    ${toggle('motion','Animation','Scenery, characters and piece movement.','Waves')}
    ${toggle('cinematics','Play endings automatically','Show the full scene after a match when animation is on.','Play')}
    ${toggle('autoExplain','Play Merlin’s captions automatically','Switch off to advance each caption yourself.','MessageCircle')}
    ${toggle('targets','Show legal moves','Mark destinations for the selected piece.','Target')}
    ${toggle('coords','Board coordinates','Label the ranks and files.','TableProperties')}
    ${toggle('autoFreeze','Automatic streak freeze',db.freezes+' available. Spend one to protect a missed day.','Snowflake')}
    <div class="setting-actions">
      ${btn('fullscreen',icon('Maximize',16)+' Full screen · F11','plain')}
      ${btn('controls',icon('Keyboard',16)+' Controls','plain')}
      ${btn('backup',icon('Download',16)+' Export backup','plain')}
      ${btn('open',icon('FolderOpen',16)+' Save folder','plain','profile')}
      ${btn('fishtest',icon('Fish',16)+' Support Stockfish','plain')}
      ${btn('credits',icon('HeartHandshake',16)+' Credits','plain')}
      ${btn('quit',icon('Power',16)+' Quit game','plain')}
    </div>
    <small>v${GAME_VERSION} · Saves, reviews and chat stay on this device.</small>
  </div>`
}
function credits(){
  return `<div class="copy"><div class="thanks-title">${icon('Fish',30)}Stockfish 19</div>
    <p>${thanks}</p>
    <p>We also thank Yu Nasu, Motohiro Isozaki and Hisayori Noda for their work on NNUE, and the Leela Chess Zero community for training data.</p>
    <p>Stockfish runs separately on your computer. Its original source, contributor lists and GNU GPL version 3 license are included with this game.</p>
    <div class="row wrap">
      ${[['folder','Engine folder'],['source','Source'],['license','GPLv3'],['credits','CPU contributors']].map(([id,name])=>btn('open',name+' '+icon('FolderOpen',15),'plain',id)).join('')}
    </div>
    <div class="split callout"><span><b>Stockfish project</b><small>Opens in your web browser</small></span>
      ${btn('open',icon('ExternalLink',16)+' Visit','outline','stockfish')}</div>
    ${btn('fishtest',icon('Fish',16)+' About volunteering with Fishtest','link-btn')}
    <p>Original music and match cues made with OpenAI Sound. The game plays all audio locally.</p>
    <p>Built with chess.js, Electron, Lucide, Cinzel, Lora and DM Sans. Crown &amp; Cinder is an independent project.</p>
    ${btn('open','Third-party notices '+icon('FolderOpen',15),'link-btn','notices')}
  </div>`
}
function sheet(s){
  const {db,sheetIndex:i}=s,r=ranks[i]
  if(!r||db.peak<r.min)return ''
  const source=String(i+6).padStart(2,'0')+'-'+r.name.replaceAll(' ','-')
  const active=heroIndex(db)===i
  const next=ranks[i+1]
  return `<div class="dialog-head">
      <div><h2 id="dialog-title">${r.name}</h2><small>${r.title}</small></div>
      <div class="row">
        ${tool('browse','ChevronLeft','Previous unlocked knight',-1,i===0)}
        ${tool('browse','ChevronRight','Next unlocked knight',1,!next||db.peak<next.min)}
        ${tool('close','X','Close character sheet')}
      </div>
    </div>
    <div class="sheet-frame">
      ${btn('zoom',`<img src="art/sheets/${source}.png" alt="${r.name} character sheet showing armour, equipment and expressions" draggable="false">`,'zoom-sheet','','aria-label="Enlarge character sheet"')}
    </div>
    <div class="sheet-footer">
      ${btn('zoom',icon('ZoomIn',17)+' Enlarge','plain zoom-label')}
      ${btn('wear',active?icon('Check')+' Equipped':icon('Shield')+' Equip for next game','gold',i,active?'disabled':'')}
    </div>`
}
function result(s){
  const {g,db}=s
  const evolved=g.afterRank>g.beforeRank
  return `<div class="end-card">
    ${mark(g.result.reason+' · '+cap(g.mode))}
    <h1 id="dialog-title" class="${resultWord(g)}">${resultWord(g)}</h1>
    ${evolved?`<div class="evolved">${figure(g.afterRank)}<b>You reached ${ranks[g.afterRank].name}!</b></div>`:
      `<div class="end-players">${portrait(g.hero,'big')}<span>${playerScore(g)===.5?'½ – ½':playerScore(g)===1?'1 – 0':'0 – 1'}</span>${portrait(7+g.world,'big')}</div>`}
    <p>${g.mode==='rated'?`Personal Elo · ${g.ratedBefore} → <b>${g.ratedAfter} (${signed(g.delta)})</b>`:'Practice · Your rating stays at '+db.rating}</p>
    ${g.earned?.length?'<div class="prizes">'+g.earned.map(b=>'<span>'+icon(b.icon,16)+b.name+'</span>').join('')+'</div>':''}
    ${btn('review',portrait(11)+'Review with Merlin','gold',g.id,'autofocus')}
    <div class="row">${btn('lobby','Play hall','plain')}${btn('rematch',icon('Repeat',15)+' Rematch','plain')}</div>
    ${db.settings.motion?btn('encore',icon('RotateCcw',15)+' Replay ending','link-btn encore'):''}
    ${s.invite?`<div class="invite"><p>Want to help test future versions of Stockfish with spare CPU time?</p>
      <div class="row">${btn('decline','No thanks','link-btn')}${btn('fishtest',icon('Fish',16)+' How it works','link-btn')}</div></div>`:''}
  </div>`
}
const help={
  fishtest:['Support Stockfish',`<p><b>Volunteering is optional.</b> Fishtest runs separate computer games to compare proposed changes to Stockfish. It doesn’t train on your matches or Merlin chats.</p>
    <h3>Before you opt in</h3>
    <ul><li>The Windows worker GUI is an independent, unsigned beta linked by Stockfish. It requires a Fishtest account and an internet connection. Setting up MSYS2 may require administrator permission.</li>
    <li>The worker downloads, compiles and runs test code and sends test results to Fishtest. Use only a PC you have permission to use.</li>
    <li>Testing uses CPU time, memory, bandwidth and electricity. It can make your PC warmer and affect performance.</li></ul>
    <p>If you decide to contribute, follow Stockfish’s guide. Start with one CPU core. Set limits and start or stop testing in the separate worker. Closing this game won’t stop it.</p>
    <p>Opening the guide only opens your browser. Crown &amp; Cinder never installs or runs the worker.</p>
    <div class="row confirm">${btn('close','No thanks','plain','','autofocus')}${btn('guide','Open official guide '+icon('ExternalLink',16),'outline')}</div>`],
  ratings:['Personal Elo',`<p>Your estimate starts at 700. Each rated game compares your result with the expected result for that opponent. An upset earns more points than beating a lower-rated rival. A draw can gain or lose points.</p>
    <p>The first ten games are provisional. Rating changes get smaller as you play more games. Practice games, lessons and post-game review have no effect.</p>
    <p>The four opponent estimates are starting assumptions. Use this number to follow your progress here. It has no official standing on FIDE, Chess.com or Lichess.</p>
    <p>Your peak rating unlocks new armour. Finishing a match or solving a challenge keeps your streak alive. Resigning before eight half-moves still counts for rating but gives no active day.</p>`],
  levels:['Choose your challenge',realms.map(r=>`<div class="level-info">${portrait(7+r.id)}<div><b>${r.rival} · ${r.level} · ~${r.rating}</b><p>${r.description}</p></div></div>`).join('')+`<p>These are approximate local rating targets. All opponents use the full Stockfish 19 engine. Pip and Ser Aldric sometimes make deliberate errors.</p>${btn('ratings','How personal Elo works '+icon('ArrowRight',15),'link-btn')}`],
  'guided-progress':['Three steady moves',`<p>Can you make three decisions in a row on your own? The diamonds fill when I check a move you played and find no significant drop in your chances.</p>
    <p>Opening a hint or revisiting the reminder makes that turn assisted. You’re welcome to use either. Your next independent move can begin a new run. A forced move leaves your run as it was, and a takeback rewinds your progress.</p>
    <p>Once you reach three, keep playing to the end. You can open <b>Games</b> and retry this position another day. This is a practice goal based on a short search. It never affects your Elo or streak.</p>`],
  'guided-help':['Play with Merlin',`<p>Follow the short captions under the board. Red arrows show threats, violet shows control and green points out a move or defence. Pause to read, select a dot to revisit a caption, or replay the idea. The board waits for you before the next move.</p>
    <p>Choose <b>Details</b> for the full explanation, quiz and replay controls. <b>Focus</b> returns to the captions. Press <b>D</b> to switch. For manual captions, turn off automatic playback in Settings.</p>
    <p>Pick either move to start its example. If <b>Face the same reply</b> appears, play against the earlier threat on the improved board.</p>
    <p><b>Play from here</b> lets you take over. I play the other side. I use the reply from the example, or show a strong response to a mistake. Otherwise I play at your original difficulty. Choose <b>Try it myself</b> to begin before the move.</p>
    <p>Choose <b>Compare moves</b> at any turn to see how your last decision worked out. Use <b>Hint</b> for up to three ideas. Select one to preview, then play it or move any piece legally.</p>
    <p>Piece points count only changes from the start of this line. A pawn is worth 1, a knight or bishop 3, a rook 5 and a queen 9. Checkmate wins regardless of points.</p>
    <p>Use <b>← →</b> to replay and <b>Ctrl + Z</b> to take back your turn. One guided line is saved per starting move. Find it under <b>Games</b>. Results, ratings and streaks stay separate. Stockfish’s examples can miss better replies.</p>`],
  'coach-help':['In the Moonlit Library',`<p>Choose a reply or press its number to speak with Merlin. The questions change with the game and the position on the board. Longer replies have page controls. You can also use Page Up and Page Down.</p>
    <ul><li>Choose <b>Play with Merlin</b> to compare moves and play an unrated continuation to the end. You can also select a move under <b>Lessons</b> and choose <b>Play on</b>.</li>
    <li>Use <b>Play move</b> to play the arrow on the board or <b>Show arrow</b> to see it again. Step through a line with the replay controls.</li>
    <li>Open <b>Moves</b> and choose a turn, or make a different move yourself. <b>Play this position with Merlin</b> continues from the board you created.</li>
    <li>Open <b>Lessons</b> to practise positions from this game. Hint starts off.</li>
    <li>Your <b>Journal</b> keeps Merlin’s earlier answers. Open any entry to return to that lesson.</li></ul>
    <p>Merlin uses local chess rules and short Stockfish searches. His analysis can miss tactics.</p>`],
  controls:['How to play',`<p>Click a piece and its destination, or drag and release. Move your king two squares to castle. When a pawn reaches the last rank, choose the piece you want.</p>
    <p>Use Tab to reach the board, the arrow keys to move focus and Enter or Space to select squares. Escape clears the selection.</p>
    <ul><li><b>F</b> flips the board.</li>
    <li><b>Escape</b> skips an ending. Choose <b>Watch endings</b> in the play hall to see both takes without playing a match.</li><li>In guided play, <b>D</b> toggles Details. With no button selected, <b>Space</b> pauses, resumes or replays the explanation. In manual mode it advances one caption.</li><li><b>Ctrl + Z</b> undoes your last turn in practice.</li><li><b>F11</b> switches full screen on and off.</li><li>In review, <b>← →</b> step through moves when the board is unfocused. <b>Home</b> and <b>End</b> jump to either end.</li></ul>
    <p>The game saves after every move. Use <b>Leave &amp; save</b> to continue later. Finish your current game before starting another.</p>`]
}
export function dialog(s,id){
  if(id==='end')return result(s)
  if(id==='sheet')return sheet(s)
  let [title,body]=help[id]||[]
  if(id==='settings'){title='Settings';body=settings(s)}
  if(id==='credits'){title='Credits & licenses';body=credits()}
  if(id==='promote'){
    title='Promote your pawn'
    body='<div class="promotion">'+promoChoices(s.promotions)+'</div>'
  }
  if(id==='resign'){
    const g=s.db.active
    title='Resign this game?'
    body=`<p>${realms[g.world].rival} will win. ${g.mode==='rated'?'This will affect your personal Elo.':'Your rating stays the same.'} You can review the moves with Merlin afterwards.</p>
    <div class="row confirm">${btn('close','Keep playing','plain','','autofocus')}${btn('confirm-resign',icon('Flag',16)+' Resign','danger')}</div>`
  }
  return `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${tool('close','X','Close')}</div>
    <div class="dialog-body ${help[id]?'copy':''}">${body}</div>`
}
