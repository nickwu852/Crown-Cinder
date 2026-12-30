
// The small wick has a resolved tip. The two lenses of defocused light
// at the near edge of the desk use an integrated flame cross-section.
vec3 candle(vec2 p,vec3 c){
  vec2 d=p-vec2(1530.8,418.5);
  float f=flicker(2.7), slow=.5*sin(A*9.)+.5*sin(A*21.+1.4);
  float v=-d.y, s=sat(v/53.);
  float height=51.5+strength*(f*7.5+slow*3.5+1.6*sin(66.*A+.83));
  float u=v/height;
  float lean=strength*(4.4*sin(A*17.+1.3+1.55*u)+2.1*sin(37.*A-2.6*u)+1.82*sin(57.*A+u*3.5)+.8*sin(A*93.+.6));
  float x=abs(d.x-(.20+lean)*s*s*1.26-.72*s*sin(10.*u-31.*A)*strength);
  float wick=smoothstep(5.,10.,v)+smoothstep(1.,2.5,abs(d.x));
  float aura=gaussian(vec2(d.x-.45*lean,v-18.),vec2(26.,32.));
  vec3 warm=vec3(1.,.45,.096);
  c+=warm*(.115*f+.073*slow)*aura*strength;
  float plume=rev(.38,1.42,sq(d.x/13.5)+sq((v-27.)/37.));
  float show=smoothstep(.3,2.8,v)*sat(wick)*plume;
  vec3 air=vec3(.309,.062,.113)+vec3(.639,.348,.03)*aura*(.95+strength*(.24*f+.05*slow));
  c=mix(c,air,show);
  float radius=8.62*pow(sat(1.-u),1.195)*sqrt(smoothstep(-.024,.266,u))*(1.26+.11*strength*sin(7.*u-35.*A));
  float fireline=x-radius;
  float alive=sat(wick)*smoothstep(.07,2.3,v)*rev(height-1.,height+2.,v);
  float border=rev(-.61,.96,fireline)*alive;
  c+=warm*(.217+.07*f*strength)*exp(-abs(fireline)*.33)*alive;
  vec3 amber=mix(vec3(1.,.483,.066),vec3(1.,.883,.357),smoothstep(-.5,2.,-fireline));
  float core=rev(-.5,1.,x-.807*radius*(1.-smoothstep(.149,.69,u)));
  amber=mix(amber,vec3(1.,.984,.86),core*.94);
  return mix(c,amber,border);
}
vec3 softFlame(vec2 d,vec3 c,float seed){
  float v=-d.y;
  float f=flicker(seed), calm=sin(A*14.+seed)*.54+sin(A*9.+seed*.21)*.46;
  float h=115.+strength*(9.5*f+6.*calm+3.4*sin(26.*A+seed));
  float t=sat(v/110.);
  float lean=strength*(sin(19.*A-2.1*t+seed)*8.+sin(33.*A+seed*1.5)*4.4+3.6*sin(8.*A+seed));
  float dx=d.x-lean*.94*t;
  float rad=31.*(1.05+.045*strength*cos(16.*A+seed))*pow(1.-sat(v/h),.76);
  float oldR=31.*1.05*pow(1.-sat(v/115.),.76);
  float body=rev(rad-10.,rad+13.,abs(dx))*rev(.66,1.02,v/h);
  float rest=rev(oldR-10.,oldR+13.,abs(d.x))*rev(.66,1.02,v/115.);
  float gleam=body-rest;
  float outer=gaussian(vec2(d.x,v-39.),vec2(69,89));
  vec3 light=vec3(1.,.555,.124)*strength*(.15*f+.04*calm)*outer;
  light+=vec3(.67,.592,.455)*gleam*smoothstep(-2.,33.,v);
  return c+light;
}
vec3 lantern(vec2 p,vec3 c,vec2 anchor,float scale,float seed){
  vec2 d=(p-anchor)/scale;
  float f=flicker(seed)*.69+.21*sin(8.*A+seed)+.12*cos(18.*A+seed*.4);
  float metal=gaussian(d,vec2(38.,45.))+.43*gaussian(d,vec2(90.,86.));
  float glow=gaussian(d+vec2(2.5*sin(21.*A+seed),f*5.),vec2(12.3,18.));
  float heat=(glow*.9+metal*.61)*f;
  return c+vec3(.269,.152,.057)*heat*strength;
}
vec3 windowLight(vec2 p,vec3 c,float mask){
  if(mask>0.){
    vec2 d=p-vec2(1233.7,73.6);
    float len=length(d);
    vec2 uv=p/vec2(306.,166.);
    vec3 mist=advect(uv,vec2(.138,-.01),T+.07).rgb;
    vec3 drift=advect(uv+vec2(0.,-.052),vec2(.138,-.01),T+.07).rgb;
    float bank=dot(mist,vec3(.72,.22,.06));
    float scatter=sat(.23+dot(mist-drift,vec3(1.6,.8,.47)));
    float outline=smoothstep(.428,.676,bank);
    float veil=gaussian(p-vec2(1192.,117.),vec2(157.,26.));
    vec3 cloud=vec3(.252,.157,.52)+vec3(.423,.337,.48)*scatter;
    float halo=exp(-.039*abs(len-38.));
    c=mix(c,cloud,outline*.65*veil*strength*mask);
    c+=halo*vec3(.049,.04,.097)*(.42*sin(4.*A)+.31*sin(2.*A+2.))*strength*mask;
  }
  // A tiny reflection travels down the river beyond the sill.
  if(bbox(p,vec4(1164.,200.,1241.,240.))){
    float water=smoothstep(.67,.91,c.r)*smoothstep(.48,.8,c.b);
    float shine=.47*sin(.64*p.y-8.*A)+.35*cos(.36*p.x+.18*p.y-5.*A);
    c+=vec3(.22,.16,.072)*shine*water*strength;
  }
  return c;
}
void main(){
  vec2 p=P;
  vec3 c=source(p);
  if(covered(p)){frag=vec4(c,1.);return;}
  if(switches.x>.5){
    if(bbox(p,vec4(1492,306,1621,515))){
      float fade=smoothstep(1496.,1517.,p.x)*rev(1601.,1620.,p.x)*smoothstep(326.,349.,p.y)*
        rev(491.,514.,p.y)*smoothstep(1855.,1877.,p.x+p.y);
      c=mix(c,candle(p,c),fade);
    }
    if(p.y>590.){
      bool left=p.x<660.;
      if(left||p.x>1330.){
        vec2 d=left?p-vec2(302.,769.):p-vec2(1559.,795.);
        c=softFlame(d,c,left?6.1:3.2);
      }
    }
    if(p.x>1514.&&p.y>420.&&p.y<565.){
      float r=gaussian(p-vec2(1533.,490.),vec2(41.,59.))*smoothstep(1515.,1531.,p.x);
      c+=vec3(.157,.102,.024)*strength*r*flicker(2.7);
    }
  }
  if(switches.y>.5&&p.y<528.&&p.x<1049.){
    if(p.x<407.)c=lantern(p,c,vec2(222.,195.),1.14,.5);
    if(p.x>480.)c=lantern(p,c,vec2(688.6,296.6),.96,2.64);
    if(p.x>779.)c=lantern(p,c,vec2(946.,129.),.91,4.19);
  }
  if(switches.y>.5&&p.y>639.&&p.x<713.){
    vec2 q=p-vec2(465.,718.);
    float w=gaussian(q,vec2(126.,96.))*sat(3.7*(c.r-c.g-.05));
    c+=vec3(.097,.061,.04)*flicker(2.64)*strength*w;
  }
  if(switches.z>.5&&bbox(p,vec4(1146,-1,1306,251)))c=windowLight(p,c,masks(p).b);
  if(switches.w>.5&&bbox(p,vec4(976.,232.,1211.,432.))){
    float halo=gaussian(p-vec2(1093.,327.),vec2(48.,45.));
    c+=vec3(.19,.117,.042)*halo*strength*(.6+.4*cos(5.*A));
  }
  if(switches.w>.5&&bbox(p,vec4(545.,26.,1060.,517.))){
    float ray=gaussian(vec2(p.x+.74*p.y-1087.,0.),vec2(101.,1.))*smoothstep(36.,137.,p.y)*
      rev(431.,518.,p.y)*rev(1020.,1058.,p.x);
    vec2 uv=(p/vec2(734.,423.));
    float dust=advect(uv,vec2(.073,.09),T+.4).r;
    c+=vec3(.055,.031,.115)*ray*strength*(dust-.37+.19*sin(4.*A+.029*p.x));
  }
  frag=vec4(c,1.);
}
