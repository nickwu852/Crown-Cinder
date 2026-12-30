void main(){
  if(covered(P))discard;
  vec4 m=masks(P);
  if(view<3&&m.g>.5)discard;
  vec2 d=P-mat.xy;
  d=vec2(dot(d,tone.xy),dot(d,vec2(-tone.y,tone.x)))/mat.z;
  d.y/=mat.w;
  float r2=dot(d,d);
  float e=tone.z,s=tone.w;
  vec3 rgb=vec3(0.);
  if(key==0){
    float core=exp(-r2*1.53);
    float air=exp(-r2*.245)*.47;
    rgb=(vec3(1.,mix(.251,.73,s),.125)*core*1.83+vec3(1.,.237,.051)*air)*e;
  }
  if(key==1||key==3){
    vec2 q=abs(d);
    float rays=exp(-q.x*1.82-q.y*15.)+.88*exp(-q.y*1.65-q.x*17.);
    float point=exp(-r2*6.)*.82;
    float aura=exp(-r2*1.7)*.209;
    if(key==1)rgb=vec3(1.,.871,.658)*(1.27*rays+point+aura)*e;
    else rgb=vec3(.75,.771,1.)*(.71*rays+point+.20*exp(-r2*.4))*e*m.b;
  }
  if(key==2){
    if((P.x>1053.&&P.x<1532.&&P.y>236.)||(P.x>1500.&&P.y<235.))discard;
    rgb=mix(vec3(.69,.667,1.),vec3(1.,.714,.289),s)*(exp(-r2*1.9)+.2*exp(-r2*.31))*e;
  }
  frag=vec4(rgb,1.);
}
