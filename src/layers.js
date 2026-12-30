// A frame is a sequence of triangle batches. Each uses the same three vec4s.
function quad(out,x0,y0,x1,y1,parameters=[0,0,0,0],shade=[0,0,0,0],k=0){
  for(let i of [0,1,3,3,2,0])out.push(i&1?x1:x0,i&2?y1:y0,0,k,...parameters,...shade);
}
function wide(x0,y0,x1,y1){
  let a=[];quad(a,x0,y0,x1,y1);return new Float32Array(a)
}
const fullQuad=wide(0,0,W,H);

function cascades(){
  const wood=[],keep=[];
  function fall(target,x,y,w,h,bend,cycles,power,jitter){
    quad(target,x-w*.6-abs(bend),y,x+w*.6+abs(bend),y+h,
      [x,y,w,y+h],[bend,cycles,power,jitter]);
  }
  fall(wood,864,370,133,81,4,12,1,3.1);
  fall(wood,893,446,156,155,-39,9,1,.19);
  fall(wood,796,469,28,97,-30,10,.94,2.62);
  fall(wood,1201,484,23,83,-20,11,.87,1.24);
  fall(keep,934,379,94,73,-18,8,.85,.19);
  fall(keep,930,464,79,122,-11,7,.56,1.77);
  fall(keep,583,481,42,92,23,8,.64,2.23);
  fall(keep,662,489,35,130,-18,6,.78,1.5);
  return [new Float32Array(wood),new Float32Array(keep)];
}
const falls=cascades();
function rail(x,y,w){
  const out=[];
  for(let j of [0,1,3,3,2,0]){
    out.push(x+(j&1?1:-1)*w*.5,y+(j&2?13:-13),0,2,j&1,j&2?.079:0,0,0,0,0,0,0);
  }
  return new Float32Array(out);
}
const mounts=banner.map(([x,w,y])=>rail(x+.5*w,y-1,w*1.48));

function actors(scene,rank,view){
  let out=[];
  for(const s of pair(scene,rank)){
    const {x,y,left,top,w,h,u,v,sw,sh,sheet}=s;
    quad(out,x-157,y-36,x+157,y+36,[x,y,71+.09*w,12.5],undefined,3);
    quad(out,left,top,left+w,top+h,[left,top,w,h],[u,v,sw,sh],sheet);
  }
  if(view===2)quad(out,0,0,W,H,undefined,undefined,4);
  return new Float32Array(out);
}

// Pass order is shared by the browser and the offline movie recorder.
// 0–2 write the environment, 3 the falls, 4 the silk, 5 coloured geometry,
// 6 additive light and 7 the immutable cast and board.
function frame(seconds,scene,view=1,rank=realms[scene].rank,fx=[1,1,1,1]){
  const time=(seconds%LOOP+LOOP)%LOOP,level=view===2?.59:1;
  let draws=[[scene,fullQuad]],glow=[];
  if(scene===0){
    if(fx[0]&&view!==2)draws.push([3,falls[0]]);
    if(fx[1])draws.push([5,leaves(time,level)]);
    woodLights(glow,time,fx,level);
  }else if(scene===1){
    if(fx[1]&&view!==2)draws.push([3,falls[1]]);
    if(fx[2])draws.push([5,swallows(time,level)]);
    if(fx[0]){
      for(let j=0;j<2;j++)draws.push([4,cloth[j](time,level)],[4,mounts[j]]);
    }
    castleLights(glow,time,fx,level);
  }else{
    if(fx[0]&&view!==2)draws.push([5,armillary(glow,time,level)]);
    nightLights(glow,time,fx,level);
  }
  if(glow.length)draws.push([6,new Float32Array(glow)]);
  if(view!==0)draws.push([7,actors(scene,rank,view)]);
  return {draws:draws.filter(d=>d[1].length),uniforms:[TAU*time/LOOP,scene,view,time/LOOP,...fx]};
}
