// All coordinates refer to the 1672 x 941 artboards, from the upper left.
const W=1672,H=941,TAU=Math.PI*2,LOOP=24;
const {sin,cos,exp,sqrt,PI,abs,max,min,floor}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,u)=>a+(b-a)*u;
function seeded(s){
  return ()=> ((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
}

// Periodic turbulence fields for the cloud volumes and molten rock.
// Build one immutable texture, so noise is stable regardless of frame rate.
function fields(){
  const dim=512, n=dim*dim, data=new Uint8Array(n*4), r=seeded(1973);
  const v=new Float32Array(n),u=new Float32Array(n),z=new Float32Array(n);
  for (let scale=4;scale<=512;scale*=2){
    const tile=Float32Array.from({length:scale*scale},()=>r()-.5),mask=scale-1;
    const f=Float32Array.from({length:dim},(_,j)=>{let t=j*scale/dim%1;return t*t*t*(t*(t*6-15)+10)});
    const w1=(4/scale)**.63, w2=scale<16?0:(16/scale)**.65;
    const w3=scale<32?0:(32/scale)**.65;
    for(let y=0,i=0;y<dim;y++){
      let j=floor(y*scale/dim), a=j*scale,b=((j+1)&mask)*scale;
      for(let x=0;x<dim;x++,i++){
        let l=floor(x*scale/dim),h=(l+1)&mask;
        let d=mix(mix(tile[a+l],tile[a+h],f[x]),mix(tile[b+l],tile[b+h],f[x]),f[y]);
        const atten=scale>=128?.12:scale>=64?.62:1;
        v[i]+=d*w1*atten;u[i]+=d*w2*atten;z[i]+=d*w3*atten;
        if(scale===4)data[4*i+3]=clamp(127+d*240,0,255);
      }
    }
  }
  for(let i=0;i<n;i++){
    data[4*i]=clamp(127+v[i]*153,0,255);
    data[4*i+1]=clamp(127+u[i]*157,0,255);
    data[4*i+2]=clamp(127+z[i]*164,0,255);

  }
  return data;
}

function mattes(){
  // R masks the skyline. G holds foreground cutouts. B delimits the night sky.
  // A holds the distant hot river. The character art never needs resampling.
  const buf=new Uint8Array(W*H*4);
  function fill(c,path,n=255){
    let lo=H,hi=0;
    for(let i=1;i<path.length;i+=2){lo=min(lo,path[i]);hi=max(hi,path[i])}
    for(let y=max(0,floor(lo));y<min(H,hi);y++){
      const hits=[];
      for(let a=0,b=path.length-2;a<path.length;b=a,a+=2){
        const ay=path[a+1],by=path[b+1];
        if((ay>y+.5)!=(by>y+.5))hits.push(mix(path[a],path[b],(y+.5-ay)/(by-ay)));
      }
      hits.sort((a,b)=>a-b);
      for(let j=0;j<hits.length;j+=2)for(let x=max(0,Math.round(hits[j]));x<min(W,hits[j+1]);x++)buf[(y*W+x)*4+c]=n;
    }
  }
  fill(0,skyline);
  fill(2,[1151,170,1151,68,1156,49,1168,30,1185,14,1205,2,1212,0,1249,0,1278,20,1295,40,1302,65,1301,151,1291,164,1261,174,1231,167,1198,166,1174,155]);
  fill(3,[1102,469,1120,470,1141,456,1184,467,1184,481,1156,480,1126,477,1105,498,1100,535,1095,526]);
  fill(3,[954,463,1029,459,1033,480,998,483,969,493,958,479]);
  fill(3,[482,438,563,442,563,451,534,458,516,455,486,448]);
  fill(3,[694,301,738,294,758,293,748,309,710,311,693,321]);
  fill(3,[1000,327,1068,320,1067,327,1000,337]);
  return buf;
}
