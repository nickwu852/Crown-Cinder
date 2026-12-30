import {Activity,Archive,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ArrowUpRight,Award,Book,BookOpen,BookOpenText,Brain,Calendar,CalendarDays,Castle,Check,CheckCheck,ChevronDown,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,ChevronsUp,CircleCheck,CircleHelp,CircleUser,Clock,CloudMoon,Compass,CornerUpLeft,Crown,Download,Ellipsis,ExternalLink,Eye,EyeOff,Fish,Flag,Flame,FolderOpen,Footprints,Gem,GraduationCap,History,Info,Keyboard,Lamp,Leaf,LibraryBig,Lightbulb,List,ListOrdered,Lock,LockKeyhole,Maximize,Menu,MessageCircle,MessageSquare,Moon,Mountain,NotebookText,Orbit,PanelRightOpen,Pause,Pencil,Play,Plus,Power,Puzzle,RefreshCw,Repeat,RotateCcw,RotateCw,Save,Search,Send,Settings,Settings2,Shield,ShieldCheck,Shuffle,SkipBack,SkipForward,Snowflake,Sparkles,Star,Sun,Sunrise,SunMoon,Sword,Swords,Target,Timer,Trophy,Undo2,User,Volume2,VolumeX,WandSparkles,Waves,Music2,ZoomIn,ZoomOut,X,Zap,BadgeCheck,HeartHandshake,Medal,Laptop,Monitor,FlaskConical,ChartNoAxesCombined,TableProperties,BookMarked,MapPin,Scan,Heart,CircleAlert,ChessPawn,ChessKnight} from 'lucide'
const library={Activity,Archive,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ArrowUpRight,Award,Book,BookOpen,BookOpenText,Brain,Calendar,CalendarDays,Castle,Check,CheckCheck,ChevronDown,ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight,ChevronsUp,CircleCheck,CircleHelp,CircleUser,Clock,CloudMoon,Compass,CornerUpLeft,Crown,Download,Ellipsis,ExternalLink,Eye,EyeOff,Fish,Flag,Flame,FolderOpen,Footprints,Gem,GraduationCap,History,Info,Keyboard,Lamp,Leaf,LibraryBig,Lightbulb,List,ListOrdered,Lock,LockKeyhole,Maximize,Menu,MessageCircle,MessageSquare,Moon,Mountain,NotebookText,Orbit,PanelRightOpen,Pause,Pencil,Play,Plus,Power,Puzzle,RefreshCw,Repeat,RotateCcw,RotateCw,Save,Search,Send,Settings,Settings2,Shield,ShieldCheck,Shuffle,SkipBack,SkipForward,Snowflake,Sparkles,Star,Sun,Sunrise,SunMoon,Sword,Swords,Target,Timer,Trophy,Undo2,User,Volume2,VolumeX,WandSparkles,Waves,Music2,ZoomIn,ZoomOut,X,Zap,BadgeCheck,HeartHandshake,Medal,Laptop,Monitor,FlaskConical,ChartNoAxesCombined,TableProperties,BookMarked,MapPin,Scan,Heart,CircleAlert,ChessPawn,ChessKnight}

export const esc = s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;')
const cache=new Map()
export function icon(name,size=18) {
  if(!cache.has(name))cache.set(name,library[name].map(([tag,attrs])=>
    '<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+esc(v)+'"').join(' ')+'/>').join(''))
  return `<svg class="ico" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${cache.get(name)}</svg>`
}
export function btn(action,body,cls='',value='',attrs=''){
  return `<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}" ${attrs}>${body}</button>`
}
export const label = title=>`title="${esc(title)}" aria-label="${esc(title)}"`
export const tool = (action,name,title,value='',disabled=false,cls='')=>
  btn(action,icon(name,19),'icon-btn '+cls,value,label(title)+(disabled?' disabled':''))
export const pressed=on=>'aria-pressed="'+!!on+'"'
export const mark = (text,cls='')=>`<div class="mark ${cls}"><i></i><span>${text}</span><i></i></div>`
export const formatDay=(time)=>new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
export const formatTime=time=>new Date(time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
export const signed = n=>n>0?'+'+n:String(n)
export const cap = word=>word[0].toUpperCase()+word.slice(1)
export function colorDot(color){return `<span class="dot ${color}" aria-hidden="true"></span>`}
export function progress(ratio){return `<div class="bar"><i style="width:${Math.max(0,Math.min(100,ratio*100))}%"></i></div>`}
export const thanks = 'Thank you to Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott, and all the Stockfish developers and Fishtest volunteers.'
export const titleArt = `<img class="wordmark" src="art/logo.png" alt="Crown &amp; Cinder" draggable="false">`
export const sheets=['knights','champions','rivals','legends']
// Align sprites by their feet. A separate crop keeps portraits readable at 32 px.
export const cast=[
  [0,62,135,455,692,303,224], [0,555,79,958,692,818,249],
  [0,1033,47,1513,692,1376,273], [0,1586,31,2087,692,1946,288],
  [1,110,39,544,702,367,283], [1,655,36,1170,702,988,303],
  [1,1298,23,1967,702,1825,298],
  [2,254,47,699,705,399,238], [2,817,14,1338,705,972,281],
  [2,1438,0,1990,706,1656,293],
  [3,58,12,1006,874,505,348], [3,1075,107,1680,878,1373,256]
]
const faces=[[310,123,326],[775,70,376],[1288,60,393],[1853,10,414],[348,15,433],[949,9,426],
  [1816,1,403],[400,32,373],[993,0,337],[1641,0,397],[460,0,461],[1361,105,542]]
function sprite(index,face,extra=''){
  const [sheet,u,v,x1,y1]=cast[index], [cx,top,span]=faces[index]
  const [W,H]=sheet===3?[1774,887]:[2172,724]
  const w=face?span:x1-u, h=face?span:y1-v, x=face?cx-span/2:u,y=face?top:v
  return `<span class="sprite" aria-hidden="true" style="aspect-ratio:${w}/${h};background-image:url(art/${sheets[sheet]}.png);background-size:${W*100/w}% ${H*100/h}%;background-position:${x*100/(W-w)}% ${y*100/(H-h)}%;${extra}"></span>`
}
export const portrait=(index,cls='')=>`<span class="portrait ${cls}">${sprite(index,true)}</span>`
export const figure=index=>`<span class="figure">${sprite(index,false)}</span>`
export function actor(index,enemy=false){
  const [,x,,x1,,foot,height]=cast[index]
  const anchor=100*(foot-x)/(x1-x)
  return `<div class="actor ${enemy?'enemy':'player'} actor-${index}" data-actor="${index}" aria-hidden="true" style="--size:${height*100/941}%">
    <i></i>${sprite(index,false,`height:var(--size);transform:translateX(-${anchor}%)`)}
    <canvas width="640" height="512" hidden></canvas>
  </div>`
}
export const range=length=>Array.from({length},(_,i)=>i)
