function light(out,x,y,size,aspect,angle,energy,type,tint=.5) {
  if(energy<.008||x<-60||x>W+60||y<-60||y>H+60)return;
  const pad=size*max(1,aspect)*(type===0||type===5?3.4:2.5);
  quad(out,x-pad,y-pad,x+pad,y+pad,[x,y,size,aspect],[cos(angle),sin(angle),energy,tint],type);
}
function glints(out,points,t,level,kind=1){
  const rand=seeded(7241);
  for(const [x,y,size] of points){
    const p=fract(t*(3+floor(rand()*3))+rand()),f=envelope(p)**7;
    const glow=.048+.86*f;
    light(out,x,y,size*(.31+.75*f),1.,.16*sin(TAU*p),glow*level,kind,rand());
  }
}
function woodLights(out,time,fx,level){
  const t=time/LOOP,a=t*TAU;
  if(fx[0]){
    const rand=seeded(2701);
    for(let i=0;i<128;i++){
      const seed=rand(),height=rand(),near=i%3!==0;
      const p=fract(t*(17+i%9)+seed);
      // Spray emitted from the base of a fall follows a ballistic arc.
      const x=(near?854:871)+(rand()-.5)*(near?196:79)+p*(rand()-.5)*32.;
      const y=(near?594:445)+rand()*7.-4.*p*(1.-p)*(9.+height*(near?36.:17.));
      light(out,x,y,.48+.89*rand(),1.3,.11*sin(i),level*envelope(p)*.83,5);
    }
    for(let i=0;i<79;i++){
      let p=fract(t*(9+i%9)+rand());
      let x=616.+440.*rand()+23.*p,y=604.+79.*rand()+3.*p;
      light(out,x,y,.76+2.25*rand(),.32,0,level*envelope(p)**3*.64,5);
    }
  }
  if(fx[2]){
    const rand=seeded(14142);
    for(let i=0;i<127;i++){
      let p=fract(t*(2+i%2)+rand()),depth=rand(),seed=rand();
      let x=16+rand()*1510+162*p+17*sin(13*p+seed*23);
      let y=964*rand()-128*p+13*cos(11*p+seed*21);
      let power=envelope(p)*(.47+.31*cos(a*9+i)+.18*sin(a*16+i));
      light(out,x,y,.7+1.66*depth**2,1,.0,power*level,0,seed);
    }
  }
  if(fx[3])for(const x of [227,1452]){
    let rand=seeded(x);
    for(let i=0;i<14;i++){
      let p=fract(rand()+t*(3+i%3));
      let px=x+58.*cos(p*PI+i)*p,py=223.-97.*p+9.*cos(7*p+i);
      light(out,px,py,1.37*rand()+.76,1.,0,.65*level*envelope(p),0,.33);
    }
  }
}
function castleLights(out,time,fx,level){
  if(fx[3])glints(out,[
    [1048,19,23],[874,161,15],[1010,179,14],[1126,100,11],[930,124,15],
    [683,223,12],[1235,181,17],[595,283,11],[400,326,9],[458,291,12],
    [1364,250,12],[103,199,10],[1468,188,10],[1552,499,13],[426,569,12],
    [226,591,15],[1451,592,14],[1214,545,18],[1379,720,10]
  ],time/LOOP,level);
}
function nightLights(out,time,fx,level){
  const t=time/LOOP,a=t*TAU;
  if(fx[2]){
    // The trails are measured in projected distance. A rectangular conservative
    // bound follows the diagonal so flight never clips at the edges of a quad.
    for(let [delay,x0,y0,length,alpha,scale,r] of [
      [.064,832,14,388,.58,1,.87],[.193,1297,63,491,.50,.8,.32],
      [.361,734,112,300,.63,.79,.11],[.53,1324,12,564,.49,1.14,.85],
      [.561,1246,17,482,.51,.63,.27],[.78,922,18,545,.558,1.17,.15],
      [.932,1250,81,326,.46,.78,.62]]){
      let p=fract(t-delay)/.064;
      if(p>=1)continue;
      let vx=cos(alpha), vy=-sin(alpha), progress=p*(.92+.08*p);
      let x=x0-vx*length*progress,y=y0-vy*length*progress;
      let tail=min(length*progress,214*scale)*(1.-.34*p)+1;
      let e=clamp(7.6*p)*clamp((1.-p)*2.6)*level;
      quad(out,x-16,y+vy*tail-16,x+vx*tail+16,y+16,[x,y,tail,1.7*scale/tail],[vx,vy,e,r],4);
      light(out,x,y,6.3*scale,1,0,e,3,.54);
    }
  }
  if(fx[3]){
    let rand=seeded(48597);
    for(let i=0;i<267;i++){
      let x=320.+rand()*1030,y=rand()*486,p=fract(t*(3+i%4)+rand());
      let s=rand(),size=.81+6.4*s**5;
      let e=.078+.89*envelope(p)**5;
      light(out,x,y,size,.97,.16*cos(i+a),level*e,3,rand());
    }
    glints(out,[[165,191,9],[51,128,18],[403,48,14],[1270,49,11],
      [1564,327,9],[1510,220,17],[1625,128,19],[228,654,19],[1442,664,18],
      [511,401,13],[1245,313,20],[974,452,12],[836,801,34],[228,516,15],
      [1443,522,13],[1094,781,9],[600,744,8],[690,859,12],[1162,189,10]],t,level,2);
    for(let i=0;i<63;i++){
      const p=fract(rand()+t*(1+i%4)),x=rand()*W+14*sin(a*3.+i);
      const y=951.-rand()*162-192*p+8*cos(a+i);
      light(out,x,y,1.+2.8*rand(),1,0,level*envelope(p)*.6,2,.12);
    }
  }
}
