// The orbits are built in local 3D space around a two-ended cut crystal.
// Draw the projected, depth-ordered segments from the far side to the near side.
const radial=([x,y,z],s)=>[x*s,y*s,z*s];
const add=([x,y,z],[i,j,k])=>[x+i,y+j,z+k];
function project([x,y,z]){
  const k=1030/(1030-z);
  return [836+k*x,258+k*y,z];
}
function basis(tilt,turn) {
  const u=cos(tilt),v=sin(tilt),c=cos(turn),s=sin(turn);
  const e=[c,s,0],f=[-s*u,c*u,v],axis=[s*v,-c*v,u];
  return {axis,at:a=>add(radial(e,cos(a)),radial(f,sin(a)))};
}
const brass=[1.,.686,.234,1.], ivorie=[1.,.846,.515,1.], copper=[.817,.432,.138,1.];
function armillary(out,time,level){
  const a=TAU*time/LOOP;
  const parts=[];
  const star=(point,size,s,e=.85)=>{
    const [x,y,z]=project(point);
    if(z<-24)return;
    e*=clamp((z+24)/32);
    light(out,x,y,size,1.,.13*sin(a*5.+s),e*level,s===0?1:2,s);
    light(out,x,y,size*1.83,1.,0,.34*level,6,s);
  };
  function surface(points,normals,material,gain=1,type=2){
    let z=0;
    for(const p of points)z+=p[2];
    parts.push({p:points,n:normals,c:material,g:gain,z:z/points.length,type});
  }
  // Rounded satellites, meridian fastenings and poles of the central spindle.
  function bead(center,r,c=ivorie,facets=10){
    let prev;
    for(let j=0;j<=6;j++){
      const phi=(j/6-.5)*PI, row=[];
      for(let i=0;i<facets;i++){
        const p=i*TAU/facets;
        const n=[cos(p)*cos(phi),sin(phi),sin(p)*cos(phi)];
        row.push([project(add(center,radial(n,r))),n]);
      }
      if(j)for(let i=0;i<facets;i++){
        const k=(i+1)%facets, strip=[prev[i],prev[k],row[k],row[i]];
        if(strip[0][1][2]+strip[1][1][2]<-.35)continue;
        surface(strip.map(q=>q[0]),strip.map(q=>q[1]),c);
      }
      prev=row;
    }
  }
  function orbit(sys,r,w,metal,marks=0){
    const segments=144, sides=w>2?8:5;
    let last;
    for(let i=0;i<=segments;i++){
      const d=i*TAU/segments, unit=sys.at(d), center=radial(unit,r),row=[];
      for(let j=0;j<sides;j++){
        const theta=j*TAU/sides;
        const n=add(radial(unit,cos(theta)),radial(sys.axis,sin(theta)));
        row.push([project(add(center,radial(n,w))),n]);
      }
      if(i){
        for(let j=0;j<sides;j++){
          let k=(j+1)%sides, strip=[last[j],last[k],row[k],row[j]];
          if(row[j][1][2]+row[k][1][2]<-.34)continue;
          const gain=marks&&i%marks===0?.675:1.;
          surface(strip.map(q=>q[0]),strip.map(q=>q[1]),metal,gain);
        }
      }
      last=row;
    }
  }
  const equator=basis(1.162+.145*sin(a*2.),-.36+.20*sin(a));
  const meridian=basis(.922+.16*cos(a),a+.76);
  const azimuth=basis(.72+.215*sin(2.*a+.34),.19-a);
  const path=basis(.975+.224*sin(2.*a-.93),a*2.-1.14);
  orbit(equator,206,3.67,brass,4);
  orbit(equator,196,1.25,ivorie);
  orbit(meridian,169,4.57,brass,3);
  orbit(meridian,160,1.43,ivorie);
  orbit(azimuth,134,3.04,brass);
  orbit(path,99,1.59,ivorie);
  for(let i=0;i<12;i++){
    let d=i*PI/6.-a;
    const pt=radial(equator.at(d),201.);
    bead(pt,i%3?3.7:7,i%3?brass:ivorie,8);
    if(i%3===0)star(pt,12,0,.74);
  }
  for(let [sys,angle,r,size,metal,s] of [
    [equator,2.*a+2.82,206,11,[.204,.829,1.,1.],.81],
    [meridian,-a-.8,169,12,[.865,.342,.896,1.],.14],
    [azimuth,2.*a+.31,134,8.5,ivorie,0],
    [path,3.*a+1.47,99,6.5,[.3,.94,1.,1.],.78]
  ]){
    let u=sys.at(angle),p=radial(u,r);
    bead(p,size,metal,14);
    star(add(p,[-size*.32,-size*.58,size*.7]),size*1.23,s,.74+.24*sin(7*a+r));
    for(let j of [-1,1])bead(radial(sys.at(angle+j*size*1.34/r),r),size*.346,copper,8);
  }
  // The inner crystal uses two staggered crowns of triangular facets, so its
  // highlights travel coherently over the surface as the axis turns.
  const spin=2.*a+.47, rise=sin(3.*a)*5., center=[0.,rise,0.];
  const tip=[0.,rise-70.,0.], heel=[0.,rise+70.,0.];
  const facet=(p,q,r,material,g=1)=>{
    if((q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])>0)return;
    surface([project(p),project(q),project(r)],[[0,0,.38],[0,1,.59],[1,0,.98]],material.map((v,i)=>i===3?1:v*g),1,3);
  };
  const color=[[.329,.108,.851,1],[.654,.27,1.,1],[.253,.322,.937,1],[.681,.351,.937,1],
               [.241,.57,.972,1],[.514,.207,1.,1],[.368,.135,.86,1],[.493,.185,.962,1]];
  function girdle(i,height,radius,skew){
    const theta=spin+i*PI*.25+skew;
    return add(center,[radius*cos(theta),height,radius*sin(theta)]);
  }
  for(let i=0;i<8;i++){
    const p=girdle(i,-6,45,0),q=girdle(i+1,-6,45,0);
    const r=girdle(i+.5,10,40,0),s=girdle(i+1.5,10,40,0);
    let lit=.95+.26*cos(spin+i*PI/4.-1.96);
    facet(tip,q,p,color[i],lit);
    facet(p,q,r,[.91,.52,.99,1],lit);
    facet(q,s,r,[.627,.277,.975,1],lit);
    facet(r,s,heel,color[(i+5)%8],lit*.746);
  }
  bead(tip,5);bead(heel,5);
  star(tip,21,0);star(heel,12,.44);
  star([1,rise-6,48],22,.87,.89+.16*sin(6.*a));
  const [cx,cy]=project(center);
  light(out,cx,cy,46,1.6,0,.345,6,.16);
  parts.sort((a,b)=>a.z-b.z);
  let length=0;
  for(let f of parts)length+=f.p.length===4?72:36;
  const vertices=new Float32Array(length);
  let n=0;
  const quadOrder=[0,1,2,0,2,3],triOrder=[0,1,2];
  for(const f of parts){
    for(const i of (f.p.length===4?quadOrder:triOrder)){
      const q=f.p[i],v=f.n[i];
      vertices[n++]=q[0];vertices[n++]=q[1];vertices[n++]=q[2];vertices[n++]=f.type;
      vertices[n++]=v[0];vertices[n++]=v[1];vertices[n++]=v[2];vertices[n++]=f.g;
      vertices[n++]=f.c[0];vertices[n++]=f.c[1];vertices[n++]=f.c[2];vertices[n++]=f.c[3];
    }
  }
  return vertices;
}
