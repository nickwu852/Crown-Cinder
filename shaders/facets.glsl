// Hand-modelled leaves, birds, brass rings and crystal facets.
void main(){
  if(occluded(P))discard;
  if(key==1&&masks(P).r<.5)discard;
  vec3 c=tone.rgb;
  if(key==2){
    vec3 n=normalize(mat.xyz);
    vec3 sun=normalize(vec3(-.54,-.77,.69));
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    float glint=pow(sat(dot(r,sun)),18.)+.32*pow(sat(dot(r,normalize(vec3(.41,.2,.56)))),12.);
    float satin=smoothstep(.14,.97,r.z)*.32+.27*rev(-1.,.39,r.y);
    float lush=pow(1.-abs(clamp(n.z,-1.,1.)),2.);
    c*=.41+.31*max(0.,dot(n,sun))+satin+.16*lush;
    c+=vec3(.87,.735,.46)*glint+vec3(.086,.013,.11);
    c+=vec3(.075,.052,.173)*pow(max(.0,r.y),5.);
    c*=mat.w;
  }
  if(key==3){
    float f=1.-smoothstep(.0,.05,min(min(mat.x,mat.y),1.-mat.x-mat.y));
    c+=vec3(.23,.142,.20)*f;
    c+=vec3(.12,.095,.185)*smoothstep(.0,.68,mat.z);
  }
  frag=vec4(grade(c),tone.a);
}
