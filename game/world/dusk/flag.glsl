void main(){
  // Use the deformed 3D normals for directional light and the reflection on gilt.
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  vec3 N=normalize(cross(dx,dy));N*=sign(N.z);
  vec2 uv=mat.xy;
  int k=key;
  float sd=hemD(k,uv);
  float opacity=smoothstep(-.25,.81,sd)*nearStone(k,P);
  if(k>=2)opacity*=smoothstep(0.,4.,sd)*rev(.555,.67,mat.w);
  if(opacity<.002||covered(P))discard;
  vec3 textile=source(uv);
  float gilt=smoothstep(.064,.24,textile.g-textile.b)*smoothstep(.255,.53,textile.g);
  float dir=(k==1||k==4)?-1.:1.;
  float fire=dot(N,normalize(vec3(.76*dir,.38,.46)));
  float weave=smoothstep(.01,.22,mat.w);
  float highlight=pow(sat(dot(N,normalize(vec3(-.37*dir,.13,1.)))),21.);
  float dark=(fire-.487)*.64+min(0.,N.z-1.)*.28;
  float edge=sat(.65-abs(N.x))*smoothstep(.08,.52,abs(N.x));
  float fade=(.68+strength*.32)*weave*(k<3?1.:.81);
  float pulse=.91+.09*sin(A*7.+pos.y*.007);
  vec3 rim=vec3(.195,.075,.023)*(edge+pos.z*.004);
  vec3 gold=(.28*highlight-.05)*gilt*vec3(1.,.81,.44);
  vec3 c=textile*(1.+dark*fade)+fade*(rim+gold)*pulse*(view==1&&k>2?.2:1.);
  frag=vec4(c,opacity);
}
