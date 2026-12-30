// An accelerating sheet in local channel coordinates. Differential velocities
// stretch the bands of cooler crust as they fall. The advection coordinates
// are periodic through the seam, including each tributary.
void main(){
  float x=mat.x,lip=mat.y,w=mat.z,base=mat.w;
  float slope=tone.x,bend=tone.y,speed=tone.z,seed=tone.w;
  vec2 p=P;
  float y=p.y-lip;
  float xshift=key==5?-.047:(key==4?-.043:key==1?.033:key==6?-.045:0.);
  float shift=x+xshift*y-bend*exp(-max(0.,y)/5.5);
  float local=(p.x-shift)/w;
  float drop=y-slope*clamp(local,-.5,.5);
  float pool=base;
  if(key==1)pool=p.x>546.?546.6:565.;
  if(key==3)pool-=.197*(p.x-1054.);
  if(key==4)pool-=.169*(p.x-1027.);
  if(key==5)pool=clamp(562.+max(p.x-1005.,0.)*1.8,562.,574.);
  if(key==7)pool-=.175*(p.x-1142.);
  float fall=pool-p.y;
  if(drop< -3.||fall< -.3||abs(local)>.92)discard;
  vec3 original=source(p);
  float arc=clamp(drop/(base-lip),0.,1.);
  float along=(sqrt(max(0.,drop)+16.)-4.)*.1619;
  float width=1.+.19*exp(-max(drop,0.)*.12)+.147*arc*arc;
  float turbulence=.026*sin(5.*A+seed+drop*.076)+.028*sin(9.*A+seed*.5-drop*.033);
  float u=local/width+.78*turbulence;
  // Curved laminar strands follow broad folds in the sheet. Cooler
  // streaks, diffuse red pockets and narrow hot filaments advect separately.
  float speed1=floor(speed*.49+.5);
  vec2 path=vec2(u*.87+seed*.356,along*.54+seed*.13-speed1*T);
  float pressure=noise4(path).a;
  float bends=noise4(path*vec2(.75,.53)+vec2(seed,T*(.53*speed1-2.))).a;
  float ribbon=u+.078*(bends-.5)+.029*(pressure-.5)+.012*sin(9.*arc-5.*A);
  float line=ribbon*w*.138+seed*.63;
  float vein=.5+.5*cos(tau*line);
  float hotband=.5+.5*cos(tau*line*1.97-1.6);
  float darkband=noise4(vec2(.85*ribbon+.7*seed,along*.73-seed-(speed-2.)*T)).a;
  float glow=noise4(vec2(1.13*ribbon+.5*seed,along*.96+seed-speed*T)).a;
  float wave=noise4(vec2(1.84*ribbon+.71*seed,along*.59+seed-(speed-3.)*T)).a;
  float flow=pressure*.21+glow*.34+wave*.18+darkband*.27;
  float streak=.72*sq(vein)+.28*sq(hotband);
  // Hot nodules and darker slivers track the same falling material.
  float lane=floor(line+.5);
  float id=fract((lane+seed*3.4)*.618034);
  float phase=along*.72+id*4.7-(speed1+floor(id*2.))*T;
  float drift=fract(phase)-.5;
  float nodule=exp(-sq(drift/.087)-sq((line-lane)*4.5));
  float caustic=.5+.5*cos(tau*(along*.81-(speed1+1.)*T+1.7*id));
  float coolstrip=exp(-sq((fract(phase+.29)-.5)/.119)-sq((line-lane-.146)*3.1));
  float river=.045+.29*streak+.686*flow+.082*wave+.28*nodule-.208*coolstrip*sqrt(vein)+.065*(caustic-.5)*vein;
  river+=.106*sat((original.g-.26)*1.26)+.23*exp(-sq((drop-1.)/4.5));
  river+=.099*smoothstep(.85,1.,arc);
  float middle=1.-sq(sat(abs(u)*1.93));
  float e=sat(river+.05*middle);
  vec3 magma=mix(vec3(.942,.15,.057),vec3(1.,.507,.059),smoothstep(.23,.538,e));
  magma=mix(magma,vec3(1.,.816,.208),smoothstep(.50,.805,e));
  magma=mix(magma,vec3(1.,.985,.664),smoothstep(.737,1.,e));
  float opacity=smoothstep(-2.,2.3,drop)*smoothstep(-.2,2.1,fall)*rev(.39,.60,abs(u));
  float spill=smoothstep(.54,.87,original.r)*smoothstep(.14,.42,original.r-original.b);
  if(key==6)spill*=smoothstep(0.,1.8,p.y-(414.+.58*abs(p.x-1142.)-.49*(p.x-1142.)));
  if(key==1)opacity*=rev(.72,1.08,arc)*.51+.49;
  vec3 hot=mix(original,magma,.86);
  float steam=smoothstep(.61,1.,arc);
  hot=mix(hot,vec3(1.,.665,.331),steam*.286);
  frag=vec4(hot,opacity*spill*strength);
}
