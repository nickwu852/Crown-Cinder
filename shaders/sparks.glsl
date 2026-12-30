// Screen-space light scattering only. Stars are masked by the observatory arch.
void main(){
  if(occluded(P))discard;
  if((key==3||key==4)&&masks(P).g<.5)discard;
  vec2 d=P-mat.xy;
  d=vec2(dot(d,tone.xy),dot(d,vec2(-tone.y,tone.x)))/mat.z;
  d.y/=mat.w;
  float r=dot(d,d),e=tone.z,s=tone.w;
  vec3 c;
  if(key==0){
    c=mix(vec3(.991,.51,.127),vec3(1.,.88,.51),s)*(exp(-1.6*r)+.21*exp(-.31*r));
  }else if(key==4){
    // An asymmetric tail. Local x measures distance behind the meteor head.
    float k=1.-smoothstep(.0,1.,d.x);
    float line=exp(-sq(d.y)*2.17)*k*k*smoothstep(-.007,.005,d.x);
    float haze=exp(-sq(d.y)*.19)*k*k*smoothstep(-.021,.024,d.x);
    float head=exp(-sq(54.*d.x)-sq(d.y*.49));
    c=mix(vec3(.58,.29,1.),vec3(.25,.73,1.),s)*(line*1.23+haze*.45)+vec3(1.,.93,1.)*head;
  }else if(key==5){
    c=vec3(.72,.866,1.)*(1.35*exp(-r*1.6)+.20*exp(-r*.37));
  }else if(key==6){
    c=mix(vec3(.573,.178,1.),vec3(.083,.758,1.),s)*exp(-r*1.82);
  }else{
    vec2 q=abs(d);
    float rays=exp(-q.x*1.67-q.y*14.)+.87*exp(-q.y*1.59-q.x*15.);
    float point=exp(-r*7.);
    float aura=exp(-r*1.05)*.227;
    vec3 tint=key==1?vec3(1.,.805,.522):mix(vec3(.49,.624,1.),vec3(.90,.743,1.),s);
    c=tint*(1.34*rays+point+aura);
  }
  frag=vec4(c*e,1.);
}
