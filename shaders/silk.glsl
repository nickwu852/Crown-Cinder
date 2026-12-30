// Silk, embroidered gold thread and the rigid rail share one atlas.
void main(){
  vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));N*=sign(N.z);
  vec4 cloth=textureLod(standard,mat.xy,0.);
  if(cloth.a<.006)discard;
  if(key==2){frag=vec4(grade(cloth.rgb),cloth.a);return;}
  float gilt=smoothstep(.076,.31,cloth.g-cloth.b)*smoothstep(.16,.49,cloth.g);
  float diffuse=dot(N,normalize(vec3(-.63,-.26,.77)));
  float highlight=pow(sat(dot(N,normalize(vec3(-.31,-.16,1.)))),22.);
  float valley=.5+.5*sin(17.*mat.z+2.*mat.w+pos.z*.065);
  float weave=(rnd(floor(P*2.))-.5)*.06;
  float brightness=.56+.59*diffuse+.09*valley-.078*exp(-mat.w*14.);
  vec3 c=cloth.rgb*(brightness+weave);
  c+=vec3(.31,.18,.07)*gilt*highlight+vec3(.115,.127,.249)*highlight*(1.-gilt);
  frag=vec4(grade(c),cloth.a);
}
