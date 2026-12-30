// Advect two low-amplitude cloud banks at different scales. The painted
// mountain ridge, towers and crenellations occlude them in their own masks.
vec3 vapour(vec3 base){
  vec3 c=base;
  float sky=masks(P).r;
  if(sky>.0){
    vec4 n=advect(P/vec2(1280.,720.)+vec2(.07,.71),vec2(.24,-.018),T);
    vec4 h=advect(P/vec2(1208.,572.)+vec2(.24,.5),vec2(.18,-.01),T);
    vec4 detail=advect(P/vec2(334.,258.)+vec2(.33,.5),vec2(.89,-.02),T);
    float wake=.34*n.r+.23*n.g+.16*h.b+.17*h.r+.122*detail.g+.069*detail.b;
    float shine=smoothstep(.47,.83,wake);
    float border=rev(181.,246.,P.y);
    float w=smoothstep(.61,.79,wake);
    c=mix(c,mix(vec3(.66,.788,.998),vec3(1.,.999,.972),shine),
          sky*border*w*.50*strength);
    c+=sky*vec3(.04,.028,.005)*(n.g-.43)*border;
  }
  if(P.y>370.&&P.y<643.&&P.x>213.&&P.x<1465.){
    float h=gaussian(P-vec2(716.,598.),vec2(402.,80.))+
       gaussian(P-vec2(1265.,492.),vec2(222.,58.));
    vec4 v=advect(P/vec2(860.,550.)+vec2(.4,.34),vec2(.22,-.067),T*1.);
    float haze=smoothstep(.36,.78,v.r*.62+.46*v.g);
    float air=(1.-smoothstep(.56,.85,c.r))*smoothstep(.06,.2,c.b-c.r)*smoothstep(.49,.84,c.b);
    c=mix(c,vec3(.955,.94,1.),h*air*(.39*haze)*strength);
  }
  return c;
}
void main(){
  if(occluded(P)){frag=vec4(0.,0.,0.,1.);return;}
  vec3 c=source(P);
  if(switches.y>.5)c=vapour(c);
  if(switches.w>.5){
    vec2 r=P-vec2(152.,-6.);
    float ca=r.x/max(1.,r.y);
    float m=exp(-sq((ca-1.36)*1.01));
    vec4 n=noise4(vec2(ca*.49+.021*cos(A),.89+.012*sin(2.*A)));
    float glimmer=.55*n.g+.35*n.r+.10*sin(5.*A);
    float beam=m*rev(130.,790.,r.y)*(.12+.16*glimmer)*smoothstep(184.,279.,P.x);
    c+=vec3(1.,.803,.51)*beam*strength;
    c+=smoothstep(.67,.94,c.r)*vec3(.054,.038,.01)*(.34+.57*sin(3.*A+P.x*.009+P.y*.004));
  }
  // Falloff on the columns below the two hanging banners.
  if(switches.x>.5){
    vec2 d=vec2(P.x<836.?P.x-123.:P.x-1579.,P.y-261.);
    c*=1.-.34*exp(-(pow(abs(d.x/74.),4.)+pow(abs(d.y/149.),6.)));
  }
  frag=vec4(grade(c),1.);
}
