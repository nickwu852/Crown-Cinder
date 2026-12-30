// Nested curtains of light, sampled at two distances through the open dome.
vec3 curtain(vec2 p,float offset,float depth) {
  float x=(p.x-836.)*.006;
  float curl=sin(2.17*x+offset+1.84*sin(A+offset+.49*x)+2.*A);
  float ribbon=sin(.98*x+offset-A+.46*curl);
  float wave=sin(3.23*x+1.82*ribbon+2.*A+offset);
  float lo=295.+ribbon*51.+wave*18.+curl*7.+depth*60.;
  float dist=lo-p.y;
  float v=sat(dist/178.);
  vec2 f=vec2((x+.39*v)*.223+offset+.12*sin(A+offset+.9*x),.11*v+.16*sin(A));
  vec4 n=noise4(f);
  float pillars=sat(.32*n.g+.43*n.r+.27*n.b+.27*noise4(f*vec2(3.6,.5)).b-.123);
  float a=exp(-sq((dist-22.)/62.))*smoothstep(-12.,12.,dist);
  float b=exp(-sq((dist-8.)/18.));
  float high=exp(-sq((dist-67.)/96.));
  vec3 body=mix(vec3(.12,.87,.757),vec3(.515,.224,.883),v);
  vec3 light=.53*a*body+b*vec3(.041,.214,.29)+high*vec3(.21,.14,.43);
  return light*pillars*(.56+.37*cos(x*2.+A+offset))*(1.-depth*.37);
}
void main(){
  if(occluded(P)){frag=vec4(0.,0.,0.,1.);return;}
  vec3 c=source(P);
  vec2 q=P-vec2(836.,258.);
  if(switches.y>.5&&P.y<478.&&masks(P).g>.05){
    float soften=smoothstep(0.,.21,(1.-length(q/vec2(524.,456.))))*rev(388.,477.,P.y);
    vec3 veil=curtain(P,1.,0.)+curtain(P,2.54,1.);
    c+=strength*soften*(1.-smoothstep(.327,.885,c.r))*veil;
  }
  if(switches.x>.5) {
    float radiance=.92+.08*sin(A*5.);
    float halo=gaussian(q,vec2(108.));
    c+=vec3(.29,.105,.526)*halo*radiance;
    vec2 d=P-vec2(836.,806.);
    float shine=gaussian(d,vec2(126.,70.))+.30*gaussian(d,vec2(43.,126.));
    c+=vec3(.202,.08,.271)*shine*(.73+.27*sin(A*5.+.019*P.y));
  }
  if(switches.w>.5){
    float signX=sign(P.x-836.);
    vec2 p=vec2(abs(P.x-836.),P.y);
    float u=.5+.25*sin(A*4.+signX)+.14*sin(A*9.+signX)+.11*cos(A*21.);
    c+=vec3(.42,.154,.657)*gaussian(p-vec2(671.,202.),vec2(72.,87.))*u;
    c+=vec3(.367,.154,.797)*gaussian(p-vec2(610.,664.),vec2(66.,83.))*(.53+.36*sin(4.*A-signX));
    c+=vec3(.297,.226,.472)*gaussian(P-vec2(1151.,178.),vec2(66.))*(.76+.17*cos(3.*A));
  }
  frag=vec4(grade(c),1.);
}
