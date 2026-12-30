// x, width, heights at the two suspension points, length, shear, lag, wind gain.
const banner=[
  [45,119,139,139,281,0,0,.94],
  [1508,119,139,139,281,0,.92,.89]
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
  const nx=19,ny=38;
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
    const side=1;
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
        const x=scale*h*(.159*drift+.0039*f*arc+.009*v*main);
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
      out[p]=xyz[j]+q*(xyz[j]-x0-w*.5);
      out[p+1]=xyz[j+1]+q*(xyz[j+1]-y0-h*.36);
      out[p+2]=z;out[p+3]=k;out[p+4]=u;out[p+5]=(.0828+v*.9172);
      out[p+6]=u;out[p+7]=v;
    }
    return out;
  }
  return at
}
const cloth=banner.map((_,i)=>clothGrid(i));
