const fract=x=>x-floor(x);
const envelope=t=>sin(PI*clamp(t))**2;
function polygon(out,points,rgb,alpha,key=0){
  for(let i=2;i<points.length;i++){
    for(const p of [points[0],points[i-1],points[i]]){
      out.push(p[0],p[1],p[2]||0,key,0,0,0,0,rgb[0],rgb[1],rgb[2],alpha);
    }
  }
}
function leaves(time,level){
  const out=[], t=time/LOOP, a=t*TAU, rand=seeded(391);
  // Each leaf has two lobed, curled halves joined by a central rib. Rotate
  // around the stem and then bank about a second axis as the leaf falls.
  const half=[[0,0],[.1,.18],[.22,.26],[.28,.153],[.39,.33],[.49,.30],
              [.52,.207],[.65,.307],[.75,.25],[.77,.125],[.88,.157],[1.,0]];
  const pigment=[[.76,.775,.114],[.47,.70,.093],[.962,.665,.068],
                 [.265,.544,.123],[.93,.804,.182],[.496,.714,.097]];
  for(let i=0;i<39;i++){
    const depth=rand(), seed=rand(), period=i%4===0?3:2, age=fract(t*period+rand());
    const x0=rand()*1830-252, y0=-75+170*rand();
    const tint=pigment[i%pigment.length], phi=TAU*seed;
    const speed=6.+6.*rand(), sway=phi+speed*age+.34*sin(a*4.+phi);
    const x=x0+(134+265*depth)*age+(29+22*depth)*sin(sway)+17*cos(4*a+phi);
    const y=y0+age*(726+218*depth)+19*cos(sway*1.29);
    const alpha=clamp(age*8)*clamp((1-age)*5.8)*(.71+.29*level);
    if(x<-54||x>W+54||y>H+52||y<-52||alpha<.01)continue;
    const span=8.+27.*depth*depth, angle=.36+1.15*sin(sway)+.29*cos(2*sway);
    const roll=age*(16.+12*seed)+.64*cos(4*sway), cr=cos(roll),sr=sin(roll);
    const ca=cos(angle),sa=sin(angle);
    function proj(u,v){
      const z=-.18*sin(u*PI)+.47*abs(v);
      const dx=(u-.45)*span, dy=span*(v*cr-z*sr);
      return [x+dx*ca-dy*sa,y+dx*sa+dy*ca,span*(v*sr+z*cr)];
    }
    for(const side of [-1,1]){
      const shade=.82+.16*cr+.234*sr*side+.085*sin(sway);
      const lit=tint.map((f,k)=>f*shade+(k===0?.06:0));
      for(let j=1;j<half.length;j++){
        const [u,v]=half[j-1],[u1,v1]=half[j];
        polygon(out,[proj(u,0),proj(u,side*v),proj(u1,side*v1),proj(u1,0)],lit,alpha);
      }
    }
    polygon(out,[proj(-.21,-.025),proj(-.21,.026),proj(.93,0)],[.97,.79,.25],alpha);
  }
  return new Float32Array(out);
}

function swallows(time,level) {
  const t=time/LOOP,out=[],r=seeded(8612);
  // Long glides between flaps. Perspective compresses each flock as it recedes.
  for(let flock=0;flock<2;flock++){
    const age=fract(t+(flock===0?.165:.662));
    const distance=.76+.392*cos(age*PI);
    const height=[114,89][flock];
    for(let i=0;i<(flock===0?5:3);i++){
      let s=r(), lag=(i*38+r()*20)*distance;
      const x=-124+2014*age-lag;
      const y=height+(i%2?1:-1)*i*9*distance+27*sin(age*6+flock+.32*i)+10*s;
      const bank=.34*cos(age*11.2+.43*i)+.26*cos(age*6.2+flock);
      const ca=cos(bank),sa=sin(bank);
      const size=(8.+s*7.)*distance,phase=t*TAU*(57+i*3)+s*7.;
      const fly=smoothFlight(age*5.6+s*.32-.3*i), lift=fly*sin(phase);
      function wing(u,v,z){
        let w=v-.66*z;
        return [x+size*(u*ca-w*sa),y+size*(w*ca+u*sa),z*size];
      }
      let col=[.155+.1*s,.212+.13*s,.348+.13*s];
      let alpha=(.52+.38*level)*clamp((1-age)*11)*clamp(age*11);
      polygon(out,[wing(.6,0,0),wing(.25,-.09,0),wing(-.73,-.018,0),wing(-.5,.12,0),wing(.34,.11,0)],col,alpha,1);
      for(let side of [-1,1]){
        let step=lift+.09, fold=fly*cos(phase-.43);
        const elbow=wing(.15,side*.455,-.34*step+.257);
        let tip=wing(-.37+.14*fold,side*(.93-.22*abs(step)),.49-.868*step+.221*fold);
        let back=wing(-.142,side*.47,-.25*step+.235);
        polygon(out,[wing(.2,0,0),elbow,tip,back,wing(-.26,0,0)],col,alpha,1);
        polygon(out,[wing(-.28,0,0),wing(-.73,.213*side,0),wing(-.56,0,0)],col,alpha,1);
      }
    }
  }
  return new Float32Array(out);
}
function smoothFlight(x){const s=clamp(1.71*(.5+.5*sin(x*TAU))-.235);return s*s*(3.-2.*s)}
