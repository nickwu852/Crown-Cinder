import {btn,tool,icon,esc,label,mark,portrait,figure,actor,progress,titleArt,pressed,cap,signed,formatDay,formatTime,colorDot,range} from './kit.mjs'
import {realms,ranks,rankFor,heroIndex,badges,dayKey,won,playerScore} from '../domain/kingdoms.mjs'
import {lessonSaves,progressInLine} from '../domain/guided.mjs'
import {side} from '../domain/chess.mjs'
import {puzzles,recurring,practiceQueue} from '../domain/study.mjs'

export const castPair=(hero,world)=>`<div class="cast">${actor(hero)}${actor(world+7,true)}</div>`
function playerTools(db) {
  return `<div class="player-tools">
    ${btn('journey',icon('Flame',19)+' '+db.streak,'streak stat','calendar',label(`${db.streak} day streak. View calendar`))}
    ${btn('journey',icon('Crown',19)+' '+db.rating,'rating stat','overview',label('Estimated local Elo. Open your journey'))}
    <span class="divider"></span>
    ${tool('settings','Settings','Settings') }
  </div>`
}
export function header(s) {
  const {db,screen}=s
  const items=[['lobby','Swords','Play'],['lessons','BookOpen','Lessons'],['journey','Crown','Journey'],['games','History','Games']]
  const special=['match','review','drill','mentor'].includes(screen)
  const info=screen==='match'?[cap(s.g.mode)+' game',realms[s.g.world].name,'Leave & save']:
    screen==='mentor'?['Guided game','Moonlit Library',s.mentor.origin.screen==='games'?'All games':s.mentor.origin.screen==='drill'?'Back to challenge':'Back to review']:
    screen==='review'?['Game review','Moonlit Library',s.back==='games'?'All games':'Play hall']:
    screen==='drill'?['Challenge','Merlin’s lessons',s.returnToReview?'Back to review':'All lessons']:null
  return `<header class="topbar ${special?'inside':''}">
    ${special?btn('back',icon('ArrowLeft')+info[2],'back'):
      btn('lobby','<img src="icon.png" alt=""><span>Crown <em>&amp;</em> Cinder</span>','brand')}
    ${special?`<div class="heading"><span>${info[0]}</span><b>◆</b>${info[1]}</div>`:
      `<nav aria-label="Main menu">${items.map(([page,ico,title])=>btn(page,icon(ico,17)+title,screen===page?'here':'','',screen===page?'aria-current="page"':'')).join('')}</nav>`}
    ${special?`<div class="player-tools">${screen==='review'?btn('pgn',icon('Download',16)+' PGN','quiet','',label('Export this game')):''}
      ${tool('fullscreen','Maximize','Full screen (F11)')}${tool('settings','Settings','Settings')}</div>`:playerTools(db)}
  </header>`
}
export function welcome({db}){
  const audible=db.settings.music&&db.settings.volume>0
  return `<main class="welcome">
    <div class="welcome-content">
      <div class="welcome-title">${titleArt}</div>
      <div class="welcome-actions">
        ${btn('lobby',icon('Swords',24)+'Enter the realms','gold hero-cta','','autofocus')}
        <div class="welcome-links">
          ${btn('settings',icon('Settings',17)+'Settings','link-btn')}
          <i></i>${btn('credits',icon('BookOpen',17)+'Credits','link-btn')}
        </div>
      </div>
    </div>
    <div class="title-foot">
      <small class="version">v${GAME_VERSION}</small>
      ${btn('music',icon(audible?'Music2':'VolumeX',16)+'Music '+(audible?'on':'off'),'link-btn','',pressed(audible))}
    </div>
    ${btn('quit',icon('Power',17)+'Quit','quit')}
  </main>`
}
export function lobby({db}){
  const active=db.active, {side:color,mode,world}=db.settings
  const player=active?.hero??heroIndex(db), rival=realms[world]
  const modes=`<div class="segment" role="group" aria-label="Game mode">
    ${[['rated','Trophy','Rated'],['practice','BookOpen','Practice']].map(([id,ico,name])=>
      btn('mode',icon(ico,17)+name,'',id,pressed(mode===id))).join('')}
  </div>`
  const colors=`<div class="segment" role="group" aria-label="Play as">
    ${[['w','White'],['random','Random'],['b','Black']].map(([id,name])=>
      btn('color',(id==='random'?icon('Shuffle',16):colorDot(id))+name,'',id,pressed(color===id))).join('')}
  </div>`
  const plaque=(title,desc,cls)=>`<div class="plaque ${cls}"><strong>${title}</strong><span>${desc}</span></div>`
  return `<main class="lobby">
    <div class="realm-name">${mark(icon(rival.icon,18)+' Realm '+['I','II','III','IV'][world])}
      <h1>${rival.name}</h1>
    </div>
    <div class="cast">
      ${actor(player)}${actor(7+world,true)}
      ${plaque(esc(db.name),ranks[player].name,'player')}
      ${plaque(rival.rival,rival.title,'enemy')}
    </div>
    <div class="dock ${active?'resume':''}">
      ${active?`<section class="resume-box">
        <div>${portrait(active.hero)}${portrait(7+world)}</div>
        <div><h2>Your match with ${rival.rival}</h2><p>${cap(active.mode)} · You play ${side(active.color)} · Move ${1+Math.floor(active.moves.length/2)}</p></div>
        ${btn('resign',active.moves.length?'Resign':'Cancel','plain')}
        ${btn('resume',icon('Play',20)+' Resume game','gold')}
      </section>`:`
      <div class="choose-line"><h2>Choose your opponent</h2><span></span>${btn('levels',icon('CircleHelp',15)+' About levels','link-btn')}</div>
      <div class="rivals" role="group" aria-label="Choose your opponent">
        ${realms.map(r=>btn('world',`${portrait(7+r.id)}<span class="info"><b>${r.rival}</b><span>${r.level}</span></span>${icon(r.icon,20)}`,'rival',r.id,`${pressed(world===r.id)} style="--glow:${r.accent};--ink:${r.dark}" title="${esc(r.description)}"`)).join('')}
      </div>
      <div class="play-options">
        <div class="setup">${modes}${colors}</div>
        ${btn('play',icon('Swords',21)+' Play '+(mode==='rated'?'rated':'now'),'gold play-button')}
      </div>
      <div class="mode-note">${icon(mode==='practice'?'BookOpen':'Lock',14)}
        ${mode==='practice'?'Takebacks and Merlin are available. Your rating stays the same.':'Your local Elo is at stake. Coaching unlocks after the game.'}
      </div>`}
    </div>
  </main>`
}
export const resultWord=g=>playerScore(g)===.5?'Draw':won(g)?'Victory':'Defeat'
const stat=(n,title,ico)=>`<div class="ledger-stat">${icon(ico,22)}<b>${n}</b><small>${title}</small></div>`
function eloChart(db){
  const games=db.games.filter(g=>g.mode==='rated').slice(0,30).reverse()
  if(!games.length)return `<div class="empty-chart">${icon('ChartNoAxesCombined',30)}<span>Play a rated game to begin your chart.</span></div>`
  const vals=[games[0].ratedBefore,...games.map(g=>g.ratedAfter)]
  const hi=Math.max(...vals)+12,lo=Math.min(...vals)-12
  const x=i=>8+390*i/(vals.length-1), y=v=>91-84*(v-lo)/(hi-lo)
  const path=vals.map((v,i)=>(i?'L':'M')+x(i)+','+y(v)).join(' ')
  return `<svg viewBox="0 0 410 100" class="chart" role="img" aria-label="Last ${games.length} rated games. From ${vals[0]} to ${vals.at(-1)}">
    <defs><linearGradient id="chartfill" x1="0" y1="0" x2="0" y2="100%" gradientUnits="userSpaceOnUse"><stop stop-color="#efbb67" stop-opacity=".32"/><stop offset="1" stop-color="#efbb67" stop-opacity="0"/></linearGradient></defs>
    <path d="${path} V 99 H 8Z" fill="url(#chartfill)"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5"/>
    ${vals.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="currentColor"><title>${v}${i?' · '+formatDay(games[i-1].finished):''}</title></circle>`).join('')}
  </svg><div class="split"><small>${vals[0]}</small><small>Last ${games.length} rated ${games.length===1?'game':'games'}</small><small>${vals.at(-1)}</small></div>`
}
function calendar(db,date){
  const month=date.getMonth(),year=date.getFullYear(), first=new Date(year,month,1)
  const offset=(first.getDay()+6)%7
  const count=new Date(year,month+1,0).getDate(), today=dayKey()
  const key=dayKey(first).slice(0,7)
  return `<section class="panel calendar">
    <div class="split"><h3>${icon('CalendarDays')}${first.toLocaleDateString('en',{month:'long',year:'numeric'})}</h3>
      <div class="row">${tool('month','ChevronLeft','Previous month',-1)}
        ${btn('month','Today','link-btn',0)}${tool('month','ChevronRight','Next month',1,key>=today.slice(0,7))}</div>
    </div>
    <div class="calendar-grid">
      ${['M','T','W','T','F','S','S'].map(d=>'<small>'+d+'</small>').join('')}
      ${'<i></i>'.repeat(offset)}
      ${range(count).map(i=>{
        const day=key+'-'+String(i+1).padStart(2,'0'), log=db.days[day]
        const desc=log?.freeze?'Streak protected by a freeze':log?`Games played · ${log.games||0}   Lessons solved · ${log.lessons||0}`:day>today?'Future day':'No activity'
        return `<span class="${log?.freeze?'frozen':log?'active':day>today?'future':''} ${day===today?'today':''}" ${label(day+' · '+desc)}>${i+1}${log?.freeze?icon('Snowflake',13):''}</span>`
      }).join('')}
    </div>
    <div class="row calendar-key"><span>Active day</span><span>Freeze</span><span>Today</span></div>
    <div class="freeze-note">${icon('Snowflake',24)}<div><b>${db.freezes} / 2 streak freezes</b><p>${db.settings.autoFreeze?'A freeze protects a missed day automatically.':'Automatic freezes are off.'} Earn one every seven active days. ${7-db.earnedDays%7} to go.</p></div></div>
  </section>`
}
function rankList(db){
  const current=heroIndex(db)
  return `<section class="panel collection"><div class="split"><h3>${icon('Crown')} Knight evolutions</h3>
    ${btn('wear','Use highest rank','quiet','auto',pressed(db.settings.appearance===null))}
  </div><p>Reach a rating once to keep the armour. Open an unlocked character sheet to equip it.</p>
  <div class="armour">
    ${ranks.map((r,i)=>{
      const locked=db.peak<r.min
      const caption=locked?icon('Lock',13)+' '+r.min:current===i?icon('Check',13)+' Equipped':icon('BookOpen',13)+' View sheet'
      return btn('sheet',`${figure(i)}<b>${locked?'Unknown':r.name}</b><small>${caption}</small>`,
        current===i?'equipped':'',i,locked?'disabled '+label('Locked until '+r.min+' Elo'):
          'aria-haspopup="dialog" '+label(r.name+' · View character sheet'+(current===i?' · Equipped':'')))
    }).join('')}
  </div></section>`
}
function honors(db){
  return `<section class="panel collection"><div class="split"><h3>${icon('Medal')} Badges</h3><small>${Object.keys(db.awards).length} / ${badges.length} earned</small></div>
    <div class="badges">${badges.map(([id,name,desc,ico])=>{
      const secret=!db.awards[id]&&['ash','elite'].includes(id)
      return `<div class="badge ${db.awards[id]?'earned':''}" title="${db.awards[id]||'Locked'}">
        <span>${icon(ico,24)}</span><div><b>${name}</b><p>${secret?'Secret achievement':desc}</p></div>
        ${db.awards[id]?icon('Check',15):secret?icon('LockKeyhole',15):''}
      </div>`
    }).join('')}</div></section>`
}
export function journey({db,month}){
  const current=rankFor(db.peak), next=ranks[current+1], wins=db.games.filter(won).length
  const draws=db.games.filter(g=>!g.result.winner).length
  return `<main class="scroll-page"><div class="folio">
    <div class="page-title"><div><h1>Your journey</h1><p>Finish a game or solve a challenge to keep your streak going.</p></div>
    ${btn('ratings',icon('Info',16)+' How Elo works','plain')}</div>
    <div class="journey-grid">
      <div class="profile-stack">
        <section class="panel rank-panel">
          <div class="row">${portrait(heroIndex(db),'big')}<div><small>${esc(db.name)} · Highest rank</small><h2>${ranks[current].name}</h2></div></div>
          <div class="rating-line"><strong>${db.rating}</strong><span>Personal Elo ${db.rated<10?'· Provisional '+db.rated+'/10':''}</span></div>
          ${progress(next?(db.peak-ranks[current].min)/(next.min-ranks[current].min):1)}
          <div class="split"><small>Peak ${db.peak}</small><small>${next?'Next evolution · '+next.min:'All evolutions unlocked'}</small></div>
          ${eloChart(db)}
        </section>
        <section class="panel stats">${stat(db.streak,'Day streak','Flame')}${stat(db.longest,'Best streak','Trophy')}${stat(db.games.length,'Games','Swords')}${stat(wins,'Wins','Crown')}</section>
        <p class="game-stats">All games · ${wins} won · ${draws} drawn · ${db.games.length-wins-draws} lost · ${db.games.length?Math.round(wins*100/db.games.length):0}% wins</p>
      </div>${calendar(db,month)}
    </div>
    ${rankList(db)}${honors(db)}
  </div></main>`
}
export function history({db,filter}){
  const filtered=db.games.filter(g=>filter==='all'||filter===g.mode)
  const gamesById=new Map(filtered.map(game=>[game.id,game]))
  const guided=lessonSaves(db).filter(item=>gamesById.has(item.game))
  const active=guided.filter(x=>!x.finished).length
  return `<main class="scroll-page"><div class="folio">
    <div class="page-title"><div><h1>Saved games</h1><p>Revisit your moves and continue your conversation with Merlin.</p></div>
    <div class="segment">${['all','rated','practice'].map(key=>btn('filter',cap(key),'',key,pressed(key===filter))).join('')}</div></div>
    ${db.active?btn('resume',icon('Play')+' Resume your match with '+realms[db.active.world].rival,'resume-row plain'):''}
    ${guided.length?`<details class="guided-folder panel" open><summary>${icon('BookMarked',18)}Guided games with Merlin · ${active} in progress</summary>
      <div>${guided.map(item=>{
        const g=gamesById.get(item.game),id=g.id+':'+item.ply
        const {best}=progressInLine(item.practice||[])
        return `<div class="guided-row"><div><b>Move ${1+Math.floor(item.ply/2)} · ${realms[g.world].rival}</b>
          <small>${formatDay(g.finished)} · ${formatTime(g.finished)} · ${side(g.color)}</small></div>
          <small>${best?'Best run · '+best:'Unrated'}</small>
          ${btn('guided-retry',icon('RotateCcw',15)+' Try again','plain',id)}
          ${btn('guided-resume',icon(item.finished?'History':'Play',15)+(item.finished?' Replay':' Resume'),'outline',id)}</div>`
      }).join('')}</div></details>`:''}
    ${filtered.length?`<div class="game-rows">${filtered.map(g=>{
      const r=realms[g.world]
      return btn('review',`
        ${portrait(g.world+7)}<div><b>${r.rival}</b><small>${r.level} · ${cap(g.mode)}</small></div>
        <div><b class="${resultWord(g)}">${resultWord(g)}</b><small>${g.result.reason}</small></div>
        <div><b>${colorDot(g.color)} ${side(g.color)}</b><small>${Math.ceil(g.moves.length/2)} moves</small></div>
        <div><b>${g.mode==='rated'?g.ratedAfter+' Elo':'Practice'}</b><small>${g.mode==='rated'?signed(g.delta)+' points':'Unrated'}</small></div>
        <div><b>${formatDay(g.finished)}</b><small>${formatTime(g.finished)}</small></div>
        <span class="row">Review ${icon('ChevronRight')}</span>`,'panel game-row',g.id)
    }).join('')}</div>`:`<div class="empty panel">${icon('History',42)}<h2>No ${filter==='all'?'':filter} games yet</h2>
      <p>Finished games will appear here, ready for review.</p>${btn('lobby','Choose an opponent','gold')}</div>`}
  </div></main>`
}
export function lessons({db,lessonTab}){
  const saved=practiceQueue(db),pattern=recurring(db)
  const based=lessonTab==='personal', list=based?saved:puzzles
  const done=list.filter(q=>db.drills[q.id]?.solved).length
  const lead=list.find(q=>!db.drills[q.id]?.solved)||list[0]
  return `<main class="scroll-page"><div class="folio">
    <div class="page-title"><div><h1>Merlin’s lessons</h1><p>Play your answer on the board. Each challenge starts with hints off.</p></div>
      <div class="segment">${btn('lesson-tab','Essentials','','library',pressed(!based))}${btn('lesson-tab','From my games · '+saved.length,'','personal',pressed(based))}</div>
    </div>
    <section class="panel mentor row">${figure(11)}
      <div><h2>${based?'Your training plan':'Ten chess essentials'}</h2><p>${based?pattern?
        pattern.topic+' came up in '+pattern.count+' of your last '+pattern.total+' analysed games. Try the position again.':
        'Review a finished game to collect positions where a different move could help.':
        'Start with a checkmate. Work your way up to a knight fork, en passant and a surprise promotion.'}</p>
        ${list.length?`${progress(done/list.length)}<small>${done} of ${list.length} solved</small>`:''}
      </div>${lead?btn('drill',icon('Play',17)+(done===list.length?'Play again':done?'Continue':'Start learning'),'gold',lead.id):
        btn('games','Saved games','plain')}</section>
    <div class="lesson-grid">${list.map((task,i)=>{
      const personal=task.game, r=db.drills[task.id]
      return btn('drill',`<span class="task-number">${r?.solved?icon('Check',20):String(i+1).padStart(2,'0')}</span>
        <div><b>${personal?realms[task.game.world].rival+' · '+task.name:task.name}</b><small>${task.topic}${personal?' · '+formatDay(task.game.finished):''}</small></div>
        ${r?.unassisted?icon('Star',17):icon('ChevronRight',17)}`,'panel lesson-card '+(r?.solved?'solved':''),task.id)
    }).join('')}</div>
    ${list.length?'<p class="footline">'+icon('Star',15)+' A star marks a challenge solved without a hint.</p>':''}
  </div></main>`
}
