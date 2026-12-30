// A frame is a sequence of triangle batches. Each uses the same three vec4s.
function quad(out,x0,y0,x1,y1,parameters=[0,0,0,0],shade=[0,0,0,0],k=0){
  for(let i of [0,1,3,3,2,0])out.push(i&1?x1:x0,i&2?y1:y0,0,k,...parameters,...shade);
}
function wide(x0,y0,x1,y1){
  let a=[];quad(a,x0,y0,x1,y1);return new Float32Array(a)
}
const fullQuad=wide(0,0,W,H);
const inMatch=v=>v===2||v===4;
const banner=[
 // top left x, width, anchor y at left & right, length, x slope, wind delay, scale
 [71.60,60.85,174.5,189.8,187,1.40,0,1],
 [1539.5,61.5,189.5,174.5,187,-1.75,.94,.94],
 [853.3,49.1,185,183.6,79,-.20,.52,.59],
 [158.65,151.8,670.7,663.5,244,-1.61,.36,.49],
 [1361.1,151,663.4,670.5,244,-.32,1.22,.44]
];
function gust(a,lag=0) {
  const d=a-lag*TAU/LOOP;
  return exp(13*(cos(3*d-.74+.48*sin(d-.42))-1))*.78+
      exp(6*(cos(2*d-3.15)-1))*.43+.06*(1+sin(5*d));
}

// A travelling wind load is applied along the length of each swag. Find the
// 3D hanging shape at the requested phase, then enforce distance constraints.
// The top row is fixed. Arc length contracts in projection when a fold lifts.
// This deterministic version of position-based cloth can be scrubbed in time.
function clothGrid(k){
  const [x0,w,y0,y1,h,slope,lag,strength]=banner[k];
  const nx=k===2?10:k<2?14:23,ny=k===2?19:k<2?35:38;
  const n=(nx+1)*(ny+1), row=nx+1;
  let xyz=new Float32Array(n*3), tex=new Float32Array(n*2);
  const joins=[],tris=[];
  function join(i,j,s){
    const d=Math.hypot(tex[2*i]-tex[2*j],tex[2*i+1]-tex[2*j+1]);
    joins.push(i*3,j*3,d,s*(i>=row?.5:1),i>=row?.5*s:0)
  }
  for(let j=0,id=0;j<=ny;j++)for(let i=0;i<=nx;i++,id++){
    let u=i/nx,v=j/ny;
    tex[2*id]=x0+u*w+v*slope;
    tex[2*id+1]=mix(y0,y1,u)+h*v;
    if(j===0)continue;
    join(id-row,id,1);
    if(i){join(id-1,id,.96);join(id-row-1,id,.62);join(id-row,id-1,.62)}
    if(i>1)join(id-2,id,.29);
    if(j>1)join(id-2*row,id,.48);
    if(i)tris.push(id-row-1,id-row,id,id,id-1,id-row-1);
  }
  let edge=new Float32Array(joins), out=new Float32Array(tris.length*12);
  function at(time,intensity){
    const side=k===1||k===4?-1:1;
    const a=TAU*(time-lag)/LOOP,scale=strength*intensity;
    for(let j=0,id=0;j<=ny;j++){
      const v=j/ny;
      const pulse=gust(a,v*.41);
      const phase=12*a-6.1*v+1.4*k+.48*sin(4*a-3*v);
      const pressure=.21+.64*pulse+.1*sin(5*a+k-3*v);
      const drift=(pressure+.136*sin(phase)+.08*sin(19*a+2*k-10*v))*v*v;
      for(let i=0;i<=nx;i++,id++){
        const u=i/nx, s=side*(2*u-1),f=v*(1+.2*s);
        const main=sin(phase+2.6*s);
        const curl=sin(3.5*s-9.6*v+19*a+k+.56*main);
        const waves=sin(6.1*s+2.4*v+1.2*sin(phase)+cos(5*a));
        const arc=(2.5*main+1.2*curl+.86*waves)*(.7+1.1*pulse);
        const z=scale*h*(.178*pressure*sin(v*2.2)+f*(.053+.0057*arc+.025*main+.02*waves)+.047*v*v*pulse*s);
        const x=scale*side*h*(.091*drift+.0032*f*arc+.006*v*main);
        const y=scale*f*(.85*main-.21*arc+1.67*curl)-z*z/(2*max(1,h*v));
        xyz[id*3]=tex[2*id]+x;xyz[id*3+1]=tex[2*id+1]+y;xyz[id*3+2]=z;
      }
    }
    for(let pass=0;pass<6;pass++)for(let p=0;p<edge.length;p+=5){
      let i=edge[p],j=edge[p+1],dx=xyz[j]-xyz[i],dy=xyz[j+1]-xyz[i+1],dz=xyz[j+2]-xyz[i+2];
      let ratio=1-edge[p+2]/sqrt(dx*dx+dy*dy+dz*dz);
      let wi=ratio*edge[p+4],wj=ratio*edge[p+3];
      xyz[i]+=dx*wi;xyz[i+1]+=dy*wi;xyz[i+2]+=dz*wi;
      xyz[j]-=dx*wj;xyz[j+1]-=dy*wj;xyz[j+2]-=dz*wj;
    }
    for(let r=0,p=0;r<tris.length;r++,p+=12){
      let i=tris[r],j=i*3,z=xyz[j+2],q=z/1980;
      const u=(i%row)/nx,v=floor(i/row)/ny;
      // The heavy tapestries are fastened to the stone. Give the centre
      // some room to billow without letting the lower trim lift off the wall.
      const tether=k<2?1:sin(PI*u)**1.12*clamp(((k===2?.6:.635)-v)*4.8);
      out[p]=mix(tex[2*i],xyz[j]+q*(xyz[j]-x0-w*.5),tether);
      out[p+1]=mix(tex[2*i+1],xyz[j+1]+q*(xyz[j+1]-y0-h*.36),tether);
      out[p+2]=z*tether;out[p+3]=k;out[p+4]=tex[2*i];out[p+5]=tex[2*i+1];
      out[p+6]=(tex[2*i]-x0)/w;out[p+7]=floor(i/row)/ny;
    }
    return out;
  }
  return at
}
const cloth=banner.map((_,i)=>clothGrid(i));
// Each flow follows its own lip, channel and landing pool. Break the
// far cascade into segments so its stream continues behind the arches.
function channels(){
  const a=[];
  function fall(x,top,span,bottom,slope,bend,cycles,seed,run){
    quad(a,x-span*.5-abs(bend)-12,top-abs(slope)-8,x+span*.5+abs(bend)+12,bottom+8,
      [x,top,span,bottom],[slope,bend,cycles,seed],run);
  }
  fall(545.3,458.3,24,565,4,16,8,1,1);
  fall(739.1,233.6,14.1,295.8,-4,-6,6,2,2);
  fall(1053.8,254.4,24,326,3.7,12.8,7,3,3);
  fall(1027.1,342.1,31.8,395.8,-5,-10.5,8,4,4);
  fall(993.4,477.6,38,566,-5.1,-14,9,5,5);
  fall(1137.6,417.7,15,473,-10,0,6,6,6);
  fall(1141.4,342,7.9,378,-9,-5.5,6,6.8,7);
  return new Float32Array(a);
}
const flows=channels();

// Depth-dependent luminous dust, firebrands and diffraction glints.
function sprites(time,view,fx,level){
  let a=TAU*time/LOOP,t=time/LOOP,near=inMatch(view),night=view>=3,out=[],rnd=seeded(27942);
  const f=x=>x-floor(x),bump=x=>{let u=sin(PI*clamp(x));return u*u};
  function light(x,y,size,aspect,angle,energy,type,tint){
    if(energy<.011||x<0||x>W||y<0||y>H)return;
    let margin=size*max(1,aspect)*(type===1?2.3:3.4);
    if(view===2&&x>418+margin&&x<1254-margin&&y>80+margin)return;
    if(view===4&&x>50+margin&&x<890-margin&&y>50+margin&&y<890-margin)return;
    quad(out,x-margin,y-margin,x+margin,y+margin,[x,y,size,aspect],[cos(angle),sin(angle),energy,tint],type);
  }
  if(!night){
    // Sidelit fragments get picked up from the hottest pools.
    if(fx[0])for(let i=0;i<75;i++){
      let start=f(5*t+floor(rnd()*3)*t+rnd()), depth=rnd(),s=rnd();
      let x=305+rnd()*930, y=564-260*s*start-125*start-rnd()*48;
      x+=29*start+sin(8*start+7*i)*13+16*sin(3*a+i)+4*sin(11*a+i);
      let powers=bump(start)*(.6+.4*sin(21*a+i)*sin(14*a+i));
      let size=.5+1.1*depth**3;
      light(x,y,size,1.14+.86*rnd(),.35+.49*sin(i+9*a),powers*level*(.4+.64*depth),0,rnd());
    }
    if(fx[1])for(let j=0;j<2;j++){
      let sign=j?-1:1, lag=j?.94:0;
      for(let i=0;i<32;i++){
        let delay=rnd(),seed=rnd(),depth=rnd();
        let p=f((5+i%4)*t+seed), life=bump(p);
        let strength=gust(a,lag-.42+.45*delay);
        let x0=10+155*delay,y0=374+rnd()*107;
        let y=y0-348*p+19*sin(TAU*p+4*seed);
        let x=x0+85*p+13*sin(9*p+16*seed)+9*cos(a*4+seed*8);
        const q=clamp(.04+.99*strength);
        const shine=life*q*(.49+.82*depth)*(.66+.34*sin(i+a*21));
        light(j?W-x:x,y,.64+depth**3*1.31,1.35+.81*depth,sign*(.19+cos(p*8+i)*.53),shine*level,0,seed);
      }
    }
    if(fx[2]){
      for(let i=0;i<38;i++){
        let s=rnd(),p=f(rnd()+t*(3+floor(rnd()*6)));
        const b=TAU*s+.235*(p-.5),gloss=.35+.63*rnd();
        const energy=bump(p)**3*gloss*level;
        let radius=54.75+1.25*sin(i);
        light(847.55+radius*cos(b),83.65+radius*.96*sin(b),1.33+6.4*gloss**3,1,b+.13,energy,1,rnd());
      }
    }
  }else{
    // A small comet circles the bishop in Merlin's hand. The rear arc
    // passes behind its stem. The 24-second loop closes after five orbits.
    if(fx[3]){
      for(let i=0;i<16;i++){
        const b=5*a-i*.051,x=1093+83*cos(b),y=321+28*sin(b)-12*cos(b);
        if(Math.abs(x-1093)<20&&sin(b)<0)continue;
        const glow=(1-i/16)**2*(.84+.16*cos(13*a))*level;
        light(x,y,i===0?7:1.9,1,b,glow,1,.78);
      }
      light(1388,188,9,1,a,.86*bump(f(t*6+.18))**5*level,1,.6);
      light(1322,409,8,1,-a,.69*bump(f(t*5+.34))**4*level,1,.5);
    }
    if(fx[3])for(let i=0;i<96;i++){
      let speed=1+floor(rnd()*3), depth=rnd(),seed=rnd(),s=rnd();
      let p=f(t*speed+seed);
      let y=508-rnd()*300-230*p+14*sin(2*a+i);
      let x=1006-y*.49+200*(s-.5)+sin(2*a+i)*24+56*p;
      if(i%4===0){x=48+s*710+16*sin(3*a+i);y=678-440*seed-145*p}
      if(i%9===0){x=1540+117*s+8*sin(2*a+i);y=339-170*p-123*depth}
      let focus=depth**3, b=bump(p)*(.72+.24*sin(i+4*a)+.11*sin(9*a+i*37));
      light(x,y,.49+focus*1.55,1,0,b*(.54+.27*s)*level,2,rnd());
    }
    if(fx[2])for(let i=0;i<28;i++){
      let x=1151+rnd()*150,y=12+rnd()*134;
      if(Math.hypot(x-1233.8,y-73.4)<43)continue;
      let p=f(t*(4+i%4)+rnd());
      let b=.05+.74*bump(p)**4;
      light(x,y,.66+1.61*rnd(),1,0,b*level,3,rnd());
    }
  }
  return new Float32Array(out);
}
function frame(time,view,fx=[1,1,1,1],level=1){
  time=(time%LOOP+LOOP)%LOOP;
  const world=view<3,calm=level*(inMatch(view)?.61:1);
  let draws=[[world?0:1,fullQuad]];
  if(world){
    if(fx[0]&&view!==2)draws.push([2,flows]);
    if(fx[1])for(let i=0;i<cloth.length;i++){
      if(i===2&&view===2)continue;
      draws.push([3,cloth[i](time,calm)]);
    }
  }
  let dust=sprites(time,view,fx,calm);
  if(dust.length)draws.push([4,dust]);
  return {draws,uniforms:[time*TAU/LOOP,view,calm,time/LOOP,...fx]};
}
