// All coordinates refer to the 1672 x 941 artboards, from the upper left.
const W=1672,H=941,TAU=Math.PI*2,LOOP=24;
const {sin,cos,exp,sqrt,PI,abs,max,min,floor}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,u)=>a+(b-a)*u;
function seeded(s){
  return ()=> ((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
}

// Periodic turbulence fields for clouds, water and shafts of light.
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

  // R is Highspire's open air. The narrow gaps around the gilded spires
  // keep the vapour and the distant flock behind the palace.
  fill(0,[274,0,1393,0,1402,35,1422,29,1447,50,1461,89,1458,100,1473,108,1471,204,
    1440,208,1407,189,1370,209,1339,225,1304,211,1270,221,1254,230,1236,171,
    1210,239,1201,216,1183,132,1168,192,1152,203,1143,148,1125,88,1110,154,
    1101,148,1091,97,1081,146,1067,127,1048,9,1027,110,1012,86,1002,132,994,88,
    977,158,962,151,950,189,929,113,908,183,889,203,874,151,855,216,811,224,
    775,206,743,194,714,208,684,202,663,223,617,233,570,218,549,201,492,222,
    455,246,420,259,364,235,340,251,307,275,263,285,194,277,195,136,212,102,
    213,84,242,39,273,31]);
  // G is Lyra's sky. Follow the oval opening, the cloud banks and city.
  fill(1,[530,0,1142,0,1195,37,1246,87,1295,151,1330,235,1333,247,
    1311,272,1300,334,1282,342,1275,316,1261,355,1245,304,1222,384,1200,363,
    1177,371,1167,416,1146,433,1100,428,1061,451,1011,475,985,476,975,442,
    962,470,920,474,815,483,721,478,639,462,555,458,534,426,513,387,502,402,
    471,392,442,353,399,337,363,314,326,329,332,249,360,172,382,130,412,92,
    472,40]);
  // B contains articulated cascades in Whispering Wood. Keep the rocks,
  // little bridge, lily pads and mill supports dry.
  fill(2,[796,371,939,371,920,382,911,396,912,448,863,451,844,437,817,437,817,393]);
  fill(2,[848,449,971,445,948,477,944,564,955,572,927,594,762,592,770,567,
    790,565,799,506,813,479,850,464]);
  fill(2,[783,476,799,470,788,502,777,559,755,559,765,515]);
  fill(2,[1189,486,1207,485,1194,543,1195,556,1172,557]);
  fill(2,[891,689,1067,679,1001,701,883,708]);
  fill(2,[559,612,683,602,744,598,996,602,1046,611,1164,616,1216,639,
    1191,696,1165,679,1048,687,985,705,810,701,734,694,674,677,593,677]);
  // A segments Highspire's upper and lower cascades at the viaducts.
  fill(3,[884,385,979,381,965,391,955,409,953,446,879,446]);
  fill(3,[896,506,907,486,929,471,952,470,981,499,977,529,928,549,889,574]);
  fill(3,[570,482,609,485,615,550,592,549,588,518]);
  fill(3,[645,490,674,492,661,549,655,602,626,606,630,518]);
  return buf;
}
