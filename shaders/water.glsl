// Flow coordinates follow the lip horizontally and accelerate with gravity.
// Two independent volumes carry foam streaks down the fall in front of the rock.
void main(){
  if(occluded(P))discard;
  vec4 m=masks(P);
  if((world==0?m.b:m.a)<.01)discard;
  float h=mat.w-mat.y,v=(P.y-mat.y)/h;
  float x=P.x-mat.x-tone.x*sqrt(max(v,0.));
  float u=x/mat.z+.5;
  if(u<-.04||u>1.04||v<0.||v>1.03)discard;
  vec3 base=source(P);
  float mask=smoothstep(.03,.28,base.b-base.r)+.71*smoothstep(.72,.98,min(base.g,base.b));
  mask=sat(mask)*smoothstep(.0,.10,v)*rev(.83,1.,v)*smoothstep(-.02,.07,u)*rev(.93,1.025,u);
  float drop=sqrt(.032+max(0.,v));
  float seed=tone.w;
  vec2 loc=vec2(x*.008,drop*.44);
  float offset=T*tone.y;
  vec4 n=noise4(loc-vec2(seed,offset));
  vec4 f=noise4(vec2(x*.018+.011*n.r,drop*.82)-vec2(-seed,offset*2.));
  float column=noise4(vec2(.82*u+seed,.92+.02*sin(A*5.+seed))).g;
  float stream=sat(.54*n.g+.28*f.b+.49*f.g+.228*column-.26);
  float light=smoothstep(.5,.91,stream);
  vec3 shade=mix(mix(vec3(.16,.54,.79),vec3(.71,.928,.99),sat(stream*.87+.18*n.r)),vec3(1.),light);
  float white=smoothstep(.27,.78,base.r);
  shade=mix(shade,vec3(.956,.991,1.),white*(.27+.32*light));
  vec3 c=mix(base,shade,.81)+.042*(f.b-.48);
  frag=vec4(grade(c),mask*strength*tone.z);
}
