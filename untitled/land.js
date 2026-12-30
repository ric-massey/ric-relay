/* Draws a real piece of ground in 3D (WebGL2, no libraries). Nothing here knows about Moab: a map is a folder in
   maps/ (map.json, heights.bin, marks.png, rock.png, lift.png), written by tools/stitch.py.

   The world is metres: x east, y up, z south, with 0,0 at the map's northwest corner.
   Far off, the ground is the survey's heights drawn as square tiles, larger with distance. Within about 1.5 km the tiles
   are real rock with cracks and overhangs, built by rock.js in workers, with stones and plants (things.js) on them.
   Until a tile is ready the coarser one stays, so there is never a hole. Past the map's edge the ground is its own
   mirror image, only so the horizon is not a cliff. */
"use strict";

async function loadMap(dir, onStep = () => {}) {
  const get = async (f) => { const r = await fetch(dir + f); if (!r.ok) throw new Error(f + ": " + r.status); return r; };
  const info = await (await get("map.json")).json();
  onStep("Unrolling the ground");
  const pic = async (f) => createImageBitmap(await (await get(f)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const [packed, marks, rock, lift] = await Promise.all([get("heights.bin"), pic("marks.png"), pic("rock.png"), pic("lift.png")]);
  const raw = new Uint8Array(await new Response(packed.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const { width: W, height: H, base, step, spacing } = info, n = W * H, z = new Float32Array(n);
  if (raw.length !== n * 2) throw new Error("heights.bin is the wrong size");
  // each height was stored as its difference from its neighbours (tools/stitch.py)
  const above = new Int32Array(W);
  for (let r = 0, i = 0; r < H; r++) {
    let run = 0;
    for (let c = 0; c < W; c++, i++) {
      const u = raw[i] | (raw[n + i] << 8);
      run += (u >>> 1) ^ -(u & 1);
      above[c] += run;
      z[i] = base + above[c] * step;
    }
  }
  const size = [W * spacing, H * spacing];
  const mir = (v, m) => { v = ((v % (2 * m)) + 2 * m) % (2 * m); return v < m ? v : 2 * m - 1 - v; };
  const at = (c, r) => z[mir(r, H) * W + mir(c, W)];
  /** Height of the ground, in metres above the sea, at x, z metres. */
  const height = (x, y) => {
    const u = x / spacing - 0.5, v = y / spacing - 0.5, c = Math.floor(u), r = Math.floor(v), a = u - c, b = v - r;
    return (at(c, r) * (1 - a) + at(c + 1, r) * a) * (1 - b) + (at(c, r + 1) * (1 - a) + at(c + 1, r + 1) * a) * b;
  };
  let low = Infinity, high = -Infinity;
  for (const v of z) { if (v < low) low = v; if (v > high) high = v; }
  /** Where a ray meets the ground, or null. */
  const hit = (o, d, far = 40000) => {
    let t = 0, last = 0;
    while (t < far) {
      const y = o[1] + d[1] * t, gap = y - height(o[0] + d[0] * t, o[2] + d[2] * t);
      if (gap < 0) {
        let a = last, b = t;
        for (let i = 0; i < 18; i++) { const m = (a + b) / 2; o[1] + d[1] * m < height(o[0] + d[0] * m, o[2] + d[2] * m) ? (b = m) : (a = m); }
        return [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b];
      }
      if (y > high + 5 && d[1] >= 0) return null;
      last = t;
      t += Math.max(2, Math.min(gap * 0.35, 200), t * 0.0015);
    }
    return null;
  };
  return { info, z, size, low, high, height, at, hit, marks, rock, lift };
}

// roughness comes from one small picture of random dots, which is far quicker than working it out at every pixel
const NOISE = `
uniform sampler2D uNoise;
float vn(vec2 p){ vec2 i=floor(p),f=p-i; return texture(uNoise,(i+f*f*(3.-2.*f)+.5)/256.).r; }
float h21(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
uniform sampler2D uFbm;
float fbm(vec2 p){ return texture(uFbm,p/128.).r; }`;                     // four sizes of noise, added up once at the start (FBM_FS): it was most of a wall's cost

const AIR = `
uniform vec3 uSun,uLit,uEye;                // uSun: where the sun is, even under the ground. uLit: what is casting the shadows, the sun or the moon
vec3 sky(vec3 d){
  float up=max(d.y,0.), low=smoothstep(.36,.12,uSun.y), s=max(dot(d,uSun),0.), m=dot(d,uSun)*.5+.5;
  vec3 day=mix(vec3(.62,.76,.90),vec3(.10,.27,.62),1.-exp(-3.6*up));
  // evening goes gold, peach, then blue going up; toward the sun it burns, behind you it is rose. Blending the day's blue into orange only made grey
  vec3 eve=mix(mix(vec3(.66,.43,.47),vec3(1.95,.98,.42),m*m*m),mix(vec3(.45,.40,.55),vec3(1.10,.78,.55),m*m*m*m),smoothstep(0.,.17,up));
  eve=mix(eve,vec3(.10,.19,.45),1.-exp(-2.7*max(up-.04,0.)));
  vec3 c=mix(day,eve,low);
  c+=mix(vec3(1.,.9,.7)*(.22*pow(s,8.)+.5*pow(s,180.)),vec3(1.5,.68,.24)*(.30*pow(s,7.)+.55*pow(s,70.)+1.6*pow(s,900.)),low);
  if(uSun.y<.05){                            // dusk, then a night with a full moon, always straight across from the sun
    float dusk=1.-smoothstep(-.11,.05,uSun.y), night=1.-smoothstep(-.27,-.07,uSun.y), l=max(-dot(d,uSun),0.);
    vec3 a=mix(mix(vec3(.20,.18,.32),vec3(1.05,.40,.17),pow(m,5.)),vec3(.045,.085,.25),1.-exp(-5.*up));
    vec3 b=mix(vec3(.060,.085,.150),vec3(.013,.024,.066),1.-exp(-3.2*up))+vec3(.55,.68,1.)*(.045*pow(l,6.)+.10*pow(l,90.));
    c=mix(mix(c,a,dusk),b,night); }
  return c; }
vec3 sunColor(){ float t=smoothstep(.0,.45,uSun.y); return mix(vec3(1.5,.66,.30),vec3(1.62,1.36,1.10),t)*smoothstep(-.02,.06,uSun.y); }
vec3 beam(){ return uSun.y>-.03?sunColor():vec3(.33,.43,.64)*smoothstep(.05,.30,-uSun.y); }      // whichever is lighting the land. Both are dark at the moment they swap
vec3 air(vec3 c,vec3 p){
  vec3 v=p-uEye; float d=length(v); vec3 dir=v/max(d,1.);
  float k=.0000105*(1.+.7*smoothstep(.36,.12,uSun.y)), hs=1500., y0=uEye.y-1200., dy=v.y;
  float thick=abs(dy)<1.?exp(-y0/hs)*d:d*hs/dy*(exp(-y0/hs)-exp(-(y0+dy)/hs));
  vec3 f=exp(-thick*k*vec3(.75,1.,1.45));
  return c*f+sky(normalize(vec3(dir.x,max(dir.y,.015),dir.z)))*(1.-f); }
vec3 tone(vec3 c){ c*=.40; c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.03); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;

// --- what the ground looks like, the same for the far tiles, the near rock and the loose stones
const SKIN = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DArrayShadow;
uniform sampler2D uH,uN,uL,uMarks,uRock,uLift,uChance; uniform sampler2DArray uSkin,uShape,uHigh; uniform sampler2DArrayShadow uShade;
uniform vec2 uSize; uniform float uCell,uEdge,uTime; uniform mat4 uShadeM[3]; uniform vec3 uShadeO[3]; uniform vec3 uShadeR;
${NOISE}${AIR}
float flatN(vec2 p,int s){ ivec2 i=ivec2(floor(p)); vec2 f=p-floor(p); f=f*f*(3.-2.*f);   // the same noise rock.js uses
  #define PK(a,b) texelFetch(uChance,ivec2(((a)*131+(b)*7919+s*4099)&255,(((a)*131+(b)*7919+s*4099)>>8)&255),0).r
  return mix(mix(PK(i.x,i.y),PK(i.x+1,i.y),f.x),mix(PK(i.x,i.y+1),PK(i.x+1,i.y+1),f.x),f.y); }
float hashN(int x,int y,int s){ uint n=uint(x)*1597334673u^uint(y)*3812015801u^uint(s)*958689277u; n=(n^(n>>15))*2246822519u; n=(n^(n>>13))*3266489917u; return float(n^(n>>16))/4294967296.; }
uniform highp usampler2D uSeeds;
vec2 seedN(ivec2 q){ ivec2 z=textureSize(uSeeds,0); return q.x>=0&&q.y>=0&&q.x<z.x&&q.y<z.y?.1+.8*vec2(texelFetch(uSeeds,q,0).rg)/65536.:.1+.8*vec2(hashN(q.x,q.y,11),hashN(q.x,q.y,12)); }   // the middle of each block, looked up
float chanceN(int i){ return texelFetch(uChance,ivec2(i&255,(i>>8)&255),0).r; }
// which slab of the wall this is, worked out just as rock.js does it. x: 1 where a slab has fallen and left a scar; y: the block's own number; z: metres to an open crack; w: metres under the scar's roof
vec4 slabAt(vec3 p,float le,vec2 face){
  vec2 w=p.xz+vec2(flatN(p.xz*.03,1)*3.2+flatN(p.xz*.21,2)*.35,flatN(p.xz*.03,3)*3.2+flatN(p.xz*.21,4)*.35), u=w/17.; ivec2 c=ivec2(floor(u)),m=c,o=c; float d1=9.,e=9.; vec2 a=vec2(0);
  for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ ivec2 q=c+ivec2(i,j); vec2 v=vec2(q)+seedN(q)-u; float d=dot(v,v); if(d<d1){ d1=d; a=v; m=q; } }
  for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ if(i==0&&j==0) continue; ivec2 q=m+ivec2(i,j); vec2 v=vec2(q)+seedN(q)-u; float f=dot(a+v,normalize(v-a))*.5; if(f<e){ e=f; o=q; } }
  vec2 en=normalize(vec2(o)+seedN(o)-u-a); float cuts=1.-smoothstep(.3,.55,abs(dot(en,face))); int id=(m.x*73856093)^(m.y*19349663), pair=id^(o.x*73856093)^(o.y*19349663); float lay=(le+chanceN(id+3)*32.)/64., k=floor(lay), f=(lay-k)*64.;
  float q=40.+18.*chanceN(id+int(k)*577+5)-max(0.,chanceN(id+19)*.5+.75)*34.*d1-f+flatN(vec2(p.x*.9+p.z*.4,p.y*.3+p.z*.7),71)*.34+flatN(vec2(p.x*2.9-p.z*2.1,p.y*.7+p.z*1.7),72)*.10, has=chanceN(id+int(k)*911)<-.62?1.:0.;
  return vec4(has*smoothstep(0.,.35,q)*smoothstep(-2.,26.,f),chanceN(id+29),chanceN(pair)>.15&&cuts>.4?e*17.:99.,has>.5?q:99.); }
struct Rock { vec3 c; vec3 bend; float ao; };
const float WIDE[12]=float[12](5.,4.,3.,2.5,3.,2.,5.,.8,2.38,2.7,1.83,2.);     // wall, beds, slick, dirt; crust, soil, rubble; grain; then the scans of real rock: face, broken, ledge, grit
void lay(inout Rock r,float w,float k,vec3 p,vec3 m,vec3 dx,vec3 dy,float s,float strong){   // one surface, laid on from the sides it faces
  float t=1./(WIDE[int(k)]*s);
  if(m.x>.02){ vec3 q=vec3(p.z*t,-p.y*t,k); vec2 a=vec2(dx.z,-dx.y)*t,b=vec2(dy.z,-dy.y)*t; vec4 c=textureGrad(uSkin,q,a,b); vec2 n=textureGrad(uShape,q,a,b).rg*2.-1.; r.c+=c.rgb*w*m.x; r.ao+=c.a*w*m.x; r.bend+=vec3(0,-n.y,n.x)*w*m.x*strong; }
  if(m.z>.02){ vec3 q=vec3(p.x*t+.37,-p.y*t,k); vec2 a=vec2(dx.x,-dx.y)*t,b=vec2(dy.x,-dy.y)*t; vec4 c=textureGrad(uSkin,q,a,b); vec2 n=textureGrad(uShape,q,a,b).rg*2.-1.; r.c+=c.rgb*w*m.z; r.ao+=c.a*w*m.z; r.bend+=vec3(n.x,-n.y,0)*w*m.z*strong; }
  if(m.y>.02){ vec3 q=vec3(p.xz*t,k); vec4 c=textureGrad(uSkin,q,dx.xz*t,dy.xz*t); vec2 n=textureGrad(uShape,q,dx.xz*t,dy.xz*t).rg*2.-1.; r.c+=c.rgb*w*m.y; r.ao+=c.a*w*m.y; r.bend+=vec3(n.x,0,n.y)*w*m.y*strong; } }
// --- real rock, from scans (tools/scans.py). Up close it has depth: the eye's line is followed down into the hollows. A scan is only a couple
// of metres wide, so it is laid down in patches, each shifted its own way and joined where one stands higher than the other, and never shows as tiles
#define DEEP 1.      // 0 on low and on phones: the scans, but without following the eye into their hollows
struct Cut { vec4 c; vec2 n; float h,d; };
float sunk=0.;           // metres along the eye's line from the mesh to the rock you see there. holds.js works out the same relief: change both or neither
Cut cutAt(float k,vec2 u,vec2 a,vec2 b,vec2 go,float near){      // go: how far the eye's line runs across the surface for the full depth of it
  float v=(flatN(u*.45,int(k)+72)*.5+.5)*6., i=floor(v), f=v-i, q=k-8., gone=0.; vec2 A=sin(vec2(3.1,7.3)*i+k)*3.,B=sin(vec2(3.1,7.3)*(i+1.)+k)*3.;
  if(near>.02){ float l=max(0.,.5*log2(max(dot(a,a),dot(b,b))*1048576.)), w=smoothstep(.3,.7,f), was=0., at=0., had=0.; const float S=12.; go*=near/S;
    #define HIGH(U) (1.-(w<.01?textureLod(uHigh,vec3(U+A,q),l).r:w>.99?textureLod(uHigh,vec3(U+B,q),l).r:mix(textureLod(uHigh,vec3(U+A,q),l).r,textureLod(uHigh,vec3(U+B,q),l).r,w)))
    float d=HIGH(u); for(int s=0;s<12;s++){ if(at/S>=d) break; was=d; had=at; at+=1.; u+=go; d=HIGH(u); }
    float over=at/S-d, under=was-had/S; if(at>0.){ float t=clamp(over/max(over+under,1e-4),0.,1.); u-=go*t; gone=(at-t)/S; } }
  float ha=textureGrad(uHigh,vec3(u+A,q),a,b).r, hb=textureGrad(uHigh,vec3(u+B,q),a,b).r, w=smoothstep(.35,.65,f+(hb-ha)*.55*smoothstep(0.,.3,f)*smoothstep(1.,.7,f)); Cut c=Cut(vec4(0),vec2(0),mix(ha,hb,w),gone);
  if(w<.99){ c.c+=textureGrad(uSkin,vec3(u+A,k),a,b)*(1.-w); c.n+=(textureGrad(uShape,vec3(u+A,k),a,b).rg*2.-1.)*(1.-w); }
  if(w>.01){ c.c+=textureGrad(uSkin,vec3(u+B,k),a,b)*w; c.n+=(textureGrad(uShape,vec3(u+B,k),a,b).rg*2.-1.)*w; } return c; }
float real1(inout Rock r,float w,float k,vec3 p,vec3 m,vec3 dx,vec3 dy,vec3 eye,vec3 n,float near,float deep,float s){                      // one kind, from the sides it faces. Gives back how high it stands
  float t=1./(WIDE[int(k)]*s),h=0.,far=deep*near*w; deep*=t; vec3 g=abs(n)/max(abs(dot(eye,n)),.3);      // a scan is pushed in along its own axis, so on a wall that faces aslant it goes less deep
 
  if(m.x>.02){ Cut c=cutAt(k,vec2(p.z,-p.y)*t,vec2(dx.z,-dx.y)*t,vec2(dy.z,-dy.y)*t,vec2(eye.z,-eye.y)*g.x*deep,near); r.c+=c.c.rgb*w*m.x; r.ao+=c.c.a*w*m.x; r.bend+=vec3(0,-c.n.y,c.n.x)*w*m.x; h+=c.h*m.x; sunk+=c.d*far*m.x*g.x; }
  if(m.z>.02){ Cut c=cutAt(k,vec2(p.x+31.7,-p.y)*t,vec2(dx.x,-dx.y)*t,vec2(dy.x,-dy.y)*t,vec2(eye.x,-eye.y)*g.z*deep,near); r.c+=c.c.rgb*w*m.z; r.ao+=c.c.a*w*m.z; r.bend+=vec3(c.n.x,-c.n.y,0)*w*m.z; h+=c.h*m.z; sunk+=c.d*far*m.z*g.z; }
  if(m.y>.02){ Cut c=cutAt(k,p.xz*t,dx.xz*t,dy.xz*t,eye.xz*g.y*deep,near); r.c+=c.c.rgb*w*m.y; r.ao+=c.c.a*w*m.y; r.bend+=vec3(c.n.x,0,c.n.y)*w*m.y; h+=c.h*m.y; sunk+=c.d*far*m.y*g.y; } return h; }
Rock skin(vec4 mixK,vec3 p,vec3 n,float s,float strong){
  vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; vec3 dx=dFdx(p),dy=dFdy(p); Rock r=Rock(vec3(0),vec3(0),0.);
  for(int k=0;k<4;k++) if(mixK[k]>.04) lay(r,mixK[k],float(k),p,m,dx,dy,s,strong); return r; }
void over(inout Rock a,float w,float k,vec3 p,vec3 n,float s,float strong){                                                    // one more surface, over part of what is there
  if(w<.03) return; vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; Rock r=Rock(vec3(0),vec3(0),0.); lay(r,1.,k,p,m,dFdx(p),dFdy(p),s,strong); a.c=mix(a.c,r.c,w); a.bend=mix(a.bend,r.bend,w); a.ao=mix(a.ao,r.ao,w); }
vec3 raise(vec3 p,vec3 n,float h){                                       // tip the light as if the surface stood out by h metres
  vec3 x=dFdx(p),y=dFdy(p),a=cross(y,n),b=cross(n,x); float d=dot(x,a); vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b)/max(abs(d),1e-9); return -g/max(1.,length(g)/.9); }
vec3 rockTint(float le,vec4 rk){                                          // what color this rock is, by country and by height
  vec3 cC=mix(vec3(.42,.170,.112),vec3(.565,.255,.155),smoothstep(1210.,1520.,le)); cC=mix(cC,vec3(.70,.41,.265),smoothstep(1580.,1780.,le));   // red ledges, Wingate, then pale Navajo domes
  vec3 cA=mix(vec3(.42,.175,.110),vec3(.575,.245,.125),smoothstep(-3.,3.,le-1622.-6.*vn(vec2(le*.3,2.)))); cA=mix(cA,vec3(.70,.47,.32),smoothstep(1790.,1830.,le));  cA=mix(cA,cA*vec3(1.22,1.52,1.72),.55*smoothstep(.56,.80,vn(vec2(le*.17,21.)))*smoothstep(1626.,1650.,le+60.*vn(vec2(le*.02,5.))));    // chocolate Dewey Bridge, orange Slick Rock, the pale Moab cap
  vec3 cT=mix(vec3(.40,.165,.130),vec3(.53,.235,.155),smoothstep(1500.,1950.,le)), cI=mix(vec3(.50,.215,.140),vec3(.61,.285,.175),smoothstep(1650.,1850.,le));       // maroon Cutler up to brown-red Wingate; Indian Creek
  vec3 c=(cC*rk.x+cA*rk.y+cT*rk.z+cI*rk.w)*vec3(1.,.90,.88); float b=vn(vec2(le*.11,1.5)),f=vn(vec2(le*.55,9.5)); return c*mix(1.,.76+.34*b+.14*f,.35+.65*clamp(rk.z+rk.y*.5,0.,1.)); }
float shade(vec3 w,vec3 n,float far){                                      // sun or shadow: three sharp maps near the eye, one soft one for the country
  vec3 rel=w-uEye; float d=length(rel);
  for(int i=0;i<3;i++){ float R=uShadeR[i]; vec4 q=uShadeM[i]*vec4(rel+uShadeO[i]+n*R*.0022,1.); vec3 u=q.xyz*.5+.5; float e=max(abs(q.x),abs(q.y));
    if(e<.96){ float s=0.,t=1./2048.,a=h21(gl_FragCoord.xy)*6.283; mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
      const vec2 K[6]=vec2[6](vec2(.0,.35),vec2(.75,.1),vec2(-.55,.6),vec2(-.7,-.45),vec2(.25,-.8),vec2(.9,.85)); for(int k=0;k<6;k++) s+=texture(uShade,vec4(u.xy+rot*K[k]*t*1.7,float(i),u.z-.00012));
      s/=6.; return i==2?mix(s,far,smoothstep(.8,.96,e)):s; } }
  return far; }
vec3 lightUp(vec3 c,vec3 n,vec3 g,float sun,float ao){                     // n bends with the grain; g is the big shape
  float dif=max(dot(n,uLit),0.)*smoothstep(-.12,.10,dot(g,uLit))*sun, low=smoothstep(-.05,.3,uSun.y);
  float bounce=max(dot(n,normalize(vec3(-uLit.x,.15,-uLit.z))),0.)*.6+max(-n.y,0.)*.7+.25+.45*(1.-ao);
  float night=1.-smoothstep(-.20,.03,uSun.y); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.86,.97,1.14),night*.62);      // by moonlight the eye hardly sees color
  vec3 up=sky(vec3(0,1,0))*(1.+2.4*night), amb=mix(up,vec3(dot(up,vec3(.3,.5,.2)))*vec3(1.06,1.,.94),.62)*(.40+.36*n.y)*(.45+.55*ao)+vec3(.46,.22,.12)*bounce*.80*low; return c*(dif*beam()*1.7+amb*(.16+.84*ao)*mix(2.7,1.75,sun)); }              // open shade in the desert is bright: sky above, lit red walls all round
// the ground itself. p is where, n which way it faces, dark how shut in it is
vec3 groundAt(vec3 p,vec3 n,float dark,bool near){
  vec2 uv=p.xz/uSize; float dist=distance(p,uEye); vec3 bn=texture(uN,uv,-1.5).xyz*2.-1.; bn.xz*=1.-2.*mod(floor(uv),2.); bn=normalize(bn);
  vec3 lit=texture(uL,uv).rgb; vec3 mk=texture(uMarks,uv).rgb, r3=texture(uRock,uv).rgb; vec4 rk=vec4(max(0.,1.-r3.r-r3.g-r3.b),r3); rk/=max(dot(rk,vec4(1)),.01);
  float lift=texture(uLift,uv).r*510.-256., sway=flatN(p.xz*.006,5)*9.+flatN(p.xz*.03,6)*1.6+flatN(p.xz*.13,7)*.35, le=p.y-lift+sway;
  float grad=length(bn.xz)/max(bn.y,.05), away=smoothstep(900.,4000.,dist), wall=smoothstep(.75-.20*away,1.9-.95*away,grad), slope=smoothstep(.28,.9,grad), f1=fbm(p.xz*.045), f2=fbm(p.xz*.31+7.);
  float bare=mix(smoothstep(.05,.4,flatN(p.xz*.0125,31)+.5*flatN(p.xz*.05,32)),.34,smoothstep(1200.,4500.,dist))*(1.-slope); bare=max(bare,lit.b*rk.y*smoothstep(.30,.55,lit.b+(f1-.47)*.8));
  float steep=1.-n.y, hard=clamp(max(wall,smoothstep(.20,.46,steep+(f1-.47)*.25)),0.,1.);
  float beds=clamp(rk.z*(.85-.6*smoothstep(1765.,1805.,le))+(1.-wall)*.62*(1.-.5*rk.y*smoothstep(.25,.6,steep))+(vn(vec2(le*.045,3.5))-.5)*.85,0.,1.); beds=smoothstep(.35,.65,beds);
  float top=smoothstep(.74,.93,n.y), dirtOn=(1.-hard)*(1.-bare*.9);         // a ledge on a wall is rock; a shelf of sand is sand
  vec4 k=vec4((1.-beds)*(1.-top),beds*(1.-top),top,0.)*hard; k+=vec4(0,0,bare,0)*(1.-hard)*.9; k.w=max(0.,1.-k.x-k.y-k.z); k/=k.x+k.y+k.z+k.w;
  // Indian Creek so far: the scans stand in for the drawn surfaces (README, "Real rock")
  float real=smoothstep(.45,.9,rk.w)*smoothstep(.35,.65,k.x+k.y+k.z)*(1.-smoothstep(110.,190.,dist)), H=.5; Rock R=Rock(vec3(0),vec3(0),0.);
  if(real>.01){ vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; vec3 dx=dFdx(p),dy=dFdy(p),eye=normalize(p-uEye); float near=DEEP*real*(1.-smoothstep(9.,16.,dist));
    float rough=smoothstep(.05,.35,flatN(p.xz*.5+vec2(p.y*.33,p.y*.21),90)*.7+flatN(p.xz*1.7+vec2(p.y*1.3,p.y*1.1),91)*.35), tp=smoothstep(.74,.93,n.y), bd=(1.-tp)*smoothstep(.35,.65,smoothstep(.12,.45,n.y)*.62+flatN(vec2(le*.045,3.5),92)*.5), face=1.-tp-bd;
    vec4 q=vec4(face*(1.-rough),face*rough,bd,tp); H=0.; float used=0.;
    for(int i=0;i<4;i++) if(q[i]>.04){ H+=q[i]*real1(R,q[i],float(8+i),p,m,dx,dy,eye,n,near,i==2?.075:i==3?.02:.055,1.); used+=q[i]; } R.c/=used; R.bend/=used; R.ao/=used; H/=used; sunk/=used; }
  // --- what a wall is like to touch. Old faces wear desert varnish, a thin black-brown skin, and are smooth. Where a slab fell the rock is
  // fresh: pale, smooth, softly scooped. Where only the skin has flaked away it is rough and pocked, with a chipped edge. Water paints black stripes
  float skin1=0.,skin2=0.,stripe=0.,scar=0.,worn=0.,far=smoothstep(2500.,9000.,dist),side=(1.-top)*wall,stand=0.; vec3 flake=vec3(0); vec4 sl=vec4(0,0,99,99);
  if(wall>.02&&hard>.1){
    float wx=smoothstep(.3,.7,bn.x*bn.x/max(dot(bn.xz,bn.xz),1e-4)); sl=slabAt(p,le,bn.xz/max(length(bn.xz),1e-4));
    vec2 dX=dFdx(p.xy),dY=dFdy(p.xy),dZ=vec2(dFdx(p.z),dFdy(p.z)); float one=wx<.02?0.:wx>.98?1.:.5;   // most walls face squarely enough to need only one of the two
    #define SIDE(q,sx,sy,o,a,b) textureGrad(uFbm,vec2(q*sx+o,p.y*sy)/128.,vec2(a*sx,dX.y*sy)/128.,vec2(b*sx,dY.y*sy)/128.).r
    #define BOTH(sx,sy,o) (one==0.?SIDE(p.x,sx,sy,o,dX.x,dY.x):one==1.?SIDE(p.z,sx,sy,o+31.,dZ.x,dZ.y):mix(SIDE(p.x,sx,sy,o,dX.x,dY.x),SIDE(p.z,sx,sy,o+31.,dZ.x,dZ.y),wx))
    float big=BOTH(.034,.022,5.)-.47, rag=BOTH(.55,.40,9.)-.47, run=BOTH(.42,.0065,3.), drip=BOTH(1.7,.03,7.)-.47, up=BOTH(.09,.05,13.)-.47, much=rk.x*.16+rk.w*.10-rk.y*.20+rk.z*(-.16+.34*smoothstep(1720.,1800.,le));
    scar=smoothstep(.30,.62,sl.x+(rag*.9+drip*.8)*(1.-smoothstep(.75,1.,sl.x)));                  // the skin runs on across the cracks; only a scar stops it
    float v=sl.y*.13+big*2.1+up*1.1+rag*.55*(1.-.6*real)+drip*.50*(1.-.6*real)+much+real*(H-.5)*1.5; v=mix(v,-.45+up*.8,scar*.92);
    float bite=BOTH(.21,.13,17.)-.47, nib=dist<40.?(BOTH(11.,9.,57.)-.47)*(1.-smoothstep(15.,40.,dist)):0., w=bite*1.5+rag*.55+nib*.22+(BOTH(2.3,1.9,21.)-.47)*.30-big*.4-(rk.x*.235+rk.w*.21+rk.y*.05-rk.z*.05*(1.-2.*smoothstep(1720.,1800.,le)))-real*(H-.5)*.7; worn=smoothstep(0.,.016+dist*.0009,w)*(1.-scar);
    skin1=smoothstep(-.22,.12,v)*(1.-worn*.75); skin2=smoothstep(.10,.40,v)*(1.-worn*.92); stripe=smoothstep(.50,.60,run+drip*.25)*smoothstep(-.35,.15,v+.25)*(1.-scar*.6)*(1.-worn*.5);
    if(dist<110.){                                                        // thin flakes: a few long slanting edges, lit below and dark above
      float q=mix(p.x,p.z,wx), f=(p.y+q*(sl.y>0.?.55:-.38))/9.+big*1.6+up*.25+rag*.035, r=fract(f), has=smoothstep(.0,.14,BOTH(.10,.08,37.)-.47)*(1.-worn)*(1.-smoothstep(60.,110.,dist)), t=.0035+dist*.00035;
      flake=vec3(has,smoothstep(1.-t*9.,1.,r)*has,smoothstep(t*2.5,0.,r)*has); stand=-.030*worn+scar*.10*(BOTH(.8,.55,41.)-.47); } }
  vec3 mean=vec3(.545,.262,.155); float fade=exp(-dist/260.), wide=exp(-dist/2600.); Rock a=Rock(mean,vec3(0),1.); if(dist<1100.) a=skin(k,p,n,1.,.95*max(fade,.25)); Rock b=skin(k,p+13.7,n,7.7,.95); { float w=k.w*(1.-smoothstep(25.,110.,dist)); b.c=mix(b.c,vec3(.545,.262,.155),w); b.ao=mix(b.ao,1.,w); b.bend*=1.-w; } Rock mid; if(k.w>.04&&dist<500.) mid=skin(vec4(0,0,0,k.w),p.zyx+5.3,n.zyx,2.6,.6); if(k.w>.04&&dist<500.){ float g=dot(mid.c,vec3(.33))/k.w/.30; a.c*=mix(1.,clamp(g,.6,1.5),k.w*.6); a.bend+=mid.bend.zyx*.7; a.ao*=mix(1.,mid.ao/k.w,k.w*.6); }
  float calm=max(skin2*.80,scar*.70)*(1.-worn)*k.x; a.bend*=1.-calm*.62; b.bend*=1.-calm*.72; a.ao=mix(a.ao,1.,calm*.5);
  float living=k.w*(1.-smoothstep(.10,.34,grad))*smoothstep(.50,.60,fbm(p.xz*.055+11.)+.10*flatN(p.xz*.7,33)), broken=k.w*smoothstep(.34,.60,grad+(fbm(p.xz*.09+3.)-.47)*.9);
  if(dist<420.){ float w=1.-smoothstep(240.,420.,dist); over(a,worn*k.x*w*.92,4.,p,n,1.,1.05); over(a,living*w*.9,5.,p,n,1.,1.); over(a,broken*w*.75,6.,p,n,1.,.6); }
  if(real>.01){ a.c=mix(a.c,R.c,real); a.bend=mix(a.bend,R.bend*1.25,real); a.ao=mix(a.ao,R.ao,real); b.bend*=1.-.85*real; b.ao=mix(b.ao,1.,real*.6); b.c=mix(b.c,mean,real*.55); flake*=1.-real; stand*=1.-real; }
  vec3 tint=rockTint(le,rk), c=mix(mean*(k.x+k.y+k.z+k.w),a.c,max(fade,.35))*mix(vec3(1.),clamp(b.c/mean,.45,1.7),.55);
  if(dist<9.){ float w=1.-smoothstep(3.,9.,dist); float rk1=k.x+k.y+k.z; Rock t=Rock(vec3(0),vec3(0),0.); vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; vec3 dx=dFdx(p),dy=dFdy(p); if(rk1>.04){ if(real<.99) lay(t,rk1*(1.-real),7.,p,m,dx,dy,1.,1.15-.45*calm); if(real>.01&&DEEP>.5) real1(t,rk1*real,11.,p+7.7,m,dx,dy,vec3(0),n,0.,0.,.31); else if(real>.01) lay(t,rk1*real,11.,p+7.7,m,dx,dy,.31,1.); } if(k.w>.04) lay(t,k.w,3.,p+3.1,m,dx,dy,.19,.9); float g=dot(t.c,vec3(.33))/.32; c*=mix(1.,clamp(g,.55,1.5),w*.6); a.bend+=t.bend*w*.7; a.ao*=mix(1.,t.ao,w*.6); }   // the grain, at arm's length
  if(dist>200.){ float w=smoothstep(200.,900.,dist)*exp(-dist/5000.); vec4 q=vec4(k.xy,0,k.z+k.w); Rock h=skin(q,p.zyx*vec3(1,1,-1)+91.,n.zyx*vec3(1,1,-1),43.,.8);   // and once more, huge, for hills half a mile away
    c*=mix(vec3(1.),clamp(vec3(dot(h.c,vec3(.33)))/.32,.6,1.45),w*.7); b.bend+=vec3(-h.bend.z,h.bend.y,h.bend.x)*w; b.ao*=mix(1.,h.ao,w); }
  float isRock=k.x+k.y+k.z; vec3 paint=tint/vec3(.58,.265,.148);
  vec3 sand=mix(vec3(.92,.86,.80),vec3(1.12,1.32,1.45),smoothstep(1350.,1800.,le)); sand=mix(sand,vec3(.98,.86,.76),rk.y*.7); sand=mix(sand,vec3(.70,.58,.60),rk.z*.75);
  sand=mix(sand,paint*vec3(1.,1.06,1.08),smoothstep(.10,.45,grad)*.7);
  c*=mix(sand*(.84+.34*f1),paint*mix(vec3(1),mix(vec3(1.06),vec3(1.,.90,.84),rk.y),k.z),isRock); c*=mix(1.,.84+.34*f2,wide*(1.-fade)*(1.-isRock));
  float gloss=0.; if(wall>.02&&hard>.1){
    float lum=dot(c,vec3(.33))/.30; c*=1.+.07*sl.y; c=mix(c,c*vec3(1.03,1.09,1.14),scar*.8); c=mix(c,c*vec3(.98,.95,.92),worn*.7);
    c=mix(c,c*vec3(.60,.55,.54),skin1*side*.92); c=mix(c,vec3(.094,.057,.045)*(.40+.70*lum),max(skin2*.84,stripe*.80)*side); gloss=skin2*side*(1.-worn);
    c*=1.+(.34*flake.y-.30*flake.z)*side;
    float line=max(.10,dist*.0011); c*=1.-.62*(1.-smoothstep(line*.4,line,sl.z))*side*(1.-far)*smoothstep(4.,30.,dist); }
  float scrub=smoothstep(.36,.62,fbm(p.xz*.0042+2.))*(1.-smoothstep(.1,.4,grad)); c=mix(c,vec3(.22,.185,.105),scrub*(1.-isRock)*(.08+.30*smoothstep(.45,.7,vn(p.xz*.05+vn(p.xz*.013)*4.)))*smoothstep(250.,1100.,dist));   // broken up: an even wash of it looks like a stain
  float dot1=smoothstep(.70,.80,vn(p.xz*.155+vn(p.xz*.02)*3.))*(1.-hard)*(.35+.65*scrub)*smoothstep(700.,1700.,dist)*exp(-dist/9000.); c=mix(c,vec3(.085,.095,.045),dot1*.8);
  float road=smoothstep(.12,.42,mk.r)*(1.-hard); c=mix(c,(mk.r>.7?vec3(.27,.245,.235):vec3(.60,.345,.215))*(.8+.4*f2),road*.8); c=mix(c,vec3(.62,.38,.25)*(.8+.4*f2),smoothstep(.10,.4,mk.g)*.45*(1.-hard));
  vec3 lift3=dist>9.&&dist<110.&&wall>.02&&hard>.1?raise(p,n,stand)*side*smoothstep(9.,22.,dist)*(1.-smoothstep(50.,110.,dist)):vec3(0); vec3 nn=normalize(n+lift3+a.bend*mix(1.,.35,road)+b.bend*.75*mix(.5,1.-.62*k.z,isRock)*(1.-road)); float ao=mix(1.,a.ao,fade*.9)*mix(1.,b.ao,.75)*dark;
  float sun=shade(p,n,lit.r); vec3 L=lightUp(c*mix(1.,.6+.4*dark,.6),nn,n,sun,ao*mix(lit.g,1.,near?.35:0.));
  if(gloss>.01){ vec3 v=normalize(p-uEye), r=reflect(v,n); float fr=.012+.16*pow(1.-max(dot(-v,nn),0.),5.); L+=sky(normalize(vec3(r.x,abs(r.y)+.15,r.z)))*fr*ao*ao*gloss; }   // hardly any shine, and only at a slant: varnish is matte
  float wet=smoothstep(.45,.6,mk.b);
  if(wet>0.){ vec3 v=normalize(p-uEye); float q=fbm(p.xz*.09+uTime*.12)-.47,w=fbm(p.zx*.09-uTime*.1)-.47,q2=fbm(p.xz*.9+uTime*.5)-.47;
    vec3 wn=normalize(vec3(q*.12+q2*.06*fade,1.,w*.12)), r=reflect(v,wn); float fr=.03+.97*pow(1.-max(dot(-v,wn),0.),5.);
    vec3 wc=mix(vec3(.17,.155,.09)*(.35+.65*sun)*beam()*.6,sky(vec3(r.x,abs(r.y),r.z)),fr)+beam()*pow(max(dot(r,uLit),0.),220.)*2.*sun; L=mix(L,wc,wet); }
  if(uEdge>.5){ vec2 q=abs(p.xz-uSize*.5)-uSize*.5; float ed=max(q.x,q.y), wd=max(1.5,dist*.0027);
    if(abs(ed)<wd) L=mix(L,vec3(2.2,1.7,1.1)*(.03+.97*smoothstep(-.12,.15,uSun.y)),.5); if(ed>0.) L=mix(L,vec3(dot(L,vec3(.33)))*mix(vec3(.78,.93,1.29),vec3(1),smoothstep(-.20,.03,uSun.y)),.6)*.72; }
  return L; }`;

// Two sizes of rock never meet quite exactly. Through the gap you would see the pale back of the wall: make it a dark crevice instead
const BACK = `
vec3 inside(vec3 p){ vec3 up=sky(vec3(0,1,0)); return vec3(.40,.19,.12)*dot(up,vec3(.3,.5,.2))*.16; }`;
const TILE_VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 aP;            // 0..N, 0..N, skirt
uniform mat4 uVP; uniform vec4 uTile;     // x, z, cell, how far this size reaches
uniform sampler2D uH; uniform vec2 uSize; uniform float uCell; uniform vec3 uEyeV,uFrom;
out vec3 vP;
void main(){
  vec2 g=aP.xy, w=uTile.xy+g*uTile.z+uCell*.5;   // on the measured points, not between them
  float d=distance(vec3(w.x,textureLod(uH,w/uSize,0.).r,w.y),uEyeV), m=clamp((d/uTile.w-.72)/.24,0.,1.);
  w-=mod(g,2.)*uTile.z*m; vP=vec3(w.x,textureLod(uH,w/uSize,0.).r-aP.z*uTile.z*3.,w.y); gl_Position=uVP*vec4(vP-uFrom,1.); }`;
const TILE_FS = `#version 300 es
${SKIN}
in vec3 vP; out vec4 o;
void main(){ vec2 uv=vP.xz/uSize; vec3 n=texture(uN,uv).xyz*2.-1.; n.xz*=1.-2.*mod(floor(uv),2.); o=vec4(tone(air(groundAt(vP,normalize(n),1.,false),vP)),1.); }`;
// the same, but cut away where the finest rock stands in for it
const HOLE_FS = `#version 300 es
${SKIN}${BACK}
uniform vec3 uBoxA,uBoxB; in vec3 vP,vN; in float vD; out vec4 o; void main(){ if(all(greaterThan(vP,uBoxA))&&all(lessThan(vP,uBoxB))) discard; if(!gl_FrontFacing){ o=vec4(tone(air(inside(vP),vP)),1.); return; } o=vec4(tone(air(groundAt(vP,normalize(vN),vD,true),vP)),1.); }`;
const HOLE_D = `#version 300 es
precision highp float; uniform vec3 uBoxA,uBoxB; in vec3 vP; void main(){ if(all(greaterThan(vP,uBoxA))&&all(lessThan(vP,uBoxB))) discard; }`;
const ROCK_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; uniform mat4 uVP; uniform vec3 uAt,uFrom; out vec3 vP,vN; out float vD;
void main(){ vP=aP+uAt; vN=aN.xyz; vD=aN.w; gl_Position=uVP*vec4(aP+uFrom,1.); }`;
const ROCK_FS = `#version 300 es
${SKIN}${BACK}
in vec3 vP,vN; in float vD; out vec4 o; void main(){ if(!gl_FrontFacing){ o=vec4(tone(air(inside(vP),vP)),1.); return; } o=vec4(tone(air(groundAt(vP,normalize(vN),vD,true),vP)),1.); }`;
// the finest rock on High: its depth is that of the rock you see, down in the hollows, so a hand can lie in one. Three things, one rule:
// the pixel, its depth here, and holds.js
const FINE_FS = ROCK_FS.replace("in vec3 vP,vN;", "uniform mat4 uVP; in vec3 vP,vN;").replace("void main(){", "float inTo(float m){ vec4 q=uVP*vec4(vP-uEye+normalize(vP-uEye)*m,1.); return clamp((q.z/q.w*.5+.5)*.9,gl_FragCoord.z,1.); }\nvoid main(){ gl_FragDepth=gl_FrontFacing?gl_FragCoord.z:inTo(.35);")      // the rock's dark inside goes further back still, or it shows as a black line round every edge
 .replace(/}$/, " if(sunk>0.) gl_FragDepth=inTo(min(sunk,.2)); }");
// stones and plants: one shape drawn many times
const THING_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aU; layout(location=3) in vec4 aI; layout(location=4) in vec4 aJ;
uniform mat4 uVP; uniform vec3 uAt,uFrom,uEyeV; uniform float uReach,uSway,uTime2; out vec3 vP,vN,vL,vU,vO; out float vR; out vec2 vC;
void main(){ float c=cos(aJ.x),s=sin(aJ.x), d=distance(aI.xyz+uAt,uEyeV), far=uReach*clamp(.36+aI.w*.10+aJ.w*.44,.36,1.), k=aI.w*(1.-smoothstep(far*.88,far,d));
  mat3 t=mat3(1,aJ.y,0, -aJ.y,1,-aJ.z, 0,aJ.z,1)*mat3(c,0,-s, 0,1,0, s,0,c); vec3 q=t*aP*k; q.xz+=uSway*max(aP.y,0.)*k*.02*vec2(sin(uTime2*1.7+aJ.w*40.+aP.y*2.),cos(uTime2*1.3+aJ.w*70.));
  vP=aI.xyz+uAt+q; vN=normalize(t*aN); vL=aP*aI.w+aJ.w*97.; vU=aU; vO=aN; vC=vec2(c,s); vR=aJ.w; gl_Position=uVP*vec4(aI.xyz+q+uFrom,1.); }`;
const STONE_FS = `#version 300 es
${SKIN}
in vec3 vP,vN,vL,vU,vO; in float vR; in vec2 vC; out vec4 o;
void main(){ vec2 uv=vP.xz/uSize; vec3 r3=texture(uRock,uv).rgb; vec4 rk=vec4(max(0.,1.-r3.r-r3.g-r3.b),r3); rk/=max(dot(rk,vec4(1)),.01); vec3 n=normalize(vN); float dist=distance(vP,uEye);
  vec4 k=vR<.45?vec4(.75,0,.25,0):vR<.75?vec4(0,.8,.2,0):vec4(.2,.1,.7,0); Rock a=skin(k,vL,normalize(vO),.8,1.), a2=skin(k,vL+31.,normalize(vO),3.1,.9); a.c*=mix(vec3(1.),clamp(a2.c/vec3(.56,.27,.16),.5,1.6),.6); a.bend+=a2.bend*.8; a.ao*=a2.ao; Rock gr=Rock(vec3(0),vec3(0),0.); float gw=1.-smoothstep(3.,9.,dist); if(dist<9.){ vec3 q=normalize(vO),m=pow(abs(q),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; lay(gr,1.,7.,vL,m,dFdx(vL),dFdy(vL),1.,1.1); a.bend+=gr.bend*gw; a.ao*=mix(1.,gr.ao,gw*.6); } a.bend=vec3(vC.x*a.bend.x+vC.y*a.bend.z,a.bend.y,-vC.y*a.bend.x+vC.x*a.bend.z);
  float le=vP.y-(texture(uLift,uv).r*510.-256.)+60.*(vR+.3); vec3 c=a.c*(dist<9.?mix(1.,clamp(gr.c.g/.262,.55,1.5),gw*.7):1.)*rockTint(le,rk)/vec3(.58,.265,.148)*(.64+.34*fract(vR*13.7))*vec3(1.,.94,.90);
  float low=1.-smoothstep(-.25,.35,vU.x+(vn(vL.xz*3.)-.5)*.4); c=mix(c,vec3(.50,.25,.145),low*.55+smoothstep(.75,1.,n.y)*.18); vec3 nn=normalize(n+a.bend*exp(-dist/160.));
  o=vec4(tone(air(lightUp(c,nn,n,shade(vP,n,texture(uL,uv).r),a.ao*mix(1.,.45,low)*mix(texture(uL,uv).g,1.,.4)),vP)),1.); }`;
const LEAF_FS = `#version 300 es
${SKIN}
uniform sampler2D uLeaf; in vec3 vP,vN,vL,vU; in float vR; out vec4 o;
float lodOf(vec2 p){ vec2 a=dFdx(p),b=dFdy(p); return .5*log2(max(max(dot(a,a),dot(b,b)),1e-6)); }
void main(){ vec3 n=normalize(vN); vec2 uv=vP.xz/uSize; float sun, ao; vec3 c;
  if(vU.z<-.5){ Rock a=skin(vec4(0,1,0,0),vL*vec3(9.,2.,9.),n,2.,.8); c=vec3(.27,.215,.18)*(a.c.g/.26); ao=a.ao*.7; n=normalize(n+a.bend); o.a=1.; }
  else { vec4 t=texture(uLeaf,vU.xy); float far=max(0.,lodOf(vU.xy*vec2(1536.,1024.))), f=exp2(8.5-floor(far)); vec2 q=vU.xy*vec2(1.5,1.)+vR*7.; float g=mix(vn(q*f),vn(q*f*.5),fract(far))-.5, w=smoothstep(.5,2.5,far);   // from a few steps off the picture has blurred to a flat patch: leaves about two dots wide go back in
    float al=t.a*(1.+.13*far)+g*w*.75; if(t.a<.04||al<.18) discard; o.a=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.); c=pow(t.rgb,vec3(2.1))*mix(vec3(1.30,1.06,.86),vec3(.95,.96,.95),fract(vR*7.3))*1.32*(1.+g*w*1.1); ao=mix(.30,1.,vU.z*vU.z); if(vU.y<.5) c*=vU.x<.34?vec3(.93,.88,.90):vU.x>.66?vec3(.86,.76,.84):vec3(1.); }
  sun=shade(vP,n*.5,texture(uL,uv).r); float through=pow(max(dot(normalize(vP-uEye),uLit),0.),3.)*.5; vec3 L=lightUp(c,n,uLit,sun*mix(.62,1.,ao),ao)+c*beam()*sun*through*ao;
  o.rgb=tone(air(L,vP)); }`;
const DARK_FS = `#version 300 es
precision highp float; void main(){}`;
const DARK_LEAF_FS = `#version 300 es
precision highp float; uniform sampler2D uLeaf; in vec3 vU; void main(){ if(vU.z>-.5&&texture(uLeaf,vU.xy).a<.35) discard; }`;

const FULL_VS = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform mat4 uInv; uniform sampler2D uMilky; uniform mat3 uGal; uniform vec3 uPole;
${AIR}
void main(){ vec4 a=uInv*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w); vec3 c=sky(vec3(d.x,max(d.y,.0),d.z));
  c+=sunColor()*18.*smoothstep(.99994,.99998,dot(d,uSun));
  if(uSun.y<.02){ float l=-dot(d,uSun), disc=smoothstep(.99994,.99996,l), dark=1.-smoothstep(-.24,-.08,uSun.y);
    if(dark>0.){ vec3 g=uGal*d, w=textureLod(uMilky,vec2(.5-atan(g.y,g.x)/6.2831853,.5-asin(clamp(g.z,-1.,1.))/3.1415927),0.).rgb;      // really a full moon hides most of the Milky Way; here it is let through
      c+=pow(w,vec3(1.7))*vec3(.62,.66,.80)*.8*dark*smoothstep(.0,.30,d.y)*(1.-smoothstep(.72,1.,l)); }
    vec3 x=normalize(cross(uSun,uPole)), y=cross(uSun,x); vec2 v=vec2(dot(d,x),dot(d,y))*150.; float sea=smoothstep(-.2,.5,sin(v.x*3.1+1.)*sin(v.y*2.7+.6)+.5*sin(v.x*6.3-v.y*4.));
    c=mix(c,vec3(2.6,2.55,2.35)*(1.-.42*sea),disc*smoothstep(-.02,.10,-uSun.y)); }
  o=vec4(tone(c)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.); }`;
// the real stars, a point each
const STAR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec2 aV; uniform mat4 uVP; uniform mat3 uHeaven; uniform vec3 uSun; uniform float uPix; out vec3 vC;
void main(){ vec3 d=uHeaven*normalize(aP); float mag=aV.x*10.2-2., bv=aV.y*2.55-.5, y=max(d.y,.02);
  float b=2.7*pow(10.,-.25*(mag-1.)-.06*(1./y-1.))*(1.-smoothstep(-.24,-.08,uSun.y))*(1.-smoothstep(.9990,.9998,-dot(d,uSun)))*(1.-.6*pow(max(-dot(d,uSun),0.),30.));     // dimmer low down, through more air
  vC=b*mix(mix(vec3(.66,.79,1.),vec3(1.,.97,.93),smoothstep(-.3,.5,bv)),vec3(1.,.70,.42),smoothstep(.5,1.9,bv));
  gl_Position=(uVP*vec4(d*1000.,1.)).xyww; gl_PointSize=uPix*(3.4+1.2*max(0.,2.8-mag)); if(b<.012||d.y<0.) gl_Position=vec4(2.,2.,2.,1.); }`;
const STAR_FS = `#version 300 es
precision highp float; in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float e=dot(q,q); o=vec4(vC*(exp(-e*4.5)-.011),1.); }`;
// made once: which way every point faces
const NORMAL_FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vU; out vec4 o; uniform sampler2D uH; uniform vec2 uSize; uniform float uCell;
void main(){ vec2 p=uCell/uSize; float l=texture(uH,vU-vec2(p.x,0)).r,r=texture(uH,vU+vec2(p.x,0)).r,t=texture(uH,vU-vec2(0,p.y)).r,b=texture(uH,vU+vec2(0,p.y)).r;
  o=vec4(normalize(vec3(l-r,2.*uCell,t-b))*.5+.5,1.); }`;
// made once: four sizes of noise in one picture. Whole-number turns, so its edges meet
const FBM_FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vU; out vec4 o; uniform sampler2D uNoise;
float at(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(i)&127,b=(a+1)&127;
  #define G(x,y) texelFetch(uNoise,ivec2(x,y),0).r
  return mix(mix(G(a.x,a.y),G(b.x,a.y),f.x),mix(G(a.x,b.y),G(b.x,b.y),f.x),f.y); }
void main(){ vec2 p=vU*128.; o=vec4(.5*at(p)+.25*at(vec2(2.*p.x+p.y,2.*p.y-p.x)+17.)+.125*at(vec2(4.*p.x-p.y,4.*p.y+p.x)+53.)+.0625*at(vec2(5.*p.x+6.*p.y,5.*p.y-6.*p.x)+91.)); }`;
// made once: where the middle of every block is, by the same rule as rock.js
const SEED_FS = `#version 300 es
precision highp float; precision highp int; out uvec4 o;
uint hashU(int x,int y,int s){ uint n=uint(x)*1597334673u^uint(y)*3812015801u^uint(s)*958689277u; n=(n^(n>>15))*2246822519u; n=(n^(n>>13))*3266489917u; return n^(n>>16); }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); o=uvec4(hashU(q.x,q.y,11)>>16,hashU(q.x,q.y,12)>>16,0,0); }`;
// what is in shadow, made again as the sun moves; and how much sky each point sees, which never changes
const LIGHT_FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vU; out vec4 o; uniform sampler2D uH; uniform vec2 uSize; uniform vec3 uSun; uniform float uCell,uOcc; uniform vec3 uSlick[12];
void main(){ float h=texture(uH,vU).r; vec2 w=vU*uSize; float lit=1.; vec2 d=normalize(uSun.xz); float tn=uSun.y/max(length(uSun.xz),.001);
  float t=uCell*1.5; for(int i=0;i<170;i++){ float y=h+1.5+t*tn; float g=textureLod(uH,(w+d*t)/uSize,0.).r; lit=min(lit,clamp(.5+(y-g)/(t*.018+2.5),0.,1.)); if(lit<=0.||y>2700.) break; t+=max(uCell*.8,t*.028); }
  float occ=0.; if(uOcc>.5) for(int a=0;a<12;a++){ float an=float(a)*.5236; vec2 q=vec2(cos(an),sin(an)); float m=0.; for(int s=1;s<9;s++){ float r=uCell*1.3*pow(1.62,float(s)); m=max(m,(textureLod(uH,(w+q*r)/uSize,0.).r-h)/r); } occ+=m/sqrt(1.+m*m); }
  // where the ground of Arches is bare rock (slickAt in rock.js is the same rule): it slopes, and no cliff stands over it to bury it in rubble
  float bare=0.; if(uOcc>.5){ float c=uCell, gx=textureLod(uH,(w+vec2(c,0))/uSize,0.).r-textureLod(uH,(w-vec2(c,0))/uSize,0.).r, gz=textureLod(uH,(w+vec2(0,c))/uSize,0.).r-textureLod(uH,(w-vec2(0,c))/uSize,0.).r, over=0.;
    for(int a=0;a<8;a++){ vec2 q=vec2(cos(float(a)*.7854),sin(float(a)*.7854)); for(float r=14.;r<120.;r*=2.) over=max(over,(textureLod(uH,(w+q*r)/uSize,0.).r-h)/(8.+r*.35)); }
    bare=smoothstep(.13,.30,length(vec2(gx,gz))/(2.*c))*(1.-smoothstep(1.,1.5,over)); for(int i=0;i<12;i++) if(uSlick[i].z>0.) bare=max(bare,1.-smoothstep(.7,1.,distance(w,uSlick[i].xy)/uSlick[i].z)); }
  o=vec4(lit,1.-.92*occ/12.,bare,1.); }`;
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  invert(m) {
    const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]);
    for (let c = 0; c < 4; c++) {
      let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      [a[c], a[p]] = [a[p], a[c]]; const k = a[c][c]; for (let j = 0; j < 8; j++) a[c][j] /= k;
      for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let j = 0; j < 8; j++) a[r][j] -= f * a[c][j]; }
    }
    const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o;
  },
};

/** The close-up surfaces: color with its hollows, and which way it bends, eight drawn (tools/textures.py) and four scanned (tools/scans.py). */
async function loadSkins(dir) {
  const px = async (f) => { const r = await fetch(dir + f); if (!r.ok) throw new Error(f + ": " + r.status); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height).data; };
  const N = 1024, n = N * N, NAMES = ["wall", "beds", "slick", "dirt", "crust", "soil", "rubble", "grain", "face", "broken", "ledge", "grit"], high = new Uint8Array(n * 4), color = new Uint8Array(n * 4 * NAMES.length), shape = new Uint8Array(n * 2 * NAMES.length);
  await Promise.all(NAMES.map(async (name, k) => {
    const [a, b] = await Promise.all([px(name + ".webp"), px(name + "-shape.webp")]), o = n * 4 * k, q = n * 2 * k;
    for (let i = 0; i < n; i++) { color[o + i * 4] = a[i * 4]; color[o + i * 4 + 1] = a[i * 4 + 1]; color[o + i * 4 + 2] = a[i * 4 + 2]; color[o + i * 4 + 3] = b[(n * 2 + i) * 4]; shape[q + i * 2] = b[i * 4]; shape[q + i * 2 + 1] = b[(n + i) * 4]; }
    if (k > 7) for (let i = 0; i < n; i++) high[n * (k - 8) + i] = b[(n * 3 + i) * 4];      // only the scans have a height
  }));
  const [sky, milky] = await Promise.all(["stars.bin", "milkyway.webp"].map(async (f) => { const r = await fetch(dir + f); if (!r.ok) throw new Error(f + ": " + r.status); return f === "stars.bin" ? r.arrayBuffer() : createImageBitmap(await r.blob()); }));
  const leaf = await fetch(dir + "leaves.webp"); if (!leaf.ok) throw new Error("leaves.webp: " + leaf.status);
  return { N, deep: NAMES.length, color, shape, high, stars: sky, milky, leaves: await createImageBitmap(await leaf.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }) };
}

function makeLand(canvas, map, skins, low = false, phone = false) {      // low: for 60 frames a second on a modest card (README, "Speed")
  const gl = canvas.getContext("webgl2", { antialias: !low && !phone, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("This browser can't draw in 3D (it has no WebGL 2).");
  const { width: W, height: H, spacing: CELL } = map.info, N = 64;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs.replace("DEEP 1.", low || phone ? "DEEP 0." : "DEEP 1.")]]) {
      const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k);
      if (!gl.getShaderParameter(k, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("Shader: " + gl.getShaderInfoLog(k));
      gl.attachShader(p, k);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("Shader: " + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const tileP = program(TILE_VS, TILE_FS), rockP = program(ROCK_VS, ROCK_FS), fineP = low || phone ? rockP : program(ROCK_VS, FINE_FS), stoneP = program(THING_VS, STONE_FS), leafP = program(THING_VS, LEAF_FS);
  const tileD = program(TILE_VS, DARK_FS), rockD = program(ROCK_VS, DARK_FS), holeP = program(ROCK_VS, HOLE_FS), holeD = program(ROCK_VS, HOLE_D), stoneD = program(THING_VS, DARK_FS), leafD = program(THING_VS, DARK_LEAF_FS);
  const skyP = program(FULL_VS, SKY_FS), starP = program(STAR_VS, STAR_FS), normP = program(FULL_VS, NORMAL_FS), lightP = program(FULL_VS, LIGHT_FS), fbmP = program(FULL_VS, FBM_FS), seedP = program(FULL_VS, SEED_FS);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic"), fine = gl.getExtension("OES_texture_float_linear");
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY;
  const finish = (kind, mips, wrap, soft = low ? 2 : 8) => {
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(kind, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mips && aniso) gl.texParameterf(kind, aniso.TEXTURE_MAX_ANISOTROPY_EXT, soft);
  };
  const texture = (w, h, inner, fmt, type, data, mips, wrap = gl.MIRRORED_REPEAT) => {
    const t = gl.createTexture(); gl.bindTexture(T2, t);
    if (data instanceof ImageBitmap) gl.texImage2D(T2, 0, inner, fmt, type, data); else gl.texImage2D(T2, 0, inner, w, h, 0, fmt, type, data);
    if (mips && data) gl.generateMipmap(T2); finish(T2, mips, wrap); return t;
  };
  const stack = (inner, fmt, data, deep = skins.deep) => { const t = gl.createTexture(); gl.bindTexture(TA, t); gl.texImage3D(TA, 0, inner, skins.N, skins.N, deep, 0, fmt, gl.UNSIGNED_BYTE, data); gl.generateMipmap(TA); finish(TA, true, gl.REPEAT); return t; };
  const dots = () => { const d = new Uint8Array(65536); let s = 1; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s >>> 24; } return d; };
  const SHADOW = 2048, RAD = [38, 150, 720], lw = W >> 1, lh = H >> 1;
  const shadeT = gl.createTexture(); gl.bindTexture(TA, shadeT); gl.texStorage3D(TA, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 3);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(TA, k, v);
  const chance = texture(256, 256, gl.R32F, gl.RED, gl.FLOAT, ROCK.P, false, gl.REPEAT); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // half floats where full ones can't be smoothed: coarser steps, but it still draws
  const half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), sw = Math.ceil(map.size[0] / ROCK.SLAB) + 2, sh = Math.ceil(map.size[1] / ROCK.SLAB) + 2;
  const seeds = gl.createTexture(); gl.bindTexture(T2, seeds); gl.texStorage2D(T2, 1, gl.RG16UI, sw, sh); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T2, k, gl.NEAREST);
  const T = {
    uSeeds: [T2, seeds], uFbm: [T2, texture(2048, 2048, half ? gl.R16F : gl.R8, gl.RED, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null, true, gl.REPEAT)],
    uH: [T2, texture(W, H, fine ? gl.R32F : gl.R16F, gl.RED, gl.FLOAT, map.z, false)], uN: [T2, texture(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, true)], uL: [T2, texture(lw, lh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, true)],
    uMarks: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.marks, true)], uRock: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.rock, false)], uLift: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.lift, false)],
    uNoise: [T2, texture(256, 256, gl.R8, gl.RED, gl.UNSIGNED_BYTE, dots(), true, gl.REPEAT)], uChance: [T2, chance], uLeaf: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, skins.leaves, true, gl.CLAMP_TO_EDGE)],
    uMilky: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, skins.milky, false, gl.CLAMP_TO_EDGE)],
    uSkin: [TA, stack(gl.RGBA8, gl.RGBA, skins.color)], uShape: [TA, stack(gl.RG8, gl.RG, skins.shape)], uHigh: [TA, stack(gl.R8, gl.RED, skins.high, 4)], uShade: [TA, shadeT],
  };
  const UNIT = Object.fromEntries(Object.keys(T).map((k, i) => [k, i]));
  const bindAll = () => { for (const k in T) { gl.activeTexture(gl.TEXTURE0 + UNIT[k]); gl.bindTexture(T[k][0], T[k][1]); } };
  const use = (pr) => { gl.useProgram(pr.p); for (const k in T) if (pr.u[k]) gl.uniform1i(pr.u[k], UNIT[k]); if (pr.u.uSize) gl.uniform2fv(pr.u.uSize, map.size); if (pr.u.uCell) gl.uniform1f(pr.u.uCell, CELL); };
  const empty = gl.createVertexArray(), fb = gl.createFramebuffer(), fbS = gl.createFramebuffer();
  const bake = (pr, k, w, h, set, plain) => {
    bindAll(); gl.activeTexture(gl.TEXTURE0 + UNIT[k]); gl.bindTexture(T2, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, T[k][1], 0);
    gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); use(pr); set?.(); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(T2, T[k][1]); if (!plain) gl.generateMipmap(T2);
  };
  bake(normP, "uN", W, H); bake(fbmP, "uFbm", 2048, 2048); bake(seedP, "uSeeds", sw, sh, null, true);

  // one far tile: a grid with a skirt round it, to cover any hairline between sizes
  const pts = [], idx = [], S = N + 1;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pts.push(i, j, 0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * S + i; idx.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); }
  const rim = []; for (let i = 0; i < N; i++) rim.push([i, 0]); for (let i = 0; i < N; i++) rim.push([N, i]); for (let i = N; i > 0; i--) rim.push([i, N]); for (let i = N; i > 0; i--) rim.push([0, i]);
  const first = pts.length / 3; for (const [i, j] of rim) pts.push(i, j, 1);
  rim.forEach(([i, j], k) => { const l = (k + 1) % rim.length, a = j * S + i, b = rim[l][1] * S + rim[l][0]; idx.push(a, b, first + k, b, first + l, first + k); });
  const buffer = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl.ARRAY_BUFFER, new Float32Array(pts)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx)); gl.bindVertexArray(null);
  // the shapes of stones and plants, each in a few levels of detail (things.js): 9 numbers a point
  const shapes = THINGS.map((levels) => levels.map((g) => ({ vb: buffer(gl.ARRAY_BUFFER, g.v), ib: buffer(gl.ELEMENT_ARRAY_BUFFER, g.i), n: g.i.length })));

  // lowest and highest ground in each 64-wide block, so tiles out of sight are skipped
  const BL = 64, bw = Math.ceil(W / BL), bh = Math.ceil(H / BL), lo = new Float32Array(bw * bh).fill(1e9), hi = new Float32Array(bw * bh).fill(-1e9);
  for (let r = 0, i = 0; r < H; r++) for (let c = 0; c < W; c++, i++) { const b = ((r / BL) | 0) * bw + ((c / BL) | 0), v = map.z[i]; if (v < lo[b]) lo[b] = v; if (v > hi[b]) hi[b] = v; }
  const forms = map.info.forms || []; for (const F of forms) { F.r = Math.max(...F.out.map((p) => Math.abs(p[0]))) + 6; const top = F.y + Math.max(...F.out.map((p) => p[1])) + 3; for (let j = Math.floor((F.z - F.r) / CELL / BL); j <= Math.floor((F.z + F.r) / CELL / BL); j++) for (let i = Math.floor((F.x - F.r) / CELL / BL); i <= Math.floor((F.x + F.r) / CELL / BL); i++) hi[j * bw + i] = Math.max(hi[j * bw + i], top); }
  const slick = new Float32Array(36), slicks = forms.filter((F) => F.slick).map((F) => [F.x, F.z, F.slick]); slicks.slice(0, 12).forEach((v, i) => slick.set(v, i * 3));
  const span = (x, z, s) => {
    if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) return [map.low, map.high];
    const k = CELL * BL; let a = 1e9, b = -1e9;
    for (let j = Math.floor(z / k); j <= Math.min(bh - 1, Math.floor((z + s) / k)); j++) for (let i = Math.floor(x / k); i <= Math.min(bw - 1, Math.floor((x + s) / k)); i++) { a = Math.min(a, lo[j * bw + i]); b = Math.max(b, hi[j * bw + i]); }
    return [a, b];
  };

  // --- pictures the workers need numbers from
  const grey = (img, k) => { const c = new OffscreenCanvas(img.width, img.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, img.width, img.height).data, w = img.width, h = img.height; const m = (v, n) => { v = ((v % (2 * n)) + 2 * n) % (2 * n); return v < n ? v : 2 * n - 1 - v; };
    return (x, z, ch = k) => { const u = (x / map.size[0]) * w - 0.5, v = (z / map.size[1]) * h - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, t = v - j, q = (a, b) => d[(m(b, h) * w + m(a, w)) * 4 + ch]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - t) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * t; }; };
  const rockAt = grey(map.rock, 0), liftAt = grey(map.lift, 0), markAt = grey(map.marks, 0);
  const jobFor = (x, z, cell, extra) => {
    const s = cell * N, m = Math.max(4 * cell, extra) + 8 * CELL, i0 = Math.floor((x - m) / CELL), j0 = Math.floor((z - m) / CELL), pw = Math.ceil((s + 2 * m) / CELL) + 4, h = new Float32Array(pw * pw);
    for (let j = 0, q = 0; j < pw; j++) for (let i = 0; i < pw; i++, q++) h[q] = map.at(i0 + i, j0 + j);
    const cs = [[x, z], [x + s, z], [x, z + s], [x + s, z + s]], k = cs.map(([a, b]) => { const r = [0, 1, 2].map((c) => rockAt(a, b, c) / 255), o = Math.max(0, 1 - r[0] - r[1] - r[2]), t = o + r[0] + r[1] + r[2]; return [o / t, r[0] / t, r[1] / t, r[2] / t]; });
    const stand = forms.filter((F) => F.x + F.r > x - m && F.x - F.r < x + s + m && F.z + F.r > z - m && F.z - F.r < z + s + m);
    return { forms: stand.length ? stand : null, slicks, x, z, y: Math.round(map.height(x + s / 2, z + s / 2)), cell, n: N, h, pw, px: (i0 + 0.5) * CELL, pz: (j0 + 0.5) * CELL, gap: CELL, rk: [0, 1, 2, 3].map((c) => k.map((v) => v[c])), lift: cs.map(([a, b]) => liftAt(a, b) * 2 - 256) };
  };

  // --- tiles asked for, being made, and made
  const KEEP = 1100, LOW = -5, TOP = 6, NEAR = 0;       // real rock at 0.17, 0.34, 0.69, 1.4, 2.8 and 5.5 m; the survey's own heights beyond that
  const cell = (l) => CELL * 2 ** l, tiles = new Map(), want = [], workers = []; let tick = 0, made = 0, waiting = 0;
  // the finest rock: cubes of 4 cm (9 on low or a phone) in a box round you, FN tiles across and two of HIGH metres tall. A new box is
  // shown only when all of it is made; until then the last one stays. Moving fast, none is asked for
  const FC = low || phone ? 0.0859375 : 0.04296875, FS = FC * N, FN = low || phone ? 4 : 6, HIGH = 8, TOL = 0.05; let shown = null, next = null, was = null;
  const box = (e) => {
    const quick = was && Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]) > 0.6; was = [...e];
    const off = (b) => !b || Math.abs(e[0] - b.cx) > FS * 0.8 || Math.abs(e[2] - b.cz) > FS * 0.8 || Math.abs(e[1] - b.cy) > HIGH * 0.65;
    if (off(next || shown) && !quick) {
      const i = Math.round(e[0] / FS) - FN / 2, j = Math.round(e[2] / FS) - FN / 2, k = Math.round(e[1] / HIGH) - 1, x = i * FS, z = j * FS, y = k * HIGH, w = FN * FS, b = { a: [x, y, z], b: [x + w, y + 2 * HIGH, z + w], cx: x + w / 2, cy: y + HIGH, cz: z + w / 2, need: [] };
      if (x >= 0 && z >= 0 && x + w <= map.size[0] && z + w <= map.size[1]) {
        const [lo, hi] = span(x, z, w); if (y < hi + 6 && y + 2 * HIGH > lo - 6) for (let q = 0; q < FN; q++) for (let p = 0; p < FN; p++) for (let r = 0; r < 2; r++) b.need.push(["f" + (i + p) + "/" + (j + q) + "/" + (k + r), x + p * FS, z + q * FS, y + r * HIGH]);
        next = b;
      }
    }
    if (next) { const got = next.need.map(([id, x, z, y]) => { const t = ask(id, x, z, -9, undefined, 4 + Math.hypot(x + FS / 2 - e[0], y + HIGH / 2 - e[1], z + FS / 2 - e[2])); t.y0 = y; return t; }); if (got.every((t) => t.ready)) { shown = next; shown.tiles = got; next = null; } }
    if (shown) for (const t of shown.tiles) t.used = tick;
  };
  // a tile overhangs its own square by two cubes, so the ones next to the box have to be cut as well
  const inBox = (q) => { if (!shown?.tiles.length) return false; const S = cell(q.l) * N, m = cell(q.l) * 3, a = shown.a, b = shown.b; return q.x - m < b[0] && q.x + S + m > a[0] && q.z - m < b[2] && q.z + S + m > a[2]; };
  const TIERS = [{ cell: 2.75, every: 8, reach: 2100 }, { cell: 1.375, every: 2.2, reach: 420 }, { cell: 0.6875, every: 0.88, reach: 105 }].map((q) => ({ ...q, reach: q.reach * (phone ? 0.8 : 1) }));
  const FINE = [[8, 45, 170, 480], [-1, 11, 45, 120], [-1, 7, 28, 60]].map((v) => v.map((d) => d * (phone ? 0.42 : 1)));         // how near each of these has to be for each level of detail
  // Patches of plants and stones far enough off are joined, 2 by 2 or 4 by 4, and drawn as one: a draw for each kind in each patch was
  // some 1,400 a frame, and most of the lag. [how many across, how far off]; each joins only where all of it is drawn alike
  const JOIN = [[[4, 480], [2, 170]], [[2, 45]], [[2, 28]]], joined = new Map(); let joins = 0;
  const join = (tier, n, a, b) => {
    const key = tier + "/" + n + "/" + a + "/" + b; let g = joined.get(key); if (g) { g.used = tick; return g; }
    const s = TIERS[tier].cell * N, of = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (a + i) * s, z = (b + j) * s; if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) continue; const t = tiles.get("t" + tier + "/" + (a + i) + "/" + (b + j)); if (!t?.ready) return null; of.push(t); }
    if (!of.length || joins >= 1) return null; joins++;
    g = { x: a * s, z: b * s, y: of[0].y, used: tick };
    inst(g, of[0].things.map((_, k) => { const total = of.reduce((q, t) => q + t.things[k].a.length, 0), all = new Float32Array(total); let o = 0; for (const t of of) { const v = t.things[k].a, X = t.x - g.x, Y = t.y - g.y, Z = t.z - g.z; all.set(v, o); for (let q = o; q < o + v.length; q += 8) { all[q] += X; all[q + 1] += Y; all[q + 2] += Z; } o += v.length; } return { a: all, ends: null }; }));
    joined.set(key, g); return g;
  };
  const inst = (t, a) => {
    const total = a.reduce((s, v) => s + v.a.length, 0), all = new Float32Array(total); let o = 0; t.sets = [];
    a.forEach(({ a: v, ends }, k) => { if (v.length) { all.set(v, o); t.sets.push({ k, from: o * 4, n: v.length / 8, ends, vaos: new Map() }); o += v.length; } }); t.buf = buffer(gl.ARRAY_BUFFER, all);
  };
  const take = (t, m) => {
    if (m.things) { t.things = m.things; inst(t, m.things); }
    else { t.n = m.tri.length; t.type = m.tri instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; t.vao = gl.createVertexArray(); gl.bindVertexArray(t.vao); t.bufs = [buffer(gl.ARRAY_BUFFER, m.pos)]; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); t.bufs.push(buffer(gl.ARRAY_BUFFER, m.nor)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, 0); t.bufs.push(buffer(gl.ELEMENT_ARRAY_BUFFER, m.tri)); gl.bindVertexArray(null); }
    t.ready = true; made++;
  };
  for (let i = 0; i < Math.min(9, Math.max(2, (navigator.hardwareConcurrency || 4) - 2)); i++) {
    const w = new Worker("rock.js"); w.busy = 0; w.onmessage = ({ data }) => { w.busy--; waiting--; const t = tiles.get(data.id); if (t) take(t, data); }; w.onerror = (e) => console.error("rock.js:", e.message); workers.push(w);
  }
  let finder = null;
  class Finder {                                                  // started the first time anything asks
    constructor(high) { this.w = new Worker("holds.js"); this.n = 0; this.wait = new Map(); this.w.onmessage = ({ data }) => { this.wait.get(data.id)?.(data); this.wait.delete(data.id); }; this.w.onerror = (e) => console.error("holds.js:", e.message); this.w.postMessage({ high }); }
    ask(job) { return new Promise((done) => { const id = ++this.n; this.wait.set(id, done); this.w.postMessage({ ...job, id }); }); }
  }
  const ask = (id, x, z, l, tier, order) => {
    let t = tiles.get(id); if (!t) { t = { id, x, z, l, tier, ready: false, sent: false }; tiles.set(id, t); }
    t.used = tick; if (!t.sent) { t.order = order; want.push(t); } return t;
  };
  const hand = () => {
    want.sort((a, b) => a.order - b.order);
    let sent = 0;
    for (const t of want) {
      if (sent++ >= 3) break;                                    // a few a frame, so flying stays smooth
      const w = workers.reduce((a, b) => (b.busy < a.busy ? b : a)); if (w.busy >= 2) break;
      const fine = t.l === -9, c = fine ? FC : t.tier === undefined ? cell(t.l) : TIERS[t.tier].cell, job = jobFor(t.x, t.z, c, fine ? 2 : t.tier === undefined ? 0 : 108);
      if (fine) { const S = cell(LOW) * N, x = Math.floor(t.x / S) * S, z = Math.floor(t.z / S) * S, of = jobFor(x, z, cell(LOW), 0); job.rk = of.rk; job.lift = of.lift; job.base = { x, z, S }; job.y0 = t.y0; job.y1 = t.y0 + HIGH; job.y = t.y0; } job.id = t.id; t.y = job.y; t.sent = true; w.busy++; waiting++;
      if (t.tier === undefined) job.what = fine ? "close" : "mesh";
      else { const s = c * N; job.what = "things"; job.tier = t.tier; job.every = TIERS[t.tier].every; job.marks = new Uint8Array(256); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = t.x + ((i + 0.5) / 16) * s, z = t.z + ((j + 0.5) / 16) * s; job.marks[j * 16 + i] = markAt(x, z, 0) > 40 || markAt(x, z, 2) > 60 ? 1 : 0; } }
      w.postMessage(job, [job.h.buffer]);
    }
    want.length = 0; joins = 0;
    if (joined.size > 160) for (const [key, g] of joined) if (g.used < tick - 240) { gl.deleteBuffer(g.buf); for (const s of g.sets) for (const v of s.vaos.values()) gl.deleteVertexArray(v); joined.delete(key); }
    if (tiles.size > KEEP) for (const t of [...tiles.values()].filter((t) => t.ready && t.used < tick - 90).sort((a, b) => a.used - b.used).slice(0, tiles.size - KEEP)) {
      if (t.vao) gl.deleteVertexArray(t.vao); for (const b of t.bufs || []) gl.deleteBuffer(b); if (t.buf) gl.deleteBuffer(t.buf); for (const s of t.sets || []) for (const v of s.vaos.values()) gl.deleteVertexArray(v); tiles.delete(t.id);
    }
  };

  // the stars, and which way the Milky Way's middle and poles are among them (J2000)
  const starV = gl.createVertexArray(); gl.bindVertexArray(starV); buffer(gl.ARRAY_BUFFER, skins.stars); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 8, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 8, 6); gl.bindVertexArray(null);
  const GAL = [[-0.054876, -0.873437, -0.483835], [0.494109, -0.444830, 0.746982], [-0.867666, -0.198076, 0.455984]];
  // The sun and the moon move all the time, so what they shade is always being made again, a little a frame. The whole map's
  // shadows (uL) go strip by strip into a spare picture, which is swapped in when it is full. A jump in time does it all at once
  const STRIPS = 60, spare = texture(lw, lh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, true), far = { of: null, next: null, strip: 0, pic: spare };
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const strip = (pic, dir, k, n, occ) => {
    const a = Math.floor((lh * k) / n), b = Math.floor((lh * (k + 1)) / n);
    bindAll(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, pic, 0); gl.viewport(0, 0, lw, lh); gl.disable(gl.DEPTH_TEST);
    use(lightP); gl.uniform3fv(lightP.u.uSun, dir); gl.uniform1f(lightP.u.uOcc, occ ? 1 : 0); if (lightP.u.uSlick) gl.uniform3fv(lightP.u.uSlick, slick); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, lw, b - a); gl.colorMask(true, occ, occ, occ);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.colorMask(true, true, true, true); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const swap = () => { const was = T.uL[1]; gl.activeTexture(gl.TEXTURE0 + UNIT.uL); gl.bindTexture(T2, far.pic); gl.generateMipmap(T2); T.uL[1] = far.pic; far.pic = was; far.of = far.next; far.next = null; };
  const farShade = (dir) => {
    const jump = !far.of || apart(dir, far.next || far.of) > 0.05;
    if (jump) { const occ = !far.of; gl.activeTexture(gl.TEXTURE0 + UNIT.uL); if (occ) { gl.bindTexture(T2, null); strip(T.uL[1], dir, 0, 1, true); } far.next = [...dir]; strip(far.pic, dir, 0, 1, occ); swap(); for (const c of casc) c.made = -1; return; }
    if (!far.next) { if (apart(dir, far.of) < 0.0004) return; far.next = [...dir]; far.strip = 0; }
    strip(far.pic, far.next, far.strip++, STRIPS, false); if (far.strip === STRIPS) swap();
  };
  const casc = RAD.map(() => ({ c: null, made: -1, m: null, s: null })), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const planesOf = (m) => [0, 1, 2].flatMap((i) => [1, -1].map((s) => [0, 1, 2, 3].map((k) => m[k * 4 + 3] + s * m[k * 4 + i])));
  const outside = (planes, o, x0, y0, z0, x1, y1, z1) => { for (const p of planes) if (p[0] * ((p[0] > 0 ? x1 : x0) - o[0]) + p[1] * ((p[1] > 0 ? y1 : y0) - o[1]) + p[2] * ((p[2] > 0 ? z1 : z0) - o[2]) + p[3] < 0) return true; return false; };
  const api = {
    gl, eye: [0, 0, 0], sun: [0, 1, 0], heaven: [1, 0, 0, 0, 1, 0, 0, 0, 1], edge: true,      // heaven: turns the star catalog's directions into the map's, column by column
    detail: 1, tiles: 0, triangles: 0,
    get waiting() { return waiting; },
    /** forward is a unit vector; fov in radians. Everything is drawn from the eye's own position, so nothing shakes up close. */
    camera(eye, f, fov) {
      const w = canvas.width / canvas.height, t = 1 / Math.tan(fov / 2), r = [-f[2], 0, f[0]], rl = Math.hypot(r[0], r[2]) || 1; r[0] /= rl; r[2] /= rl;
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1];
      const lens = (n, far) => M4.mul([t / w, 0, 0, 0, 0, t, 0, 0, 0, 0, -(far + n) / (far - n), -1, 0, 0, (-2 * far * n) / (far - n), 0], V);
      api.eye = eye; api.near = lens(0.12, 4000); api.far = lens(300, 90000); api.inv = M4.invert(api.far); api.fov = fov;
    },
    /** The way a point on the screen looks (0..1, 0..1). */
    ray(sx, sy) { const m = api.inv, x = sx * 2 - 1, y = 1 - sy * 2, q = [0, 1, 2, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] + m[12 + i]); const d = [0, 1, 2].map((i) => q[i] / q[3]), l = Math.hypot(...d); return d.map((v) => v / l); },
    /** What a climber could hold or stand on near p, on the wall that lies the way of dir ([x, z], level). A promise; see holds.js. */
    holds(p, dir) { finder ||= new Finder(skins.high); return finder.ask({ ...jobFor(p[0] - 1.375, p[2] - 1.375, 0.04296875, 0), p, dir }); },
    /** Keeps a point out of the rock: lifts it until it is in the open. */
    clear(p, room = 0.7) {
      const c = {}, job = jobFor(p[0] - 11, p[2] - 11, 0.34375, 0); ROCK.column(job, p[0], p[2], c); let y = p[1]; for (let i = 0; i < 400; i++) { const d = ROCK.deep(c, y, 0.34375); if (d < -room) break; y = Math.max(y + 0.15, d > ROCK.REACH ? c.h - ROCK.REACH / c.up : y); } return y;
    },
    draw(time) {
      tick++;
      const e = api.eye, lit = api.sun[1] > -0.03 ? api.sun : api.sun.map((v) => -v);      // the moon takes over once the sun is well down: beam() in AIR swaps at the same place
      farShade(lit);
      bindAll(); box(e);
      const reach = (l) => cell(l) * N * (l < 0 ? 2 : low || phone ? 3.4 : 4.5) * (l === LOW ? 1 : api.detail) * (1.05 / api.fov) ** 0.5;
      /** Which tiles to draw through these planes; asks for the ones not made yet. */
      const choose = (planes, o, asking) => {
        const out = [];
        const visit = (x, z, l, t) => {
          const s = cell(l) * N, [a, b] = span(x, z, s), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - s), Math.max(a - e[1], 0, e[1] - b), Math.max(z - e[2], 0, e[2] - z - s)), hid = outside(planes, o, x - 5, a - cell(Math.max(l, 0)) * 3 - 6, z - 5, x + s + 5, b + 6, z + s + 5);
          if (hid && (!asking || l > 0)) return;
          if (l > LOW && d < reach(l - 1)) {
            const h = s / 2, kids = [[x, z], [x + h, z], [x, z + h], [x + h, z + h]];
            if (l - 1 > NEAR) { for (const [a, b] of kids) visit(a, b, l - 1); return; }
            const ks = kids.map(([a, b]) => { const id = l - 1 + "/" + a + "/" + b; return asking ? ask(id, a, b, l - 1, undefined, (hid ? 3 : 1) * Math.hypot(a + h / 2 - e[0], b + h / 2 - e[2]) / 2 ** (l - 1 - LOW)) : tiles.get(id); });
            if (ks.every((k) => k?.ready)) { kids.forEach(([a, b], i) => visit(a, b, l - 1, ks[i])); return; }
          }
          if (!hid) out.push({ x, z, l, t, d });
        };
        const big = cell(TOP) * N, rx = Math.ceil(map.size[0] / big), rz = Math.ceil(map.size[1] / big);
        for (let j = -1; j <= rz; j++) for (let i = -1; i <= rx; i++) visit(i * big, j * big, TOP);
        return out;
      };
      const loose = (planes, o, asking, far = 1) => {
        const out = [];
        TIERS.forEach((q, tier) => {
          const s = q.cell * N, R = q.reach * api.detail * far; if (e[1] - map.high > R) return;
          const done = new Set(), group = (i, j) => {            // is this patch drawn as part of a bigger one?
            for (const [n, off] of JOIN[tier]) {
              const a = Math.floor(i / n) * n, b = Math.floor(j / n) * n, x = a * s, z = b * s, S = s * n, [lo, hi] = span(Math.max(0, x), Math.max(0, z), S), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - S), Math.max(lo - e[1], 0, e[1] - hi), Math.max(z - e[2], 0, e[2] - z - S)); if (d < off) continue;
              const g = join(tier, n, a, b); if (!g) continue; const key = n + "/" + a + "/" + b; if (!done.has(key)) { done.add(key); if (!outside(planes, o, x - 6, lo - 8, z - 6, x + S + 6, hi + 12, z + S + 6)) out.push({ t: g, d, tier, R }); } return true;
            } return false; };
          for (let j = Math.floor((e[2] - R) / s); j <= Math.floor((e[2] + R) / s); j++) for (let i = Math.floor((e[0] - R) / s); i <= Math.floor((e[0] + R) / s); i++) {
            const x = i * s, z = j * s; if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) continue; const [a, b] = span(x, z, s), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - s), Math.max(a - e[1], 0, e[1] - b), Math.max(z - e[2], 0, e[2] - z - s)); if (d > R) continue;
            const id = "t" + tier + "/" + i + "/" + j, t = asking ? ask(id, x, z, 0, tier, d * 0.6 + 20 + tier * 15) : tiles.get(id); if (t?.ready && group(i, j)) continue; if (t?.ready && !outside(planes, o, x - 6, a - 8, z - 6, x + s + 6, b + 12, z + s + 6)) out.push({ t, d, tier, R });
          }
        });
        return out;
      };
      const common = (pr, m, o) => { use(pr); const u = pr.u; gl.uniformMatrix4fv(u.uVP, false, m); if (u.uEye) gl.uniform3fv(u.uEye, e); if (u.uEyeV) gl.uniform3fv(u.uEyeV, e); if (u.uSun) gl.uniform3fv(u.uSun, api.sun); if (u.uLit) gl.uniform3fv(u.uLit, lit); if (u.uEdge) gl.uniform1f(u.uEdge, api.edge ? 1 : 0); if (u.uTime) gl.uniform1f(u.uTime, time); if (u.uTime2) gl.uniform1f(u.uTime2, time);
        if (u.uShadeM) { const M = new Float32Array(48), O = []; casc.forEach((c, i) => { M.set(c.m, i * 16); O.push(...sub(e, c.c)); }); gl.uniformMatrix4fv(u.uShadeM, false, M); gl.uniform3fv(u.uShadeO, O); gl.uniform3fv(u.uShadeR, RAD); } return u; };
      const ground = (list, m, o, far, near, hole) => {
        const a = list.filter((q) => !q.t), all = list.filter((q) => q.t), cut = hole ? all.filter(inBox) : [];
        if (cut.length) for (const t of shown.tiles) if (t.n) cut.push({ t, d: 0, fine: true });
        for (const [pr, b] of [[near, all.filter((q) => !cut.includes(q)).concat(cut.filter((q) => q.fine && near !== rockP))], [fineP, near === rockP ? cut.filter((q) => q.fine) : []], [hole, cut.filter((q) => !q.fine)]]) if (b.length) { const u = common(pr, m, o); if (pr === hole) { gl.uniform3fv(u.uBoxA, shown.a.map((v) => v + TOL)); gl.uniform3fv(u.uBoxB, shown.b.map((v) => v - TOL)); } b.sort((p, q) => p.d - q.d); for (const { t } of b) { gl.uniform3f(u.uAt, t.x, t.y, t.z); gl.uniform3f(u.uFrom, t.x - o[0], t.y - o[1], t.z - o[2]); gl.bindVertexArray(t.vao); gl.drawElements(gl.TRIANGLES, t.n, t.type, 0); api.triangles += t.n / 3; } }
        if (a.length) { const u = common(far, m, o); gl.uniform3fv(u.uFrom, o); gl.bindVertexArray(vao); for (const q of a) { gl.uniform4f(u.uTile, q.x, q.z, cell(q.l), q.l === TOP ? 1e9 : reach(q.l)); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); api.triangles += idx.length / 3; } }
      };
      const things = (list, m, o, stone, leaf, coarse) => {
        for (const [pr, plant] of [[stone, false], [leaf, true]]) {
          const u = common(pr, m, o);
          if (u.uSway) gl.uniform1f(u.uSway, plant ? 1 : 0); let at = null, reached = 0;
          for (const { t, d, tier, R } of list) for (const s of t.sets) {
            if (s.k > 3 !== plant) continue;
            if (at !== t) { at = t; gl.uniform3f(u.uAt, t.x, t.y, t.z); gl.uniform3f(u.uFrom, t.x - o[0], t.y - o[1], t.z - o[2]); if (R !== reached) gl.uniform1f(u.uReach, (reached = R)); }      // once a tile, not once a plant: thousands of these a frame choked it
            const lv = shapes[s.k], q = FINE[tier], S = TIERS[tier].cell * N / 4;
            const level = (d) => Math.min(lv.length - 1, q.filter((v) => d > v).length + coarse + (phone && !plant && d > 10 ? 1 : 0));
            const some = (from, n, k) => {                          // each run of them keeps its set-up: pointing at a new place in a buffer is slow
              const g = lv[k], key = k + "/" + from; let v = s.vaos.get(key);
              if (!v) {
                s.vaos.set(key, (v = gl.createVertexArray())); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); [[0, 0], [1, 12], [2, 24]].forEach(([a, b]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, b); });
                gl.bindBuffer(gl.ARRAY_BUFFER, t.buf); [[3, 0], [4, 16]].forEach(([a, b]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, s.from + from * 32 + b); gl.vertexAttribDivisor(a, 1); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib);
              }
              gl.bindVertexArray(v); gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0, n); api.draws++; api.triangles += (g.n / 3) * n;
            };
            if (d > q[1] || coarse) { some(0, s.n, level(d)); continue; }
            let from = 0, start = 0, was = -1;                      // neighbouring blocks drawn alike go together
            for (let k = 0; k < 16; k++) {
              if (!s.ends[k]) continue; const x = t.x + (k & 3) * S, z = t.z + (k >> 2) * S, l = level(Math.hypot(Math.max(x - e[0], 0, e[0] - x - S), Math.max(z - e[2], 0, e[2] - z - S), Math.max(0, e[1] - map.height(x + S / 2, z + S / 2) - 6)));
              if (l !== was) { if (from > start) some(start, from - start, was); start = from; was = l; } from += s.ends[k];
            }
            if (from > start) some(start, from - start, was);
          }
        }
      };
      api.triangles = 0; api.draws = 0; api.close = shown ? shown.tiles.length : 0;
      // --- shadows: each map is drawn again only when you have moved out of its middle, new rock has come in or the light has moved; one a frame
      const s = lit, side = Math.hypot(s[0], s[2]), r = [s[2] / side, 0, -s[0] / side], up = [s[1] * r[2] - s[2] * r[1], s[2] * r[0] - s[0] * r[2], s[0] * r[1] - s[1] * r[0]];
      let done = false;
      casc.forEach((c, i) => {
        const R = RAD[i], gone = !c.c || Math.hypot(...sub(e, c.c)) > R * 0.22; const moved = c.s && apart(s, c.s) > 0.0004;
        if (c.made >= 0 && !gone && (done || (moved ? tick - c.at < [24, 18, 14][i] * (phone ? 2.5 : 1) : c.made === made || tick - c.at < 18 + i * 22))) return; done = true;
        c.c = [...e]; c.s = [...s]; c.made = made; c.at = tick; const D = 5000;
        c.m = new Float32Array([r[0] / R, up[0] / R, -s[0] / D, 0, r[1] / R, up[1] / R, -s[1] / D, 0, r[2] / R, up[2] / R, -s[2] / D, 0, 0, 0, 0, 1]);
        gl.activeTexture(gl.TEXTURE0 + UNIT.uShade); gl.bindTexture(TA, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbS); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shadeT, 0, i); gl.viewport(0, 0, SHADOW, SHADOW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
        const pl = planesOf(c.m); ground(choose(pl, c.c, false), c.m, c.c, tileD, rockD, i < 2 ? holeD : null); things(loose(pl, c.c, false, [0.2, 0.35, 1][i]).filter((q) => q.tier <= 2 - i), c.m, c.c, stoneD, leafD, i);
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0 + UNIT.uShade); gl.bindTexture(TA, shadeT);
      });
      // --- what is near first, then the country, then the sky, so nothing hidden is painted. Near and far each have their
      // own stretch of depth: one lens can't tell apart both a pebble's edge and a mesa 40 km off.
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const list = choose(planesOf(api.near).slice(0, 5), e, true); api.tiles = list.length; list.sort((p, q) => p.d - q.d);
      gl.depthRange(0, 0.9); const seen = loose(planesOf(api.near), e, true); seen.sort((p, q) => p.d - q.d);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); things(seen, api.near, e, stoneP, leafP, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      ground(list.filter((q) => q.l <= 0), api.near, e, tileP, rockP, holeP);
      gl.depthRange(0.9, 1); ground(list.filter((q) => q.l > 0), api.far, e, tileP, rockP); gl.depthRange(0, 1);
      const hv = api.heaven, turned = GAL.map((g) => [0, 1, 2].map((k) => hv[k] * g[0] + hv[3 + k] * g[1] + hv[6 + k] * g[2])); use(skyP);
      gl.uniformMatrix4fv(skyP.u.uInv, false, api.inv); gl.uniform3fv(skyP.u.uEye, e); gl.uniform3fv(skyP.u.uSun, api.sun); gl.uniform3fv(skyP.u.uPole, hv.slice(6)); gl.uniformMatrix3fv(skyP.u.uGal, false, [0, 1, 2].flatMap((k) => turned.map((g) => g[k])));
      gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (api.sun[1] < -0.08) {
        gl.useProgram(starP.p); gl.uniformMatrix4fv(starP.u.uVP, false, api.far); gl.uniformMatrix3fv(starP.u.uHeaven, false, hv); gl.uniform3fv(starP.u.uSun, api.sun); gl.uniform1f(starP.u.uPix, Math.max(1, canvas.height / 1080));
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(starV); gl.drawArrays(gl.POINTS, 0, skins.stars.byteLength / 8); gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null); hand();
    },
  };
  return api;
}
if (typeof module !== "undefined") module.exports = { loadMap, M4 };
