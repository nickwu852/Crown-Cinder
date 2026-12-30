
// Source textile border in artboard coordinates. The UV map is trimmed to the hem.
float hem(float u, vec4 h,float tip,float center,float wing){
  return u<wing?mix(h.x,h.y,u/wing):u<center?mix(h.y,tip,(u-wing)/(center-wing)):
     u<1.-wing?mix(tip,h.z,(u-center)/(1.-wing-center)):mix(h.z,h.w,(u-1.+wing)/wing);
}
float hemD(int k,vec2 p){
  vec2 X,Tops;
  float endY,h;
  if(k==0){X=vec2(71.55,132.45);Tops=vec2(174.5,189.8);h=1.4;}
  else if(k==1){X=vec2(1539.5,1601.);Tops=vec2(189.5,174.5);h=-1.75;}
  else if(k==2){X=vec2(853.3,902.4);Tops=vec2(185.,183.6);h=-.2;}
  else if(k==3){X=vec2(158.65,310.45);Tops=vec2(670.7,663.5);h=-1.61;}
  else{X=vec2(1361.1,1512.1);Tops=vec2(663.4,670.5);h=-.32;}
  float width=X.y-X.x,ev=(p.y-.5*(Tops.x+Tops.y))/(k<2?187.:k==2?79.:244.);
  float s=(p.x-ev*h-X.x)/width,u=sat(s);
  if(k==0)endY=hem(u,vec4(319.,309.1,319.6,331.6),358.4,.54,.13);
  else if(k==1)endY=hem(u,vec4(327.,317.1,307.6,318.4),355.2,.49,.127);
  else if(k==2)endY=249.-13.4*(1.-2.*abs(u-.5));
  else if(k==3)endY=hem(u,vec4(872.,849.,835.,855.),906.3,.521,.148);
  else endY=hem(u,vec4(850.,831.,844.,860.),899.,.494,.145);
  return min(min(width*min(s,1.-s),p.y-mix(Tops.x,Tops.y,u)),(endY-p.y)*.68);
}
float nearStone(int k,vec2 p){
  if(k<3)return 1.;
  if(k==3)return rev(0.,8.,p.y-891.-clamp(.61*(p.x-177.),-17.,13.));
  return min(rev(0.,9.,p.y-891.+clamp(.77*(p.x-1441.),-10.,37.)),rev(0.,9.,p.x-1499.+(p.y-853.)*.82));
}
