// Static actors, their contact shadows and the illustrated match interface.
void main(){
  if(key==4){
    vec4 ui=textureLod(board,P/dims,0.);
    if(ui.a<.002)discard;
    frag=ui;return;
  }
  if(key==3){
    vec2 d=P-mat.xy;
    float fog=gaussian(d-vec2(6.,-2.),mat.zw);
    float contact=gaussian(d-vec2(-27.,0.),vec2(31.,5.8))+gaussian(d-vec2(27.,0.),vec2(31.,5.8));
    float shadow=.48*fog+.46*contact+.125*gaussian(d,mat.zw*vec2(1.57,1.4));
    frag=vec4(world==2?vec3(.033,.019,.153):vec3(.107,.05,.097),sat(shadow));return;
  }
  vec2 uv=(P-mat.xy)/mat.zw;
  vec2 s=(tone.xy+tone.zw*uv)/vec2(2172.,724.);
  vec4 ink=key==2?textureLod(rivals,s,0.):textureLod(hero,s,0.);
  if(ink.a<.08)discard;
  // Remap the alpha of translucent edge pixels only. The body colours and
  // silhouettes stay the same in every frame of the animation.
  ink.a=smoothstep(.08,.84,ink.a);
  float bounce=pow(uv.y,3.1);
  vec3 light=world==0?vec3(.099,.046,.011):world==1?vec3(.058,.061,.082):vec3(.095,.019,.162);
  ink.rgb+=light*bounce*step(.08,ink.r);
  frag=ink;
}
