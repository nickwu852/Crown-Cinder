const $=id=>document.getElementById(id);
const canvas=$('painting'),fallback=$('still'),stage=$('stage'),notice=$('status');
const media=matchMedia('(prefers-reduced-motion: reduce)');
const scrub=$('scrub'),toggle=$('toggle'),select=$('rank'),save=$('saveFrame');
const realmButtons=[...document.querySelectorAll('[data-realm]')];
const views=[...document.querySelectorAll('[data-view]')];
const switches=[...document.querySelectorAll('[data-fx]')];
const effects=realms.map(()=>[1,1,1,1]);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const images=assets.map(src=>{const im=new Image();im.src=src;return im});
let world=0,view=1,phase=0,rankOverride=null,playing=!media.matches;
let ready=false,working=false,raf=0,previousTime;
function chosenRank(){return rankOverride??realms[world].rank}
function progress(){
  scrub.value=phase;
  scrub.style.setProperty('--at',phase/LOOP*100+'%');
  scrub.setAttribute('aria-valuetext',phase.toFixed(1)+' seconds of '+LOOP);
  $('elapsed').textContent='0:'+String(floor(phase)).padStart(2,'0');
}
function portrait(id,index){
  const dest=$(id),ctx=dest.getContext('2d');
  const cuts=[
    [310,123,326],[775,70,376],[1288,60,393],[1853,10,414],[348,15,433],
    [949,9,426],[1816,1,403],[400,32,373],[993,0,337],[1641,-2,397]
  ];
  const [center,top,span]=cuts[index];
  ctx.clearRect(0,0,dest.width,dest.height);
  ctx.drawImage(images[3+cast[index][0]],center-span/2,top,span,span,0,0,dest.width,dest.height);
}
function transport(){
  toggle.innerHTML=icon(playing?'pause':'play');
  toggle.title=playing?'Pause motion':'Play motion';
  toggle.setAttribute('aria-label',toggle.title);
  toggle.disabled=scrub.disabled=!working;
  save.disabled=!ready;
  progress();
}
function refresh(){
  const realm=realms[world],rank=chosenRank();
  document.documentElement.dataset.world=world;
  for(const b of realmButtons)b.setAttribute('aria-pressed',+b.dataset.realm===world);
  for(const b of views)b.setAttribute('aria-pressed',+b.dataset.view===view);
  switches.forEach((b,i)=>{
    let on=effects[world][i]===1;
    b.setAttribute('aria-pressed',on);
    b.innerHTML='<span></span>'+icon(on?'eye':'shut');
    b.firstElementChild.textContent=realm.effects[i];
    b.title=(on?'Hide ':'Show ')+realm.effects[i].toLowerCase();
    b.disabled=!working;
  });
  select.value=rank;
  $('rival').textContent=realm.rival;$('role').textContent=realm.role;$('level').textContent=realm.level;
  const encounter='The '+heroes[rank]+' faces '+realm.rival+' in '+realm.name+'.';
  const label=view===0?realm.feature:view===1?encounter:realm.opening+' · White to move · Match preview';
  $('caption').textContent=label;
  for(const c of [canvas,fallback])c.setAttribute('aria-label',view===2?encounter+' '+label:label);
  if(ready){
    portrait('opponentArt',7+world);portrait('heroArt',rank);
    if(working)draw();else flat();
  }
  transport();
}
function wake(){
  if(ready&&playing&&working&&!document.hidden&&!raf)raf=requestAnimationFrame(animate);
}
function animate(now){
  raf=0;
  if(!playing||!working||document.hidden)return;
  if(previousTime==null)previousTime=now;
  if(now-previousTime>=1000/30-.55){
    phase=(phase+min(.3,(now-previousTime)/1000))%LOOP;
    previousTime=now;draw();progress();
  }
  wake();
}
function play(on){
  playing=working&&on;
  previousTime=undefined;transport();wake();
}
function choose(next){world=next;refresh()}
function changeView(next){view=next;refresh()}
for(let [i,title] of heroes.entries())select.add(new Option(title,i));
select.addEventListener('change',()=>{
  rankOverride=+select.value;
  if(view===0)view=1;
  refresh();
});
for(let b of realmButtons)b.addEventListener('click',()=>choose(+b.dataset.realm));
for(let b of views)b.addEventListener('click',()=>changeView(+b.dataset.view));
switches.forEach((b,i)=>b.addEventListener('click',()=>{
  effects[world][i]^=1;refresh();
}));
toggle.addEventListener('click',()=>play(!playing));
scrub.addEventListener('input',()=>{
  phase=+scrub.value;play(false);draw();
});
document.addEventListener('visibilitychange',()=>{previousTime=undefined;wake()});
media.addEventListener?.('change',e=>{if(e.matches)play(false)});
save.addEventListener('click',()=>{
  const clean=s=>s.replaceAll(' ','-');
  const scene=realms[world],label=view===0?'Scenery':clean(heroes[chosenRank()])+'-vs-'+clean(scene.rival);
  const name=clean(scene.name)+'-'+label+(view===2?'-Match':'')+'.png';
  (working?canvas:fallback).toBlob(blob=>{
    if(!blob)return;
    const href=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
  },'image/png');
});
function expanded(){return Boolean(document.fullscreenElement)||stage.classList.contains('enlarged')}
function sizeUI(){
  const big=expanded();
  const control=$('expand');
  control.setAttribute('aria-label',big?'Exit full screen':'Full screen');
  control.title=control.getAttribute('aria-label');
  control.innerHTML=icon(big?'small':'large');stage.classList.toggle('wide',big);
}
async function expand(){
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(stage.classList.contains('enlarged'))stage.classList.remove('enlarged');
  else{
    try{await stage.requestFullscreen()}catch{stage.classList.add('enlarged')}
  }
  sizeUI();
}
$('expand').addEventListener('click',expand);
$('return').addEventListener('click',expand);
document.addEventListener('fullscreenchange',sizeUI);
for(const c of [canvas,fallback])c.addEventListener('dblclick',expand);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target===select)return;
  if(e.key==='Escape'&&stage.classList.contains('enlarged'))expand();
  if(e.key.toLowerCase()==='f')expand();
  if(['1','2','3'].includes(e.key))choose(+e.key-1);
  if(e.key===' '&&!(e.target instanceof HTMLButtonElement)&&e.target!==scrub){
    e.preventDefault();play(!playing);
  }
});
function still(err){
  working=false;playing=false;canvas.hidden=true;fallback.hidden=false;
  notice.hidden=false;notice.textContent='Still view. Enable WebGL 2 and graphics acceleration in your browser for motion.';
  console.warn(err.message);refresh();
}
function start(){
  try{
    mount();working=true;previousTime=undefined;
    canvas.hidden=false;fallback.hidden=true;notice.hidden=true;
    refresh();wake();
  }catch(err){still(err)}
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();still(new Error('Graphics context paused'));
});
canvas.addEventListener('webglcontextrestored',start);
refresh();
Promise.all(images.map(im=>im.decode())).then(()=>{
  ready=true;$('loading').hidden=true;start();
}).catch(err=>{
  $('loading').hidden=false;$('loading').textContent='Could not open the artwork. Please reopen the complete gallery file.';
  console.error(err);
});
