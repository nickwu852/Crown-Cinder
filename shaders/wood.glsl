// The waterwheel turns inside the painted hub and flume. Solve the visible
// cylinder wall analytically so the bucket spacing foreshortens at both ends.
vec3 mill(vec3 base,vec2 p) {
  vec2 d=p-vec2(1202.1,486.5);
  if(d.x>28.+max(0.,-d.y-12.)*.53||d.y>58.||
    (d.x>-17.&&d.y>0.)||(d.x>-31.&&d.y>42.))return base;
  vec2 q=d/vec2(48.0,63.0);
  float r=length(q),spin=A*.625+.014*sin(A*2.);
  // The 8 spokes and 16 buckets are rotationally symmetric.
  vec3 bark=vec3(.52,.318,.18);
  if(r<.78&&r>.182) {
    float angle=atan(q.y,q.x)+spin;
    float dist=abs(fract(angle*8./tau+.5)-.5)*r*41.;
    vec3 under=vec3(.145,.123,.125)+.011*sin(dot(d,vec2(.63,.27)))+.052*r;
    vec3 timber=bark*(.60+.38*r+.20*sin(angle*8.))+.13*exp(-sq((dist-1.9)*1.3));
    vec3 spokes=mix(under,timber,rev(2.,3.,dist));
    base=mix(base,spokes,smoothstep(.182,.216,r)*rev(.731,.782,r));
  }
  if(q.x<0.&&abs(q.y)<.97) {
    float left=-sqrt(1.-q.y*q.y)*48.-21.6;
    float u=d.x-left;
    if(u<21.&&u>0.) {
      float s=asin(q.y)*16./tau-spin*16./tau;
      float v=fract(s);
      float fold=smoothstep(.47,.54,v)*rev(.61,.71,v);
      float gl=exp(-sq((v-.49)*16.));
      float rim=rev(1.,3.7,u)+smoothstep(16.8,20.5,u);
      float sun=sat(.27-.7*q.y);
      vec3 wood=mix(vec3(.23,.108,.05),bark*1.33,v*.78)*(.68+.68*sun);
      wood+=vec3(.27,.14,.07)*(rim+fold)+vec3(.76,.64,.48)*gl*(.59+.37*sun);
      wood+=sun*vec3(.16,.09,.04)+.019*sin(4.13*u);
      base=mix(base,wood,smoothstep(0.,1.5,u)*rev(18.8,21.,u)*rev(.88,.97,abs(q.y)));
    }
  }
  return base;
}
vec3 brook(vec3 base){
  if(P.y<599.||masks(P).b<.25)return base;
  float water=smoothstep(.063,.285,base.b-base.r)*smoothstep(.28,.6,base.g);
  vec2 d=P-vec2(857.,598.);
  float scale=1.+.0065*d.y;
  vec2 uv=vec2(d.x*.0017,d.y*.018/scale);
  vec4 ripple=noise4(uv-vec2(T,2.*T));
  vec4 chop=noise4(uv*vec2(.67,2.33)+vec2(-T,-4.*T));
  float ring=sin(length(vec2(d.x*.14,d.y))*.37-12.*A+ripple.g*2.);
  float glimmer=smoothstep(.77,1.12,.61*ripple.g+.45*chop.b+.155*ring);
  float glints=.12*(ripple.g-.5)+.08*(chop.b-.5)+.032*ring+.43*glimmer;
  return base+vec3(.69,1.,1.)*glints*water;
}
void main(){
  if(occluded(P)){frag=vec4(0.,0.,0.,1.);return;}
  vec3 c=source(P);
  if(switches.x>.5&&P.x>533.&&P.x<1285.){
    if(bbox(P,vec4(1125,421,1255,550)))c=mill(c,P);
    if(P.y>598.&&P.y<718.)c=brook(c);
    if(bbox(P,vec4(676,547,1070,641))){
      vec2 d=P-vec2(853.,592.);
      vec4 n=advect(P/222.,vec2(.11,-.25),T*9.);
      float foam=gaussian(d,vec2(117.,21.))*smoothstep(.38,.76,n.g);
      float spray=gaussian(d,vec2(129.,31.))*sat(n.r-.26);
      c=mix(c,vec3(.88,.986,1.),.33*foam+.35*spray);
    }
  }
  if(switches.z>.5){
    // Dappled illumination from a single origin in the left-hand oak.
    vec2 d=P-vec2(274.,-99.);
    float angle=d.x/max(1.,d.y),beam=exp(-sq((angle-1.016)*1.89));
    vec4 slit=noise4(vec2(angle*.62+.016*sin(A)+.008*cos(A*3.),.23+.034*sin(A*2.)));
    float sun=beam*rev(170.,897.,d.y)*max(0.,.56*slit.r+.48*slit.g+.14*slit.b-.33);
    float pulse=.87+.093*sin(A*2.)+.09*cos(A*5.);
    vec3 warm=vec3(1.,.816,.362);
    c+=warm*sun*(.39+.17*pulse)*strength;
    if(P.y>464.){
      vec4 leaf=noise4(P/639.+vec2(.012,.019)*sin(A*3.)+.006*sin(5.*A+P.x*.008));
      float dap=(smoothstep(.28,.66,leaf.g)-.51)*.10;
      c+=warm*dap*smoothstep(.39,.84,c.r)*smoothstep(464.,655.,P.y);
    }
  }
  if(switches.w>.5){
    vec2 d=vec2(P.x<836.?P.x-225.:P.x-1452.,P.y-208.);
    float wave=sin(8.*A+sign(P.x-836.)*.8)+.44*sin(17.*A+P.y*.012)+.17*cos(43.*A);
    float spill=gaussian(d,vec2(63.,66.))+.78*gaussian(d,vec2(118.,114.));
    c+=vec3(1.,.56,.118)*(.103+wave*.061)*spill;
  }
  frag=vec4(grade(c),1.);
}
