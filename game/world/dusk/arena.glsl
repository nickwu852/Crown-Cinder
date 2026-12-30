
// A high, dark deck and a nearer sunlit bank move at different rates.
// The lit side of each cloud samples the optical depth toward the eclipse.
vec3 sky(vec2 p,vec3 base,float stencil){
  vec2 sun=vec2(847.55,83.55),d=p-sun;
  float r=length(d);
  if(r<74.||stencil<.001)return base;
  vec2 dir=-d/r;
  vec2 uv=(p+vec2(311.,-107.))/vec2(856.,545.);
  vec2 v=vec2(53.,-3.2)/vec2(856.,545.);
  vec3 bank=advect(uv,v,T+.139).rgb;
  vec3 far=advect(uv*.655+.19,v*.301,T+.632).rgb;
  vec3 fwd=advect(uv+dir*vec2(.013,.024)+vec2(.0,.013),v,T+.139).rgb;
  vec3 back=advect(uv-dir*vec2(.008,.016),v,T+.139).rgb;
  float edge=dot(bank,vec3(.73,.20,.07));
  float dark=smoothstep(.427,.679,edge);
  float light=sat((edge-dot(fwd,vec3(.73,.20,.07)))*4.1+
                  .16*(1.-smoothstep(.38,.68,back.r)));
  float room=smoothstep(76.,194.,r)*stencil*strength;
  float rad=sat(1.12-(r-155.)/680.);
  vec3 tint=mix(vec3(.16,.079,.196),vec3(.67,.171,.195),rad*rad);
  vec3 dense=base*.34+tint*.58+vec3(.033,.012,.027);
  vec3 edgeLight=vec3(.254,.106,.093)*(.4+rad*.97)*light;
  float scatter=dot(far-vec3(.5),vec3(.34,.22,.11));
  vec3 up=base+vec3(.32,.146,.20)*scatter;
  vec3 result=mix(up,dense+edgeLight,dark*.57);
  // Finer upper wisps occasionally catch firelight.
  result+=vec3(.14,.069,.074)*light*smoothstep(.28,.57,edge)*rev(.54,.68,edge);
  return mix(base,result,room);
}
vec3 corona(vec2 p,vec3 base){
  vec2 d=(p-vec2(847.55,83.55))/vec2(1.,.96);
  float r=length(d),delta=r-56.25;
  if(delta< -23.||delta>78.)return base;
  float th=atan(d.y,d.x);
  float u=th/tau+.5;
  vec3 flame=noise4(vec2(u*2.-T,.3+delta*.008-T*2.)).rgb;
  float tongue=sin(13.*th+4.*A+flame.g*3.+.62*sin(21.*th-3.*A));
  float rays=sin(56.*th+3.*A+.98*sin(16.*th-A))*.44+.56;
  float spots=.43+.22*tongue+.35*flame.b;
  float cool=.5+.5*sin(7.*th-5.*A+flame.r*6.);
  float n=delta-.35*tongue-.5*flame.b;
  float glitter=exp(-abs(n)*.51)*sq(sat(flame.g*1.53-.42));
  float plasma=exp(-abs(delta+1.4)*.166)*spots;
  float outer=exp(-max(0.,n)*(.059+.047*cool))*smoothstep(.0,6.,delta);
  float flick=outer*(.25+.67*spots+.44*rays+.19*flame.g);
  float wink=.39*sin(2.*A)+.20*sin(9.*A+.04*r)+.21*cos(13.*A-4.*th);
  vec3 light=vec3(.44,.168,.062)*plasma+vec3(.73,.63,.38)*glitter;
  light+=vec3(.44,.181,.066)*flick*(.72+wink*.31)+vec3(.33,.12,.025)*wink*exp(-.054*abs(n));
  light+=vec3(.65,.41,.08)*exp(-abs(n+2.)*.51)*pow(sat(.62*tongue+.36),5.);
  return base+light*strength*.59*smoothstep(-22.,-5.,delta)*rev(47.,78.,delta);
}
// Wall material exposed behind the swinging fabric, lit from below.
// The top anchors remain the original metal crossbars.
vec3 underCloth(vec2 p,vec3 base,int k){
  float sd=hemD(k,p);
  if(sd< -8.5)return base;
  float grain=noise4(p/97.).g;
  float wall=.5+.5*cos(p.x*.176+sin(.07*p.y));
  float seam=1.-.39*exp(-sq(28.*(fract((p.y+p.x*.066)/39.)-.51)));
  vec3 stone=(vec3(.116,.058,.094)+vec3(.045,.031,.032)*(grain-.5)+.016*wall)*seam;
  if(k==2)stone=vec3(.295,.136,.226)+vec3(.079,.037,.025)*(grain-.5)+.025*wall;
  else if(k<2){
    float sun=smoothstep(241.,378.,p.y);
    stone=stone*(.18+.72*sun)+vec3(.056,.023,.019)*sun;
  }else{
    stone=stone*vec3(.65,.57,.61);
    if(view==1)stone=mix(stone,vec3(.041,.023,.085),.80);
  }
  float upper=k==0?mix(174.5,189.8,(p.x-71.55)/60.9):
    k==1?mix(189.5,174.5,(p.x-1539.5)/61.5):
    k==2?mix(185.,183.6,(p.x-853.3)/49.1):
    k==3?mix(670.7,663.5,(p.x-158.65)/151.8):mix(663.4,670.5,(p.x-1361.1)/151.);
  return mix(base,stone,max(smoothstep(-3.8,-.91,sd),smoothstep(-8.45,-3.7,sd)*smoothstep(.079,.28,base.r-base.b))*smoothstep(0.,1.7,p.y-upper)*nearStone(k,p));
}
float blast(float delay){
  float d=A-delay*tau/24.;
  return exp(13.*(cos(3.*d-.74+.48*sin(d-.42))-1.))*.78+
         exp(6.*(cos(2.*d-3.15)-1.))*.43+.06*(1.+sin(5.*d));
}
vec3 gale(vec2 p, vec3 base){
  // Convect translucent ash past the standards when the same gust hits them.
  bool right=p.x>836.;
  vec2 q=vec2(right?1672.-p.x:p.x,p.y);
  float g=blast((right?.94:0.)+(322.-q.y)*.004);
  float weight=gaussian(q-vec2(108.,275.),vec2(123.,159.))*g;
  vec2 windUV=vec2(q.x+.45*q.y,q.y)/vec2(247.,656.);
  windUV.x+=.052*sin(16.*windUV.y+5.*A)+.017*cos(34.*windUV.y+10.*A);
  vec4 v=noise4(windUV+vec2(0,4.*T));
  float vorticity=smoothstep(.43,.79,.59*v.r+.29*v.g+.12*v.b);
  return base+vec3(.179,.061,.022)*weight*vorticity*strength;
}
vec3 mantle(vec2 p,vec3 c,vec4 mask){
  float heat=sin(A*6.+p.x*.027)*.31+cos(9.*A+p.x*.066)*.26+flicker(.03*p.x)*.39;
  if(mask.a>.004){
    vec3 flow=noise4(p/vec2(230.,68.)-vec2(T*2.,0.)).rgb;
    float flick=(.48*flow.r+.15*flow.g+.37*flow.b-.41);
    c+=vec3(.064,.35,.21)*sat((c.r-.58)*3.)*flick*mask.a*strength;
  }
  if(p.y>277.&&p.y<580.&&p.x>361.&&p.x<1270.){
    // Layers of steam accelerating up from below the battlement.
    float cover=rev(556.,572.,p.y)*smoothstep(346.,544.,p.y);
    float top=541.+26.*sin(p.x*.008)+14.*cos(p.x*.019);
    float vapor=gaussian(vec2(0,p.y-top),vec2(1,57.));
    float band=smoothstep(361.,461.,p.x)*rev(1161.,1264.,p.x);
    vec2 uv=(p-vec2(361.,0.))/vec2(494.,381.);
    vec3 a=advect(uv,vec2(.117,-.501),T*2.).rgb;
    vec3 b=advect(uv*.63,vec2(-.047,-.26),T*2.+.31).rgb;
    float glow=smoothstep(.26,.78,dot(a,vec3(.43,.37,.20))+.29*b.g-.13);
    float lit=band*cover*vapor*(.31+glow*.94)*strength;
    c=mix(c,vec3(1.,.502,.264)+vec3(.1,.2,.16)*glow,lit*.27);
    c+=vec3(.11,.057,.037)*(glow-.39+heat*.157)*band*cover*strength;
  }
  if(p.y>593.&&p.y<889.&&view!=1){
    float room=gaussian(p-vec2(832.,649.),vec2(385.,101.));
    c+=vec3(.066,.036,.023)*strength*room*heat*sat(2.*c.r-.77);
  }
  if(p.y<300.&&p.y>135.){
    vec2 q=vec2(p.x>836.?1672.-p.x:p.x,p.y);
    float l=gaussian(q-vec2(214.,207.),vec2(29.,49.));
    float pulse=flicker(p.x>836.?1.7:7.4);
    c+=vec3(.206,.143,.05)*strength*l*pulse;
  }
  return c;
}
void main(){
  vec2 p=P;
  vec3 base=source(p);
  if(covered(p)){frag=vec4(base,1.);return;}
  vec4 mask=masks(p);
  vec3 c=base;
  if(switches.w>.5&&p.y<300.)c=sky(p,c,mask.r);
  if(switches.z>.5&&bbox(p,vec4(705,-1,990,205))&&mask.r>.001)c=corona(p,c);
  if(switches.x>.5&&mask.g<.5)c=mantle(p,c,mask);
  if(switches.y>.5){
    if(bbox(p,vec4(65,162,146,368)))c=underCloth(p,c,0);
    if(bbox(p,vec4(1531,160,1611,368)))c=underCloth(p,c,1);

    if((p.x<291.||p.x>1381.)&&p.y<525.&&mask.g<.5)c=gale(p,c);
  }
  frag=vec4(c,1.);
}
