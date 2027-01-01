/* Draws a real piece of ground in 3D (WebGL2, no libraries). Nothing here knows about Moab: a map is a folder in
   maps/ (map.json, heights.bin, marks.png, rock.png, lift.png), written by tools/stitch.py.

   The world is metres: x east, y up, z south, with 0,0 at the map's northwest corner.
   Far off, the ground is the survey's heights drawn as square tiles, larger with distance. Within about 1.5 km the tiles
   are real rock with cracks and overhangs, built by rock.js in workers, with stones and plants (things.js) on them.
   Until a tile is ready the coarser one stays, so there is never a hole. Past the map's edge the ground is its own
   mirror image, only so the horizon is not a cliff. */
"use strict";
// index.html asks for each file with a number after it, and the workers get the same one: a browser keeps old files, and old rock under new land comes out torn.
// Raise the number there (all four) with every change to these files
const VERSION = document.currentScript?.src.match(/\?.*$/)?.[0] || "";

// fetch a file, telling got() how many bytes have come each time more do. Some 40 are asked for at once and a busy server turns a few away, so it asks again, three times
async function bring(dir, f, got) {
  let r; for (let n = 1; !r; n++) try { r = await fetch(dir + f); } catch (e) { if (n > 3) throw e; await new Promise((on) => setTimeout(on, 400 * n * n)); }
  if (!r.ok) throw new Error(f + ": " + r.status); if (!got || !r.body) return r;
  return new Response(r.body.pipeThrough(new TransformStream({ transform(part, on) { got(part.byteLength); on.enqueue(part); } })), { headers: { "Content-Type": r.headers.get("Content-Type") || "" } });
}
async function loadMap(dir, got) {
  const get = (f) => bring(dir, f, got);
  const info = await (await get("map.json")).json();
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

// Clouds: fair-weather heaps with flat undersides. One map says where they are, seen from above, and both the sky and every shadow on the land read it, so a shadow is always under its cloud.
// It wants uFbm, uLit and uEye. uDrift: how far the wind has taken them, metres
const CLOUD = `
uniform vec2 uDrift; const float CLOUD0=4300., CLOUD1=1150.;                // metres above the sea to their undersides, and how tall the tallest is
float heap(vec2 p,float l){ p=(p+uDrift)/1700.; return textureLod(uFbm,p/128.,l).r-.578+.20*(textureLod(uFbm,(p*.13+40.)/128.,0.).r-.47); }      // over 0 where there is cloud; bunched, with open sky between
float clearUp=1.;
float cloudShade(vec3 w){                                                    // 1 in the open, less under a cloud. Gone once you fly up to them, when they are not drawn either, and fainter by a low sun
  float k=smoothstep(.05,.20,uLit.y)*(1.-smoothstep(3500.,4200.,uEye.y)); if(k<=0.) return 1.;
  return 1.-.58*k*smoothstep(-.01,.055,heap(w.xz+uLit.xz*(CLOUD0+150.-w.y)/max(uLit.y,.08),0.)); }`;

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
uniform float uExpose;                       // how wide the eye is open: 1 is an open view at this hour (LENS)
vec3 tone(vec3 c){ c*=.40*uExpose; c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.03); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;

// --- what the ground looks like, the same for the far tiles, the near rock and the loose stones
const SKIN = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DArrayShadow;
uniform sampler2D uH,uN,uL,uMarks,uRock,uLift,uChance; uniform sampler2DArray uSkin,uShape,uHigh; uniform sampler2DArrayShadow uShade;
uniform vec2 uSize; uniform float uCell,uEdge,uTime; uniform mat4 uShadeM[3]; uniform vec3 uShadeO[3]; uniform vec3 uShadeR; uniform mat4 uBodyM; uniform vec3 uBodyO; uniform float uBodyR;
${NOISE}${AIR}${CLOUD}
float flatN(vec2 p,int s){ ivec2 i=ivec2(floor(p)); vec2 f=p-floor(p); f=f*f*(3.-2.*f);   // the same noise rock.js uses
  int a=i.x*131+i.y*7919+s*4099; vec4 c=texelFetch(uChance,ivec2(a&255,(a>>8)&255),0); vec2 e=mix(c.rb,c.ga,f.x); return mix(e.x,e.y,f.y); }      // all four corners are in the one dot
uniform highp usampler2D uSeeds;
vec2 seedN(uint v){ return .1+.8*vec2(v&65535u,v>>16)/65536.; }   // the middle of a block. Each dot of uSeeds holds four: its own, the next across, the next down, and both
float chanceN(int i){ return texelFetch(uChance,ivec2(i&255,(i>>8)&255),0).r; }
// which slab of the wall this is, worked out just as rock.js does it. x: 1 where a slab has fallen and left a scar; y: the block's own number; z: metres to an open crack; w: metres under the scar's roof
vec4 slabAt(vec3 p,float le,vec2 face){
  vec2 w=p.xz+vec2(flatN(p.xz*.03,1)*3.2+flatN(p.xz*.21,2)*.35,flatN(p.xz*.03,3)*3.2+flatN(p.xz*.21,4)*.35), u=w/17.; ivec2 c=ivec2(floor(u)),m=c,o=c; float d1=9.,e=9.; vec2 a=vec2(0);
  ivec2 z=textureSize(uSeeds,0)-8, at=8-z*ivec2(floor(vec2(c+4)/vec2(z)));      // past the map's edge the blocks come round again
  // the nine blocks round this point, then the eight round the nearest: written out, because as loops over single blocks this was a sixth of a wall's cost
  vec2 g=vec2(c)-u,ao=vec2(0),oo=vec2(0); uvec4 A=texelFetch(uSeeds,c+at-1,0),B=texelFetch(uSeeds,c+at+ivec2(1,-1),0),C=texelFetch(uSeeds,c+at+ivec2(-1,1),0); uint D=texelFetch(uSeeds,c+at+1,0).x;
  #define NEAR1(i,j,s) { vec2 k=vec2(i,j), v=k+g+seedN(s); float d=dot(v,v); if(d<d1){ d1=d; a=v; ao=k; } }
  NEAR1(-1.,-1.,A.x) NEAR1(0.,-1.,A.y) NEAR1(1.,-1.,B.x) NEAR1(-1.,0.,A.z) NEAR1(0.,0.,A.w) NEAR1(1.,0.,B.z) NEAR1(-1.,1.,C.x) NEAR1(0.,1.,C.y) NEAR1(1.,1.,D)
  m=c+ivec2(ao); g+=ao; vec2 ob=vec2(0); A=texelFetch(uSeeds,m+at-1,0); B=texelFetch(uSeeds,m+at+ivec2(1,-1),0); C=texelFetch(uSeeds,m+at+ivec2(-1,1),0); D=texelFetch(uSeeds,m+at+1,0).x;
  #define NEAR2(i,j,s) { vec2 k=vec2(i,j), v=k+g+seedN(s); float f=dot(a+v,normalize(v-a))*.5; if(f<e){ e=f; oo=k; ob=v; } }
  NEAR2(-1.,-1.,A.x) NEAR2(0.,-1.,A.y) NEAR2(1.,-1.,B.x) NEAR2(-1.,0.,A.z) NEAR2(1.,0.,B.z) NEAR2(-1.,1.,C.x) NEAR2(0.,1.,C.y) NEAR2(1.,1.,D)
  o=m+ivec2(oo); vec2 en=normalize(ob-a); float cuts=1.-smoothstep(.3,.55,abs(dot(en,face))); int id=(m.x*73856093)^(m.y*19349663), pair=id^(o.x*73856093)^(o.y*19349663); float lay=(le+chanceN(id+3)*32.)/64., k=floor(lay), f=(lay-k)*64.;
  float q=40.+18.*chanceN(id+int(k)*577+5)-max(0.,chanceN(id+19)*.5+.75)*34.*d1-f+flatN(vec2(p.x*.9+p.z*.4,p.y*.3+p.z*.7),71)*.34+flatN(vec2(p.x*2.9-p.z*2.1,p.y*.7+p.z*1.7),72)*.10, has=chanceN(id+int(k)*911)<-.62?1.:0.;
  return vec4(has*smoothstep(0.,.35,q)*smoothstep(-2.,26.,f),chanceN(id+29),chanceN(pair)>.15&&cuts>.4?e*17.:99.,has>.5?q:99.); }
struct Rock { vec3 c; vec3 bend; float ao; };
const float WIDE[12]=float[12](5.,4.,3.,3.2,3.,2.,2.2,.8,2.38,2.7,1.83,2.);     // wall, beds, slick, gravel (scan); crust, soil, talus (scan); grain; then the scans of real rock: face, broken, ledge, grit
void lay(inout Rock r,float w,float k,vec3 p,vec3 m,vec3 dx,vec3 dy,float s,float strong){   // one surface, laid on from the sides it faces
  float t=1./(WIDE[int(k)]*s);
  if(m.x>.02){ vec3 q=vec3(p.z*t,-p.y*t,k); vec2 a=vec2(dx.z,-dx.y)*t,b=vec2(dy.z,-dy.y)*t; vec4 c=textureGrad(uSkin,q,a,b); vec2 n=textureGrad(uShape,q,a,b).rg*2.-1.; r.c+=c.rgb*w*m.x; r.ao+=c.a*w*m.x; r.bend+=vec3(0,-n.y,n.x)*w*m.x*strong; }
  if(m.z>.02){ vec3 q=vec3(p.x*t+.37,-p.y*t,k); vec2 a=vec2(dx.x,-dx.y)*t,b=vec2(dy.x,-dy.y)*t; vec4 c=textureGrad(uSkin,q,a,b); vec2 n=textureGrad(uShape,q,a,b).rg*2.-1.; r.c+=c.rgb*w*m.z; r.ao+=c.a*w*m.z; r.bend+=vec3(n.x,-n.y,0)*w*m.z*strong; }
  if(m.y>.02&&(k==3.||k==6.)){                            // the ground's scans: in patches, each shifted its own way, so the same stones don't come round every few steps
    vec2 u=p.xz*t,A=dx.xz*t,B=dy.xz*t; float v=(flatN(p.xz*.23,int(k)+81)*.5+.5)*7.,i=floor(v),f=v-i; vec2 oa=fract(i*vec2(.7549,.5698)+k*.37),ob=fract((i+1.)*vec2(.7549,.5698)+k*.37);
    vec4 ca=textureGrad(uSkin,vec3(u+oa,k),A,B),cb=textureGrad(uSkin,vec3(u+ob,k),A,B); float g=smoothstep(.35,.65,f+dot(cb.rgb-ca.rgb,vec3(.6))*smoothstep(0.,.3,f)*smoothstep(1.,.7,f));      // the brighter one, a stone more often than not, lies on top
    vec4 c=mix(ca,cb,g); vec2 n=mix(textureGrad(uShape,vec3(u+oa,k),A,B).rg,textureGrad(uShape,vec3(u+ob,k),A,B).rg,g)*2.-1.; r.c+=c.rgb*w*m.y; r.ao+=c.a*w*m.y; r.bend+=vec3(n.x,0,n.y)*w*m.y*strong; }
  else if(m.y>.02){ vec3 q=vec3(p.xz*t,k); vec4 c=textureGrad(uSkin,q,dx.xz*t,dy.xz*t); vec2 n=textureGrad(uShape,q,dx.xz*t,dy.xz*t).rg*2.-1.; r.c+=c.rgb*w*m.y; r.ao+=c.a*w*m.y; r.bend+=vec3(n.x,0,n.y)*w*m.y*strong; } }
// --- real rock, from scans (tools/scans.py). Up close it has depth: the eye's line is followed down into the hollows. A scan is only a couple
// of metres wide, so it is laid down in patches, each shifted its own way and joined where one stands higher than the other, and never shows as tiles
#define DEEP 1.      // 0 on low and on phones: the scans, but without following the eye into their hollows
struct Cut { vec4 c; vec2 n; float h,d; };
// --- thin cracks (seam() in rock.js). crk: metres to the middle of the nearest crack, with a sign, and half its width. The eye's line is followed in
// until it meets the crack's side, so a crack too thin for the cubes still has its true width and goes dark the way a real one does
vec2 crk=vec2(9.,0.);
struct Crack{ float on,lip,shut; vec3 to; float in1; };      // on: how much of this pixel is crack; lip: its worn edge; shut: how dark in there; to: which way its side faces; in1: metres along the eye's line
Crack crackAt(vec3 p,vec3 n,float H,vec3 a,vec3 b,float sa,float sb){
  Crack c=Crack(0.,0.,1.,vec3(0),0.); if(crk.y<=.0015||abs(crk.x)>crk.y+.6) return c;
  vec3 q=cross(b,n),r=cross(n,a); float t=dot(a,q); if(abs(t)<1e-12) return c; vec3 g=(q*sa+r*sb)/t; float l=length(g); if(l<.2||l>3.) return c;      // the numbers jump where two cracks meet: too steep to be one
  { float o=crk.x>0.?7.:0., d=distance(p,uEye), h=p.y+dot(p.xz,vec2(.31,.23)); crk.x+=(flatN(vec2(h*3.1,2.5),61)*.011+flatN(vec2(h*9.,4.5),62)*.004)*min(1.,crk.y*60.);      // its sides are broken rock, each in its own way
    crk.y*=1.+(1.-smoothstep(12.,30.,d))*(flatN(vec2(h*6.,o+.5),63)*.40+flatN(vec2(h*23.,o+1.5),64)*.30+max(0.,flatN(vec2(h*2.3,o+3.5),65)-.25)*2.2); crk.y+=(.5-H)*.05*min(1.,crk.y*50.)*(1.-smoothstep(12.,30.,d)); }
  float s=crk.x,w=crk.y,px=distance(p,uEye)*.0011/max(abs(dot(normalize(p-uEye),n)),.25); vec3 e=normalize(p-uEye); g/=l;
  c.on=clamp((w-abs(s))/px+.5,0.,1.)*min(1.,2.*w/px); c.lip=(1.-smoothstep(0.,.010+w*.35,abs(s)-w))*(1.-c.on)*(1.-smoothstep(6.,14.,distance(p,uEye)));
  float k=dot(e,g)*l,f=max(-dot(e,n),.05); c.in1=min(abs(k)<1e-3?9.:(w-s*sign(k))/abs(k),.5/f); c.in1=max(c.in1,0.); c.to=-g*sign(k); c.shut=exp(-c.in1*f/(w*1.5+.004)); if(c.on<.01) c.to=-g*sign(s); return c; }
float sunk=0.;           // metres along the eye's line from the mesh to the rock you see there. holds.js works out the same relief: change both or neither
Cut cutAt(float k,vec2 u,vec2 a,vec2 b,vec2 go,float near){      // go: how far the eye's line runs across the surface for the full depth of it
  float v=(flatN(u*.45,int(k)+72)*.5+.5)*6., i=floor(v), f=v-i, q=k-8., gone=0.; vec2 A=fract(i*vec2(.7549,.5698)+k*vec2(.37,.71)), B=fract((i+1.)*vec2(.7549,.5698)+k*vec2(.37,.71));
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
// dx, dy: how p changes from one pixel to the next. Worked out by whoever calls, outside any if: inside one, Windows runs both sides of it
Rock skin(vec4 mixK,vec3 p,vec3 n,float s,float strong,vec3 dx,vec3 dy){
  vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; Rock r=Rock(vec3(0),vec3(0),0.);
  for(int k=0;k<4;k++) if(mixK[k]>.04) lay(r,mixK[k],float(k),p,m,dx,dy,s,strong); return r; }
void over(inout Rock a,float w,float k,vec3 p,vec3 n,float s,float strong,vec3 dx,vec3 dy){                                    // one more surface, over part of what is there
  if(w<.03) return; vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; Rock r=Rock(vec3(0),vec3(0),0.); lay(r,1.,k,p,m,dx,dy,s,strong); a.c=mix(a.c,r.c,w); a.bend=mix(a.bend,r.bend,w); a.ao=mix(a.ao,r.ao,w); }
vec3 raise(vec3 x,vec3 y,vec3 n,float hx,float hy){                                       // tip the light as if the surface stood out by h metres
  vec3 a=cross(y,n),b=cross(n,x); float d=dot(x,a); vec3 g=sign(d)*(hx*a+hy*b)/max(abs(d),1e-9); return -g/max(1.,length(g)/.9); }
vec3 rockTint(float le,vec4 rk){                                          // what color this rock is, by country and by height
  vec3 cC=mix(vec3(.42,.170,.112),vec3(.565,.255,.155),smoothstep(1210.,1520.,le)); cC=mix(cC,vec3(.70,.41,.265),smoothstep(1580.,1780.,le));   // red ledges, Wingate, then pale Navajo domes
  vec3 cA=mix(vec3(.42,.175,.110),vec3(.575,.245,.125),smoothstep(-3.,3.,le-1622.-6.*vn(vec2(le*.3,2.)))); cA=mix(cA,vec3(.70,.47,.32),smoothstep(1790.,1830.,le));  cA=mix(cA,cA*vec3(1.22,1.52,1.72),.55*smoothstep(.56,.80,vn(vec2(le*.17,21.)))*smoothstep(1626.,1650.,le+60.*vn(vec2(le*.02,5.))));    // chocolate Dewey Bridge, orange Slick Rock, the pale Moab cap
  vec3 cT=mix(vec3(.40,.165,.130),vec3(.53,.235,.155),smoothstep(1500.,1950.,le)), cI=mix(vec3(.50,.215,.140),vec3(.61,.285,.175),smoothstep(1650.,1850.,le));       // maroon Cutler up to brown-red Wingate; Indian Creek
  vec3 c=(cC*rk.x+cA*rk.y+cT*rk.z+cI*rk.w)*vec3(1.,.90,.88); float b=vn(vec2(le*.11,1.5)),f=vn(vec2(le*.55,9.5)); return c*mix(1.,.76+.34*b+.14*f,.35+.65*clamp(rk.z+rk.y*.5,0.,1.)); }
float bodyShade(vec3 w,vec3 n){                                            // the person's own shadow, a small sharp map drawn every frame: the others are drawn again only now and then
  if(uBodyR<=0.) return 1.; vec3 q=(uBodyM*vec4(w-uEye+uBodyO+n*.006,1.)).xyz*.5+.5; if(max(abs(q.x-.5),abs(q.y-.5))>.49||q.z<0.) return 1.;
  float s=0.,a=h21(gl_FragCoord.xy)*6.283; mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a)); const vec2 K[6]=vec2[6](vec2(.0,.35),vec2(.75,.1),vec2(-.55,.6),vec2(-.7,-.45),vec2(.25,-.8),vec2(.9,.85));
  for(int k=0;k<6;k++) s+=texture(uShade,vec4(q.xy+rot*K[k]*.0032,3.,min(q.z,1.)-.0012)); return s/6.; }
float shadeLand(vec3 w,vec3 n,float far){ far*=bodyShade(w,n);                                      // sun or shadow: three sharp maps near the eye, one soft one for the country
  vec3 rel=w-uEye; float d=length(rel);
  for(int i=0;i<3;i++){ float R=uShadeR[i]; vec4 q=uShadeM[i]*vec4(rel+uShadeO[i]+n*R*.0022,1.); vec3 u=q.xyz*.5+.5; float e=max(abs(q.x),abs(q.y));
    if(e<.96){ float s=0.,t=1./2048.,a=h21(gl_FragCoord.xy)*6.283; mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
      const vec2 K[6]=vec2[6](vec2(.0,.35),vec2(.75,.1),vec2(-.55,.6),vec2(-.7,-.45),vec2(.25,-.8),vec2(.9,.85)); for(int k=0;k<6;k++) s+=texture(uShade,vec4(u.xy+rot*K[k]*t*1.7,float(i),u.z-.00012));
      s/=6.; s*=bodyShade(w,n); return i==2?mix(s,far,smoothstep(.8,.96,e)):s; } }
  return far; }
float shade(vec3 w,vec3 n,float far){ return shadeLand(w,n,far)*cloudShade(w); }
vec3 lightUp(vec3 c,vec3 n,vec3 g,float sun,float ao){                     // n bends with the grain; g is the big shape
  float high=smoothstep(.12,.40,uSun.y); ao=pow(clamp(ao,0.,1.),1.+.5*high);      // by day shade is properly dark and a crack nearly black, as in photographs; a low sun and the night are as they were (README, "Color and light")
  float dif=max(dot(n,uLit),0.)*smoothstep(-.12,.10,dot(g,uLit))*sun*mix(1.,mix(.45,1.,smoothstep(.2,.75,ao)),high), low=smoothstep(-.05,.3,uSun.y);
  float bounce=max(dot(n,normalize(vec3(-uLit.x,.15,-uLit.z))),0.)*.6+max(-n.y,0.)*.7+.25+.45*(1.-ao);
  float night=1.-smoothstep(-.20,.03,uSun.y); c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.86,.97,1.14),night*.62);      // by moonlight the eye hardly sees color
  vec3 up=sky(vec3(0,1,0))*(1.+2.4*night), amb=mix(up,vec3(dot(up,vec3(.3,.5,.2)))*vec3(1.06,1.,.94),.62)*(.40+.36*n.y)*(.45+.55*ao)+vec3(.46,.22,.12)*bounce*.80*low; return c*(dif*beam()*mix(vec3(1.),vec3(1.25,1.38,1.50),high)*1.7+amb*(.16+.84*ao)*mix(mix(2.7,1.35,high),mix(1.75,1.25,high),sun)); }              // open shade in the desert is bright: sky above, lit red walls all round
// The country is not one orange: patches of tan blown sand, grey-brown crust and maroon clay on the flat, and beds of pale and dark rock by height. Each keeps the brightness it had, near enough
vec3 varied(vec3 c,vec3 p,float le,float isRock,vec4 rk){
  float q=flatN(p.xz*.0019,51)*.75+flatN(p.xz*.0071,52)*.55+flatN(p.xz*.031,53)*.30, r=flatN(p.xz*.0043,54)*.7+flatN(p.xz*.019,55)*.4+flatN(p.xz*.11,56)*.2, l=dot(c,vec3(.3,.55,.15));
  vec3 s=mix(c,l*vec3(1.52,1.09,.74),smoothstep(-.05,.5,q)*.85); s=mix(s,l*vec3(.91,.745,.64),smoothstep(.12,.6,r)*.8); s=mix(s,l*vec3(1.30,.64,.50),smoothstep(.15,.65,-r-q*.4)*.7);
  float k=vn(vec2(le*.085+q*.6,61.5))*.7+vn(vec2(le*.37+r*.5,63.5))*.3; vec3 w=mix(c,l*vec3(1.59,1.20,.90),smoothstep(.56,.74,k)*.7); w=mix(w,l*vec3(.94,.51,.43),smoothstep(.46,.28,k)*.75);
  c=mix(c,mix(s,w,isRock),.85*(1.-.5*rk.y)); return mix(c,vec3(dot(c,vec3(.3,.55,.15))),.22-.08*rk.y); }      // Arches (rk.y) really is mostly orange: half as much there
// Far off, bushes, trees, broken rock and ledges are drawn as color alone. Each one painted is a real one: its place, size and kind are worked out here by the very numbers scatter() in rock.js
// uses (change both), and it is painted in as that one thing fades out (THING_VS). They used to be made up, one to a square, so the green stood in rows and moved as you came (Ric, 2027-01-01:
// "keep all the green in the same place even at long distances"). Smaller than a dot of the screen, they go to their average, or they sparkle
vec4 chance4(ivec2 i,int s){ int a=(i.x*73856093)^(i.y*19349663)^(s*83492791); a^=(a>>13)&0x7ffff; return texelFetch(uChance,ivec2(a&255,(a>>8)&255),0)*.5+.5; }
float hashN(ivec2 g,int s){ uint n=(uint(g.x)*1597334673u)^(uint(g.y)*3812015801u)^(uint(s)*958689277u); n=(n^(n>>15))*2246822519u; n=(n^(n>>13))*3266489917u; return float(n^(n>>16))/4294967296.; }
struct Lot { vec2 plant,stone; float kind; };      // how much of this dot is one, and how much its shadow. kind: the plant's own number for what it is
Lot lot(vec2 p,float dist,int tier,float gap,float reach,float many,float rocks,float tal,float px,vec2 along,float cot,vec2 away){
  Lot o=Lot(vec2(0),vec2(0),1.); if(many<=0.&&rocks<=0.) return o; float a=px/gap, w=1.-smoothstep(.30,.75,a), big=tier==0?2.76:.70, tall=min(big*.8*cot,gap*.6), all=smoothstep(.40,.98,dist/reach); many=clamp(many,0.,1.-rocks);
  vec2 even=vec2(3.14*.20*big*big+.9*big*tall,3.14*.20*big*big*.8)/(gap*gap)*many*all, evenR=vec2(3.14*(tier==0?.55:.06),3.14*(tier==0?.5:.05))/(gap*gap)*rocks*all;
  if(w>0.){ ivec2 i0=ivec2(floor(p/gap-.5-along*tall*.5/gap)); for(int k=0;k<4;k++){ ivec2 g=i0+ivec2(k&1,k>>1); int s=100+tier*40; float pick=hashN(g,s+2); bool rock=pick<rocks; if(!rock&&pick<=1.-many) continue;
    float h3=hashN(g,s+3), h4=hashN(g,s+4), size=rock?(tier==0?.8+.9*h3+5.2*pow(h3,5.5)*(.35+tal):.20+.95*pow(h3,2.6)):(tier==0?(h4<.10?1.6+1.8*h3:1.6+2.9*pow(h3,1.5)):.43+.60*h3);
    float end=reach*clamp(.36+size*.10+hashN(g,s+8)*.44,.36,1.), on=smoothstep(end*.88,end,dist); if(on<=0.) continue;
    vec2 v=p-(vec2(g)+vec2(hashN(g,s),hashN(g,s+1)))*gap; float R=size*(rock?.44:tier==0?.44:.36)*(1.+.30*w*(vn(p*2.6/size+h4*40.)-.5)*(rock?.5:1.6)), L=min(size*(rock?.45:.8)*cot,gap*.6); on*=min(1.,4.*R*R/(px*px)); vec2 f=v-along*clamp(dot(v,along),0.,L), h=v-away*R*(rock?.45:.8);
    float it=clamp((R-length(f))/px+.5,0.,1.)*on, sh=clamp((R-length(h))/px+.5,0.,1.)*on*(1.-it); if(rock) o.stone=max(o.stone,vec2(it,sh)); else { if(it>o.plant.x) o.kind=h4; o.plant=max(o.plant,vec2(it,sh)); } } }
  o.plant=mix(even,o.plant,w); o.stone=mix(evenR,o.stone,w); o.kind=mix(.5,o.kind,w); return o; }
uniform vec3 uGrown; uniform float uSeam;      // how far off trees, bushes and stones are drawn as things; how far off the rock knows of its cracks
void farGround(inout vec3 c,inout vec3 bend,vec3 p,vec3 bn,float le,float grad,float isRock,float wall,float bare,vec4 rk,float dist,vec3 dx,vec3 dy){
  float a=length(dx.xz),b=length(dy.xz),px=max(.05,.35*max(a,b)+.65*min(a,b)), sunny=smoothstep(-.02,.2,uLit.y); vec2 away=-uLit.xz/max(length(uLit.xz),.01)*clamp(length(uLit.xz)/max(uLit.y,.2),.4,1.7);
  float patch1=flatN(p.xz*.021,41)*.5+.5, wash=flatN(p.xz*.006,42)*.5+.5;
  float tal=smoothstep(.30,.62,grad)*(1.-smoothstep(1.1,1.7,grad))*(1.-.75*rk.y);
  { vec2 bq=p.xz/vec2(8.3,7.1)+vec2(flatN(p.xz*.05,43),flatN(p.xz*.05,44))*.9; vec4 bk=chance4(ivec2(floor(bq)),6);      // a ledge breaks into blocks: each stands a little higher or lower, thicker or thinner, and some are gone
    float s=le+flatN(p.xz*.011,46)*4.+flatN(p.xz*.055,49)*1.3+(bk.g-.5)*1.9, h=11., q=s/h, i=floor(q), u=(q-i)*h, z=max(.7,2.+2.4*chanceN(int(i)*7+301))*(.75+.6*flatN(p.xz*.03+i,45))*(.15+1.5*bk.r), e=length(vec2(dx.y,dy.y))+.05, has=smoothstep(.02,.22,flatN(p.xz*.0085+i*3.7,47)+.7*flatN(p.xz*.035+i*1.9,48))*smoothstep(.10,.24,grad)*(1.-smoothstep(1.,1.6,grad))*(1.-.6*rk.y)*mix(.25,1.,smoothstep(150.,600.,dist));
    float on=smoothstep(-e,e,u)*(1.-smoothstep(z-e,z+e,u)), lip=smoothstep(z-e*.5,z+e,u)*(1.-smoothstep(z+.7,z+1.6+e,u)), foot=smoothstep(h-1.6-e,h,u)*.5; has*=1.-smoothstep(3.,7.,e);
    c*=1.-has*on*(.28+.30*bk.b); c=mix(c,c*vec3(1.38,1.34,1.27),has*lip*(.25+.6*bk.a)); bend+=vec3(bn.x,-.25,bn.z)/max(length(bn.xz),.05)*has*on*.45; tal=max(tal,has*foot); }
  vec3 ray=(p-uEye)/dist; float across=abs(dot(ray,bn)), cot=sqrt(1.-across*across)/max(across,.08); vec2 along=ray.xz/max(length(ray.xz),.01); wall=smoothstep(.20,.35,wall); float flatter=1./sqrt(1.+grad*grad), heap=smoothstep(.28,.9,grad)*.55, clean=1.-.88*bare*rk.y; vec3 lum=vec3(dot(c,vec3(.3,.55,.15)));
  if(dist>uGrown.y*.34){ float many=(.30+.55*wash)*(.55+.75*patch1)*(1.-bare*.75)*(.55+.45*flatter)*(.25+.75*clean)*(1.-wall), rocks=((.07+bare*.05)*clean+heap*.70)*(1.-wall);
    Lot q=lot(p.xz,dist,1,2.2,uGrown.y,many,rocks,heap,px,along,cot,away); float w2=wash*wash; vec3 green=q.kind<.18+.34*w2?vec3(.215,.220,.145):q.kind<.30+.34*w2?vec3(.330,.300,.130):vec3(.190,.190,.085);
    c*=1.-.50*max(q.stone.y*.7,q.plant.y)*sunny; c=mix(c,lum*vec3(1.62,1.02,.80)*1.15,q.stone.x*.8); c=mix(c,green,q.plant.x*.85); }
  if(dist>uGrown.x*.34){ float many=(.07+.32*patch1*patch1)*(1.-wall)*(grad<.79?1.:.3)*clean, rocks=(.035*clean+heap*.62)*(1.-wall);
    Lot q=lot(p.xz,dist,0,8.,uGrown.x,many,rocks,heap,px,along,cot,away); c*=1.-.60*max(q.stone.y*.7,q.plant.y)*sunny; c=mix(c,lum*vec3(1.62,1.02,.80)*1.2,q.stone.x*.85); c=mix(c,mix(vec3(.145,.150,.050),vec3(.095,.095,.040),smoothstep(200.,800.,dist)),q.plant.x*.92); } }
// the ground itself. p is where, n which way it faces, dark how shut in it is
vec3 groundAt(vec3 p,vec3 n,float dark,bool near){
  vec3 dx=dFdx(p),dy=dFdy(p); vec2 dcrk=vec2(dFdx(crk.x),dFdy(crk.x)); vec2 uv=p.xz/uSize; float dist=distance(p,uEye); vec3 bn=texture(uN,uv,-1.5).xyz*2.-1.; bn.xz*=1.-2.*mod(floor(uv),2.); bn=normalize(bn);
  vec3 lit=texture(uL,uv).rgb; vec3 mk=texture(uMarks,uv).rgb, r3=texture(uRock,uv).rgb; vec4 rk=vec4(max(0.,1.-r3.r-r3.g-r3.b),r3); rk/=max(dot(rk,vec4(1)),.01);
  float lift=texture(uLift,uv).r*510.-256., sway=flatN(p.xz*.006,5)*9.+flatN(p.xz*.03,6)*1.6+flatN(p.xz*.13,7)*.35, le=p.y-lift+sway;
  float grad=length(bn.xz)/max(bn.y,.05), away=smoothstep(900.,4000.,dist), wall=smoothstep(.75-.20*away,1.9-.95*away,grad), slope=smoothstep(.28,.9,grad), f1=fbm(p.xz*.045), f2=fbm(p.xz*.31+7.);
  float bare=mix(smoothstep(.05,.4,flatN(p.xz*.0125,31)+.5*flatN(p.xz*.05,32)),.34,smoothstep(1200.,4500.,dist))*(1.-slope); bare=max(bare,lit.b*rk.y*smoothstep(.30,.55,lit.b+(f1-.47)*.8));
  float steep=1.-n.y, hard=clamp(max(wall,smoothstep(.20,.46,steep+(f1-.47)*.25)),0.,1.);
  float beds=clamp(rk.z*(.85-.6*smoothstep(1765.,1805.,le))+(1.-wall)*.62*(1.-.5*rk.y*smoothstep(.25,.6,steep))+(vn(vec2(le*.045,3.5))-.5)*.85,0.,1.); beds=smoothstep(.35,.65,beds);
  float top=smoothstep(.74,.93,n.y), dirtOn=(1.-hard)*(1.-bare*.9);         // a ledge on a wall is rock; a shelf of sand is sand
  vec4 k=vec4((1.-beds)*(1.-top),beds*(1.-top),top,0.)*hard; k+=vec4(0,0,bare,0)*(1.-hard)*.9; k.w=max(0.,1.-k.x-k.y-k.z); k/=k.x+k.y+k.z+k.w;
  // the scans stand in for the drawn surfaces (README, "Real rock"). mud: the Fishers' banded mudstone, all ledges and rubble; Arches is worn smooth
  float mud=rk.z*(1.-smoothstep(1765.,1805.,le)), worn1=1.-.45*rk.y, real=smoothstep(.35,.65,k.x+k.y+k.z)*(1.-smoothstep(110.,190.,dist)), H=.5; Rock R=Rock(vec3(0),vec3(0),0.);
  if(real>.01){ vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; vec3 eye=normalize(p-uEye); float near=DEEP*real*worn1*(1.-smoothstep(9.,16.,dist));
    float rough=smoothstep(.05,.35,.22*mud-.20*rk.y+flatN(p.xz*.5+vec2(p.y*.33,p.y*.21),90)*.7+flatN(p.xz*1.7+vec2(p.y*1.3,p.y*1.1),91)*.35), tp=smoothstep(.74,.93,n.y), bd=(1.-tp)*smoothstep(.35,.65,smoothstep(.12,.45,n.y)*.62+.22*mud-.15*rk.y+flatN(vec2(le*.045,3.5),92)*.5), face=1.-tp-bd;
    vec4 q=vec4(face*(1.-rough),face*rough,bd,tp); H=0.; float used=0.;
    for(int i=0;i<4;i++) if(q[i]>.04){ H+=q[i]*real1(R,q[i],float(8+i),p,m,dx,dy,eye,n,near,i==2?.075:i==3?.02:.055,1.); used+=q[i]; } R.c/=used; R.bend/=used; R.ao/=used; H/=used; sunk/=used;
    float plain=.50*smoothstep(5.,18.,dist)+.25*rk.y; R.c=mix(R.c,vec3(.545,.262,.155),plain); R.ao=mix(R.ao,1.,plain); H=mix(H,.5,plain); }      // from further off the eye picks out the same hollow again and again
  // --- what a wall is like to touch. Old faces wear desert varnish, a thin black-brown skin, and are smooth. Where a slab fell the rock is
  // fresh: pale, smooth, softly scooped. Where only the skin has flaked away it is rough and pocked, with a chipped edge. Water paints black stripes
  float skin1=0.,skin2=0.,stripe=0.,scar=0.,worn=0.,far=smoothstep(2500.,9000.,dist),side=(1.-top)*wall,stand=0.; vec3 flake=vec3(0); vec4 sl=vec4(0,0,99,99);
  if(wall>.02&&hard>.1){
    float wx=smoothstep(.3,.7,bn.x*bn.x/max(dot(bn.xz,bn.xz),1e-4)); sl=slabAt(p,le,bn.xz/max(length(bn.xz),1e-4));
    vec2 dX=dx.xy,dY=dy.xy,dZ=vec2(dx.z,dy.z); float one=wx<.02?0.:wx>.98?1.:.5;   // most walls face squarely enough to need only one of the two
    #define SIDE(q,sx,sy,o,a,b) textureGrad(uFbm,vec2(q*sx+o,p.y*sy)/128.,vec2(a*sx,dX.y*sy)/128.,vec2(b*sx,dY.y*sy)/128.).r
    #define BOTH(sx,sy,o) (one==0.?SIDE(p.x,sx,sy,o,dX.x,dY.x):one==1.?SIDE(p.z,sx,sy,o+31.,dZ.x,dZ.y):mix(SIDE(p.x,sx,sy,o,dX.x,dY.x),SIDE(p.z,sx,sy,o+31.,dZ.x,dZ.y),wx))
    float big=BOTH(.034,.022,5.)-.47, rag=BOTH(.55,.40,9.)-.47, run=BOTH(.42,.0065,3.), drip=BOTH(1.7,.03,7.)-.47, up=BOTH(.09,.05,13.)-.47, much=rk.x*.16+rk.w*.10-rk.y*.20+rk.z*(-.16+.34*smoothstep(1720.,1800.,le));
    scar=smoothstep(.30,.62,sl.x+(rag*.9+drip*.8)*(1.-smoothstep(.75,1.,sl.x)));                  // the skin runs on across the cracks; only a scar stops it
    float v=sl.y*.13+big*2.1+up*1.1+rag*.55*(1.-.6*real)+drip*.50*(1.-.6*real)+much+real*(H-.5)*1.5*(1.-.75*smoothstep(12.,45.,dist)); v=mix(v,-.45+up*.8,scar*.92);
    float bite=BOTH(.21,.13,17.)-.47, nib=dist<40.?(BOTH(11.,9.,57.)-.47)*(1.-smoothstep(15.,40.,dist)):0., w=bite*1.5+rag*.55+nib*.22+(BOTH(2.3,1.9,21.)-.47)*.30-big*.4-(rk.x*.235+rk.w*.21+rk.y*.05-rk.z*.05*(1.-2.*smoothstep(1720.,1800.,le)))-real*(H-.5)*.7; worn=smoothstep(0.,.016+dist*.0009,w)*(1.-scar);
    skin1=smoothstep(-.22,.12,v)*(1.-worn*.75); skin2=smoothstep(.10,.40,v)*(1.-worn*.92); stripe=smoothstep(.50,.60,run+drip*.25)*smoothstep(-.35,.15,v+.25)*(1.-scar*.6)*(1.-worn*.5);
    if(dist<110.&&real<1.){                                               // thin flakes: a few long slanting edges, lit below and dark above
      float q=mix(p.x,p.z,wx), f=(p.y+q*(sl.y>0.?.55:-.38))/9.+big*1.6+up*.25+rag*.035, r=fract(f), has=smoothstep(.0,.14,BOTH(.10,.08,37.)-.47)*(1.-worn)*(1.-smoothstep(60.,110.,dist)), t=.0035+dist*.00035;
      flake=vec3(has,smoothstep(1.-t*9.,1.,r)*has,smoothstep(t*2.5,0.,r)*has); stand=-.030*worn+scar*.10*(BOTH(.8,.55,41.)-.47); } }
  vec3 mean=vec3(.545,.262,.155); float fade=exp(-dist/260.), wide=exp(-dist/2600.); Rock a=Rock(mean,vec3(0),1.); if(dist<1100.&&real<1.) a=skin(k,p,n,1.,.95*max(fade,.25),dx,dy);      // where the scans cover it all (real is 1), none of what they would cover is worked out
    Rock b=skin(k,p+13.7,n,7.7,.95,dx,dy); { float w=k.w*(1.-smoothstep(25.,110.,dist)); b.c=mix(b.c,vec3(.545,.262,.155),w); b.ao=mix(b.ao,1.,w); b.bend*=1.-w; } Rock mid=Rock(vec3(0),vec3(0),0.); if(k.w>.04&&dist<500.&&real<1.){ if(dist>12.) mid=skin(vec4(0,0,0,k.w),p.zyx+5.3,n.zyx,2.6,.6,dx.zyx,dy.zyx); mid=Rock(mix(vec3(.30*k.w),mid.c,smoothstep(12.,40.,dist)),mid.bend*smoothstep(12.,40.,dist),mix(k.w,mid.ao,smoothstep(12.,40.,dist)));   /* near by, stones drawn 2.6 times too big would show */ float g=dot(mid.c,vec3(.33))/k.w/.30; a.c*=mix(1.,clamp(g,.6,1.5),k.w*.6); a.bend+=mid.bend.zyx*.7; a.ao*=mix(1.,mid.ao/k.w,k.w*.6); }
  float calm=max(skin2*.80,scar*.70)*(1.-worn)*k.x; a.bend*=1.-calm*.62; b.bend*=1.-calm*.72; a.ao=mix(a.ao,1.,calm*.5);
  float living=k.w*(1.-smoothstep(.10,.34,grad))*smoothstep(.50,.60,fbm(p.xz*.055+11.)+.10*flatN(p.xz*.7,33)), broken=k.w*smoothstep(.34,.60,grad+(fbm(p.xz*.09+3.)-.47)*.9);
  if(dist<420.&&real<1.){ float w=1.-smoothstep(240.,420.,dist); over(a,worn*k.x*w*.92,4.,p,n,1.,1.05,dx,dy); over(a,living*w*.9,5.,p,n,1.,1.,dx,dy); over(a,broken*w*.88,6.,p,n,1.,1.,dx,dy); }
  if(real>.01){ a.c=mix(a.c,R.c,real); a.bend=mix(a.bend,R.bend*1.25*worn1,real); a.ao=mix(a.ao,R.ao,real); b.bend*=1.-.85*real; b.ao=mix(b.ao,1.,real*.6); b.c=mix(b.c,mean,real*.55); flake*=1.-real; stand*=1.-real; }
  vec3 tint=rockTint(le,rk), c=mix(mean*(k.x+k.y+k.z+k.w),a.c,max(fade,.35))*mix(vec3(1.),clamp(b.c/mean,.45,1.7),.55);
  if(dist<9.){ float w=1.-smoothstep(3.,9.,dist); float rk1=k.x+k.y+k.z; Rock t=Rock(vec3(0),vec3(0),0.); vec3 m=pow(abs(n),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; if(rk1>.04){ if(real<.99) lay(t,rk1*(1.-real),7.,p,m,dx,dy,1.,1.15-.45*calm); if(real>.01&&DEEP>.5) real1(t,rk1*real,11.,p+7.7,m,dx,dy,vec3(0),n,0.,0.,.31); else if(real>.01) lay(t,rk1*real,11.,p+7.7,m,dx,dy,.31,1.); } if(k.w>.04) lay(t,k.w,3.,p+3.1,m,dx,dy,.19,.9); float g=dot(t.c,vec3(.33))/.32; c*=mix(1.,clamp(g,.55,1.5),w*.6); a.bend+=t.bend*w*.7; a.ao*=mix(1.,t.ao,w*.6); }   // the grain, at arm's length
  if(dist>200.){ float w=smoothstep(200.,900.,dist)*exp(-dist/5000.); vec4 q=vec4(k.xy,0,k.z+k.w); Rock h=skin(q,p.zyx*vec3(1,1,-1)+91.,n.zyx*vec3(1,1,-1),43.,.8,dx.zyx*vec3(1,1,-1),dy.zyx*vec3(1,1,-1));   // and once more, huge, for hills half a mile away
    c*=mix(vec3(1.),clamp(vec3(dot(h.c,vec3(.33)))/.32,.6,1.45),w*.7); b.bend+=vec3(-h.bend.z,h.bend.y,h.bend.x)*w; b.ao*=mix(1.,h.ao,w); }
  float isRock=k.x+k.y+k.z; vec3 paint=tint/vec3(.58,.265,.148);
  vec3 sand=mix(vec3(.92,.86,.80),vec3(1.12,1.32,1.45),smoothstep(1350.,1800.,le)); sand=mix(sand,vec3(.98,.86,.76),rk.y*.7); sand=mix(sand,vec3(.70,.58,.60),rk.z*.75);
  sand=mix(sand,paint*vec3(1.,1.06,1.08),smoothstep(.10,.45,grad)*.7);
  c*=mix(sand*(.84+.34*f1),paint*mix(vec3(1),mix(vec3(1.06),vec3(1.,.90,.84),rk.y),k.z),isRock); c*=mix(1.,.84+.34*f2,wide*(1.-fade)*(1.-isRock)); c=varied(c,p,le,isRock,rk);
  float gloss=0.; if(wall>.02&&hard>.1){
    float lum=dot(c,vec3(.33))/.30; c*=1.+.07*sl.y; c=mix(c,c*vec3(1.03,1.09,1.14),scar*.8); c=mix(c,c*vec3(.98,.95,.92),worn*.7);
    c=mix(c,c*vec3(.60,.55,.54),skin1*side*.92); c=mix(c,vec3(.094,.057,.045)*(.40+.70*lum),max(skin2*.84,stripe*.80)*side); gloss=skin2*side*(1.-worn);
    c*=1.+(.34*flake.y-.30*flake.z)*side;
    float line=max(.10,dist*.0011); c*=1.-.62*(1.-smoothstep(line*.4,line,sl.z))*side*(1.-far)*smoothstep(4.,30.,dist); }
  if(dist>40.) farGround(c,b.bend,p,bn,le,grad,isRock,wall,bare,rk,dist,dx,dy);
  float road=smoothstep(.12,.42,mk.r)*(1.-hard); c=mix(c,(mk.r>.7?vec3(.27,.245,.235):vec3(.60,.345,.215))*(.8+.4*f2),road*.8); c=mix(c,vec3(.62,.38,.25)*(.8+.4*f2),smoothstep(.10,.4,mk.g)*.45*(1.-hard));
  vec3 lift3=vec3(0); float hx=dFdx(stand),hy=dFdy(stand); if(dist>9.&&dist<110.&&real<1.&&wall>.02&&hard>.1) lift3=raise(dx,dy,n,hx,hy)*side*smoothstep(9.,22.,dist)*(1.-smoothstep(50.,110.,dist)); vec3 nn=normalize(n+lift3+a.bend*mix(1.,.35,road)+b.bend*.75*mix(.5,1.-.62*k.z,isRock)*(1.-road)); float ao=mix(1.,a.ao,fade*.9)*mix(1.,b.ao,.75)*dark;
  Crack ck=Crack(0.,0.,1.,vec3(0),0.); crk.y*=smoothstep(.02,.6,wall); if(near&&wall>.02) { ck=crackAt(p,n,real>.5?H:.5,dx,dy,dcrk.x,dcrk.y); float come=1.-smoothstep(uSeam*.55,uSeam*.95,dist); ck.on*=come; ck.lip*=come; } if(ck.lip>0.) nn=normalize(nn+ck.to*ck.lip*.55*-1.); if(ck.on>0.){ nn=normalize(mix(nn,ck.to+n*.35,ck.on*.8)); sunk=mix(sunk,max(sunk,ck.in1),step(.5,ck.on)); gloss*=1.-ck.on; }
  float sun=shade(p,n,lit.r); vec3 L=lightUp(c*mix(1.,.6+.4*dark,.6),nn,n,sun,ao*mix(lit.g,1.,near?.35*(1.-smoothstep(200.,900.,dist)):0.)); L*=mix(1.,.045+.62*ck.shut,ck.on);
  if(gloss>.01){ vec3 v=normalize(p-uEye), r=reflect(v,n); float fr=.012+.16*pow(1.-max(dot(-v,nn),0.),5.); L+=sky(normalize(vec3(r.x,abs(r.y)+.15,r.z)))*fr*ao*ao*gloss; }   // hardly any shine, and only at a slant: varnish is matte
  float wet=smoothstep(.45,.6,mk.b);
  if(wet>0.){ vec3 v=normalize(p-uEye); float q=fbm(p.xz*.09+uTime*.12)-.47,w=fbm(p.zx*.09-uTime*.1)-.47,q2=fbm(p.xz*.9+uTime*.5)-.47;
    vec3 wn=normalize(vec3(q*.12+q2*.06*fade,1.,w*.12)), r=reflect(v,wn); float fr=.03+.97*pow(1.-max(dot(-v,wn),0.),5.);
    vec3 wc=mix(vec3(.17,.155,.09)*(.35+.65*sun)*beam()*.6,sky(vec3(r.x,abs(r.y),r.z)),fr)+beam()*pow(max(dot(r,uLit),0.),220.)*2.*sun; L=mix(L,wc,wet); }
  if(uEdge>.5){ vec2 q=abs(p.xz-uSize*.5)-uSize*.5; float ed=max(q.x,q.y), wd=max(1.5,dist*.0027);
    if(abs(ed)<wd) L=mix(L,vec3(2.2,1.7,1.1)*(.03+.97*smoothstep(-.12,.15,uSun.y)),.5); if(ed>0.) L=mix(L,vec3(dot(L,vec3(.33)))*mix(vec3(.78,.93,1.29),vec3(1),smoothstep(-.20,.03,uSun.y)),.6)*.72; }
  return L; }`;

// The same ground in short: its colors, light and shadows, without varnish, scans, cracks or flakes. The full one takes the card over half a minute to get ready the
// first time, and this a second or two, so the map opens with this and changes over (openLand). Its colors follow the full one's: change both
const QUICK = SKIN.slice(0, SKIN.indexOf("vec3 groundAt(")) + `
vec3 groundAt(vec3 p,vec3 n,float dark,bool near){
  vec3 dx=dFdx(p),dy=dFdy(p); vec2 uv=p.xz/uSize; float dist=distance(p,uEye); vec3 bn=texture(uN,uv,-1.5).xyz*2.-1.; bn.xz*=1.-2.*mod(floor(uv),2.); bn=normalize(bn);
  vec3 lit=texture(uL,uv).rgb, mk=texture(uMarks,uv).rgb, r3=texture(uRock,uv).rgb; vec4 rk=vec4(max(0.,1.-r3.r-r3.g-r3.b),r3); rk/=max(dot(rk,vec4(1)),.01);
  float le=p.y-(texture(uLift,uv).r*510.-256.)+flatN(p.xz*.006,5)*9.+flatN(p.xz*.03,6)*1.6, grad=length(bn.xz)/max(bn.y,.05), wall=smoothstep(.75,1.9,grad), f1=fbm(p.xz*.045), steep=1.-n.y;
  float bare=mix(smoothstep(.05,.4,flatN(p.xz*.0125,31)+.5*flatN(p.xz*.05,32)),.34,smoothstep(1200.,4500.,dist))*(1.-smoothstep(.28,.9,grad)); bare=max(bare,lit.b*rk.y*smoothstep(.30,.55,lit.b+(f1-.47)*.8)); float hard=clamp(max(wall,smoothstep(.20,.46,steep+(f1-.47)*.25)),0.,1.), beds=smoothstep(.35,.65,rk.z*.6+(1.-wall)*.5+(vn(vec2(le*.045,3.5))-.5)*.85), top=smoothstep(.74,.93,n.y);
  vec4 k=vec4((1.-beds)*(1.-top),beds*(1.-top),top,0.)*hard; k+=vec4(0,0,bare,0)*(1.-hard)*.9; k.w=max(0.,1.-k.x-k.y-k.z); float isRock=k.x+k.y+k.z, fade=exp(-dist/260.);
  vec3 mean=vec3(.545,.262,.155); Rock a=skin(k,p,n,1.,.95*max(fade,.25),dx,dy), b=skin(k,p+13.7,n,7.7,.95,dx,dy); { float w=k.w*(1.-smoothstep(25.,110.,dist)); b.c=mix(b.c,mean,w); b.ao=mix(b.ao,1.,w); b.bend*=1.-w; } vec3 paint=rockTint(le,rk)/vec3(.58,.265,.148), c=mix(mean,a.c,max(fade,.35))*mix(vec3(1.),clamp(b.c/mean,.45,1.7),.55);
  vec3 sand=mix(vec3(.92,.86,.80),vec3(1.12,1.32,1.45),smoothstep(1350.,1800.,le)); sand=mix(sand,vec3(.98,.86,.76),rk.y*.7); sand=mix(sand,vec3(.70,.58,.60),rk.z*.75); sand=mix(sand,paint*vec3(1.,1.06,1.08),smoothstep(.10,.45,grad)*.7);
  c*=mix(sand*(.84+.34*f1),paint*mix(vec3(1),mix(vec3(1.06),vec3(1.,.90,.84),rk.y),k.z),isRock)*mix(1.,.78,wall*(1.-top)); c=varied(c,p,le,isRock,rk); if(dist>40.) farGround(c,b.bend,p,bn,le,grad,isRock,wall,bare,rk,dist,dx,dy); float road=smoothstep(.12,.42,mk.r)*(1.-hard); c=mix(c,mk.r>.7?vec3(.27,.245,.235):vec3(.60,.345,.215),road*.8);
  vec3 nn=normalize(n+a.bend*fade+b.bend*.75*mix(.5,1.-.62*k.z,isRock)); float sun=shade(p,n,lit.r); vec3 L=lightUp(c*mix(1.,.6+.4*dark,.6),nn,n,sun,mix(1.,a.ao,fade*.9)*mix(1.,b.ao,.75)*dark*mix(lit.g,1.,near?.35*(1.-smoothstep(200.,900.,dist)):0.));
  float wet=smoothstep(.45,.6,mk.b); if(wet>0.){ vec3 r=reflect(normalize(p-uEye),vec3(0,1,0)); L=mix(L,mix(vec3(.17,.155,.09)*beam()*.5,sky(vec3(r.x,abs(r.y),r.z)),.35),wet); }
  if(uEdge>.5){ vec2 q=abs(p.xz-uSize*.5)-uSize*.5; float ed=max(q.x,q.y), wd=max(1.5,dist*.0027); if(abs(ed)<wd) L=mix(L,vec3(2.2,1.7,1.1)*(.03+.97*smoothstep(-.12,.15,uSun.y)),.5); if(ed>0.) L=mix(L,vec3(dot(L,vec3(.33)))*mix(vec3(.78,.93,1.29),vec3(1),smoothstep(-.20,.03,uSun.y)),.6)*.72; }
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
uniform vec3 uBoxA,uBoxB; in vec3 vP,vN; in vec2 vS; in float vD; out vec4 o; void main(){ crk=vS; if(all(greaterThan(vP,uBoxA))&&all(lessThan(vP,uBoxB))) discard; if(!gl_FrontFacing){ o=vec4(tone(air(inside(vP),vP)),1.); return; } o=vec4(tone(air(groundAt(vP,normalize(vN),vD,true),vP)),1.); }`;
const HOLE_D = `#version 300 es
precision highp float; uniform vec3 uBoxA,uBoxB; in vec3 vP; void main(){ if(all(greaterThan(vP,uBoxA))&&all(lessThan(vP,uBoxB))) discard; }`;
const ROCK_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aS; layout(location=3) in vec4 aM; layout(location=4) in vec4 aC; uniform mat4 uVP; uniform vec3 uAt,uFrom,uEyeV; uniform vec4 uSlide; out vec2 vS; out vec3 vP,vN; out float vD;
// aM: the way to the next coarser level's surface. By the distance where that one takes over, this has slid all the way on to it, and is lit as it is (aC), so nothing jumps (README, "The world keeps its shape")
void main(){ vS=aS; float m=max(clamp((distance(aP+uAt,uEyeV)-uSlide.x)*uSlide.y,0.,1.),uSlide.z); vec3 p=aP+aM.xyz*uSlide.w*m; vP=p+uAt; vN=mix(aN.xyz,aC.xyz,m); vD=mix(aN.w,aC.w,m); gl_Position=uVP*vec4(p+uFrom,1.); }`;
const ROCK_FS = `#version 300 es
${SKIN}${BACK}
in vec3 vP,vN; in vec2 vS; in float vD; out vec4 o; void main(){ crk=vS; if(!gl_FrontFacing){ o=vec4(tone(air(inside(vP),vP)),1.); return; } o=vec4(tone(air(groundAt(vP,normalize(vN),vD,true),vP)),1.); }`;
// the finest rock on High: its depth is that of the rock you see, down in the hollows, so a hand can lie in one. Three things, one rule:
// the pixel, its depth here, and holds.js
const FINE_FS = ROCK_FS.replace("in vec3 vP,vN;", "uniform mat4 uVP; in vec3 vP,vN;").replace("void main(){", "float inTo(float m){ vec4 q=uVP*vec4(vP-uEye+normalize(vP-uEye)*m,1.); return clamp((q.z/q.w*.5+.5)*.9,gl_FragCoord.z,1.); }\nvoid main(){ gl_FragDepth=gl_FrontFacing?gl_FragCoord.z:inTo(.35);")      // the rock's dark inside goes further back still, or it shows as a black line round every edge
 .replace(/}$/, " if(sunk>0.) gl_FragDepth=inTo(min(sunk,.3)); }");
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
  vec4 k=vR<.45?vec4(.75,0,.25,0):vR<.75?vec4(0,.8,.2,0):vec4(.2,.1,.7,0); vec3 dx=dFdx(vL),dy=dFdy(vL); Rock a=skin(k,vL,normalize(vO),.8,1.,dx,dy), a2=skin(k,vL+31.,normalize(vO),3.1,.9,dx,dy); a.c*=mix(vec3(1.),clamp(a2.c/vec3(.56,.27,.16),.5,1.6),.6); a.bend+=a2.bend*.8; a.ao*=a2.ao; Rock gr=Rock(vec3(0),vec3(0),0.); float gw=1.-smoothstep(3.,9.,dist); if(dist<9.){ vec3 q=normalize(vO),m=pow(abs(q),vec3(6.)); m/=m.x+m.y+m.z; m=max(m-.06,0.); m/=m.x+m.y+m.z; lay(gr,1.,7.,vL,m,dx,dy,1.,1.1); a.bend+=gr.bend*gw; a.ao*=mix(1.,gr.ao,gw*.6); } a.bend=vec3(vC.x*a.bend.x+vC.y*a.bend.z,a.bend.y,-vC.y*a.bend.x+vC.x*a.bend.z);
  float le=vP.y-(texture(uLift,uv).r*510.-256.)+60.*(vR+.3); vec3 c=a.c*(dist<9.?mix(1.,clamp(gr.c.g/.262,.55,1.5),gw*.7):1.)*rockTint(le,rk)/vec3(.58,.265,.148)*(.64+.34*fract(vR*13.7))*vec3(1.,.94,.90);
  float low=1.-smoothstep(-.25,.35,vU.x+(vn(vL.xz*3.)-.5)*.4); c=mix(c,vec3(.50,.25,.145),low*.55+smoothstep(.75,1.,n.y)*.18); c=varied(c,vP,le,1.,rk); vec3 nn=normalize(n+a.bend*exp(-dist/160.));
  o=vec4(tone(air(lightUp(c,nn,n,shade(vP,n,texture(uL,uv).r),a.ao*mix(1.,.45,low)*mix(texture(uL,uv).g,1.,.4)),vP)),1.); }`;
const LEAF_FS = `#version 300 es
${SKIN}
uniform sampler2D uLeaf; in vec3 vP,vN,vL,vU; in float vR; out vec4 o;
float lodOf(vec2 p){ vec2 a=dFdx(p),b=dFdy(p); return .5*log2(max(max(dot(a,a),dot(b,b)),1e-6)); }
void main(){ vec3 n=normalize(vN); vec2 uv=vP.xz/uSize; float sun, ao; vec3 c;
  vec3 dx=dFdx(vL)*vec3(9.,2.,9.),dy=dFdy(vL)*vec3(9.,2.,9.); if(vU.z<-.5){ Rock a=skin(vec4(0,1,0,0),vL*vec3(9.,2.,9.),n,2.,.8,dx,dy); c=vec3(.27,.215,.18)*(a.c.g/.26); ao=a.ao*.7; n=normalize(n+a.bend); o.a=1.; }
  else { vec4 t=texture(uLeaf,vU.xy); float far=max(0.,lodOf(vU.xy*vec2(1536.,1024.))), f=exp2(8.5-floor(far)); vec2 q=vU.xy*vec2(1.5,1.)+vR*7.; float g=mix(vn(q*f),vn(q*f*.5),fract(far))-.5, w=smoothstep(.5,2.5,far);   // from a few steps off the picture has blurred to a flat patch: leaves about two dots wide go back in
    float al=t.a*(1.+.13*far)+g*w*.75; if(t.a<.04||al<.18) discard; o.a=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.); c=pow(t.rgb,vec3(2.1))*mix(vec3(1.30,1.06,.86),vec3(.95,.96,.95),fract(vR*7.3))*1.32*(1.+g*w*1.1); ao=mix(.30,1.,vU.z*vU.z); if(vU.y<.5) c*=vU.x<.34?vec3(.93,.88,.90):vU.x>.66?vec3(.86,.76,.84):vec3(1.); }
  sun=shade(vP,n*.5,texture(uL,uv).r); float through=pow(max(dot(normalize(vP-uEye),uLit),0.),3.)*.5; vec3 L=lightUp(c,n,uLit,sun*mix(.62,1.,ao),ao)+c*beam()*sun*through*ao;
  o.rgb=tone(air(L,vP)); }`;
// The person (person.js): each point goes with up to four of his bones, turned by uQ and moved by uX, from his own frame (Z up, facing -Y) to the map's.
// With uWing at 0 or more it is his canopy instead: part of the way from one stage of its opening to the next, turned whole
const BODY_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aB; layout(location=4) in vec4 aW; layout(location=5) in vec4 aC; layout(location=6) in vec3 aP2; layout(location=7) in vec3 aN2; layout(location=8) in float aL_; layout(location=9) in vec3 aEnd; layout(location=10) in vec4 aOn; layout(location=11) in vec4 aOn2;      // aEnd: where a point of the canopy is once it is open
uniform mat4 uVP; uniform vec3 uAt,uFrom; uniform vec4 uQ[53],uTurn,uFly,uBlow; uniform vec3 uX[53],uSpent,uNose; uniform vec4 uPilot,uFault; uniform vec3 uFoot,uPin; uniform float uWing,uReach,uBeat,uUnder,uPx; uniform vec4 uStall; uniform vec4 uPlan; uniform vec3 uSewn; uniform vec2 uTail; uniform vec4 uBag,uHeap; uniform float uLoose; out vec3 vE; flat out float vK; out vec3 vP,vR,vN,vC; out vec2 vT; out vec3 vS; flat out float vL;
vec3 turn(vec4 q,vec3 v){ vec3 t=2.*cross(q.xyz,v); return v+q.w*t+cross(q.xyz,t); }
// Which wing (person.js's BASE one, or nine.js). uPlan: half cells across, metres of chord, metres across half a cell, how long its lines are against the BASE wing's. uSewn: where the pilot chute's line is on it. uTail: how far back its tail is, in the middle and at the ends
// The canopy, live. uFly: how far the left and the right toggle are down, how open the wing is, metres a second of air. Metres from the rings on his harness, Z up, his left +X, the tail +Y
#define aL (aL_*32767.)
const vec3 RING=vec3(0.,.08,.5);
// What the cloth does (sail.js, picture): four blocks, one over another. uSilkOn: how many points across, how many along, and whether there is one. aOn, aOn2: where on it a point of the canopy is, twice: across, along, which skin (of a line: which of those on its side it is), and how much of it goes with that place. What is left over stays where the canopy file has it: the foot of a line
uniform sampler2D uSilk; uniform vec4 uSilkOn;
vec4 silk(vec2 at,float skin,int block){ ivec2 c=ivec2(clamp(at,vec2(0.),uSilkOn.xy-1.)); return texelFetch(uSilk,ivec2(c.x,c.y+int(uSilkOn.y)*(int(skin)+2*block)),0); }
vec4 round_(float f){ return vec4(f*(-.5+f*(1.-.5*f)),1.+f*f*(-2.5+1.5*f),f*(.5+f*(2.-1.5*f)),f*f*(-.5+.5*f)); }
vec4 moved(vec2 at,float skin){ vec2 f=fract(at), b=floor(at); vec4 x=round_(f.x), y=round_(f.y), v=vec4(0.); for(int j=0;j<4;j++) for(int i=0;i<4;i++){ float w=x[i]*y[j]; if(w!=0.) v+=w*silk(b+vec2(i-1,j-1),skin,0); } return v; }
vec4 facing(vec2 at,float skin,int block){ vec2 f=fract(at), b=floor(at); return mix(mix(silk(b,skin,block),silk(b+vec2(1.,0.),skin,block),f.x),mix(silk(b+vec2(0.,1.),skin,block),silk(b+vec2(1.),skin,block),f.x),f.y); }
/* The lines, links and toggles (links.js, which says where each is). uSeat, uPoint: each link, front left, back left, front right, back right: the top of its riser, and which way it points. uLink: how long a link is, from one line's loop to the next, how many lines each has, whether his brake lines go through guide rings.
   uKnot: the top of each toggle, as the canopy file has it; uTop: where it is now; uLead: how the toggle has turned in his fist */
uniform vec3 uSeat[4],uPoint[4],uKnot[2],uTop[2]; uniform vec4 uLead[2],uLink; uniform vec2 uRear; uniform vec4 uStow[2]; uniform vec3 uAlong[2],uOver[2],uLies[2]; uniform float uPalm; uniform vec2 uHeld;
const vec3 GRIP=vec3(.248,.088,.289), GUIDE=vec3(-.0185,.003,-.059);
vec2 spin(vec2 v,float a){ float c=cos(a), s=sin(a); return vec2(v.x*c-v.y*s,v.x*s+v.y*c); }
float wound(){ return uFault.x>2.5?uFault.w:0.; }
// Line twists (Ric, 2026-12-31: "it should look almost like a single braided rope, with lines fanning apart at either end"). In the wing's frame it is his end that has gone round. Everything below the rope turns with him, and his risers are drawn together over his head, whole: only moved, or they pinch to points
vec3 drawn(vec3 p){ float w=wound(); if(abs(w)<.002) return p; vec3 q=p-RING; q.xy=spin(q.xy+vec2(sign(q.x)*(.036-.2245),-q.y*.6)*min(abs(w)/3.1,1.)*smoothstep(-.42,.10,q.z),-w); return RING+q; }
const float LOW=.19;      // where the rope begins, over the rings, and how long it is: a quarter of a metre for each turn (judged)
float ropeLong(){ return .10+min(.25*abs(wound())/6.2832,1.15); }
/** A point of a link: x across it, y through it, z up it. Wound up, it leans to where the rope begins */
vec3 linked(int g,vec3 l,out mat3 way){ float w=wound(), k=smoothstep(.2,2.,abs(w)); vec3 z=uPoint[g], b=drawn(uSeat[g]), x=vec3(1.,0.,0.); if(abs(w)>=.002){ z.xy=spin(z.xy,-w); x.xy=spin(x.xy,-w); z=normalize(mix(z,normalize(RING+vec3(0.,.03,LOW)-b),k)); } x=normalize(x-z*dot(x,z)); way=mat3(x,cross(z,x),z); return b+way*l; }
/** Where a wound-up line is. f, e: its two ends; h: how far up it; nth: which it is of how many on his side. All of a side lie packed at their real thickness, 2.6 mm, the two sides touching, and go round one middle that they share */
vec3 rope(vec3 f,vec3 e,float h,float side,float nth,float many,out vec3 along){
  float w=wound(), r=.00146*sqrt(many), high=LOW+ropeLong(), z=mix(f.z,e.z,h)-RING.z, at=clamp((z-LOW)/(high-LOW),0.,1.), t=uBeat, g=-w*(1.-at), own=nth*2.4; vec2 lie=vec2(side*r,0.)+(r-.0014)*sqrt((nth+.3)/many)*vec2(cos(own),sin(own)); vec2 mid=vec2(.004*sin(t*2.3+at*3.),.03+.004*sin(t*1.9+at*2.))*min(1.,abs(w)/6.);
  vec3 p=RING+vec3(mid+spin(lie,g),clamp(z,LOW,high)), up=vec3(vec2(-spin(lie,g).y,spin(lie,g).x)*w/(high-LOW),1.); along=normalize(up);
  if(z<LOW){ p=mix(f,p,clamp((z+RING.z-f.z)/max(LOW+RING.z-f.z,.01),0.,1.)); along=normalize(p-f+vec3(0.,0.,1e-4)); } else if(z>high){ p=mix(p,e,clamp((z-high)/max(e.z-RING.z-high,.05),0.,1.)); along=normalize(e-p+vec3(0.,0.,1e-4)); }
  return mix(mix(f,e,h),p,smoothstep(.2,2.,abs(w))); }
// What has gone wrong (faults.js), for the lines: the cloth has its own share of it in sail.js. uFault: which (its CODE), how much of it, his left 1 or right -1, and how far he is wound round under the wing, radians. uFoot, uPin: his right ankle, and where the line goes into his pack. free: 0 at the foot of a line and at its end
void wrong(inout vec3 p,int kind,float h){
  float much=uFault.y, side=uFault.z, t=uBeat, free=smoothstep(0.,.08,h)*(1.-smoothstep(.92,1.,h)); if(much<=0.) return; vec3 q=p-RING, e=aEnd*uReach; float r=length(q.xz), a=atan(q.x,q.z), up=clamp(r/(3.5*uPlan.w),0.,1.1);
  // The brake line over the front, which is how you tell: up from his riser to the front, over the top of the cloth in the pinch it makes, and back to the tail it is sewn to
  if(uFault.x>3.5&&uFault.x<4.5&&kind==2&&e.x*side>0.){ float a0=side*.40, b=clamp((e.y-.125)/(uTail.x-.125),0.,1.), up_=clamp(b/.42,0.,1.), back_=clamp((b-.42)/.40,0.,1.), R=3.5*uPlan.w, rr=mix(.25,R*.665,up_)+R*.085*smoothstep(0.,.25,back_), aa=a0+.012*sin(e.x*31.)*b, yy=mix(q.y*(1.-up_),-.10,up_)+back_*1.02; q=mix(q,vec3(rr*sin(aa),yy,rr*cos(aa)),much*smoothstep(.0,.10,b)*(1.-smoothstep(.82,1.,b))*free); }
  // A brake that has let go: its line blows back slack from the tail
  if(uFault.x>6.5&&uFault.x<7.5&&kind==2&&e.x*side<0.) q+=4.*h*(1.-h)*much*vec3(-side*.30+.09*sin(t*9.+h*7.),.62+.12*sin(t*7.+h*5.),-.14);
  if(uFault.x>4.5&&uFault.x<5.5){      // a knot: some of one side's lines run up together to one clump, a loop or two hanging out of it, and fan out again above
    float in_=smoothstep(.16,.34,a*side)*(1.-smoothstep(.66,.90,a*side))*free, own=sin(e.x*37.+e.y*23.), b=clamp((r-.3)/(3.*uPlan.w),0.,1.), k=much*in_*smoothstep(.02,.24,b)*(b<.55?1.:(1.-b)/.45), clump=much*in_*exp(-pow((b-.55)/.035,2.)); a=mix(a,side*.50+.006*own,k)+clump*.045*sin(b*190.+own*9.); q.y=mix(q.y,.50+.02*own,k)+clump*.10*cos(b*170.+own*7.); if(own>.35) { float loop_=much*in_*exp(-pow((b-.46)/.10,2.)); q.y+=loop_*(.22+.30*own); a+=loop_*.05*sin(own*20.); } q.x=r*sin(a); q.z=r*cos(a); }
  p=RING+q; }
// The toggle of a brake that has let go has run up to the ring on the riser and flaps there, and its line with it
vec3 flaps(float side){ float t=uBeat; return uFault.x>6.5&&uFault.x<7.5&&side*uFault.z<0.?max(uFault.y,0.)*vec3(.02*sin(t*17.),.05+.035*sin(t*13.),.10+.02*sin(t*21.)):vec3(0.); }
/** Where the top of a toggle is, and so where its brake line begins: the one place both are drawn from (Ric, 2026-12-31: "Fix the underlying attachment so it can never float away from the toggle"). */
vec3 joint(int s){ return drawn(uTop[s]+flaps(s==0?1.:-1.)); }
/* A back riser pulled down: above .44 it comes with his fist, and below that it is slack and bows out behind him, as long as it was. Whatever is on it bends with it, the stowed toggle and its keepers too. bows() and BOW in links.js are the same sum: change them together */
/* Where his fist is round a riser (uHeld: how high, and how hard) the webbing, and the toggle stowed on it, are bunched to less than half as wide and twice as thick, or its edges came through his fingers. p: before it is pulled */
void bunched(inout vec3 p,int i){ float d=(p.z-uHeld.x)/.046, k=uHeld.y*exp(-d*d*d*d); if(k<=.001) return; vec3 a=uAlong[i], o=uStow[i].xyz, x=cross(o,a), c=uLies[i]+a*((p.z-uLies[i].z)/a.z)-o*.0065, l=p-c; p+=x*dot(l,x)*-.56*k+o*dot(l,o)*.9*k; }
void bowed(inout vec3 p,inout vec3 n,float z,float side){ float d=.15*(side>0.?uRear.x:uRear.y); if(d<=0.) return; float t=clamp((z-.18)/.26,0.,1.), c=.26-d, b=c*pow(max(0.,.26/c-1.)/1.33,.64), m=b*3.1416*cos(t*3.1416)/c*step(.001,t)*step(t,.999); vec3 o=vec3(.291*side,.889,-.354); p+=o*b*sin(t*3.1416); p.z-=d*t; n=normalize(n-vec3(0.,0.,1.)*dot(n,o)*m); }
float own_(float nth,float side){ return nth*2.1+side; }
/* The main's own bag (Ric, 2026-12-31). uBag.w: the reserve's is 1 (body.js, sheds); the main's is below 0: -2 with everything in it, at uBag.xyz, and -1 empty, riding on its pilot chute's line over the wing. In between, the cloth has come that far out of it.
   uHeap: a canopy that has not opened and is not where the file has it: how far off, and how loose its lines are (body.js: a rollover, a horseshoe) */
float bagged(){ return uBag.w<-.5?clamp(-uBag.w-1.,0.,1.):0.; }
vec3 bagUp(){ return normalize(mix(vec3(0.,.1,1.),normalize(uPilot.xyz-mix(uSewn+uHeap.xyz,uBag.xyz,bagged())+vec3(0.,0.,1e-4)),uFault.x>8.5?0.:uFly.z)); }
vec3 heaped(vec3 p){ if(uHeap.w>0.){ float t=uBeat; p+=uHeap.xyz+uHeap.w*(.05+.06*min(uFly.w/30.,1.))*vec3(sin(t*19.+p.z*7.+p.y*4.),sin(t*23.+p.z*6.+p.x*5.),.6*sin(t*17.+p.x*8.)); } return mix(p,uBag.xyz,bagged()); }
void fly(inout vec3 p,inout vec3 n,int kind){ vec3 p0=aEnd*uReach;
  if(uFault.x>.5&&uFault.x<2.5){      // the pack is shut: only the pilot chute and its line are out. The line goes from the pack to his ankle, three times round it, and on; or straight up from the pack
    if(kind<6||kind==8){ p=uPin; return; } vec3 to=uPilot.xyz, live; float o=uFly.z, t=uBeat;
    if(kind==6){ float w=clamp((p0.y-.1)/3.49,0.,1.);
      if(uFault.x<1.5){ vec3 on=normalize(to-uFoot), x=normalize(cross(on,vec3(0.,1.,.01))), y=cross(on,x); if(w<.30){ float k=w/.30; live=mix(uPin,uFoot,k)+4.*k*(1.-k)*vec3(.10*sin(t*9.+k*5.),.16+.06*sin(t*13.-k*7.),.05*sin(t*17.)); } else { float k=clamp((w-.30)/.16,0.,1.), g=k*18.85, l=clamp((w-.46)/.54,0.,1.); live=mix(uFoot+on*(k*.07-.03)+(x*cos(g)+y*sin(g))*.066,mix(uFoot+on*.04,to,l),smoothstep(0.,.08,l)); live+=4.*l*(1.-l)*.012*vec3(sin(t*31.-l*9.),sin(t*27.-l*8.),0.); } }
      else { float lax=1.-uPilot.w, d=length(to-uPin); live=mix(uPin,to,w)+4.*w*(1.-w)*((.02+.12*lax)*min(uFly.w/10.,1.)*vec3(sin(t*23.-w*11.),sin(t*19.-w*9.),0.)-vec3(0.,0.,lax*.5*sqrt(max(0.,8.41-d*d)))); if(uSpent.z>0.) live.z=max(live.z,mix(-1.31,to.z-.04,w));
        float via=uFault.w; if(via>0.){ float k=clamp(w/.45,0.,1.), l=clamp((w-.45)/.55,0.,1.); vec3 side_=mix(uPin,uFoot,.5)+vec3(-.34,0.,-.10), r=mix(mix(uPin,side_,k),mix(side_,uFoot,k),k)-vec3(0.,0.,.5*k*(1.-k)*uFault.z), on=mix(uFoot,to,l)-vec3(0.,0.,.25*l*(1.-l)*(1.-uFault.z)); live=mix(live,w<.45?r:on,via); } }      // by way of his hand: round his right side to it, and on to the pilot chute.      // 8.41: its 2.9 m, squared. Slack, it hangs
      live+=vec3(p0.x,0.,0.); }
    else { vec3 Y=normalize(uNose), X=normalize(cross(Y,vec3(0.,0.,1.))+vec3(1e-4,0.,0.)), Z=cross(X,Y), q=p0-vec3(0.,3.59,4.48); float puff=1.+.05*sin(t*21.)*uPilot.w-.35*(1.-uPilot.w), e=uFault.x>1.5?uFault.y:0.; bool down=uSpent.z>0.; if(e>0.) puff=mix(puff,1.,e);      // e: how empty. In the air a loose rag, on the ground flat
      float rag=sin(q.y*19.+q.x*13.+t*9.*float(!down))*sin(q.x*17.-q.z*15.+2.), wide=mix(1.,down?1.05:.34,e), high=mix(1.,down?.09:.34,e), ball=e*uFault.z; wide=mix(wide,.20,ball); high=mix(high,.17,ball); q.x+=e*.05*rag; live=to+X*q.x*puff*wide+Y*(q.y*(2.-puff)*mix(1.-.12*e,.34,ball)-.05*ball)+Z*(q.z*puff*high+e*.035*rag); n=mix(n,X*n.x+Y*n.y+Z*n.z,o); if(down) n=normalize(mix(n,vec3(.35*rag,.3*rag,1.),e*.8)); }
    p=mix(p,live,o); return; }
  float t=uBeat, o=uFly.z, v=uFly.w/9.4, side=p0.x<0.?-1.:1.; int si=side>0.?0:1; bool cloth_=uSilkOn.z>.5;
  if(kind==3){ if(aT.x>.35){ int g=int((aT.x-.4)*10.+.5); vec3 l=p*.01; mat3 way; if(g==6){ float s=l.x<0.?-1.:1.; int i=s>0.?0:1; float w=uStow[i].w; vec3 a=uAlong[i], o=uStow[i].xyz; l.x-=s*.05; way=mat3(cross(o,a),o,a); bool hide=aT.y<.5; if(hide) l*=w; else l.y=mix(l.y*.35-.0026,l.y,w); p=uLies[i]+way*l; n=way*n; bunched(p,i); bowed(p,n,p.z,s); if(hide){ vec3 q=uLies[i], q_=n; bowed(q,q_,q.z,s); p+=uTop[i]-q; } p=drawn(p); n.xy=spin(n.xy,-wound()); return; } if(g<4){ p=linked(g,l,way); n=way*n; } else { p=drawn(uSeat[g==4?1:3]+GUIDE*vec3(g==4?1.:-1.,1.,1.)+l); n.xy=spin(n.xy,-wound()); } return; }      // a link, a guide ring, or the stowed toggles and their keepers, which stay on the riser when he has the toggles: links.js has them a hundred times as big
    if(aC.r<.35) p+=vec3(side*.009,.003,.021)*smoothstep(.40,.495,p0.z); if(p0.z<.6&&p0.z>.18&&p0.y>.0277+(p0.z-.18)*.17) { bunched(p,si); bowed(p,n,p0.z,side); } p=drawn(p); n.xy=spin(n.xy,-wound()); return; }      // his risers stopped a centimetre short of their links
  if(kind==4){ p=drawn(uTop[si]+flaps(side)+turn(uLead[si],p-uKnot[si])*(1.-uStow[si].w)); n=turn(uLead[si],n); n.xy=spin(n.xy,-wound()); return; }      // his toggles, each turned about his fist until it lines up with its line's pull
  if(kind==1||kind==2){ float h=aOn.w+aOn2.w, w=wound(), nth=aOn.z, slack=0., k=smoothstep(.2,2.,abs(w)); if(cloth_&&h>0.){ vec4 a=moved(aOn.xy,1.), b=moved(aOn2.xy,1.); p+=a.xyz*aOn.w+b.xyz*aOn2.w; slack=max(a.w*aOn.w+b.w*aOn2.w,0.)/h; }
    vec3 f, e, from=vec3(0.); if(kind==2){ from=uKnot[si]; f=joint(si); p+=(uTop[si]+flaps(side)-from)*(1.-h); from=uTop[si]+flaps(side); } else { int g=(side>0.?0:2)+(aOn.y<4.?0:1); mat3 way; f=linked(g,vec3((mod(nth,uLink.z)-(uLink.z-1.)*.5)*uLink.y,0.,uLink.x),way); vec3 z=uPoint[g], x=normalize(vec3(1.,0.,0.)-z*z.x); from=uSeat[g]+x*(mod(nth,uLink.z)-(uLink.z-1.)*.5)*uLink.y+z*uLink.x; }
    if(h<=0.) { p=f; } else { e=from+(p-from)/h; float in_=bagged();
      if(in_>0.||uHeap.w>0.){ vec3 was=e, Y=bagUp(), X=normalize(vec3(1.,0.,0.)-Y*Y.x), mouth=uBag.xyz-Y*.12+X*side*.10; e=in_>0.?mix(heaped(e),mouth,in_):heaped(e); p+=(e-was)*h; slack=uHeap.w*max(0.,3.35*uPlan.w-length(e-from)); n=normalize(e-from);
        float z=in_>.5?smoothstep(.86,.90,h):0.; if(z>0.) p=mix(p,mouth+X*(abs(fract(h*31.+nth*.13)*2.-1.)*.2-.1-side*.1)-Y*(.01+.10*(1.-h)*6.),z); }      // what is still in the bands across its mouth
      float s4=4.*h*(1.-h); if(kind==2) n=normalize(n*length(e-uKnot[si])+uKnot[si]-from);      // which way it runs now, for its width: with his hand down it ran edge-on and broke up short of the toggle
     
      if(kind==2&&(uLink.w>.5||uPalm>0.)&&k<1.){ vec3 g=mix(uLink.w>.5?uSeat[si==0?1:3]+GUIDE*vec3(side,1.,1.):from,uOver[si],uPalm); float on=(1.-k)*max(uLink.w,step(.001,uPalm)), a=length(g-from), b=length(e-g), m=a/(a+b); p=mix(p,h<m?mix(from,g,h/m):mix(g,e,(h-m)/(1.-m)),on); if(h<m) n=normalize(mix(n,(g-from)/max(a,.001),on)); }      // always through the guide ring on his rear riser: it is threaded. And with his hand on the riser over the stowed toggle (uPalm), up the riser under his palm and out over his fist (uOver), or it came through the back of his hand
      if(slack>.002){ float own=nth*1.7+side, long_=length(e-from), bow=sqrt(.375*long_*slack); vec3 to=normalize(vec3(.40*sin(t*3.1+own)+.12*side,.80+.25*sin(t*2.3+own*2.),-.30+.15*sin(t*4.1+own))); p+=(1.-k)*bow*(to*s4+vec3(.10*sin(t*9.+h*11.+own),.07*sin(t*7.+h*14.+own),0.)*s4*min(1.,v)); }      // slack, it hangs in a bow that the wind carries back and shakes
      p+=(1.-k)*vec3(.0022*sin(t*43.+own_(nth,side)),(kind==2?.030:.012)*min(v*v*(1.-.85*max(in_,uHeap.w)),4.)*o*(1.-.8*min(slack*9.,1.)),0.)*s4;      // tight, it is straight but for what the wind pushes it back, and hums
      wrong(p,kind,h); if(abs(w)>=.002){ vec3 al; p=rope(f,e,h,side,nth,2.*uLink.z+1.,al); n=normalize(mix(n,al,k)); } }
    return; }
  if(uBag.w<-.5&&kind==5){ float k=bagged(); vec3 Y=bagUp(), X=normalize(vec3(1.,0.,0.)-Y*Y.x), Z=cross(X,Y), at=mix(uSewn+uHeap.xyz+(uSilkOn.z>.5?moved(vec2(uSilkOn.x*.5-.5,2.75),0.).xyz:vec3(0.))+Y*.30,uBag.xyz,k), l=vec3(p0.y*.85,p0.x*.72,p0.z*mix(.35,1.2,k)); l.z+=(1.-k)*.03*sin(t*19.+p0.y*9.); p=at+X*l.x+Y*l.y+Z*l.z; n=normalize(X*n.y+Y*n.x+Z*n.z); return; }
  if(kind==0&&(uBag.w<-1.||uHeap.w>0.)){ p=heaped(p); if(bagged()>.98) return; }
  if(kind==0){ vec4 S=vec4(0.); vec3 p0_=p; if(cloth_){ vec3 a=vec3(0.), b=vec3(0.); vec4 f, g; if(aOn.w>0.){ p+=moved(aOn.xy,aOn.z).xyz*aOn.w; f=facing(aOn.xy,aOn.z,1); g=facing(aOn.xy,aOn.z,2); a+=g.xyz*aOn.w; b+=f.xyz*aOn.w; S.xy+=vec2(f.w,g.w)*aOn.w; } if(aOn2.w>0.){ p+=moved(aOn2.xy,aOn2.z).xyz*aOn2.w; f=facing(aOn2.xy,aOn2.z,1); g=facing(aOn2.xy,aOn2.z,2); float s=aOn.w>0.?-1.:1.; a+=s*g.xyz*aOn2.w; b+=s*f.xyz*aOn2.w; S.xy+=vec2(f.w,g.w)*aOn2.w; }
      a/=max(length(a),1e-4); b/=max(length(b),1e-4); float d=dot(a,b), limp=0.; if(aC.r*6.375<1.5){ vec4 r=facing(aOn.xy,aOn.z,3); limp=.8*r.w; vS.z=r.w; p+=(r.xyz-p0_)*limp; } if(d>-.95){ vec3 c=cross(a,b); n=n+cross(c,n)+cross(c,cross(c,n))/(1.+d); } else n=-n; n=normalize(mix(n,b,limp)); }      // an empty cell has no bulge left in it. Turned the way the cloth there has turned
    vS.xy=S.xy; vec2 up=normalize(vec2(p.x,p.z)); float back=smoothstep(.89,.998,aT.y), skirt=aC.r*6.375>3.5?smoothstep(.1,1.,aT.x):0., k=(back*.004+.013*skirt)*mix(.4,1.4,clamp(v,0.,1.4)), f=p0.y*7.5-t*17.+sin(p0.x*2.3)*2., g=p0.y*12.-t*29.+p0.x*5.;      // Full of air the cloth is tight and still (Ric, 2026-12-31: "dont real canopies have no wind ripples?"): only the last few centimetres of the tail and the loose panels at the ends flutter
    vec3 out_=vec3(up.x,0.,up.y); p+=out_*k*(sin(f)+.5*sin(g)); n=normalize(n-vec3(0.,1.,0.)*k*(7.5*cos(f)+6.*cos(g))*1.3*dot(n,out_)); return; }      // top and bottom go the same way, or one comes through the other
  if(kind==5&&uBag.w>.5) { vec3 Y=normalize(uPilot.xyz-uBag.xyz+vec3(0.,0.,1e-4)), X=normalize(cross(Y,vec3(.3,.2,1.))+1e-4), Z=cross(X,Y); p=uBag.xyz+X*p0.x+Y*(p0.y-.2)+Z*p0.z; n=X*n.x+Y*n.y+Z*n.z; return; }      // the reserve's bag, on the end of its pilot chute's line
  if(kind==8){ if(uBag.w<-1.||uHeap.w>0.) p=heaped(p); p+=vec3(0.,.012,.02)*(1.-bagged())*smoothstep(0.,.25,min(aT.x,1.-aT.x))*step(max(aC.r,.0),.65)*sin(t*vec3(1.,23.,19.)+p.x*11.)*(.4+.6*v)*o;      // the slider flaps over his head
    float w=wound(), k=min(abs(w)/3.,1.); if(k>0.){ vec3 q=p-RING; q.z+=(LOW+ropeLong()-.03)*k; q.xy+=vec2(sign(q.x)*(.036-.2245),-q.y*.6)*.45*k; p=RING+q; } return; }      // stuck on top of a line twist
  // The pilot chute and its line go where air.js has flown them: uPilot is the end of the line, and how tight it is; uNose the way the pilot chute points. SEWN: the same as in body.js
  if(kind>5&&kind<8){ const vec3 NECK=vec3(0.,3.59,4.48); vec3 to=uPilot.xyz, live, sewn=uSewn; float lax=1.-uPilot.w, gone_=.5*(uStall.x+uStall.y)*uFly.z; bool off=uBag.w>.5; if(off) { sewn=uBag.xyz; o=1.; } else if(bagged()>0.||uHeap.w>0.) sewn=mix(sewn+uHeap.xyz,uBag.xyz+bagUp()*.10,bagged()); else if(uSilkOn.z>.5) sewn+=moved(vec2(uSilkOn.x*.5-.5,2.75),0.).xyz;      // off: a reserve's, which has come away with its bag
    if(kind==6){ float w=clamp((p0.y-.1)/3.49,0.,1.), bow=4.*w*(1.-w); live=mix(sewn,to,w)+vec3(p0.x,0.,0.); live+=bow*(vec3(0.,0.,-.55)*lax+(.018+.10*lax)*vec3(sin(t*23.-w*11.),0.,sin(t*19.-w*9.+1.)));      // it shivers, and sags when nothing pulls it
      if(uFault.x>8.5){ float d=length(to-sewn); live+=sqrt(.375*d*max(.3,3.4-d))*bow*(vec3(.25,.85,.25)+.12*vec3(sin(t*9.+w*5.),sin(t*7.),sin(t*11.-w*6.))); }      // a horseshoe: the line goes from the bag back down to the pouch, in the wind behind him
      float over=sewn.z+.05; if(!off&&bagged()<.5&&uHeap.w<=0.) live.z=max(live.z,uSpent.z>0.?live.z:mix(over,min(live.z,over),max(smoothstep(2.1,2.5,live.y),gone_))); }      // and lies on the wing, not through it
    else if(uFault.x>8.5) live=to;      // still folded in the pouch
    else { vec3 Y=normalize(uNose), X=normalize(cross(Y,vec3(0.,0.,1.))+vec3(1e-4,0.,0.)), Z=cross(X,Y), q=p0-NECK; float puff=1.+.05*sin(t*21.)*uPilot.w-.35*lax; live=to+X*q.x*puff+Y*q.y*(2.-puff)+Z*q.z*puff; n=mix(n,X*n.x+Y*n.y+Z*n.z,o); }
    p=mix(p,live,o); }
}
// His clothes in the wind: tools/ripple.py's rule, worked out live. uBlow: which way the air goes past him, and how fast. Folds run toward the hem, only ever out from him, most on the side away from the wind
void ripple(inout vec3 p,inout vec3 n,vec3 axis){
  float q=uBlow.w/55.; q*=q; q=1.3*q/(q+.3); if(q<.004) return; vec3 r=aP*uReach; bool shirt=aL>1.5; float loose_=shirt?max(1.-smoothstep(1.02,1.40,r.z),.75*smoothstep(.19,.26,abs(r.x))*(1.-smoothstep(1.44,1.52,r.z))):1.-smoothstep(.62,.90,r.z), edge=shirt?1.+.7*(1.-smoothstep(.92,1.02,r.z)):1.+.5*(1.-smoothstep(.10,.30,r.z));
  float lee=.30+.70*smoothstep(-.4,.6,dot(n,uBlow.xyz)), k=(shirt?.024:.021)*q*loose_*edge*lee, t=uBeat*6.2832*(1.5+5.*uBlow.w/55.), z=-r.z, w=r.x*8.+r.y*6.;
  float a=z*23.3+w-t, b=z*37.-w*1.3-t*1.27+1.9, c=z*54.6+w*2.1-t*1.61+4.1, s=(.6*sin(a)+sin(b)+.55*sin(c))/2.15, d=(.6*23.3*cos(a)+37.*cos(b)+.55*54.6*cos(c))/2.15;
  p+=n*k*(.5+.5*s); n=normalize(n+axis*clamp(k*.5*d,-.9,.9)); }
// His canopy on the ground, being packed (packing.js has the steps and the four sizes). Where a point lies: metres [right, ahead, up] from where he kneels, looking along it to the container. Cloth by how far across the wing and
// how far back it is, whatever shape it was in; the lines straight from the container, then in S-folds across the tail pocket. uPkB: laid out, left side folded in, right side, pressed. uPkC: lines stowed, in the container, shut, where the container is. uPkD: the pilot chute, and how small it is folded
uniform vec4 uPkA,uPkB,uPkC,uPkD,uLie,uRig;
// What it lies over (drape.js): heights on a grid. uDrape: its corner from uAt, one over its width, and how far it counts; uDrapeY: what the heights are from
uniform sampler2D uDrop; uniform vec4 uDrape; uniform float uDrapeY;
float lump(vec2 p){ if(uDrape.w<=0.) return 0.; float t=textureLod(uDrop,(p-uDrape.xy)*uDrape.z,0.).r+uDrapeY; return uDrape.w*(t-uSpent.y-dot(uLie.xy,p)); }
// The same for one packed by hand (packwork.js, shape). uPkE: how far it hangs from his hand by the end the lines come out of, and where that is. uPkF: how many times it is wound round, how far up the lines his hand has got, how slack they are, and the container to one side.
// uPkG: where the middle of the folded canopy or its bag is, and how it is turned. uPkI: the two S-folds, where each is and how far over. uPkH: in its bag, this way of packing at all (2: its lines go in a pocket, and packwork.js draws them there), the risers hidden, the line groups spread. uPkL, uPkR: groups A, B and C, his canopy's left and right. uPkN: each cell's nose, moved by this much
uniform vec4 uPkE,uPkF,uPkG,uPkH,uPkI; uniform vec3 uPkL,uPkR,uPkN[9];
float zig(float x){ return 1.-abs(mod(x,2.)-1.); }
vec3 lay(vec3 e,int kind){
  const float EDGE=1.35, LONG=.85, WIDE=.5, CREASE=.19; float rig=uPkC.w, s=uPkC.x; vec3 q;
  if(kind==7){ vec3 d=e-vec3(0.,3.59,4.48); float b=min(uPkD.w,1.), a=atan(d.x,d.z); d.xz*=mix(1.05,.20,b)*(1.+.12*sin(a*5.+d.y*9.)*(1.-b)); d.y*=mix(.14,.30,b); return uPkD.xyz+vec3(d.x,d.z,.02+d.y+.018*sin(a*7.)*(1.-b)); }
  if(kind==6){ float w=clamp((e.y-.1)/3.49,0.,1.); vec3 a=mix(vec3(0.,EDGE-LONG*.75,.16),vec3(0.,rig+.05,.13),uPkC.y); q=mix(a,uPkD.xyz,w); float low=4.*w*(1.-w); q.z=mix(q.z,.03,min(1.,low*1.6)*(1.-min(uPkD.w,1.))); q.x+=e.x+.10*sin(w*15.)*low*(1.-uPkC.z*.8); return q; }
  if(kind==0){ float part=floor(aC.r*6.375+.5), x=part<2.5?aT.x*2.-1.:clamp(e.x/3.05,-1.,1.), c=part<2.5?aT.y:clamp((e.y+1.05)/3.35,0.,1.), m=abs(x), side=x<0.?-1.:1., in_=x<0.?uPkB.y:uPkB.z, k=min(c*4.,3.999), j=min(m*7.,6.999);
    // four folds front to back, and in each of them seven from the middle out: every layer has a height of its own, or they cut through each other. The bumps go by where it lies and not by which layer it is, so all of them share them
    float a=LONG*(.05+.95*zig(k))*(1.-.05*floor(k)*.5), out_=WIDE*zig(j)*(1.-.035*floor(j)), layer=(floor(k)+smoothstep(.86,1.,fract(k))+(floor(j)+smoothstep(.86,1.,fract(j)))/7.*.8)*.25+(part>.5?-.11-.02*part:0.);
    float up=.02+.25*max(layer,0.)*(1.-.5*smoothstep(.65,1.,out_/WIDE))*(1.-.45*smoothstep(.75,1.,a/LONG))*(1.-.35*smoothstep(.2,0.,a/LONG)), over=out_-CREASE; up+=.016*(1.+sin(side*out_*19.+a*6.)*sin(a*15.+1.))*smoothstep(0.,.3,layer);
    if(over>0.){ float t=3.*in_; out_=CREASE+over*cos(t); up=up*mix(1.,.8,in_)+over*sin(t)+.07*in_*smoothstep(0.,.5,in_); }
    up*=mix(1.,.55,smoothstep(0.,.25,uPkB.w*1.25-a/LONG*.25)); q=vec3(side*out_,EDGE-a,up); }
  else if(kind<3){ float h=clamp((e.z-.5)/3.2,0.,1.), k=1.-h, w=smoothstep(0.,.05,s*1.05-k); q=vec3(e.x*(.03+.05*h),mix(rig-.33,EDGE-.04,clamp(h/max(1.-s,.02),0.,1.)),.03+.015*sin(h*9.+e.x*5.)+.10*smoothstep(.85,1.,h/max(1.-s,.02)));      // what is not stowed yet still runs straight to the container
    q=mix(q,vec3(.13*(zig(k*12.+.5)*2.-1.)+e.x*.004,EDGE-.04-.17*k,.165+.012*sin(k*40.)+e.x*.002),w); }
  else q=vec3(e.x*.5,rig-.33-clamp(e.z,0.,.5)*.22*(1.-.6*s),.05);
  float a=clamp((EDGE-q.y)/LONG,0.,1.), w=smoothstep(0.,1.,clamp(uPkC.y*2.-a,0.,1.)); if(w>0.&&kind<3) q=mix(q,vec3(clamp(q.x*.75,-.15,.15),rig-.21+.42*zig(a*2.),(.055+.05*floor(a*2.)+q.z*.35)*mix(1.,.62,uPkC.z)),w)+vec3(0.,0.,.26*sin(3.1416*w));      // the end by the tail pocket first, then the rest folded on top of it
  return q;
}
vec3 work(vec3 e,int kind){
  const float EDGE=1.35, LONG=.85, NOD=.14; if(kind>4) return lay(e,kind); float hang=uPkE.x, th=hang*1.5, up_=smoothstep(0.,.5,hang), ca=cos(uPkG.w), sa=sin(uPkG.w); vec3 low=vec3(uPkG.x-NOD*sa,uPkG.y+NOD*ca,uPkG.z), top=mix(low,uPkE.yzw,up_), q; if(kind>0) top.y=mix(top.y,uPkC.w-.17,uPkC.y);
  if(kind==0){ vec3 s=lay(e,0); float part=floor(aC.r*6.375+.5), c=part<2.5?aT.y:clamp((e.y+1.05)/3.35,0.,1.), x01=part<2.5?aT.x:clamp(e.x/6.1+.5,0.,1.), x=s.x, a=EDGE-s.y, h=s.z, m=smoothstep(0.,.06,abs(x)), near_=1.-smoothstep(.05,.55,a);
    vec3 g=exp(-pow((vec3(c)-vec3(.09,.31,.60))/.085,vec3(2.))); x+=(x01>.5?dot(g,uPkL):-dot(g,uPkR))*.23*m*near_; h+=uPkH.w*near_*.22*(.45-c);      // the cloth between two groups of lines goes out to the side with them
    float t=uPkF.x*2.2*a/LONG, y=h-.07; if(t!=0.){ float X=x*cos(t)-y*sin(t); y=x*sin(t)+y*cos(t); x=X; h=y+.07; }
    if(uPkI.y>0.&&a>uPkI.x){ float r=3.1416*uPkI.y, d=a-uPkI.x; a=uPkI.x+d*cos(r); h=mix(h,.17-h*.55,uPkI.y)+d*sin(r); } if(uPkI.w>0.&&a>uPkI.z){ float r=3.1416*uPkI.w, d=a-uPkI.z; a=uPkI.z+d*cos(r); h=h*mix(1.,.75,uPkI.w)+.11*uPkI.w+d*sin(r); }
    vec2 l=vec2(x,NOD-a); vec3 lies=vec3(uPkG.x+l.x*ca-l.y*sa,uPkG.y+l.x*sa+l.y*ca,uPkG.z+h), hung=top+vec3(x*.62,-a*cos(th)-(h-.07)*sin(th),-a*sin(th)+(h-.07)*cos(th)); q=mix(lies,hung,up_); q.z=max(q.z,.012+.1*h*up_);
    float many=floor(uPlan.x*.5+.5); int i=int(clamp(floor(x01*many),0.,many-1.)); vec3 v=uPkN[i]; float w=(1.-smoothstep(.06,.40,c))*min(1.,dot(v,v)*900.); float u=(fract(x01*many)-.5)*2.; vec3 nose=top+v+vec3(u*.024,(part>.5&&part<1.5?-.034:.0)-.03*u*u,.035-.13*u*u*u*u-.42*c); q=mix(q,nose,w); return q; }
  float rig=uPkC.w; if(kind>2) return vec3(uPkF.w+e.x*.5,rig-.33-clamp(e.z,0.,.5)*.22,.05);
  float h=clamp((e.z-.5)/3.2,0.,1.), k=1.-h, s=uPkC.x, chord=clamp((e.y+.7)/2.4,0.,1.); vec3 g=exp(-pow((vec3(chord)-vec3(.12,.42,.75))/.16,vec3(2.))), a=vec3(uPkF.w+e.x*.03,rig-.33,.04+e.x*.004); float out_=e.x*.045+(e.x>0.?dot(g,uPkL):-dot(g,uPkR))*.23; vec3 b=top+vec3(out_*ca,out_*sa,.05+uPkH.w*.18*(.45-chord));
  q=mix(a,b,min(1.,h/max(1.-s*.85,.05))); float loose=uPkF.z/.114, past_=smoothstep(uPkF.y-.02,uPkF.y+.05,h)*smoothstep(0.,.06,h)*(1.-up_); q.x-=.114*sin((470.-470.*h)/85.)*loose*past_; q.z+=.34*loose*smoothstep(0.,.05,uPkF.y)*(1.-smoothstep(0.,.45,abs(h-uPkF.y)))*(1.-up_)-.10*(1.-up_)*4.*h*k*(1.-loose)*step(9.,s);
  q.z=max(q.z,.02+.01*sin(h*9.+e.x*5.)); if(s>0.&&uPkH.y>1.5) q=mix(q,top+vec3(NOD*sa*.3,-NOD*ca*.3,.10),smoothstep(0.,.05,s*1.05-k)); else if(s>0.){ vec2 l=vec2(.11*(zig(k*12.+.5)*2.-1.),NOD+.012+.02*k); q=mix(q,vec3(uPkG.x+l.x*ca-l.y*sa,uPkG.y+l.x*sa+l.y*ca,uPkG.z+.045+.01*sin(k*40.)),smoothstep(0.,.05,s*1.05-k)); }
  return q; }
vec3 shaped(vec3 e,int kind){ return uPkH.y>.5?work(e,kind):lay(e,kind); }
vec3 laid(vec3 q){ float c=cos(uPkA.w), s=sin(uPkA.w); vec2 d=q.x*vec2(c,s)+q.y*vec2(s,-c); return vec3(uPkA.x+d.x,uPkA.y+dot(uLie.zw,d)+q.z,uPkA.z+d.y); }
// His end of the lines of a canopy on the ground (body.js, lines). uTieA: where the rings on his harness are, and how far it all hangs from there by now; uTieL: which way his left is, and how much the lines sag; uTieD: which way the risers go. All in the map's own axes, from where he landed
uniform vec4 uTieA,uTieL,uTieD;
// Dragged along by its lines (haul.js). uHaulA: where the middle of it is, from where he landed; how far it has been gathered into a rope of cloth; how far it has slid. uHaulB: the way he pulls it, how taut it is on a snag, how fast it slides. uHaulC: where it is caught, from its middle, and whether it is
uniform vec4 uHaulA,uHaulB,uHaulC;
vec2 hauled(vec2 p){ float g=uHaulA.z; if(g+uHaulC.z<.001) return p; vec2 f=uHaulB.xy, s=vec2(-f.y,f.x), d=p-uHaulA.xy; float a=dot(d,f), b=dot(d,s);
  a=a*mix(1.,.86,g)-g*.105*b*b+g*.16*sin(b*2.6+1.)*(1.-exp(-b*b)); b*=mix(1.,.40+.07*sin(a*2.1+2.),g); b+=g*uHaulB.w*.10*sin(a*3.4+uHaulA.w*2.6);      // its middle leads and its ends trail; and it snakes a little as it goes
  if(uHaulC.z>0.){ float ca=dot(uHaulC.xy,f), cb=dot(uHaulC.xy,s), da=a-ca, db=b-cb, t=uHaulB.z; a+=t*.55*smoothstep(-.1,1.3,da); b=mix(b,cb,uHaulC.z*(.30+.45*t)*exp(-da*da*1.1)*exp(-db*db*.5)); a=mix(a,ca,uHaulC.z*.5*exp(-da*da*3.)*exp(-db*db*2.)); }      // drawn in to where it is caught, and stretched from there to him
  return uHaulA.xy+f*a+s*b; }
float bed(vec3 p){ return uSpent.y+dot(uLie.xy,p.xz)+lump(p.xz)+.03-uAt.y; }
vec3 tied(vec3 p,int kind,vec3 e){
  float side=e.x<0.?-1.:1., top=e.z>.5?1.:0., h=clamp((e.z-.5)/(3.2*uPlan.w),0.,1.);
  vec3 old=turn(uTurn,vec3(side*.23,.1,.5)); old=vec3(-old.x,old.z,old.y); old.y=max(old.y,bed(old)); vec3 away=normalize(cross(uTieL.xyz,uTieD.xyz)+1e-5), end=uTieA.xyz+uTieL.xyz*side*.17+uTieD.xyz*.5, q;
  if(kind<3) { q=mix(end+uTieL.xyz*(e.x-side*.23)*.12,p,h); q.y-=4.*h*(1.-h)*uTieL.w; }
  else { float k=clamp(e.z,-.1,.55); q=uTieA.xyz+uTieL.xyz*(side*mix(.13,.17,clamp(k*2.,0.,1.))+(e.x-side*.23)*.5)+uTieD.xyz*k+away*(e.y-.1)*.35; q.y-=uTieL.w*.0; }
  q=mix(p+(end-old)*(1.-h)*(kind<3?1.:1.),q,smoothstep(0.,1.,uTieA.w)); q.y=max(q.y,bed(q)+.02*fract(e.x*31.+e.y*17.)); return q; }
/** Where a point of a canopy is once it has come down, or is being packed. p: where it was in the air, from uAt, in the map's axes; e: where it is on the open wing. */
vec3 lies(vec3 p,int kind,vec3 e,inout vec3 n){
  if(uWing>=0.&&uSpent.z>0.&&!(kind>4&&uBag.w>.5)){ float h=uSpent.y+dot(uLie.xy,p.xz)+.03+.05*(1.+sin(p.x*5.+p.z*3.)*sin(p.z*6.)), lie=smoothstep(0.,1.,uSpent.z); vec3 back=turn(uTurn,vec3(0.,0.,1.)); vec2 off=normalize(vec2(-back.x,back.y)+1e-5); float tall=p.y-h+uAt.y; if(kind<3) { p.xz+=off*tall*lie*.80; h+=dot(uLie.xy,off)*tall*lie*.80; vec2 to=(hauled(p.xz)-p.xz)*lie; p.xz+=to; h+=dot(uLie.xy,to); } h+=lump(p.xz);      // it stands on edge a moment and topples: what was above the ground falls away from him, what was below comes out toward him, and it lies spread
    // cloth: its underside is on top now, the ribs between are under both, and all of it lies in the same soft folds, or one layer shows through another. The light goes by the folds and not by the wing it was
    float part=floor(aC.r*6.375+.5), a_=p.x*3.1+p.z*1.7, b_=p.z*4.3-p.x*1.9, c_=p.x*7.3+p.z*6.1, soft_=(part<.5?.035:part<1.5?.095:part<2.5?.0:.0)+.045*(1.+sin(a_)*sin(b_))+.018*(1.+sin(c_+2.*sin(a_)));
    // gathered, it lies in long pleats the way it is pulled, higher in the middle; caught, it stands up a little there
    vec2 f_=uHaulB.xy, s_=vec2(-f_.y,f_.x), d_=p.xz-uHaulA.xy; float g_=uHaulA.z, u_=dot(d_,s_), v_=dot(d_,f_), w_=u_*8.5+1.3*sin(v_*1.7)+.6*sin(v_*3.9+2.), hump=exp(-u_*u_*.75), live=uHaulB.w*.035*(1.+sin(v_*5.-uHaulA.w*6.+u_*3.)); soft_+=g_*(.055*(1.+sin(w_))*(.4+.6*hump)+.05*hump+live); vec2 cd=d_-uHaulC.xy; float peak=uHaulC.z*.22*exp(-dot(cd,cd)*3.); soft_+=peak;
    if(kind==0){ vec2 g=.045*vec2(3.1*cos(a_)*sin(b_)-1.9*sin(a_)*cos(b_),1.7*cos(a_)*sin(b_)+4.3*sin(a_)*cos(b_))+.018*cos(c_+2.*sin(a_))*vec2(7.3+6.2*cos(a_),6.1+3.4*cos(a_)); g+=g_*.055*cos(w_)*(.4+.6*hump)*(s_*8.5+f_*(2.2*cos(v_*1.7)+2.3*cos(v_*3.9+2.)))-peak*6.*cd; vec3 m=normalize(vec3(-g.x,-g.y,.8)); n=normalize(mix(n,vec3(-m.x,m.y,m.z),lie)); }
    p.y=max(p.y,h-uAt.y); p.y=mix(p.y,min(p.y,h+(kind==0?soft_:kind==5?.05+.12*bagged():.05)-uAt.y),lie*lie); if(kind==0) p.y=mix(p.y,h+soft_-uAt.y,lie*lie*lie*lie); }      // down: it settles on the ground and lies there in folds
  if(uWing>=0.&&uSpent.z>0.&&uTieA.w>0.&&kind>0&&kind<5) p=tied(p,kind,e);
  if(uWing>=0.&&uPkB.x>0.){ float w=smoothstep(0.,1.,clamp(uPkB.x*1.9-.9*(kind==0?abs(e.x)/3.05:kind<3?.2:0.),0.,1.)); vec3 to=shaped(e,kind); if(kind==1||kind==2||kind==6){ vec3 d=normalize(laid(shaped(e+(kind==6?vec3(0.,.04,0.):vec3(0.,0.,.03)),kind))-laid(to)+1e-6); n=mix(n,vec3(-d.x,d.z,d.y),w); } p=mix(p,laid(to),w); p.y+=.22*sin(3.1416*w)*float(kind==0); }      // gathered in from the middle outward
  return p; }
void main(){ vS=vec3(0.); vec3 p=vec3(0),n=vec3(0); int kind=int(aC.w*255.+.5); vE=aEnd*uReach; vK=float(kind);
  if(uLoose>.5){ p=turn(uTurn,aP); n=turn(uTurn,aN); p=vec3(-p.x,p.z,p.y); vP=uAt+p; vR=uFrom+p; vN=vec3(-n.x,n.z,n.y); vC=vec3(.1); vT=aT; vL=aB.x; vK=0.; vE=vec3(aB.y,0.,0.); gl_Position=uVP*vec4(uFrom+p,1.); return; }      // torn cloth, as sail.js has it (flaps)
  if(uWing>=0.){ p=mix(aP,aP2,uWing)*uReach; n=mix(aN,aN2,uWing); fly(p,n,kind); p=turn(uTurn,p); n=turn(uTurn,n); }
  else { vec3 axis=vec3(0); for(int k=0;k<4;k++){ int b=int(aB[k]*255.+.5); p+=aW[k]*(turn(uQ[b],aP*uReach)+uX[b]); n+=aW[k]*turn(uQ[b],aN); axis+=aW[k]*turn(uQ[b],vec3(0,0,1)); } if(aL>.5&&aL<2.5) ripple(p,n,axis); }
  p=vec3(-p.x,p.z,p.y);
  if(uWing>=0.&&(uSpent.z>0.||uPkB.x>0.)){ vec3 e=kind==3&&aT.x>.35?vec3(aEnd.x>0.?.2245:-.2245,.08,.5):aEnd*uReach; vec3 was=p; p=lies(p,kind,e,n);
    if(kind==2){ int s=e.x>0.?0:1; vec3 k=turn(uTurn,joint(s)), no=vec3(0.,1.,0.), at=vec3(s==0?.2395:-.2395,.119,.3765); k=vec3(-k.x,k.z,k.y); p+=(lies(k,4,at,no)-lies(k,2,at,no))*(1.-aOn.w-aOn2.w); } }      // the end of a brake line stays on its toggle on the ground as well
  if(uWing<0.&&uRig.w>0.) p.y=max(p.y,uRig.z+dot(uRig.xy,p.xz)+.012+.008*sin(p.x*41.)*sin(p.z*37.));      // the container on the ground: its harness lies flat under it
  vP=uAt+p; vR=uFrom+p; vN=vec3(-n.x,n.z,n.y); vC=aC.rgb*aC.rgb; vT=aT; vL=uWing>=0.?floor(aC.r*6.375+.5):aL;
  if(uWing>=0.&&uPkH.y>.5&&uPkB.x>0.&&(kind==6||kind==5||kind==8||kind==0&&uPkH.x>.5||uPkH.z>.5&&kind>2&&kind<5)){ gl_Position=vec4(2.,2.,2.,1.); return; }      // in its bag; and what packwork.js draws itself
  if(uWing>=0.&&uPkC.z>.99&&(kind<6||kind==8)){ gl_Position=vec4(2.,2.,2.,1.); return; }      // in the container, and it is shut
  if(uWing>=0.&&(kind==1||kind==2)){ vec3 e=uFrom+p, T=normalize(vN), S=normalize(cross(T,e)+1e-6); float d=length(e), one=aT.x*2.-1.; p=S*one*max(aT.y*.01,uPx*d*.55); vP+=p; vR+=p; vN=normalize(S*one*.8-e/d); gl_Position=uVP*vec4(e+p,1.); return; }      // a line is a strip turned to face the eye, and never thinner than a point on the screen, or it breaks into dots
  if(uWing>=0.&&kind==6&&uFly.z>.5){ vec3 T=turn(uTurn,uPilot.xyz-(abs(uBag.w)>.5&&uBag.w!=-1.?uBag.xyz:uSewn)), e=uFrom+p; T=vec3(-T.x,T.z,T.y); p+=normalize(cross(T,e)+1e-6)*sign(aEnd.x*uReach-.0095)*max(0.,uPx*length(e)*.55-.012); vP=uAt+p; vR=uFrom+p; }      // the same for the pilot chute's line, from far off
  gl_Position=uVP*vec4(uFrom+p,1.); if(uWing>=0.&&(kind==5&&(abs(uBag.w)<.5||uHeap.w>.035&&uHeap.w<.045)||kind==5&&uPilot.w<-1.5||kind>5&&kind<8&&uPilot.w<-.5&&uPkB.x<=0.||kind==8&&uSpent.z>0.||kind>4&&kind<8&&uBag.w>1.5||uPkD.w>1.5)) gl_Position=vec4(2.,2.,2.,1.);      // no slider on his rig (Ric, 2026-12-30: "Base rigs don't have sliders"): only the skydiving main and reserve have one (nine.js), until it lies on the ground. Kind 5 is the bag; uHeap.w of .04 is a rollover's canopy in his hands (slings() in body.js), which is bundled small as if in one but has none. uPilot.w below 0: there is no pilot chute, and below -1.5 no bag either (a static line has kept it)
  // His skin under his clothes is painted as if a little further off, or a stretched armpit comes through the shirt (Ric, 2026-12-30). Where it is painted doesn't move, only what it is behind; bare forearms, neck and head are left alone
  if(uUnder>0.&&uWing<0.&&aL<.5){ vec3 r=aP*uReach; float in_=(1.-smoothstep(.27,.33,abs(r.x)))*(1.-smoothstep(1.49,1.53,r.z)); vec4 b=uVP*vec4((uFrom+p)+normalize(uFrom+p)*uUnder*in_,1.); gl_Position.z=b.z/b.w*gl_Position.w; } }`;
const BODY_FS = `#version 300 es
${SKIN}
uniform vec4 uTear[4],uRip[4],uHaulA; uniform float uLoose; uniform sampler2DArray uPaint,uBend; uniform float uWing; uniform vec3 uSpent; uniform vec4 uFly,uFault,uDye,uPlan; in vec3 vE; flat in float vK; in vec3 vP,vR,vN,vC; in vec2 vT; in vec3 vS; flat in float vL; out vec4 o;
// Light on him. The land's own lightUp() throws so much red off the ground that skin came out flat orange, so he has his: less of the ground and more of the sky, a shine of the right kind on
// each thing, and light that gets a little way through skin before it comes out again, redder, past the edge of the shadow
const float WEB=.0437;
vec3 bodyLight(vec3 c,vec3 n,vec3 g,float sun,int k){
  vec3 v=normalize(-vR), h=normalize(v+uLit); float low=smoothstep(-.05,.3,uSun.y), night=1.-smoothstep(-.20,.03,uSun.y), nl=dot(n,uLit), edge=smoothstep(-.18,.12,dot(g,uLit)), nv=max(dot(n,v),0.), nh=max(dot(n,h),0.), fr=pow(1.-nv,5.);
  c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.86,.97,1.14),night*.62); bool skin=k==0||k==5; vec3 d=vec3(max(nl,0.))*edge; if(skin) d=max(vec3(0),(nl+vec3(.34,.13,.07))/(1.+vec3(.34,.13,.07)))*smoothstep(-.35,.12,dot(g,uLit));
  vec3 up=sky(vec3(0,1,0))*(1.+2.4*night), grey=vec3(dot(up,vec3(.3,.5,.2))), amb=mix(up,grey*vec3(1.07,1.,.93),.82)*(.62+.38*n.y), red=vec3(.40,.25,.17)*(.30+.34*max(-n.y,0.)+.22*max(dot(n,normalize(vec3(-uLit.x,.1,-uLit.z))),0.))*low;
  float shut=1.; if(uWing<0.){ shut=mix(.55,1.,smoothstep(-.75,.35,n.y+.25)); }      // what faces down on him is shaded by the rest of him
  vec3 l=c*(d*beam()*sun*1.75+(amb*2.15+red)*shut);
  float gloss=skin?34.:k==4?46.:k==3?30.:k==7?120.:k==1||k==2?7.:uWing>=0.&&vK<.5?6.:14., much=skin?.08:k==4?.022:k==3?.012:k==7?.9:uWing>=0.?(vK<.5?.075:.10):.025;
  if(k==4){ float th=dot(normalize(cross(n,vec3(1,0,0))),h); nh=sqrt(max(0.,1.-th*th)); }      // hair shines in a band, not a spot
  l+=beam()*sun*edge*max(nl,0.)*much*pow(nh,gloss)*(gloss+8.)/16.+sky(reflect(-v,n)*vec3(1.,sign(reflect(-v,n).y),1.))*(much*.30+(k==7?.4:k==4||k==3?.02:skin?.07:.05)*fr)*shut;
  return l; }
// Buckles, rings and links (Ric, 2026-12-31: "Anyway to make that look better?"): stainless steel has next to no color of its own, only what it mirrors. Lit like cloth it came out flat white. Sky above, red ground below, a dark line where they meet, and him close behind it
vec3 steelLight(vec3 c,vec3 n,float sun){
  vec3 v=normalize(-vR), h=normalize(v+uLit), r=reflect(-v,n), up=sky(vec3(r.x,abs(r.y),r.z)); float nv=max(dot(n,v),0.), nh=max(dot(n,h),0.), day=dot(sky(vec3(0,1,0)),vec3(.3,.5,.2));
  vec3 low_=vec3(.56,.45,.38)*day*(.80+1.1*sun*max(uLit.y,0.)), env=mix(low_,up,smoothstep(-.10,.12,r.y))*(1.-.45*exp(-r.y*r.y/.018)); env*=mix(.60,1.,smoothstep(-.1,.75,1.-nv*nv*.9))*mix(.6,1.,sun);
  return env*mix(c*1.35,vec3(1),.6*pow(1.-nv,5.))+c*day*.22+beam()*sun*c*(1.1*pow(nh,46.)+5.*pow(nh,420.)); }
// Harness webbing up close: rows of thick warp with the weft crossing them, every other row half a step on. m: metres across it and along it
void webbing(vec2 m,vec3 rx,vec3 ry,inout vec3 c,inout vec3 n){
  vec2 mx=dFdx(m), my=dFdy(m); float px=max(length(rx),length(ry)), fine=smoothstep(.0016,.0005,px), d=mx.x*my.y-mx.y*my.x, row=m.x/.0036, side=fract(row)-.5, rib=m.y/.0021+.5*mod(floor(row),2.)+abs(side)*.9;
  c*=mix(1.,(.76+.70*(.5+.5*cos(6.2832*rib)))*(1.-.45*smoothstep(.36,.5,abs(side))),fine)*mix(1.,.86+.28*smoothstep(.0225,.0205,abs(abs(m.x-.0219))),.6);
  if(abs(d)>1e-13&&fine>0.){ vec3 X=(rx*my.y-ry*mx.y)/d, L=(ry*mx.x-rx*my.x)/d; X/=max(length(X),.2); L/=max(length(L),.2); n=normalize(n+(L*sin(6.2832*rib)*.42+X*side*.75)*fine); } }
// Which color of cloth: straight cuts swept back from the middle to the tips. by: metres to the nearest cut
vec3 panel(float s,float a,bool under,out float by){
  const vec3 BLACK=vec3(.019,.0185,.020), SMOKE=vec3(.088,.086,.090), ASH=vec3(.27,.262,.248), NIGHT=vec3(.024,.043,.150);
  float x=abs(s-7.)/7., b1=under?.36+.34*x:.24+.46*x, b2=b1+(under?.075:.055)*(1.-.62*x), b3=b2+.185*(1.-.70*x), b4=.845+.105*x, p=.062*(1.-.4*x), q=.040*(1.-.4*x);
  by=min(min(abs(a-b1),abs(a-b2)),min(abs(a-b3),abs(a-b4)))*3.338; if(!under) by=min(by,min(abs(a-b1+p),abs(a-b1+q))*3.338); float w=max(fwidth(a)*.7,1e-5);
  #define PAST(b) smoothstep(-w,w,a-(b))
  vec3 c; if(under){ c=mix(SMOKE,ASH,PAST(b1)); c=mix(c,NIGHT,PAST(b2)); c=mix(c,BLACK,PAST(b3)); return mix(c,SMOKE,PAST(b4)); }
  c=mix(BLACK,SMOKE,PAST(b1-p)); c=mix(c,BLACK,PAST(b1-q)); c=mix(c,ASH,PAST(b1)); c=mix(c,NIGHT,PAST(b2)); c=mix(c,SMOKE,PAST(b3)); return mix(c,BLACK,PAST(b4)); }
void main(){ float open=0.; int k=int(vL+.5); vec3 n=normalize(vN), rx=dFdx(vR), ry=dFdy(vR), g=normalize(cross(rx,ry)), c=vC; if(dot(g,vR)>0.) g=-g; bool worn=uWing<0.&&(k==1||k==2); if(worn){ if(dot(n,normalize(vR))>.35) n=-n; g=n; } else if(uWing>=0.&&uSpent.z>.6&&vK<.5) n=g; else if(dot(n,g)<0.) n=-n;      // cloth and hair have two sides. In thinning his clothes, one triangle in eight folded over: turned by their own faces, those came out as black rips
  if(uWing>=0.&&uSpent.x>0.&&h21(floor(gl_FragCoord.xy))<uSpent.x) discard;
  // Rips (haul.js, cutaway.js). uTear: how far across the wing and how far back, half as long as it is in metres, and which way it runs; uRip: its kind, which skins, half how wide a panel is, a number of its own. Cloth tears along its threads, so the edges go straight and step from one thread to another, with ends hanging out of them;
  // and a taped seam holds when the cloth on both sides of it has gone. day: how near one is, for the daylight it lets in
  float fray=0., day=0.; if(uWing>=0.&&vK<.5&&k<3) for(int i=0;i<4;i++){ vec4 r=uTear[i], w=uRip[i]; if(r.z<=0.) continue; bool lies_=uSpent.z>0.; vec2 m=(vT-r.xy)*vec2(uPlan.x*uPlan.z,uPlan.y), q=m; float s=sin(r.w), e=cos(r.w), h=r.z; if(w.x<2.5) q=vec2(m.x*e+m.y*s,m.y*e-m.x*s);
    day=max(day,1.-smoothstep(.1,w.x>2.5?1.2:.3+h,length(max(abs(q)-vec2(w.x>2.5?w.z:h,w.x>2.5?h:.1),0.)))); if(k==2||uLoose>.5||mod(floor(w.y/(k==1?2.:1.)),2.)<.5) continue;
    float px=max(length(rx),length(ry)), along=q.x, far, hold=0.;      // far: metres to the edge, less than none in the hole
    if(w.x>2.5){ vec2 d=vec2(w.z,h)-abs(q); bool side_=d.x<d.y; along=side_?q.y:q.x; far=-min(d.x-.018,d.y); if(!side_) far+=.05*h21(vec2(floor(q.x/.045),r.x*91.)); }
    else if(w.x>1.5){ float u=q.x/h; far=abs(u)<1.?abs(q.y)-(.03+.14*h)*1.3*(1.-u*u)*(lies_?1.+1.1*uHaulA.z:1.):max(.0,abs(q.x)-h)+abs(q.y); float S=vT.x*uPlan.x; hold=step(abs(fract(S+.5)-.5)*uPlan.z,.0085)*step(.5,abs(e)); }
    else if(w.x>.5){ vec2 o=q+vec2(h,.7*h); far=max(max(-o.x,-o.y),(o.x/(2.*h)+o.y/(1.4*h)-1.)*1.147*h*.5); along=o.x<o.y?o.y:o.x; }
    else { far=(length(q/vec2(h,.62*h))-1.)*.62*h; along=atan(q.y,q.x)*h; }
    float step_=h21(vec2(floor(along/.021),r.y*57.+w.w*9.))*.012+h21(vec2(floor(along/.0061),3.))*.005; far+=min(step_,h*.15); if(hold>.5) continue;
    if(far<0.){ float thread=step(fract(along/.0052),.20)*step(-far,.034*h21(vec2(floor(along/.0052),w.w*31.))); if(thread<.5||px>.0022) discard; fray=1.; } fray=max(fray,1.-smoothstep(0.,.011+px,far)); }
  if(uLoose>.5){ float a=dot(vT,vec2(uPlan.x*uPlan.z,uPlan.y)), px=max(length(rx),length(ry)), far=vE.x-h21(vec2(floor(a/.021),7.))*.016-h21(vec2(floor(a/.0061),5.))*.006; if(far<-.004&&vE.x<.03) { if(px>.0022||fract(a/.0052)>.25) discard; } fray=1.-smoothstep(0.,.011+px,far); }
  if(uWing<0.&&k<7){ vec2 t=k==6?vT*45.:vec2(vT.x,1.-vT.y), tx=dFdx(vT), ty=dFdy(vT);
    if(k<6){ vec4 s=texture(uPaint,vec3(t,float(k))); if(k>3&&s.a<.42) discard; c*=s.rgb; }
    if(k==0) c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.80)*vec3(1.02,1.,1.);
    if(k<4||k==6){ vec3 b=texture(uBend,vec3(t,float(k==6?4:k))).xyz*2.-1.; float d=tx.x*ty.y-tx.y*ty.x; vec3 T=(rx*ty.y-ry*tx.y)*sign(d), B=(ry*tx.x-rx*ty.x)*sign(d); T-=n*dot(n,T); B-=n*dot(n,B); float l=max(dot(T,T),dot(B,B)); if(l>0.) n=normalize(n*max(b.z,.3)+(T*b.x+B*b.y)*inversesqrt(l)*(k==0?.8:1.)); } }
  // His canopy's cloth (Ric, 2026-12-30: "the looks of the parachute I want to make look more realistic"; 2026-12-31: "lets make the parachute itself better and more realistic"), from vT: how far across the wing and how far back a point is (tools/wing.py).
  // Panels of cloth sewn along straight cuts, taped where they are sewn to the ribs and bound with pale tape round the open mouths; gathers along every seam; the squares of ripstop nylon up close; wear and dust. Inside the cells it is dark
  float seen=1., rib=0., deepIn=1.; vec3 through=vec3(0); bool inside=false; if(uWing>=0.&&vK<.5){
    float HW=uPlan.z, LONG=uPlan.y, s=vT.x*uPlan.x, s14=vT.x*14., mid=uPlan.x*.5, a=vT.y, i=floor(min(s,uPlan.x-.001)), t=s-i, dr=min(t,1.-t)*HW, px=max(length(rx),length(ry)), cut=9., other; bool even_=mod(i+step(.5,t),2.)<.5; vec2 m=vec2(s*HW,a*LONG), mx=dFdx(m), my=dFdy(m);
    #define DYED(q) (uDye.w<.5?(q):uDye.w<1.5?uDye.rgb*(.10+3.1*dot(q,vec3(.3,.5,.2))):uDye.rgb*(.92+.3*dot(q,vec3(.3,.5,.2))))
    vec3 above=DYED(panel(s14,a,false,other)); inside=!gl_FrontFacing&&uSpent.z<.6&&uLoose<.5;      // lying flat it has no inside: folded over, the cloth's back came out as black patches
    if(k<2){ c=panel(s14,a,k==1,cut); c=mix(DYED(c),vec3(.42,.41,.39),fray*.38); if(uDye.w>1.5) cut=9.; through=k==1?sqrt(c*above)*1.25:c;
      vec2 lax=clamp(vS.xy,0.,1.)*(uSpent.z>0.?.5:1.); float d=mx.x*my.y-mx.y*my.x, near=exp(-dr/.075)+.8*exp(-cut/.03), fine=smoothstep(.030,.006,px), h0,h1,h2; vec2 e=vec2(.006,.02);      // Wrinkles go by how slack the cloth is just there (vS, from sail.js): slack across, they run front to back; slack along, they run across. Tight, there are only small gathers at the seams (Ric, 2026-12-31: "Avoid the crumpled plastic appearance")
      #define CREASE(q) ((flatN(vec2((q).y*15.+i*3.7,dr*5.),7)-.5)*near*(.0045+.012*(lax.x+lax.y))*fine+(flatN(vec2((q).x*7.5+.9*sin((q).y*1.3+i),(q).y*1.1),3)-.5)*.075*lax.x+(flatN(vec2((q).x*1.2,(q).y*7.+.8*sin((q).x*2.1)),5)-.5)*.070*lax.y+(flatN(vec2((q).y*2.3+(q).x*1.6,(q).x*2.7-(q).y*.5)+9.,3)-.5)*.004)
      h0=CREASE(m); h1=CREASE(m+vec2(e.y,0.)); h2=CREASE(m+vec2(0.,e.x)); if(abs(d)>1e-12){ vec3 S=(rx*my.y-ry*mx.y)/d, L=(ry*mx.x-rx*my.x)/d; S/=max(length(S),.2); L/=max(length(L),.2); n=normalize(n-S*clamp((h1-h0)/e.y,-.5,.5)-L*clamp((h2-h0)/e.x,-.6,.6)); }
      float w=max(px*.7,.0006), tape=1.-smoothstep(.0085-w,.0085+w,dr), hem=1.-smoothstep(.024-w,.024+w,(a-(k==1?.070:0.))*LONG*(k==1?1.:3.1)), end=1.-smoothstep(.018-w,.018+w,(1.-a)*LONG), seam=1.-smoothstep(.006-w,.006+w,cut), far=clamp(.0085/max(px,1e-5),0.,1.);
      vec2 sq=abs(fract(m/.0058)-.5); float weave=smoothstep(.36,.47,max(sq.x,sq.y))*smoothstep(.0030,.0009,px), sewn=smoothstep(.0030,.0009,px)*step(.42,fract((dr<cut?m.y:m.x)*190.))*(smoothstep(.0014,.0004,abs(dr-.0062))+smoothstep(.0014,.0004,abs(cut-.0042))+smoothstep(.0014,.0004,abs((a-(k==1?.070:0.))*LONG*(k==1?1.:3.1)-.020)));
      float worn=flatN(m*vec2(1.9,.55)+3.,5)*.6+flatN(m*vec2(6.5,1.8),11)*.4; c*=(.84+.32*worn)*(1.+.20*weave); c=mix(c,vec3(.20,.155,.12),smoothstep(.5,1.,worn+.25*smoothstep(.6,1.,a)+.2*near)*.10);
      c*=1.-.30*exp(-dr/.018); c=mix(c,c*.45+.008,max(tape*far*(even_?1.:.6),seam*.8)); c=mix(c,vec3(.030,.030,.033),end);
      if(k==1){ float v=s*.5, q=fract(v), g=uDye.w>.5?0.:mod(floor(v),2.);      // cells 2, 4 and 6 breathe through the bottom too: a slot across the cell behind a hood of cloth, black net inside
        float y=(a-.240)*LONG, hole=g*step(.030,min(q,1.-q))*smoothstep(-w,w,y)*smoothstep(-w,w,.200-y), rim=g*(1.-smoothstep(.014-w,.014+w,abs(abs(y-.100)-.112)))*step(.018,min(q,1.-q)); c=mix(c,vec3(.075,.077,.085),rim); c=mix(c,mix(vec3(.0035),c*.55,smoothstep(.115,.050,y)*.8),hole); through*=1.-.85*hole; rib=hole;
        if(even_) for(int j=0;j<4;j++){ float y=abs(a-(j==0?.094:j==1?.310:j==2?.531:.750))*LONG; c=mix(c,vec3(.15,.145,.135),step(dr,.010)*step(y,.045)); } }
      else { vec2 q=vec2(abs(s-mid)*HW,abs(a-.945)*LONG); float in_=max(q.x-.17,q.y-.13); c=mix(c,c*.5+.012,1.-smoothstep(.006-w,.006+w,abs(in_)));      // the pocket on the tail that the lines are stowed in, and the tapes the bridle is sewn to
        q=vec2(abs(s-mid)*HW,abs(a-.36)*LONG); c=mix(c,vec3(.11,.105,.10),step(min(abs(q.x-q.y*.5),abs(q.x+q.y*.5)),.011)*step(q.y,.19)); }
      c=mix(c,vec3(.40,.385,.35)*(.75+.4*worn),hem); c+=vec3(.42,.38,.32)*sewn*.30; seen=(1.-.62*(1.-smoothstep(.009,.020+px,dr))*(even_?1.:.7))*(1.-.6*max(hem,end))*(1.-.5*seam)*(.88+.24*worn);
      if(inside){ deepIn=mix(.55,.05,smoothstep(0.,.22,a-(k==1?.07:0.))); seen*=.35; deepIn=mix(deepIn,.75,day); seen=mix(seen,.85,day); } }
    else if(k==2){ c=vec3(.030,.031,.036); c=mix(c,vec3(.40,.385,.35)*.8,1.-smoothstep(.005,.008,a)); deepIn=mix(.6,.05,smoothstep(0.,.20,a)); seen=.25; if(uDye.w>.5) c=mix(c,uDye.rgb*.7,day); deepIn=mix(deepIn,.65,day); seen=mix(seen,.7,day); c=mix(c,above*.8,smoothstep(.15,.5,vS.z)); through=c; }      // through a rip the daylight gets in, and shows the ribs

    else { float hem=k==4?smoothstep(.93,.95,vT.x):0., y=9.; for(int j=0;j<4;j++) y=min(y,abs(a-(j==0?.094:j==1?.310:j==2?.531:.750))*LONG); c=k==4?vec3(.024,.024,.027):DYED(panel(3.5,a*.9+.05,true,other)); c=mix(c,vec3(.11,.105,.10),max(hem,k==4?step(y,.010):0.)); vec2 q=vec2(vT.x*.35,a*LONG); float w1=flatN(q*vec2(4.,9.),5)-.5; n=normalize(n+vec3(w1*.25,(flatN(q*vec2(9.,5.)+4.,7)-.5)*.3,0.)); through=c; seen=1.-.6*hem; if(k==4) inside=false; else if(inside) deepIn=.1; } }
  else if(uWing>=0.&&vK>7.5){ if(max(vC.r,vC.g)<.5){      // a slider, from where on it a point is (nine.js: SLIDER, HEM): a hole in the cloth inside each ring, a hem of folded tape sewn down twice, and ripstop
    vec2 m=vT*vec2(.946,.370), e=min(m,vec2(.946,.370)-m); float px=max(length(rx),length(ry)), in_=min(e.x,e.y), eye_=length(e-.026); if(eye_<.0135) discard; float hem=1.-smoothstep(.0215,.0215+px,in_), fine=smoothstep(.0030,.0009,px); vec2 sq=abs(fract(m/.0055)-.5);
    c*=mix(1.+.22*fine*smoothstep(.36,.47,max(sq.x,sq.y)),.62,hem); c*=1.-.35*smoothstep(.0016+px,.0006,abs(in_-.0235)); c=mix(c,vec3(.30,.29,.27),fine*step(.35,fract((e.x<e.y?m.y:m.x)/.0034))*(1.-smoothstep(.0004,.0008,min(abs(in_-.0190),abs(in_-.0050))))); c*=.90+.2*flatN(m*vec2(14.,22.),6); } }
  else if(uWing>=0.&&vK>6.5){      // the pilot chute: eight gores of black nylon with taped seams, and under its widest part a skirt of open net down to where the line is tied
    vec3 q=vE-vec3(.0,3.59,4.48); vec3 up=vec3(-.061,.9944,.0864); float high=dot(q,up), px=max(length(rx),length(ry)); vec3 f=q-up*high; float g=atan(f.x,dot(f,normalize(cross(up,vec3(1.,0.,0.)))))/6.2832*8., r=length(f), seam=min(fract(g),1.-fract(g))/8.*6.2832*r; bool net=high<.43;
    vec2 sq=abs(fract(vec2(g*r*.785,high)/(net?.0042:.0058))-.5); c=net?vec3(.030,.030,.033):vec3(.020,.020,.022)*(.8+.5*flatN(vec2(g*1.5,high*9.),8)); if(net) c=mix(c,vec3(.10,.10,.105),.35*smoothstep(.0030,.0010,px)*smoothstep(.30,.36,max(sq.x,sq.y))); else c*=1.+.25*smoothstep(.36,.47,max(sq.x,sq.y))*smoothstep(.0030,.0009,px);
    c=mix(c,vec3(.115,.11,.105),1.-smoothstep(.007,.009+px,seam)); c=mix(c,vec3(.33,.315,.29),1.-smoothstep(.009,.012+px,abs(high-.435))); if(net&&seam>.009) open=.42; }
  bool link_=uWing>=0.&&vK>2.5&&vK<3.5&&vT.x>.35;
  if(link_&&vT.y>.2){ float px=max(length(rx),length(ry)); if(vT.y>.6) c*=1.+.35*smoothstep(.0012,.0004,px)*sin(vP.y*4500.); else if(vT.y>.3&&vT.y<.4){ vec2 m=vec2(abs(abs(vE.x)-5.),-vE.z)*.01; float near_=smoothstep(.0012,.0004,px); c*=.8+.45*flatN(m*vec2(420.,420.),7); c=mix(c,vec3(.17,.155,.13),near_*(1.-smoothstep(.0004,.0008,abs(m.x-.0112)))*step(.38,fract(m.y/.0046))*step(.022,m.y)*step(m.y,.094)); } }      // the stowed toggle: hide, with a row of stitches down each side
  bool steel=min(vC.r,min(vC.g,vC.b))>.36&&(uWing<0.?k==7:vK>2.5&&vK<3.5||vK>7.5);
  if(uWing<0.&&k==6&&vT.x>1.03) webbing(vec2((vT.x-1.055)*WEB,vT.y),rx,ry,c,n);      // the straps: pack.py lays their pictures one turn over from the cloth's
  else if(uWing>=0.&&vK>2.5&&vK<3.5&&!steel&&!link_){ float x=dot(vec2(abs(vE.x),vE.y)-vec2(.1135,.0057)-(vE.z-.0149)*vec2(.222,.165),vec2(.9,.436)); if(vE.z<.08&&abs(x)>mix(.0140,.0232,smoothstep(.010,.034,vE.z))) discard; if(vE.z>.27) x=dot(vE.xy-vec2(sign(vE.x)*(.1135+(vE.z-.0149)*.222),vE.y<.045+(vE.z-.27)*.12?.020:.074+(vE.z-.27)*.35),vec2(sign(vE.x)*.9,.436)); webbing(vec2(x+.0219,vE.z),rx,ry,c,n); }      // the risers, drawn in at the foot where they go to the ring
  float sun=shade(vP,g,texture(uL,vP.xz/uSize).r); vec3 l=steel?steelLight(c,n,sun):bodyLight(c,n,n,sun,uWing>=0.||(k==7&&vC.g<.3)?8:k);      // of the parts with no picture only the pale ones are steel: the dark ones are his soles, laces and leather, and shone like chrome
  if(uWing>=0.&&vK>.5&&vK<6.5) l+=c*beam()*max(-dot(n,uLit),0.)*sun*.35;
  else if(uWing>=0.&&!steel){ if(vK>.5) through=c; l*=mix(deepIn,1.,smoothstep(.15,.5,vS.z)*step(vK,.5)); float gray=dot(through,vec3(.3,.5,.2)); vec3 deep=max(mix(vec3(gray),through,1.35),0.); float to=max(dot(normalize(vR),uLit),0.); l+=deep*beam()*max(-dot(n,uLit),0.)*max(sun,.35)*seen*(.55+1.3*pow(to,6.)); l+=deep*sky(vec3(0,1,0))*max(-n.y,0.)*.20*seen; }      // the sun and the sky come through the cloth, deeper in color and by way of both skins underneath, and the ribs show as dark bars
  l=air(l,vP); if(open>0.){ vec3 d=normalize(vR); l=mix(l,sky(vec3(d.x,max(d.y,.02),d.z)),open*mix(.3,1.,smoothstep(-.12,.02,d.y))); }      // net this fine is a gray veil from where he hangs: the sky through it, and less of it against the ground
  o=vec4(tone(l),1.); }`;
const DARK_FS = `#version 300 es
precision highp float; void main(){}`;
const DARK_LEAF_FS = `#version 300 es
precision highp float; uniform sampler2D uLeaf; in vec3 vU; void main(){ if(vU.z>-.5&&texture(uLeaf,vU.xy).a<.35) discard; }`;

const FULL_VS = `#version 300 es
out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;
/* Smooths the stairs along edges, on the finished picture: finds which way an edge runs from how bright the four corners are, and mixes a few dots along it. This is the short form of Timothy
   Lottes' FXAA (NVIDIA, 2009), written out again here. It costs well under a millisecond, where the card's own way doubled the frame */
const SOFT_FS = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uPic; uniform vec2 uPx;
float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
void main(){
  vec3 m=textureLod(uPic,vU,0.).rgb; float a=lum(textureLod(uPic,vU+vec2(-.5,-.5)*uPx,0.).rgb), b=lum(textureLod(uPic,vU+vec2(.5,-.5)*uPx,0.).rgb), c=lum(textureLod(uPic,vU+vec2(-.5,.5)*uPx,0.).rgb), d=lum(textureLod(uPic,vU+vec2(.5,.5)*uPx,0.).rgb), e=lum(m);
  float lo=min(e,min(min(a,b),min(c,d))), hi=max(e,max(max(a,b),max(c,d))); if(hi-lo<max(.045,hi*.14)){ o=vec4(m,1.); return; }
  vec2 way=vec2(c+d-a-b,a+c-b-d); float cut=max((a+b+c+d)*.03,.008), big=1./(min(abs(way.x),abs(way.y))+cut); way=clamp(way*big,-6.,6.)*uPx;
  vec3 A=.5*(textureLod(uPic,vU-way/6.,0.).rgb+textureLod(uPic,vU+way/6.,0.).rgb), B=A*.5+.25*(textureLod(uPic,vU-way*.5,0.).rgb+textureLod(uPic,vU+way*.5,0.).rgb); float l=lum(B); o=vec4(l<lo||l>hi?A:B,1.); }`;
// Clouds are drawn on their own at half the screen's width and height, then laid on the sky: at full size they took 6 ms of a frame, and they are soft anyway
const CLOUD_FS = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform mat4 uInv; uniform sampler2D uFbm;
${AIR}${CLOUD}
#define STEPS 34
float thick(vec3 p,float l){                                              // how much cloud is at this point: tall in the middle of a heap, its flat foot at one height, its sides eaten into
  float h=(p.y-CLOUD0)/CLOUD1; if(h<0.||h>1.) return 0.; float m=heap(p.xz,l); if(m<-.02) return 0.;
  vec2 q=p.xz+uDrift; float a=textureLod(uFbm,(q/420.+p.y*vec2(.0031,.0023))/128.,l).r-.47, b=textureLod(uFbm,(q.yx/118.+p.y*vec2(-.0079,.0091))/128.,l).r-.47;
  float e=l<1.5?textureLod(uFbm,(q/37.+p.y*vec2(.021,-.026))/128.,l).r-.47:0.; return clamp((m*7.5+a*.95+b*.60+e*.17-h*1.15-.10*(1.-smoothstep(0.,.10,h)))*2.8,0.,1.); }
vec4 clouds(vec3 d){                                                      // color, and how much of the sky shows through
  float up=1.-smoothstep(3500.,4200.,uEye.y); if(d.y<.022||up<=0.) return vec4(0,0,0,1);
  float t=(CLOUD0-uEye.y)/d.y, far=min(CLOUD1/d.y,5200.), dt=far/float(STEPS), l=clamp(log2(t/7000.),0.,5.), T=1.; vec3 c=vec3(0); float at=0.; bool in0=false;
  t+=dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float high=smoothstep(.12,.40,uSun.y), s=max(dot(d,uLit),0.), night=1.-smoothstep(-.20,.03,uSun.y); vec3 sunny=beam()*mix(vec3(1.),vec3(1.25,1.38,1.50),high)*(mix(2.3,1.75,high)+1.6*pow(s,9.)), open=sky(vec3(0,1,0)); open=mix(open,vec3(dot(open,vec3(.3,.5,.2))),.45)*(mix(1.05,2.1,high)+1.2*night);
  for(int i=0;i<STEPS;i++){ vec3 p=uEye+d*t; float k=thick(p,l); if(k>.02){ if(!in0){ in0=true; t-=dt*.6; dt*=.55; continue; }      // the first time it meets cloud it goes back and looks closer, or the edge shows its steps
      float e=1.-exp(-k*dt*.0125), h=(p.y-CLOUD0)/CLOUD1;
      float in1=thick(p+uLit*110.,l)*110.+thick(p+uLit*300.,l+.5)*260.; vec3 q=sunny*(.80*exp(-in1*.011)+.20*exp(-in1*.0025))+open*mix(.62,1.,h)+vec3(.30,.17,.11)*(1.-h)*.5*high;
      c+=T*e*q; at+=T*e*t; T*=1.-e; if(T<.02) break; } t+=dt; }
  if(T>.995) return vec4(0,0,0,1); at/=1.-T; float haze=1.-exp(-at*.000030); c=mix(c,sky(vec3(d.x,max(d.y,.015),d.z))*(1.-T),haze); float on=up*smoothstep(.022,.06,d.y); return vec4(c*on,mix(1.,T,on)); }
void main(){ vec4 a=uInv*vec4(vU*2.-1.,1.,1.), c=clouds(normalize(a.xyz/a.w)); o=vec4(clamp(c.rgb/9.,0.,1.),c.a); }`;
// Dust he raises (dust.js): soft puffs that face the eye, lit by the sun or in its shadow like the ground they came from, and thinned out where they meet it so no edge shows
const DUST_VS = `#version 300 es
precision highp float; precision highp sampler2DArrayShadow; layout(location=0) in vec4 aP; layout(location=1) in vec4 aK; layout(location=2) in vec4 aC; uniform float uDot; out vec2 vQ,vS; flat out float vG; out vec3 vL; out float vA,vH; uniform mat4 uVP; uniform sampler2DArrayShadow uShade; uniform mat4 uShadeM[3]; uniform vec3 uShadeO[3];
${AIR}
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 to=aP.xyz-uEye; float d=length(to); vec3 r=normalize(cross(to,vec3(0,1,0))+vec3(1e-5,0,0)), u=normalize(cross(r,to)), w; vG=aC.w; float wide=vG>.5?max(aP.w,d*uDot*.75):aP.w; w=aP.xyz+(vG>.5?(r*q.x+u*q.y)*wide:vec3(0,wide*.25,0)+(r*q.x+u*q.y*.68)*wide);      // dust lies low and wide. A grain is never under a dot across, but fades instead
 
  float s=0.; for(int k=0;k<4;k++){ vec4 m=uShadeM[0]*vec4(to+vec3(0,.10+.12*float(k),0)+uShadeO[0],1.); vec3 p=m.xyz*.5+.5; s+=max(abs(m.x),abs(m.y))<.96?texture(uShade,vec4(p.xy,0.,p.z-.0002)):1.; } s*=.25;
  float night=1.-smoothstep(-.20,.03,uSun.y), ahead=pow(max(dot(normalize(to),uLit),0.),4.); float grey=dot(aC.rgb,vec3(.3,.55,.15)); vec3 c=mix(vG>.5?aC.rgb*(.75+.5*fract(aK.z*5.7)):aC.rgb*.96,grey*vec3(1.3,1.35,1.45),night*.6), up=sky(vec3(0,1,0))*(1.+2.4*night);      // against the sun it lights up
  vL=c*(beam()*s*(1.0+1.3*ahead)+mix(up,vec3(dot(up,vec3(.3,.5,.2))),.6)*1.15); vQ=q; vS=vec2(aK.z,aK.w); vA=vG>.5?aK.y*min(1.,aP.w*aP.w/(wide*wide)*1.6):aK.y*smoothstep(.25,.9,d-aP.w*.4); vH=w.y-aK.x; gl_Position=uVP*vec4(w-uEye,1.); }`;
const DUST_FS = `#version 300 es
precision highp float; in vec2 vQ,vS; flat in float vG; in vec3 vL; in float vA,vH; out vec4 o; uniform sampler2D uFbm;
${AIR}
void main(){ float l=dot(vQ,vQ); if(l>1.) discard; if(vG>.5){ o=vec4(tone(vL*(1.1-.5*l))*vA,vA); return; } float a=cos(vS.x),b=sin(vS.x); vec2 t=mat2(a,b,-b,a)*vQ*.055+vec2(fract(vS.x*7.3),fract(vS.x*3.1)); float n=texture(uFbm,t).r+.6*texture(uFbm,t*2.7+.3).r;
  float k=vA*smoothstep(1.,.05,l)*smoothstep(.42+.30*vS.y,1.05+.1*vS.y,n+.35*(1.-l))*smoothstep(0.,.10,vH); k=.55*(1.-exp(-2.2*k)); o=vec4(tone(vL)*k,k); }`;
// The camera. LENS: the finished frame is copied, what is very bright in it is spread out through smaller and smaller pictures, and that glow is laid back over it. The same small
// pictures say how bright the view is, and the eye opens or closes to it over a second or so. uDo: 0 take what is bright, 1 shrink, 2 grow, 3 lay it on, 4 how bright is it
const LENS_FS = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uPic; uniform vec2 uPx; uniform int uDo; uniform float uMuch;
vec3 glow(vec3 c){ float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)); return c*(smoothstep(.80,1.,hi)*.55+3.5*smoothstep(.975,1.,lo)); }
void main(){ vec4 a=texture(uPic,vU+uPx*vec2(-1.,-1.)),b=texture(uPic,vU+uPx*vec2(1.,-1.)),c=texture(uPic,vU+uPx*vec2(-1.,1.)),d=texture(uPic,vU+uPx);
  if(uDo==0){ vec4 m=(a+b+c+d)*.25; o=vec4((glow(a.rgb)+glow(b.rgb)+glow(c.rgb)+glow(d.rgb))*.25/4.,dot(m.rgb,vec3(.3,.55,.15))); return; }      // a quarter, to fit in plain bytes where there is nothing better
  vec4 q=(a+b+c+d)*.25; if(uDo==1){ o=q; return; } if(uDo==4){ o=vec4(q.a); return; }
  if(uDo==2){ q=q*.5+texture(uPic,vU)*.5; o=vec4(q.rgb*uMuch,0.); return; }
  vec3 g=q.rgb*4.*uMuch; o=vec4(1.-exp(-g),1.); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform mat4 uInv; uniform sampler2D uMilky,uPuffs; uniform mat3 uGal; uniform vec3 uPole;
${AIR}
void main(){ vec4 a=uInv*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w); vec3 c=sky(vec3(d.x,max(d.y,.0),d.z));
  c+=sunColor()*18.*smoothstep(.99994,.99998,dot(d,uSun));
  if(uSun.y<.02){ float l=-dot(d,uSun), disc=smoothstep(.99994,.99996,l), dark=1.-smoothstep(-.24,-.08,uSun.y);
    if(dark>0.){ vec3 g=uGal*d, w=textureLod(uMilky,vec2(.5-atan(g.y,g.x)/6.2831853,.5-asin(clamp(g.z,-1.,1.))/3.1415927),0.).rgb;      // really a full moon hides most of the Milky Way; here it is let through
      c+=pow(w,vec3(1.7))*vec3(.62,.66,.80)*.8*dark*smoothstep(.0,.30,d.y)*(1.-smoothstep(.72,1.,l)); }
    vec3 x=normalize(cross(uSun,uPole)), y=cross(uSun,x); vec2 v=vec2(dot(d,x),dot(d,y))*150.; float sea=smoothstep(-.2,.5,sin(v.x*3.1+1.)*sin(v.y*2.7+.6)+.5*sin(v.x*6.3-v.y*4.));
    c=mix(c,vec3(2.6,2.55,2.35)*(1.-.42*sea),disc*smoothstep(-.02,.10,-uSun.y)); }
  if(uEye.y<4200.&&d.y>.015){ vec2 h=.8/vec2(textureSize(uPuffs,0)); vec4 q=(texture(uPuffs,vU+h*vec2(.5,1.))+texture(uPuffs,vU+h*vec2(-1.,.5))+texture(uPuffs,vU+h*vec2(-.5,-1.))+texture(uPuffs,vU+h*vec2(1.,-.5)))*.25; c=c*q.a+q.rgb*9.; }      // four looks round the point, or the edges come out in steps
  o=vec4(tone(c)+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.); }`;
// the real stars, a point each
const STAR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec2 aV; uniform mat4 uVP; uniform mat3 uHeaven; uniform vec3 uSun,uLit,uEye; uniform float uPix; uniform sampler2D uFbm; out vec3 vC;
${CLOUD}
void main(){ vec3 d=uHeaven*normalize(aP); float mag=aV.x*10.2-2., bv=aV.y*2.55-.5, y=max(d.y,.02);
  float b=2.7*pow(10.,-.25*(mag-1.)-.06*(1./y-1.))*(1.-smoothstep(-.24,-.08,uSun.y))*(1.-smoothstep(.9990,.9998,-dot(d,uSun)))*(1.-.6*pow(max(-dot(d,uSun),0.),30.));     // dimmer low down, through more air
  b*=mix(1.,1.-smoothstep(-.01,.05,heap(uEye.xz+d.xz*(CLOUD0+250.-uEye.y)/y,0.)),(1.-smoothstep(3500.,4200.,uEye.y))*smoothstep(.022,.06,d.y));      // not through a cloud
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
uint at(int x,int y){ return (hashU(x,y,11)>>16)|(hashU(x,y,12)&0xffff0000u); }
void main(){ ivec2 q=ivec2(gl_FragCoord.xy)-8; o=uvec4(at(q.x,q.y),at(q.x+1,q.y),at(q.x,q.y+1),at(q.x+1,q.y+1)); }`;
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
async function loadSkins(dir, got) {
  const px = async (f) => { const r = await bring(dir, f, got), b = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = new OffscreenCanvas(b.width, b.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height).data; };
  const N = 1024, n = N * N, NAMES = ["wall", "beds", "slick", "gravel", "crust", "soil", "talus", "grain", "face", "broken", "ledge", "grit"], high = new Uint8Array(n * 4), color = new Uint8Array(n * 4 * NAMES.length), shape = new Uint8Array(n * 2 * NAMES.length);
  await Promise.all(NAMES.map(async (name, k) => {
    const [a, b] = await Promise.all([px(name + ".webp"), px(name + "-shape.webp")]), o = n * 4 * k, q = n * 2 * k;
    for (let i = 0; i < n; i++) { color[o + i * 4] = a[i * 4]; color[o + i * 4 + 1] = a[i * 4 + 1]; color[o + i * 4 + 2] = a[i * 4 + 2]; color[o + i * 4 + 3] = b[(n * 2 + i) * 4]; shape[q + i * 2] = b[i * 4]; shape[q + i * 2 + 1] = b[(n + i) * 4]; }
    if (k > 7) for (let i = 0; i < n; i++) high[n * (k - 8) + i] = b[(n * 3 + i) * 4];      // only the scans have a height
  }));
  const [sky, milky] = await Promise.all(["stars.bin", "milkyway.webp"].map(async (f) => { const r = await bring(dir, f, got); return f === "stars.bin" ? r.arrayBuffer() : createImageBitmap(await r.blob()); }));
  const leaf = await bring(dir, "leaves.webp", got);
  return { N, deep: NAMES.length, color, shape, high, stars: sky, milky, leaves: await createImageBitmap(await leaf.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }) };
}

// one bit of a 4 by 4 pattern of dots numbered 0 to 15, scattered so that any run of them is spread evenly (see "Blending" in makeLand)
const DOT_FS = `#version 300 es
precision highp float; uniform int uBit; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)&3; int q=p.x^p.y, v=((q&1)<<3)|((p.y&1)<<2)|(q&2)|((p.y&2)>>1); if(((v>>uBit)&1)==0) discard; o=vec4(0.); }`;

/** The canvas and every shader, before there is a map: the shaders take many seconds the first time (or after any change to one), so they are made while
    the map comes down. ready() waits for them without holding the page still. */
/* What the computer is asked to do (Ric, 2027-01-01: "needs to be able to run on shitty computers"). The land is the same land on all of them: rock.js is never told which one it is, and what
   he stands on is worked out apart from what is drawn. near, mid, far: how many tiles off each size of rock reaches: the fine ones, the 2.75 m one (what a far tower's outline is made of) and the 5.5 m one. things: how far off stones and plants are drawn. sharp, floor: dots to a point, at
   most and at least. late: a frame longer than this, seconds, is too slow. plain: the short ground shader for good. simple: no glow, no hollows, 9 cm cubes. low: textures
   less sharp at a slant. soft: edges smoothed over the finished picture (SOFT_FS) in place of by the card, which took as long as all the rest of a frame (README, "Speed") */
const QUALITY = {
  lowest: { name: "Lowest", about: "For old laptops. Plain rock, softer picture.", low: true, simple: true, plain: true, near: 1.6, mid: 2.8, far: 3, things: 0.4, shadow: 1024, sharp: 0.75, floor: 0.45, late: 0.0195, early: 0.0175, keep: 800 },
  low: { name: "Low", about: "Real rock textures, made for 60 frames a second.", low: true, soft: true, simple: true, near: 2, mid: 3, far: 3.4, things: 0.7, shadow: 2048, sharp: 1, floor: 0.6, late: 0.0195, early: 0.0175, keep: 1100 },
  medium: { name: "Medium", about: "Sharper ground, and more of it up close.", low: false, soft: true, simple: true, near: 2.1, mid: 3.2, far: 4.5, things: 1, shadow: 2048, sharp: 1.25, floor: 0.65, late: 0.0215, early: 0.018, keep: 1400 },
  high: { name: "High", about: "Deep rock, glow, fine rock farther out.", low: false, soft: true, simple: false, near: 2.3, mid: 3.4, far: 6, things: 1, shadow: 2048, sharp: 2, floor: 0.7, late: 0.0215, early: 0.018, keep: 1900 },
  ultra: { name: "Ultra", about: "Everything, as far as it goes. Needs a strong graphics card.", low: false, simple: false, near: 3, mid: 4, far: 8, things: 1.3, shadow: 3072, sharp: 2, floor: 0.8, late: 0.036, early: 0.030, keep: 2800 },
};

function openLand(canvas, q_ = QUALITY.high, phone = false) {
  const low = q_.low, simple = q_.simple || phone;
  const gl = canvas.getContext("webgl2", { antialias: !low && !q_.soft && !phone, alpha: false, stencil: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("This browser can't draw in 3D (it has no WebGL 2).");
  // They are handed over one at a time, the next once the card has taken the last (a fence says so without waiting), and none is asked after until all are.
  // All at once, the whole browser stood still behind them for ten seconds (Ric, 2026-12-30: "sometimes my browser frezes at 54%"); asked after early, so did the page
  // The four that paint the ground take 34 seconds and more each the first time, and the other sixteen under half that together (2026-12-30). So those four go last, each with a
  // short one (QUICK) to stand in: the map opens once all the rest are made, and changes to the full ones, all four at once, when they are. Made before, they are waited for
  const side = gl.getExtension("KHR_parallel_shader_compile"), started = [], big = [], queue = [], bigQueue = [], program = (vs, fs, late = false) => {
    const p = gl.createProgram(), u = {}, parts = []; (late ? big : started).push({ p, u, parts, size: fs.length }); (late ? bigQueue : queue).push(() => {
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, (simple ? fs.replace("DEEP 1.", "DEEP 0.").replace("STEPS 34", "STEPS 18") : fs)]]) {
      const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k);
      gl.attachShader(p, k); parts.push(k);
    }
    gl.linkProgram(p); }); return { p, u };
  };
  const checked = (list = started) => { for (const go of queue.splice(0)) go(); for (const { p, u, parts } of list.splice(0)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("Shader: " + (parts.map((k) => gl.getShaderInfoLog(k)).find(Boolean) || gl.getProgramInfoLog(p)));
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = gl.getUniformLocation(p, a.name); }
  } };
  const full = [], ground = (vs, fs) => { if (q_.plain) return program(vs, fs.replace(SKIN, () => QUICK)); if (!side) return program(vs, fs); const it = program(vs, fs.replace(SKIN, () => QUICK)); full.push([it, program(vs, fs, true)]); return it; };      // a browser that can't say when one is made gets the full ones, as they come
  const tileP = ground(TILE_VS, TILE_FS), rockP = ground(ROCK_VS, ROCK_FS), fineP = simple ? rockP : ground(ROCK_VS, FINE_FS), stoneP = program(THING_VS, STONE_FS), leafP = program(THING_VS, LEAF_FS);
  const tileD = program(TILE_VS, DARK_FS), rockD = program(ROCK_VS, DARK_FS), holeP = ground(ROCK_VS, HOLE_FS), holeD = program(ROCK_VS, HOLE_D), stoneD = program(THING_VS, DARK_FS), leafD = program(THING_VS, DARK_LEAF_FS);
  const skyP = program(FULL_VS, SKY_FS), cloudP = program(FULL_VS, CLOUD_FS), lensP = program(FULL_VS, LENS_FS), dustP = program(DUST_VS, DUST_FS), softP = q_.soft && !phone ? program(FULL_VS, SOFT_FS) : null, starP = program(STAR_VS, STAR_FS), normP = program(FULL_VS, NORMAL_FS), lightP = program(FULL_VS, LIGHT_FS), fbmP = program(FULL_VS, FBM_FS), seedP = program(FULL_VS, SEED_FS), dotP = program(FULL_VS, DOT_FS), bodyP = program(BODY_VS, BODY_FS), bodyD = program(BODY_VS, DARK_FS);
  const total = started.length + big.length, wait = (ms) => new Promise((r) => setTimeout(r, ms)); const all = started.reduce((a, q) => a + q.size, 0); let taken = 0, done = 0;      // done: counted by length, for the few long ones take nearly all the time
  const handed = (async () => {
    while (queue.length + bigQueue.length && !gl.isContextLost()) {
      (queue.shift() || bigQueue.shift())(); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
      for (let i = 0; i < 1500 && f && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await wait(20);
      gl.deleteSync(f); taken++; await wait(40);
    }
  })();
  const made = () => 0.3 * taken / total + 0.7 * done / all;         // how far along, 0 to 1
  // A browser that can't say which are done has to be asked for one at a time, with a breath between
  const state = { full: false, before: null, far: () => (state.full ? 1 : done >= all && side ? big.reduce((a, { p, size }) => a + (gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR) ? size : 0), 0) / Math.max(1, big.reduce((a, q) => a + q.size, 0)) : 0) };      // full: the ground is painted with the full shaders. before: called just before they take over
  const ready = async (tell = () => {}) => {
    let on = true; const telling = (async () => { while (on) { tell(made()); await wait(100); } })();
    await handed;
    if (side) while (!gl.isContextLost()) { done = started.reduce((a, { p, size }) => a + (gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR) ? size : 0), 0); if (done >= all) break; await wait(100); }
    else for (const { p, size } of started) { await wait(30); gl.getProgramParameter(p, gl.LINK_STATUS); done += size; }
    on = false; await telling;      // before anything can fail, or its message is written over with the number
    const isMade = () => big.every(({ p }) => gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR)), change = () => { checked(big); for (const [it, f] of full) { const was = it.p; it.p = f.p; it.u = f.u; gl.deleteProgram(was); } state.full = true; };
    checked(); if (!big.length) state.full = true; if (big.length) { for (let i = 0; i < 25 && !isMade(); i++) await wait(100);
      if (isMade()) change(); else (async () => { while (!gl.isContextLost() && !isMade()) await wait(250); if (!gl.isContextLost()) { await state.before?.(); change(); } })().catch((e) => { state.full = true; console.error(e); }); }      // if they fail, the short ones stay
  };
  return { gl, ready, made, checked, state, programs: { tileP, rockP, fineP, stoneP, leafP, tileD, rockD, holeP, holeD, stoneD, leafD, skyP, starP, normP, lightP, fbmP, seedP, dotP, bodyP, bodyD, cloudP, lensP, dustP, softP } };
}

function makeLand(canvas, map, skins, q_ = QUALITY.high, phone = false, opened = openLand(canvas, q_, phone)) {
  const low = q_.low, simple = q_.simple || phone;      // low: for 60 frames a second on a modest card (README, "Speed")
  const { gl } = opened, { width: W, height: H, spacing: CELL } = map.info, N = 64; opened.checked();
  const { tileP, rockP, fineP, stoneP, leafP, tileD, rockD, holeP, holeD, stoneD, leafD, skyP, starP, normP, lightP, fbmP, seedP, dotP, bodyP, bodyD, cloudP, lensP, dustP, softP } = opened.programs;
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
  const SHADOW = Math.min(q_.shadow, gl.getParameter(gl.MAX_TEXTURE_SIZE)), RAD = [38, 150, 720], lw = W >> 1, lh = H >> 1;
  const shadeT = gl.createTexture(); gl.bindTexture(TA, shadeT); gl.texStorage3D(TA, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 4);      // three for the land, one for the person
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(TA, k, v);
  // each dot of chance holds the four numbers flatN needs: its own, and those one step across, one down, and both. One look in place of four
  const four = new Float32Array(65536 * 4); for (let i = 0; i < 65536; i++) [0, 131, 7919, 8050].forEach((o, k) => { four[i * 4 + k] = ROCK.P[(i + o) & 65535]; });
  const chance = texture(256, 256, gl.RGBA32F, gl.RGBA, gl.FLOAT, four, false, gl.REPEAT); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // half floats where full ones can't be smoothed: coarser steps, but it still draws
  const half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), sw = Math.ceil(map.size[0] / ROCK.SLAB) + 18, sh = Math.ceil(map.size[1] / ROCK.SLAB) + 18;
  const seeds = gl.createTexture(); gl.bindTexture(T2, seeds); gl.texStorage2D(T2, 1, gl.RGBA32UI, sw, sh); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T2, k, gl.NEAREST);
  const T = {
    uSeeds: [T2, seeds], uFbm: [T2, texture(2048, 2048, half ? gl.R16F : gl.R8, gl.RED, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null, true, gl.REPEAT)],
    uH: [T2, texture(W, H, fine ? gl.R32F : gl.R16F, gl.RED, gl.FLOAT, map.z, false)], uN: [T2, texture(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, true)], uL: [T2, texture(lw, lh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, true)],
    uMarks: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.marks, true)], uRock: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.rock, false)], uLift: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map.lift, false)],
    uNoise: [T2, texture(256, 256, gl.R8, gl.RED, gl.UNSIGNED_BYTE, dots(), true, gl.REPEAT)], uChance: [T2, chance], uLeaf: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, skins.leaves, true, gl.CLAMP_TO_EDGE)],
    uMilky: [T2, texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, skins.milky, false, gl.CLAMP_TO_EDGE)],
    uSkin: [TA, stack(gl.RGBA8, gl.RGBA, skins.color)], uShape: [TA, stack(gl.RG8, gl.RG, skins.shape)], uHigh: [TA, stack(gl.R8, gl.RED, skins.high, 4)], uShade: [TA, shadeT],
  };
  T.uPuffs = [T2, gl.createTexture()]; let puffW = 0, puffH = 0;      // the clouds' own picture (CLOUD_FS), made again when the screen changes size
  T.uPic = [T2, gl.createTexture()];
  const UNIT = Object.fromEntries(Object.keys(T).map((k, i) => [k, i]));
  const bindAll = () => { for (const k in T) { gl.activeTexture(gl.TEXTURE0 + UNIT[k]); gl.bindTexture(T[k][0], T[k][1]); } };
  const use = (pr) => { gl.useProgram(pr.p); for (const k in T) if (pr.u[k]) gl.uniform1i(pr.u[k], UNIT[k]); if (pr.u.uSize) gl.uniform2fv(pr.u.uSize, map.size); if (pr.u.uCell) gl.uniform1f(pr.u.uCell, CELL); if (pr.u.uDrift) gl.uniform2fv(pr.u.uDrift, drift); if (pr.u.uExpose) gl.uniform1f(pr.u.uExpose, lens.open); }; let drift = [0, 0];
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
  const KEEP = q_.keep, LOW = -5, TOP = 6, NEAR = 0;       // real rock at 0.17, 0.34, 0.69, 1.4, 2.8 and 5.5 m; the survey's own heights beyond that
  const cell = (l) => CELL * 2 ** l, tiles = new Map(), want = [], workers = []; let tick = 0, made = 0, waiting = 0;
  // the finest rock: cubes of 4 cm (9 on low or a phone) in a box round you, FN tiles across and two of HIGH metres tall. A new box is
  // shown only when all of it is made; until then the last one stays. Moving fast, none is asked for
  const FC = simple ? 0.0859375 : 0.04296875, FS = FC * N, FN = simple ? 4 : 6, HIGH = 8, TOL = 0.05; let shown = null, next = null, was = null, then = 0, old = null, boxAt = -1e9;
  // (45: after the rock in view, whose orders run to about 50 at every size. None of these can be shown until all 72 are made, and made first they held up everything else for three seconds)
  // Blending. Rock never swaps one level of detail for another at once: for FADE ms both are drawn, each through its own share of a pattern of dots, which passes
  // from the old to the new. The two shares fit together exactly, so nothing shows through. It is done with the stencil: no shader knows of it
  const FADE = 400, SETTLE = 900, nodes = new Map(); let nowAt = 0, fading = [];
  const share = (f, into) => (f >= 1 ? null : { k: 1 + Math.floor(Math.max(0, f) * 15), into });      // into: the new one
  let masked = null; const mask = (m) => { if (!m) { if (masked) gl.disable(gl.STENCIL_TEST); } else { if (!masked) gl.enable(gl.STENCIL_TEST); gl.stencilFunc(m.into ? gl.GREATER : gl.LEQUAL, m.k, 31); } masked = m || null; };
  const dotted = () => {                                          // puts the pattern in the stencil, a bit at a time
    gl.useProgram(dotP.p); gl.bindVertexArray(empty); gl.disable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilFunc(gl.ALWAYS, 255, 255);
    gl.stencilMask(255); gl.clear(gl.STENCIL_BUFFER_BIT); for (let b = 0; b < 4; b++) { gl.stencilMask(1 << b); gl.uniform1i(dotP.u.uBit, b); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.stencilMask(0); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST);
  };
  const touches = (b, x, z, S, m) => !!b?.tiles.length && x - m < b.b[0] && x + S + m > b.a[0] && z - m < b.b[2] && z + S + m > b.a[2];
  const box = (e) => {
    const now = performance.now(), quick = was && Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]) > 0.036 * Math.max(4, now - then); was = [...e]; then = now;      // over 36 m a second, whatever the screen's own rate
    if (quick) next = null;                                        // it would be behind you before it was made, and the workers have better to do
    const off = (b) => !b || Math.abs(e[0] - b.cx) > FS * 0.8 || Math.abs(e[2] - b.cz) > FS * 0.8 || Math.abs(e[1] - b.cy) > HIGH * 0.65;
    if (off(next || shown) && !quick) {
      const i = Math.round(e[0] / FS) - FN / 2, j = Math.round(e[2] / FS) - FN / 2, k = Math.round(e[1] / HIGH) - 1, x = i * FS, z = j * FS, y = k * HIGH, w = FN * FS, b = { a: [x, y, z], b: [x + w, y + 2 * HIGH, z + w], cx: x + w / 2, cy: y + HIGH, cz: z + w / 2, need: [] };
      if (x >= 0 && z >= 0 && x + w <= map.size[0] && z + w <= map.size[1]) {
        const [lo, hi] = span(x, z, w); if (y < hi + 6 && y + 2 * HIGH > lo - 6) for (let q = 0; q < FN; q++) for (let p = 0; p < FN; p++) for (let r = 0; r < 2; r++) b.need.push(["f" + (i + p) + "/" + (j + q) + "/" + (k + r), x + p * FS, z + q * FS, y + r * HIGH]);
        next = b;
      }
    }
    if (next) { const got = next.need.map(([id, x, z, y]) => { const t = ask(id, x, z, -9, undefined, 45 + Math.hypot(x + FS / 2 - e[0], y + HIGH / 2 - e[1], z + FS / 2 - e[2])); t.y0 = y; return t; }); if (got.every((t) => t.ready)) { next.tiles = got; if (nowAt - boxAt > FADE && !fading.some((q) => touches(next, ...q) || touches(shown, ...q))) { old = shown; shown = next; next = null; boxAt = nowAt; } } }
    if (nowAt - boxAt > FADE) old = null; for (const b of [shown, old]) if (b) for (const t of b.tiles) t.used = tick;
  };
  // a tile overhangs its own square by two cubes, so the ones next to the box have to be cut as well
  const inBox = (q, b = shown) => touches(b, q.x, q.z, cell(q.l) * N, cell(q.l) * 3);
  const TIERS = [{ cell: 2.75, every: 8, reach: 2100 }, { cell: 1.375, every: 2.2, reach: 420 }, { cell: 0.6875, every: 0.88, reach: 105 }].map((q) => ({ ...q, reach: q.reach * q_.things * (phone ? 0.8 : 1) }));
  const FINE = [[8, 45, 170, 480], [-1, 11, 45, 120], [-1, 7, 28, 60]].map((v) => v.map((d) => d * (phone ? 0.42 : 1)));         // how near each of these has to be for each level of detail
  // Patches of plants and stones far enough off are joined, 2 by 2 or 4 by 4, and drawn as one: a draw for each kind in each patch was
  // some 1,400 a frame, and most of the lag. [how many across, how far off]; each joins only where all of it is drawn alike
  const JOIN = [[[4, 480], [2, 170]], [[2, 45]], [[2, 28]]], joined = new Map(); let joins = 0;
  const join = (tier, n, a, b) => {
    const key = tier + "/" + n + "/" + a + "/" + b; let g = joined.get(key); if (g) { g.used = tick; return g; }
    const s = TIERS[tier].cell * N, of = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (a + i) * s, z = (b + j) * s; if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) continue; const t = tiles.get("t" + tier + "/" + (a + i) + "/" + (b + j)); if (!t?.ready || nowAt - t.born < FADE) return null; of.push(t); }
    if (!of.length || joins >= 1) return null; joins++;
    g = { x: a * s, z: b * s, y: of[0].y, used: tick };
    inst(g, of[0].things.map((_, k) => { const total = of.reduce((q, t) => q + t.things[k].a.length, 0), all = new Float32Array(total); let o = 0; for (const t of of) { const v = t.things[k].a, X = t.x - g.x, Y = t.y - g.y, Z = t.z - g.z; all.set(v, o); for (let q = o; q < o + v.length; q += 8) { all[q] += X; all[q + 1] += Y; all[q + 2] += Z; } o += v.length; } return { a: all, ends: null }; }), tier);
    joined.set(key, g); return g;
  };
  // A pebble needs fewer triangles than a boulder the same way off. Each tier's levels suit its biggest stones, so for all but the nearest patches a second copy
  // is kept in three lots, big, middling and small (these sizes, in metres), and the last two are drawn one and two levels plainer
  const SMALL = [[2.4, 1], [0.46, 0.19], [0.15, 0.06]];
  const bySize = (v, tier) => { const n = v.length, [p, q] = SMALL[tier], a = new Float32Array(n), runs = []; let o = 0; for (let lot = 0; lot < 3; lot++) { for (let i = 0; i < n; i += 8) if ((v[i + 3] >= p ? 0 : v[i + 3] >= q ? 1 : 2) === lot) { for (let e = 0; e < 8; e++) a[o + e] = v[i + e]; o += 8; } runs.push(o / 8); } return { a, runs }; };      // runs: where each lot ends
  const inst = (t, a, tier) => {
    a = a.map(({ a: v, ends }, k) => { if (k > 3 || !v.length) return { v, ends, n: v.length / 8 }; const q = bySize(v, tier), n = v.length / 8; if (!ends) return { v: q.a, ends, n, runs: q.runs, sized: 0 }; const both = new Float32Array(n * 16); both.set(v); both.set(q.a, n * 8); return { v: both, ends, n, runs: q.runs, sized: n }; });
    const total = a.reduce((s, q) => s + q.v.length, 0), all = new Float32Array(total); let o = 0; t.sets = [];
    a.forEach(({ v, ends, n, runs, sized }, k) => { if (v.length) { all.set(v, o); t.sets.push({ k, from: o * 4, n, ends, runs, sized, vaos: new Map() }); o += v.length; } }); t.buf = buffer(gl.ARRAY_BUFFER, all);
  };
  const take = (t, m) => {
    if (m.things) { t.things = m.things; inst(t, m.things, t.tier); }
    else { t.n = m.tri.length; t.type = m.tri instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; t.vao = gl.createVertexArray(); gl.bindVertexArray(t.vao); t.bufs = [buffer(gl.ARRAY_BUFFER, m.pos)]; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); t.bufs.push(buffer(gl.ARRAY_BUFFER, m.nor)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, 0); if (m.seam.length) { t.bufs.push(buffer(gl.ARRAY_BUFFER, m.seam)); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.SHORT, true, 0, 0); } else gl.vertexAttrib2f(2, 1, 0); if (m.slide) { t.bufs.push(buffer(gl.ARRAY_BUFFER, m.slide)); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.SHORT, true, 0, 0); t.bufs.push(buffer(gl.ARRAY_BUFFER, m.look)); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.BYTE, true, 0, 0); } t.bufs.push(buffer(gl.ELEMENT_ARRAY_BUFFER, m.tri)); gl.bindVertexArray(null); }
    t.ready = true; t.born = performance.now(); made++;
  };
  // What the workers send is put on the card a little each frame: nine tiles arriving at once were a stutter
  const come = [], unpack = () => { const t0 = performance.now(); while (come.length) { const m = come.shift(), t = tiles.get(m.id); if (t) take(t, m); if (!api.hold && performance.now() - t0 > 2) break; } };
  // A worker whose file didn't come (it fails without a message) is replaced, and what it was given is asked for again: that rock never came at all
  const hire = (i, tries = 0) => {
    const w = new Worker("rock.js" + VERSION); w.busy = 0; w.has = new Set(); w.onmessage = ({ data }) => { w.busy--; waiting--; w.heard = true; w.has.delete(data.id); come.push(data); }; workers[i] = w;
    w.onerror = (e) => { if (w.heard || e.message || tries > 6) { console.error("rock.js:", e.message); return; } waiting -= w.busy; w.busy = 99; for (const id of w.has) { const t = tiles.get(id); if (t) t.sent = false; } w.terminate(); setTimeout(hire, 300 * 2 ** tries, i, tries + 1); };
  };
  for (let i = 0; i < Math.min(9, Math.max(2, (navigator.hardwareConcurrency || 4) - 2)); i++) hire(i);
  let finder = null;
  class Finder {                                                  // started the first time anything asks
    constructor(high) { this.w = new Worker("holds.js" + VERSION); this.n = 0; this.wait = new Map(); this.w.onmessage = ({ data }) => { this.wait.get(data.id)?.(data); this.wait.delete(data.id); }; this.w.onerror = (e) => console.error("holds.js:", e.message); this.w.postMessage({ high }); }
    ask(job) { return new Promise((done) => { const id = ++this.n; this.wait.set(id, done); this.w.postMessage({ ...job, id }); }); }
  }
  const ask = (id, x, z, l, tier, order) => {
    let t = tiles.get(id); if (!t) { t = { id, x, z, l, tier, ready: false, sent: false }; tiles.set(id, t); }
    t.used = tick; if (!t.sent) { if (t.asked === tick) t.order = Math.min(t.order, order); else { t.asked = tick; t.order = order; want.push(t); } } return t;
  };
  // Nine workers build hardly more than five here, but they crowd out the page and its frames come late: 17% of them, against 3%. So
  // while you move or look round only some are given work, and all of them once you have been still for a moment
  const FEW = Math.min(workers.length, Math.max(2, Math.round((navigator.hardwareConcurrency || 4) * 0.42))); let seenAt = null, stirred = 0;
  const hand = () => {
    const v = [...api.eye, api.near[2], api.near[6], api.near[10]], now = performance.now(); if (!seenAt || v.some((n, i) => Math.abs(n - seenAt[i]) > 0.002)) { seenAt = v; stirred = now; }
    const crew = now - stirred < 400 && !api.hold ? workers.slice(0, FEW) : workers;
    want.sort((a, b) => a.order - b.order);
    let sent = 0;
    for (const t of want) {
      if (sent++ >= (api.hold ? 18 : 3)) break;                                    // a few a frame, so flying stays smooth
      const w = crew.reduce((a, b) => (b.busy < a.busy ? b : a)); if (w.busy >= 2) break;
      const fine = t.l === -9, c = fine ? FC : t.tier === undefined ? cell(t.l) : TIERS[t.tier].cell, job = jobFor(t.x, t.z, c, fine ? 2 : t.tier === undefined ? 0 : 108);
      if (fine) { const S = cell(LOW) * N, x = Math.floor(t.x / S) * S, z = Math.floor(t.z / S) * S, of = jobFor(x, z, cell(LOW), 0); job.rk = of.rk; job.lift = of.lift; job.base = { x, z, S }; job.y0 = t.y0; job.y1 = t.y0 + HIGH; job.y = t.y0; } job.id = t.id; t.y = job.y; t.sent = true; w.has.add(t.id); w.busy++; waiting++;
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
  // --- the person: body.js says where each part of him is, this draws them. BODY: how far his shadow's own map reaches round him, metres
  const DROP = 20, drops = [];      // show(), `over`
  const SILK = 24, silks = [];      // the cloth of up to three canopies (sail.js), past the sixteen places that are full, as DROP is
  const BODY = 1.9, WING = 8.5; let man = null, bodyV = null; const wings = {}, MAIN = [.20, .42, .62, 1], RESERVE = [.74, .73, .70, 2], PLAN = [14, 3.338, .4767, 1] /* the BASE wing: BODY_VS, uPlan */;      // the skydiving rig's cloths: the main's own colors, tinted; the reserve plain and pale. The last says which
  // (there are only 16 places for pictures and the ground fills them all, so his go where the close-up rock's are, which he doesn't use, while he is drawn)
  /** A canopy's cloth, links, lines and toggles, for this frame: g is what show() has of it. */
  const hangs = (g, slot, clock) => {
    const w = g.wing; if (!w.fitted) return; let i = 0; while (i < w.at.length - 2 && g.t >= w.at[i + 1]) i++; const f = Math.min(1, Math.max(0, (g.t - w.at[i]) / (w.at[i + 1] - w.at[i]))), flies = (g.fault[0] < 0.5 || g.fault[0] > 2.5 && g.fault[0] < 7.5) && !g.heap[3], lying = g.spent[2], c = g.of;
    if (flies && !g.packing && lying < 1 && slot < 3) { let m = c.silk; if (!m || m.w !== w.sail) m = c.silk = Sail.make(w.sail); m.slot = slot; Sail.step(m, { ...g, leaks: g.tear.length ? Cutaway.leaks(g.tear, { area: w.sail.H * w.sail.plan[2] * w.sail.plan[1], aspect: w.sail.H * w.sail.plan[2] / w.sail.plan[1], cells: w.sail.H / 2 }) : null }, g.t, clock, m.t === null ? 0 : clock - m.t); g.silk = m; g.lies = lying; }
    const knot = Links.knotAt(w, i, f), seats = Links.seatsAt(w, i, f), rear = g.rears || [0, 0], wound = g.fault[0] > 2.5 && g.fault[0] < 7.5 ? Math.min(1, Math.abs(g.fault[3]) / 2) : 0, top = [], lead = [], stow = [], along = [], over = [], laid = [], lies = [0, 1].map((s) => Links.stows(seats[0].slice(s ? 9 : 3, s ? 12 : 6), s ? -1 : 1, rear[s])); for (const s of [0, 1]) seats[0][s ? 11 : 5] -= Air.REAR.stroke * rear[s];      // a back riser pulled down brings its link, its guide ring and all the lines on it
    if (c) c.sway = [seats[0][4] - 0.144, seats[0][5] + Air.REAR.stroke * rear[0] - 0.507];      // how far the risers have swung while it fills: body.js keeps his hands on them
    for (const s of [0, 1]) {      // where each toggle's top is, once and for all: the shader draws both the toggle and its line from it
      const m = s ? -1 : 1, k = knot.slice(s * 3, s * 3 + 3), hand = g.hands.slice(s * 3, s * 3 + 3), b = s ? 3 : 1, ring = [seats[0][b * 3] - m * 0.0185, seats[0][b * 3 + 1] + 0.003, seats[0][b * 3 + 2] - 0.059], to = g.silk ? Sail.holds(g.silk, s) : [m * 1.9, w.tail ? w.tail[0] : 2.3, 3.4]; const q = Links.leads(k, hand, m, w.ring ? ring.map((v, i) => v * (1 - wound) + to[i] * wound) : to, g.fly[2] * (1 - wound)); const w_ = g.stow?.[s] || 0, L = lies[s]; top.push(...q.top.map((v, i) => v * (1 - w_) + L.top[i] * w_)); lead.push(...q.q); stow.push(...L.out, w_); along.push(...L.up); laid.push(...L.rest); over.push(...[0, 1, 2].map((i) => seats[0][b * 3 + i] - L.up[i] * 0.006 + L.out[i] * 0.010)); }      // stowed, its top is where it lies on the riser, and the line starts there
    g.joints = { stow, along, over, laid, palm: g.palm || 0, held: g.held || [0, 0], rear, seats, knot, top, lead, link: [w.long + (w.ring ? 0.0030 : 0.0014), w.ring ? Links.SOFT.pitch : Links.HARD.pitch, w.strings.filter((l) => l.kind === 1).length / 4, w.ring ? 1 : 0] };
  };
  const paints = (g) => { const m = g.silk; if (!m) return; const { U, N } = m.w, t = silks[m.slot] ||= gl.createTexture(), was = gl.getParameter(gl.ACTIVE_TEXTURE), h = N / U * 4; Sail.picture(m, 1 - g.lies); g.flaps = g.tear.length && g.lies <= 0 && g.fly[2] > 0.15 ? Sail.flaps(m, g.tear, m.t, g.fly[3]) : null; gl.activeTexture(gl.TEXTURE0 + SILK + m.slot); gl.bindTexture(T2, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); if (t.size !== U) { t.size = U; gl.texImage2D(T2, 0, gl.RGBA32F, U, h, 0, gl.RGBA, gl.FLOAT, m.pic); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v); } else gl.texSubImage2D(T2, 0, 0, 0, U, h, gl.RGBA, gl.FLOAT, m.pic); gl.activeTexture(was); };
  const vertices = (vao, b, list) => { gl.bindVertexArray(vao); for (const [l, n, type, norm, step, at, from] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, from || b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, norm, step, at); } };
  /* Every number here goes to the card as a share of its greatest (`true`), and the shader multiplies it back (aB, aL). Sent as plain whole numbers, Windows had to make his whole shader again the first time he
     was drawn, whatever had been made behind the loading screen, and the page stood still for 20 to 29 seconds (Ric, 2026-12-31: "stops freezing when i jump of go to person mode for the first time") */
  const bodyMesh = (into, from, names) => { for (const k of names) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = buffer(gl.ARRAY_BUFFER, from[k]); (into.of ||= {})[k] = b; vertices(vao, b, [[0, 3, gl.SHORT, true, 28, 0], [8, 1, gl.SHORT, true, 28, 6], [1, 3, gl.BYTE, true, 28, 8], [2, 2, gl.HALF_FLOAT, false, 28, 12], [3, 4, gl.UNSIGNED_BYTE, true, 28, 16], [4, 4, gl.UNSIGNED_BYTE, true, 28, 20], [5, 4, gl.UNSIGNED_BYTE, true, 28, 24]]); buffer(gl.ELEMENT_ARRAY_BUFFER, from[k + "Tri"]); into[k] = { vao, n: from[k + "Tri"].length }; } gl.bindVertexArray(null); };
  const dress = ({ guy, paint, bend }) => {
    bodyV = { reach: guy.info.reach, hung: guy.info.hung }; bodyMesh(bodyV, guy, ["man", "shut", "open"]); bodyV.turns = { base: [[bodyV.of.open, () => PackWork.turning("base", guy.open, guy.openTri, guy.info.reach, guy.shut, guy.info.hung)]] };
    const size = simple ? 512 : 1024, many = (list, inner) => { const t = gl.createTexture(), c = new OffscreenCanvas(size, size), g = c.getContext("2d", { willReadFrequently: true }); gl.bindTexture(TA, t); gl.texStorage3D(TA, Math.log2(size) + 1, inner, size, size, list.length); list.forEach((im, i) => { g.clearRect(0, 0, size, size); g.drawImage(im, 0, 0, size, size); gl.texSubImage3D(TA, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(g.getImageData(0, 0, size, size).data.buffer)); }); gl.generateMipmap(TA); finish(TA, true, gl.REPEAT); return t; };
    gl.activeTexture(gl.TEXTURE0 + UNIT.uSkin); bodyV.paint = many(paint, gl.SRGB8_ALPHA8); bodyV.bend = many(bend, gl.RGBA8); gl.bindTexture(TA, T.uSkin[1]);
  };
  // --- how far into rock a point is, for whatever has to touch it. Worked out at the corners of 8.6 cm cubes and between them, from the same sums the rock is
  // drawn from, and kept: a person asks a few thousand times a second. Stones and plants are not in it
  const FELT = 0.0859375, jobs = new Map(), posts = new Map(); let felt = 0;
  const postAt = (i, k) => {
    const key = i * 4194304 + k; let q = posts.get(key); if (q) return q; if (posts.size > 30000) { posts.clear(); felt = 0; }
    const x = i * FELT, z = k * FELT, S = cell(LOW) * N, a = Math.floor(x / S), b = Math.floor(z / S), id = a * 65536 + b; let job = jobs.get(id); if (!job) { if (jobs.size > 40) jobs.delete(jobs.keys().next().value); jobs.set(id, (job = jobFor(a * S, b * S, cell(LOW), 0))); }
    ROCK.column(job, x, z, (q = { c: {}, d: new Map() }).c); posts.set(key, q); return q;
  };
  const cornerAt = (q, j) => { let d = q.d.get(j); if (d === undefined) { q.d.set(j, (d = ROCK.deep(q.c, j * FELT, FELT))); felt++; } return d; };
  // Stones and trunks can be touched too. Stones by the flat cuts they were made with, trunks as a row of round lengths. They are looked up by 2 m squares, each
  // with all that comes within a metre of it, and kept once every patch they come from is here
  const LUMP = 2, lumps = new Map(), SOLID = 0.2;                          // stones smaller than SOLID across are only trodden on
  const lumpsAt = (i, k) => {
    const key = i * 4194304 + k, was = lumps.get(key); if (was && (was.whole || tick - was.at < 12)) return was; if (lumps.size > 4000) lumps.clear();
    const X = (i + 0.5) * LUMP, Z = (k + 0.5) * LUMP, q = { stones: [], trunks: [], bush: [], whole: true, at: tick }; lumps.set(key, q);
    TIERS.forEach((T, tier) => {
      const s = T.cell * N, far = LUMP / 2 + 1 + [6.9, 1.2, 0.5][tier]; for (let b = Math.floor((Z - far) / s); b <= Math.floor((Z + far) / s); b++) for (let a = Math.floor((X - far) / s); a <= Math.floor((X + far) / s); a++) {
        if (a < 0 || b < 0 || (a + 1) * s > map.size[0] || (b + 1) * s > map.size[1]) continue; const t = tiles.get("t" + tier + "/" + a + "/" + b); if (!t?.ready || !t.things) { q.whole = false; continue; }
        t.things.forEach(({ a: v }, kind) => {
          const stone = THINGS[kind].cuts, trunk = THINGS[kind].trunks, wide = stone ? 0.78 : trunk ? 0.6 : 0.42; if (kind === 7) return;
          for (let e = 0; e < v.length; e += 8) {
            const size = v[e + 3], x = v[e] + t.x, z = v[e + 2] + t.z, r = size * wide + (stone || trunk ? 1 : 0) + LUMP / 2; if (Math.abs(x - X) > r || Math.abs(z - Z) > r || (stone && size < SOLID)) continue;
            const y = v[e + 1] + t.y, c = Math.cos(v[e + 4]), n = Math.sin(v[e + 4]), A = v[e + 5], B = v[e + 6], f = ([px, py, pz]) => { const u = c * px + n * pz, w = c * pz - n * px; return [u - A * py, A * u + py + B * w, w - B * py]; };      // as THING_VS turns and tips it
            if (stone) q.stones.push(stone.map(([a, b, c, o]) => { const m = f([a, b, c]), l = Math.hypot(...m); return [m[0] / l, m[1] / l, m[2] / l, (m[0] * x + m[1] * y + m[2] * z) / l + o * size]; }));
            else if (trunk) for (const [path, r0] of trunk) path.forEach((p, j) => { if (!j || p[1] * size > 3) return; const g = f(path[j - 1]), h = f(p), w = r0 * (1 - 0.7 * (j - 0.5) / (path.length - 1)) * size; q.trunks.push([x + g[0] * size, y + g[1] * size, z + g[2] * size, (h[0] - g[0]) * size, (h[1] - g[1]) * size, (h[2] - g[2]) * size, w]); });
            else q.bush.push([x, y, z, size]);
          }
        });
      }
    }); return q;
  };
  const inLump = (x, y, z) => {
    const q = lumpsAt(Math.floor(x / LUMP), Math.floor(z / LUMP)); let best = -9;
    for (const cuts of q.stones) { let d = 9; for (const [a, b, c, o] of cuts) { const e = o - a * x - b * y - c * z; if (e < d) { d = e; if (d < best) break; } } if (d > best) best = d; }
    for (const [a, b, c, u, v, w, r] of q.trunks) { const X = x - a, Y = y - b, Z = z - c, t = Math.min(1, Math.max(0, (X * u + Y * v + Z * w) / (u * u + v * v + w * w))), d = r - Math.hypot(X - u * t, Y - v * t, Z - w * t); if (d > best) best = d; } return best;
  };
  /** Is he pushing through a bush? 0 to 1. */
  const brush = (x, y, z) => { let b = 0; for (const [a, h, c, size] of lumpsAt(Math.floor(x / LUMP), Math.floor(z / LUMP)).bush) if (Math.abs(y - h) < size) b = Math.max(b, Math.min(1, (1 - Math.hypot(x - a, z - c) / (size * 0.42)) * 3)); return b; };
  const depth = (x, y, z) => { const a = rockDepth(x, y, z); return a > 0.3 || a < -12 ? a : Math.max(a, inLump(x, y, z)); };
  const rockDepth = (x, y, z) => {
    x /= FELT; y /= FELT; z /= FELT; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), first = cornerAt(postAt(i, k), j); if (first < -3 || first > 3) return first; const u = x - i, v = y - j, w = z - k;
    const up = (q) => cornerAt(q, j) * (1 - v) + cornerAt(q, j + 1) * v; return (up(postAt(i, k)) * (1 - u) + up(postAt(i + 1, k)) * u) * (1 - w) + (up(postAt(i, k + 1)) * (1 - u) + up(postAt(i + 1, k + 1)) * u) * w;
  };
  const casc = RAD.map(() => ({ c: null, made: -1, m: null, s: null })), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const planesOf = (m) => [0, 1, 2].flatMap((i) => [1, -1].map((s) => [0, 1, 2, 3].map((k) => m[k * 4 + 3] + s * m[k * 4 + i])));
  const outside = (planes, o, x0, y0, z0, x1, y1, z1) => { for (const p of planes) if (p[0] * ((p[0] > 0 ? x1 : x0) - o[0]) + p[1] * ((p[1] > 0 ? y1 : y0) - o[1]) + p[2] * ((p[2] > 0 ? z1 : z0) - o[2]) + p[3] < 0) return true; return false; };
  const reach = (l) => cell(l) * N * (l === -1 ? q_.mid : l < 0 ? q_.near : l === 0 ? q_.far : Math.max(simple ? 3.4 : 4.5, q_.far * 0.75)) * (l === LOW ? 1 : api.detail) * (1.05 / api.fov) ** 0.5;
  /** Where a tile of this level starts to slide on to the next coarser one, one over how far it takes, how much it still owes for coming late, and its greatest slide (rock.js). It may not start before its own finer tiles are gone. */
  const slideOf = (l, late = 0) => { if (l === -9) return [0, 0, 0, 0]; const R = reach(l), a = Math.min(R * 0.9, Math.max(R * 0.55, l > LOW ? reach(l - 1) * 1.08 : 0)); return [a, 1 / (R * 0.97 - a), late, ROCK.SLIDE(cell(l))]; };
  /** Every tile of rock, and of stones and plants close by, that will be wanted with the eye at p: what choose() would come to. f(id, x, z, level, tier, how far). */
  const needs = (p, f) => {
    const visit = (x, z, l) => {
      if (l <= LOW) return; const s = cell(l) * N, h = s / 2, [a, b] = span(x, z, s), d = Math.hypot(Math.max(x - p[0], 0, p[0] - x - s), Math.max(a - p[1], 0, p[1] - b), Math.max(z - p[2], 0, p[2] - z - s)); if (d >= reach(l - 1)) return;
      for (const [X, Z] of [[x, z], [x + h, z], [x, z + h], [x + h, z + h]]) { if (l - 1 <= NEAR) f(l - 1 + "/" + X + "/" + Z, X, Z, l - 1, undefined, Math.hypot(Math.max(X - p[0], 0, p[0] - X - h), Math.max(Z - p[2], 0, p[2] - Z - h))); visit(X, Z, l - 1); }
    };
    const big = cell(TOP) * N; for (let j = -1; j <= Math.ceil(map.size[1] / big); j++) for (let i = -1; i <= Math.ceil(map.size[0] / big); i++) visit(i * big, j * big, TOP);
    if (p[1] - map.height(p[0], p[2]) < 60) TIERS.forEach((q, tier) => { const s = q.cell * N, R = [200, 90, 40][tier]; for (let j = Math.floor((p[2] - R) / s); j <= Math.floor((p[2] + R) / s); j++) for (let i = Math.floor((p[0] - R) / s); i <= Math.floor((p[0] + R) / s); i++) { const x = i * s, z = j * s; if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) continue; f("t" + tier + "/" + i + "/" + j, x, z, 0, tier, Math.hypot(Math.max(x - p[0], 0, p[0] - x - s), Math.max(z - p[2], 0, p[2] - z - s))); } });
  };
  const dustB = gl.createBuffer(), dustV = gl.createVertexArray(); gl.bindVertexArray(dustV); gl.bindBuffer(gl.ARRAY_BUFFER, dustB); for (const a of [0, 1, 2]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 48, a * 16); gl.vertexAttribDivisor(a, 1); } gl.bindVertexArray(null);
  /** How loose the ground is at a place, for dust and footsteps: 0 bare rock, 1 dirt. `up` is the ground's way up. The same rules as groundAt() and slickAt(), near enough. */
  const loose_ = (x, y, z, up = [0, 1, 0]) => {
    if (inLump(x, y - 0.06, z) > 0) return 0; const st = ROCK.step, fl = ROCK.flat, grad = Math.hypot(up[0], up[2]) / Math.max(0.05, up[1]), hard = st(0.20, 0.46, 1 - up[1]), bare = st(0.05, 0.4, fl(x * 0.0125, z * 0.0125, 31) + 0.5 * fl(x * 0.05, z * 0.05, 32)) * (1 - st(0.28, 0.9, grad)), slick = rockAt(x, z, 0) / 255 * st(0.13, 0.30, grad);
    return (1 - hard) * (1 - 0.9 * bare) * (1 - slick); };
  /** The color of the dirt at a place: the red that was matched by eye under him, changed as sand and varied() change the ground it came from. */
  const tint = (x, y, z) => {
    const st = ROCK.step, fl = ROCK.flat, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rk = [0, 1, 2].map((c) => rockAt(x, z, c) / 255), le = y - liftAt(x, z) * 2 + 256;
    let s = mix([0.92, 0.86, 0.80], [1.12, 1.32, 1.45], st(1350, 1800, le)); s = mix(s, [0.98, 0.86, 0.76], rk[0] * 0.7); s = mix(s, [0.70, 0.58, 0.60], rk[1] * 0.75); let c = [0.435, 0.262, 0.181].map((v, i) => v * s[i]);
    const q = fl(x * 0.0019, z * 0.0019, 51) * 0.75 + fl(x * 0.0071, z * 0.0071, 52) * 0.55 + fl(x * 0.031, z * 0.031, 53) * 0.3, r = fl(x * 0.0043, z * 0.0043, 54) * 0.7 + fl(x * 0.019, z * 0.019, 55) * 0.4 + fl(x * 0.11, z * 0.11, 56) * 0.2, l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, by = (k) => k.map((v) => v * l);
    let w = mix(c, by([1.52, 1.09, 0.74]), st(-0.05, 0.5, q) * 0.85); w = mix(w, by([0.91, 0.745, 0.64]), st(0.12, 0.6, r) * 0.8); w = mix(w, by([1.30, 0.64, 0.50]), st(0.15, 0.65, -r - q * 0.4) * 0.7); c = mix(c, w, 0.85 * (1 - 0.5 * rk[0])); const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return mix(c, [g, g, g], 0.22 - 0.08 * rk[0]); };
  // --- the camera (LENS_FS). open: how wide the eye is; sees: how bright the view is before the eye has its say
  const lens = { on: !simple, open: 1, sees: 0, usual: 0, w: 0, h: 0, levels: [], wait: null, last: 0 };
  // how bright an open view is by how high the sun stands, measured: the eye is at rest there, so noon, sunset and night keep the brightness they were given
  const USUAL = [[-1, .13], [-.45, .12], [-.27, .082], [-.126, .112], [-.024, .135], [.077, .235], [.175, .28], [.324, .34], [.485, .47], [.713, .49], [1, .49]];
  const usual = (y) => { let i = 1; while (i < USUAL.length - 1 && USUAL[i][0] < y) i++; const [a, p] = USUAL[i - 1], [b, q] = USUAL[i]; return p + (q - p) * Math.min(1, Math.max(0, (y - a) / (b - a))); };
  const meterBuf = gl.createBuffer(), MW = 16, MH = 8, metered = new Uint8Array(MW * MH * 4);
  const seen1 = () => {                                       // read a frame or two late, so the page never waits for the card
    if (!lens.wait) return; const st = gl.clientWaitSync(lens.wait, 0, 0); if (st === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(lens.wait); lens.wait = null; if (st === gl.WAIT_FAILED) return;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, meterBuf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, metered); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    let t = 0, n = 0; for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const w = 1.3 - Math.hypot((i + .5) / MW - .5, (j + .5) / MH - .5) * 1.4, y = (metered[(j * MW + i) * 4] / 255) ** 2.2, A = 2.51 - 2.43 * y, B = .03 - .59 * y; t += w * Math.log(.004 + (-B + Math.sqrt(B * B + 4 * A * .14 * y)) / (2 * A)); n += w; }      // what the middle shows counts for more
    lens.sees = Math.exp(t / n) / (.40 * lens.was);
  };
  const look = () => {
    const dt = Math.min(.1, Math.max(0, (nowAt - lens.last) / 1000)); lens.last = nowAt; if (!lens.on) return; seen1(); if (!lens.sees) return;
    const to = Math.min(1.45, Math.max(.80, (usual(api.sun[1]) / lens.sees) ** .45)); lens.open += (to - lens.open) * (api.hold ? .5 : 1 - Math.exp(-dt / (to < lens.open ? .45 : 1.1)));      // quick to close, slow to open, as an eye is
  };
  let softW = 0, softH = 0; const soften = () => {
    const w = canvas.width, h = canvas.height; gl.activeTexture(gl.TEXTURE0 + UNIT.uPic); gl.bindTexture(T2, T.uPic[1]);
    if (w !== softW || h !== softH) { softW = w; softH = h; gl.texImage2D(T2, 0, gl.RGB8, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v); }
    gl.copyTexSubImage2D(T2, 0, 0, 0, 0, 0, w, h); use(softP); gl.uniform2f(softP.u.uPx, 1 / w, 1 / h); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
  };
  const lay = () => {
    if (softP && api.soft) soften(); if (!lens.on) return; const W1 = canvas.width, H1 = canvas.height, bind = (t) => gl.bindTexture(T2, t); gl.activeTexture(gl.TEXTURE0 + UNIT.uPic);
    if (W1 !== lens.w || H1 !== lens.h) {
      lens.w = W1; lens.h = H1; for (const q of lens.levels) gl.deleteTexture(q.t); lens.levels = [];
      const soft = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v); };
      bind(T.uPic[1]); gl.texImage2D(T2, 0, gl.RGB8, W1, H1, 0, gl.RGB, gl.UNSIGNED_BYTE, null); soft();
      for (let i = 0, w = W1 >> 2, h = H1 >> 2; i < 6 && w > 3 && h > 3; i++, w >>= 1, h >>= 1) { const t = gl.createTexture(); bind(t); gl.texImage2D(T2, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); soft(); lens.levels.push({ t, w, h }); }
      const m = lens.meter ??= gl.createTexture(); bind(m); gl.texImage2D(T2, 0, gl.RGBA8, MW, MH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); soft();
    }
    const L = lens.levels; if (L.length < 3) return; bind(T.uPic[1]); gl.copyTexSubImage2D(T2, 0, 0, 0, 0, 0, W1, H1);
    use(lensP); const u = lensP.u; gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty);
    const go = (what, from, w, h, to, tw, th, much = 1) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? fb : null); if (to) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, to, 0); gl.viewport(0, 0, tw, th); bind(from); gl.uniform1i(u.uDo, what); gl.uniform2f(u.uPx, 1 / w, 1 / h); gl.uniform1f(u.uMuch, much); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    go(0, T.uPic[1], W1, H1, L[0].t, L[0].w, L[0].h); for (let i = 1; i < L.length; i++) go(1, L[i - 1].t, L[i - 1].w * 2, L[i - 1].h * 2, L[i].t, L[i].w, L[i].h);
    if (!lens.wait) { const q = L[Math.min(3, L.length - 1)]; go(4, q.t, q.w * 2, q.h * 2, lens.meter, MW, MH); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, meterBuf); gl.bufferData(gl.PIXEL_PACK_BUFFER, metered.length, gl.STREAM_READ); gl.readPixels(0, 0, MW, MH, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); lens.wait = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); lens.was = lens.open; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = L.length - 1; i > 0; i--) go(2, L[i].t, L[i].w, L[i].h, L[i - 1].t, L[i - 1].w, L[i - 1].h, .9);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); go(3, L[0].t, L[0].w, L[0].h, null, W1, H1, api.glow); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); bind(T.uPic[1]);
  };
  const api = {
    dust: null,           // what dust.js has in the air: { n, data }
    looseAt: loose_, tintAt: tint, lens, glow: .75,      // how strong the glow is
    /** Places the eye will soon be, the soonest first (body.js, ahead()). What they need is made before he gets there, after what is right in front of him. */
    ahead: [], needs,
    /** How many of the tiles needed at p are not made yet, of rock within so many metres, and of all rock there. */
    lacking(p, near = 30) { let n = 0, all = 0; needs(p, (id, x, z, l, tier, d) => { if (tier !== undefined || d > near) return; all++; if (!tiles.get(id)?.ready) n++; }); return [n, all]; },
    gl, eye: [0, 0, 0], sun: [0, 1, 0], heaven: [1, 0, 0, 0, 1, 0, 0, 0, 1], edge: true,      // heaven: turns the star catalog's directions into the map's, column by column
    detail: 1, tiles: 0, triangles: 0, quality: q_, soft: true, grown: 1,
    hold: false, lack: 0, swaps: 0, fresh() { for (const c of casc) c.made = -1; },      // hold: nobody is looking, so make everything in view at once and blend nothing. lack: how much of it is still to come
    get waiting() { return waiting; },
    /** forward is a unit vector; fov in radians. Everything is drawn from the eye's own position, so nothing shakes up close. */
    camera(eye, f, fov) {
      const w = canvas.width / canvas.height, t = 1 / Math.tan(fov / 2), r = [-f[2], 0, f[0]], rl = Math.hypot(r[0], r[2]) || 1; r[0] /= rl; r[2] /= rl;
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1];
      const lens = (n, far) => M4.mul([t / w, 0, 0, 0, 0, t, 0, 0, 0, 0, -(far + n) / (far - n), -1, 0, 0, (-2 * far * n) / (far - n), 0], V);
      api.eye = eye; api.near = lens(0.12, 4000); api.far = lens(300, 90000); api.inv = M4.invert(api.far); api.fov = fov; api.px = 2 / t / canvas.height;
    },
    /** The way a point on the screen looks (0..1, 0..1). */
    ray(sx, sy) { const m = api.inv, x = sx * 2 - 1, y = 1 - sy * 2, q = [0, 1, 2, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] + m[12 + i]); const d = [0, 1, 2].map((i) => q[i] / q[3]), l = Math.hypot(...d); return d.map((v) => v / l); },
    /** What a climber could hold or stand on near p, on the wall that lies the way of dir ([x, z], level). A promise; see holds.js. */
    holds(p, dir) { finder ||= new Finder(skins.high); return finder.ask({ ...jobFor(p[0] - 1.375, p[2] - 1.375, 0.04296875, 0), p, dir }); },
    /** How many metres into rock a point is; less than 0 in the open. The first one in a new place takes a few milliseconds. */
    depth, brush, get felt() { return felt; }, person: null,
    /** Him and his two packs, ready to draw (Person.load); and one of his canopies (Person.canopy). */
    dress, kit(sky) { const o = {}; bodyMesh(o, sky, sky.info.pieces); bodyV.sky = o; if (typeof PackWork === "object") { bodyV.turns.main = [[o.of.box1, () => PackWork.flaps(sky)]]; bodyV.turns.reserve = ["box2", "box3"].map((k) => [o.of[k], () => PackWork.turning("reserve", sky[k], sky[k + "Tri"], sky.info.reach, sky.box0)]); } }, wing(c) { const sail = c.fitted ? Sail.of(c) : null, sim = buffer(gl.ARRAY_BUFFER, sail ? sail.sim : new Float32Array(c.n * 8)), at = buffer(gl.ARRAY_BUFFER, c.p), way = buffer(gl.ARRAY_BUFFER, c.m), color = buffer(gl.ARRAY_BUFFER, c.c), e = buffer(gl.ARRAY_BUFFER, c.e), vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(gl.ELEMENT_ARRAY_BUFFER, c.tri); gl.bindVertexArray(null); const mids = []; if (c.way.startsWith("nine_")) for (let s = 0; s < c.stages; s++) { const m = [0, 0, 0]; let n = 0; for (let i = 0; i < c.n; i += 3) if (c.c[i * 4 + 3] === 0) { const o = (s * c.n + i) * 4; for (let k = 0; k < 3; k++) m[k] += c.p[o + k]; n++; } mids.push(m.map((v) => v / n * c.span / 32767)); }      // where the middle of the main's cloth is, all through its opening: its bag is there until the lines are tight
      wings[c.way] = { ...c, mids: mids.length ? mids : null, sail, sim, p: at, m: way, c: color, e, vao, tri: c.tri.length, type: c.tri.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT }; },
    /** Shows the person: what body.js says of him. None, and nobody is there. */
    show(b) {
      const over = (d, slot, at) => {      // the stones under a canopy, in a picture of their own. Only the vertex shader reads it, so it has a place past the sixteen that are full
        if (!d || !d.version) return null; const was = gl.getParameter(gl.ACTIVE_TEXTURE), t = drops[slot] ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + DROP + slot); gl.bindTexture(T2, t);
        if (t.of !== d || t.version !== d.version) { t.of = d; t.version = d.version; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(T2, 0, gl.R16F, d.n, d.n, 0, gl.RED, gl.FLOAT, d.data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v); }
        gl.activeTexture(was); const h = d.cell / 2; return { unit: DROP + slot, y: d.y, at: [d.x - h - at[0], d.z - h - at[2], 1 / (d.n * d.cell), d.on] };
      };
      if (!b) { api.person = null; return; } const c = b.chute || b.slung || b.spent, wing = c && wings[c.way], full = wing && c.t >= wing.at[1] /* not at[0]: the first stage in every open_*.bin came out as the finished canopy, and it flashed over him before he had thrown it (found 2026-12-30) */, s = !b.chute && (b.slung || b.spent);      // slung: let down over the edge for a rollover (body.js)
      const nine = (c) => b.sky?.kit === "sky" && wings[(c.reserve ? "reserve_" : "nine_") + c.way] || wings[c.way];      // the skydiving main and reserve, once nine.js has made them
      /** The main's bag: everything is in it until the lines are tight, then the cloth comes out and it runs up its pilot chute's line. Unless body.js says where it is. */
      const bag = (c, s, w) => { if (s?.packing) return [0, 0, 0, 0]; if (c.bag) return c.bag; if (!w.mids || c.fault?.shut) return [0, 0, 0, 0]; const t = c.stage ?? c.at, T = b.times[c.way][1]; let i = 0; while (i < w.at.length - 2 && t >= w.at[i + 1]) i++; const f = Math.min(1, Math.max(0, (t - w.at[i]) / (w.at[i + 1] - w.at[i]))), k = 1 - Math.min(1, Math.max(0, (t - T) / 0.25)); return [...w.mids[i].map((v, a) => v + (w.mids[i + 1][a] - v) * f), -1 - k * k * (3 - 2 * k)]; };
      const bare = (c, s) => c.bare && !s?.packing ? [0, 3.59, 4.48, (c.stage ?? c.at) < b.times[c.way][1] ? -1 : -2] : null;      // off the plane's static line: no pilot chute, and the bag stays with the line
      const flown = (c, s) => ({ wing: nine(c), heap: c.heap || [0, 0, 0, 0], t: c.stage ?? c.at, press: c.press2 || c.press || [1, 0], cave: c.cave || 0, bump: c.bump || null, shy: c.shy || [0, 0, 0, 1, 0, 1], bag: bag(c, s, nine(c)), q: c.q, wingAt: s ? s.p : b.origin, fly: c.fly, hands: c.hands?.length === 6 ? c.hands : [0, 0, 0, 0, 0, 0], stall: c.sides || [0, 0, 0, 0], risers: c.risers || [0, 0], rears: c.rears || [0, 0], stow: c.stow || [0, 0], palm: c.palm || 0, held: c.held || [0, 0], fold: c.fold || [0, 0, 0, 0], fault: c.fault && !c.fault.over ? [c.fault.code, c.fault.much, c.fault.side, c.fault.turn] : c.looks || (c.fault ? [c.fault.code, c.fault.much, c.fault.side, c.fault.turn] : [0, 0, 0, 0]), foot: c.foot || [0, 0, 0], pin: c.pin || [0, 0.3, -0.1], pilot: bare(c, s) || c.pilot || [0, 3.59, 4.48, 1], nose: c.nose || [0, 1, 0], spent: s ? [s.gone, s.ground, s.lies] : [0, 0, 0], drape: s?.lies > 0 ? over(s.drape, s === b.spent ? 0 : 1, s.p) : null, lie: s?.lie || [0, 0, 0, 0], tear: c.reserve ? c.torn || [] : b.torn || [], haul: s?.mid && s.pull ? [[s.mid[0] - s.p[0], s.mid[2] - s.p[2], s.bunch || 0, (s.run || 0) % 1000], [...s.pull, s.snag ? Math.min(1, (s.snag.pulls || 0)) : 0, s.quick || 0], s.snag ? [...s.snag.off, Math.min(1, s.snag.age * 6), 0] : [0, 0, 0, 0]] : null, tie: s?.tie && s.lies > 0 ? [[...s.tie.at.map((v, i) => v - s.p[i]), s.tie.w], [...s.tie.left, s.tie.sag], [...s.tie.on, 0]] : null, packing: s?.packing || null });
      if (b.rig && bodyV?.turns) for (const k in bodyV.turns) for (const e of bodyV.turns[k]) { const f = b.rig.flaps?.kit === k ? b.rig.flaps : null; if (!f && !e[2]) continue; e[2] ||= e[1](); if (e[2].set(f?.t || [0, 0, 0, 0], f?.over, f?.cover)) { gl.bindBuffer(gl.ARRAY_BUFFER, e[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, e[2].bytes); } }      // the container's own flaps, as far shut as he has them (packwork.js)
      const kit = b.sky?.kit === "sky" ? b.sky : null, lost = kit?.lost && wings[kit.lost.way] ? kit.lost : null, reserve = c?.reserve;
      api.person = { Q: b.skin.Q, X: b.skin.X, at: b.origin, mid: b.flying ? [b.p[0], b.p[1] + (full ? 3 : 0), b.p[2]] : [b.origin[0], b.origin[1] + 0.95, b.origin[2]], R: full ? WING : BODY, hidden: b.near, pack: b.pack, pieces: kit && b.rig?.pouched ? [...kit.pieces(b.pack === "open"), "pouched"] : kit?.pieces(b.pack === "open"), loose: kit?.loose() || [], blow: b.blow, beat: b.clock, rig: b.rig || null, props: b.rig?.props || null, cords: b.cords || null,
        // his own canopy, and the main he has cut away. dye: the skydiving rig's two are other cloths than the BASE one, and have no vents (cutaway.js)
        wings: [...(full ? [{ ...flown(c, s), dye: kit ? (reserve ? RESERVE : MAIN) : [0, 0, 0, 0], of: c }] : []), ...(kit?.both && wings[kit.both.way] && kit.both.t >= wings[kit.both.way].at[1] ? [{ ...flown(kit.both, null), dye: RESERVE, of: kit.both }] : []) /* two out */, ...(lost ? [{ ...flown(lost, lost), dye: lost.reserve ? RESERVE : MAIN, of: lost }] : [])] };
      api.person.wings.forEach((g, i) => hangs(g, i, b.clock)); const [one, two] = api.person.wings.filter((g) => g.silk); if (one && two && one.of !== lost && two.of !== lost) Sail.touch(one.silk, two.silk, one.q, two.q); for (const g of api.person.wings) paints(g);
    },
    /** Keeps a point out of the rock, and out of boulders and trunks: lifts it until it is in the open. */
    clear(p, room = 0.7) {
      const c = {}, job = jobFor(p[0] - 11, p[2] - 11, 0.34375, 0); ROCK.column(job, p[0], p[2], c); let y = p[1]; for (let i = 0; i < 400; i++) { const d = Math.max(ROCK.deep(c, y, 0.34375), inLump(p[0], y, p[2])); if (d < -room) break; y = Math.max(y + 0.15, d > ROCK.REACH ? c.h - ROCK.REACH / c.up : y); } return y;
    },
    draw(time) {
      drift = [(time * 9) % 217600, (time * 4) % 217600];      // a light wind, metres a second
      tick++; nowAt = performance.now(); unpack(); look(); let lack = 0;
      const e = api.eye, lit = api.sun[1] > -0.03 ? api.sun : api.sun.map((v) => -v);      // the moon takes over once the sun is well down: beam() in AIR swaps at the same place
      farShade(lit);
      bindAll(); box(e);
      /** Which tiles to draw through these planes; asks for the ones not made yet. */
      const choose = (planes, o, asking) => {
        const out = [];
        const visit = (x, z, l, t, m, late = 0) => {
          const s = cell(l) * N, [a, b] = span(x, z, s), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - s), Math.max(a - e[1], 0, e[1] - b), Math.max(z - e[2], 0, e[2] - z - s)), hid = outside(planes, o, x - 5, a - cell(Math.max(l, 0)) * 3 - 6, z - 5, x + s + 5, b + 6, z + s + 5);
          if (hid && (!asking || l > 0)) return;
          const h = s / 2, kids = l > LOW ? [[x, z], [x + h, z], [x, z + h], [x + h, z + h]] : null;
          if (l - 1 > NEAR) { if (d < reach(l - 1)) for (const [a, b] of kids) visit(a, b, l - 1); else out.push({ x, z, l, d }); return; }      // the far ground's own shader slides it from one level to the next
          if (kids) {
            const key = l + "/" + x + "/" + z; let q = nodes.get(key); if (q && (q.seen < tick - 2 || (hid && asking))) q = null;      // out of sight there is nothing to blend
            const near = d < reach(l - 1) * (q?.split ? 1.06 : 1);      // a little slack, or hovering at the edge it would change back and forth
            const ks = kids.map(([a, b]) => { const id = l - 1 + "/" + a + "/" + b, k = asking && near ? ask(id, a, b, l - 1, undefined, (hid ? 3 : 1) * Math.hypot(a + h / 2 - e[0], b + h / 2 - e[2]) / 2 ** (l - 1 - LOW)) : tiles.get(id); return k; }), able = ks.every((k) => k?.ready);
            let split = near && able && !(late > 0 && !q?.split) && !(m && !q), f = 1, owes = 0;      // one level at a time, or the shape would jump by two
            if (q) {
              if (asking) { q.seen = tick; if (api.hold) { if (q.split !== split) { q.split = split; q.at = -1e9; api.swaps++; } } else if (q.split !== split && !m && nowAt - q.at >= FADE && !(old && (touches(old, x, z, s, cell(l) * 3) || touches(shown, x, z, s, cell(l) * 3)))) { q.split = split; q.at = nowAt; api.swaps++; } }
              if (q.split && !able) { q.split = false; q.at = -1e9; } split = q.split; f = (nowAt - q.at) / FADE; if (split && !api.hold) { const a = 1 - (nowAt - q.at) / SETTLE; if (a > 0) owes = a * a * (3 - 2 * a); }
            } else if (asking && !hid) nodes.set(key, { split, at: -1e9, seen: tick });
            if (asking && !m && !hid && f < 1) {                  // both, each through its share
              fading.push([x, z, s, cell(l) * 3]); for (const k of ks) k.used = tick; kids.forEach(([a, b], i) => visit(a, b, l - 1, ks[i], share(f, split), owes)); out.push({ x, z, l, t, d, m: share(f, !split), late }); return; }
            if (split) { for (const k of ks) k.used = tick; kids.forEach(([a, b], i) => visit(a, b, l - 1, ks[i], m, owes)); return; }
          }
          if (!hid) out.push({ x, z, l, t, d, m, late });
        };
        if (asking) { fading = []; if (nodes.size > 3000) for (const [k, q] of nodes) if (q.seen < tick - 2) nodes.delete(k); }
        const big = cell(TOP) * N, rx = Math.ceil(map.size[0] / big), rz = Math.ceil(map.size[1] / big);
        for (let j = -1; j <= rz; j++) for (let i = -1; i <= rx; i++) visit(i * big, j * big, TOP);
        return out;
      };
      const loose = (planes, o, asking, far = 1) => {
        const out = [];
        TIERS.forEach((q, tier) => {
          const s = q.cell * N, R = q.reach * api.detail * api.grown * far; if (e[1] - map.high > R) return;
          const done = new Set(), group = (i, j) => {            // is this patch drawn as part of a bigger one?
            for (const [n, off] of JOIN[tier]) {
              const a = Math.floor(i / n) * n, b = Math.floor(j / n) * n, x = a * s, z = b * s, S = s * n, [lo, hi] = span(Math.max(0, x), Math.max(0, z), S), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - S), Math.max(lo - e[1], 0, e[1] - hi), Math.max(z - e[2], 0, e[2] - z - S)); if (d < off) continue;
              const g = join(tier, n, a, b); if (!g) continue; const key = n + "/" + a + "/" + b; if (!done.has(key)) { done.add(key); if (!outside(planes, o, x - 6, lo - 8, z - 6, x + S + 6, hi + 12, z + S + 6)) out.push({ t: g, d, tier, R }); } return true;
            } return false; };
          const early = asking ? R * (tier ? 1.25 : 1.08) : R;      // asked for before the first of it is far enough in to be seen, so nothing comes late
          for (let j = Math.floor((e[2] - early) / s); j <= Math.floor((e[2] + early) / s); j++) for (let i = Math.floor((e[0] - early) / s); i <= Math.floor((e[0] + early) / s); i++) {
            const x = i * s, z = j * s; if (x < 0 || z < 0 || x + s > map.size[0] || z + s > map.size[1]) continue; const [a, b] = span(x, z, s), d = Math.hypot(Math.max(x - e[0], 0, e[0] - x - s), Math.max(a - e[1], 0, e[1] - b), Math.max(z - e[2], 0, e[2] - z - s)); if (d > early) continue;
            const id = "t" + tier + "/" + i + "/" + j; let t = tiles.get(id); if (t?.ready) { t.used = tick; if (group(i, j)) continue; }
            const hid = outside(planes, o, x - 6, a - 8, z - 6, x + s + 6, b + 12, z + s + 6); if (asking && !t?.ready) { t = ask(id, x, z, 0, tier, (hid ? 3 : 1) * (d * 0.6 + 20 + tier * 15)); if (!hid && d < 700) lack++; }      // what is in view first
            if (t?.ready && !hid && d <= R) out.push({ t, d, tier, R, m: asking ? share((nowAt - t.born) / FADE, true) : null });
          }
        });
        return out;
      };
      const common = (pr, m, o) => { use(pr); const u = pr.u; gl.uniformMatrix4fv(u.uVP, false, m); if (u.uEye) gl.uniform3fv(u.uEye, e); if (u.uEyeV) gl.uniform3fv(u.uEyeV, e); if (u.uSun) gl.uniform3fv(u.uSun, api.sun); if (u.uLit) gl.uniform3fv(u.uLit, lit); if (u.uEdge) gl.uniform1f(u.uEdge, api.edge ? 1 : 0); if (u.uTime) gl.uniform1f(u.uTime, time); if (u.uTime2) gl.uniform1f(u.uTime2, time); if (u.uGrown) gl.uniform3fv(u.uGrown, TIERS.map((q) => q.reach * api.detail * api.grown)); if (u.uSeam) gl.uniform1f(u.uSeam, reach(-3));
        if (u.uShadeM) { const M = new Float32Array(48), O = []; casc.forEach((c, i) => { M.set(c.m, i * 16); O.push(...sub(e, c.c)); }); gl.uniformMatrix4fv(u.uShadeM, false, M); gl.uniform3fv(u.uShadeO, O); gl.uniform3fv(u.uShadeR, RAD); gl.uniform1f(u.uBodyR, man ? man.R : 0); if (man) { gl.uniformMatrix4fv(u.uBodyM, false, man.m); gl.uniform3fv(u.uBodyO, sub(e, man.c)); } } return u; };
      const ground = (list, m, o, far, near, hole) => {
        const a = list.filter((q) => !q.t), whole = [], cut = [], small = [], f = near === rockP ? (nowAt - boxAt) / FADE : 1;
        for (const q of list) if (q.t) {
          const n = hole && inBox(q), w = f < 1 && inBox(q, old); if (f >= 1 || (!n && !w)) { (n ? cut : whole).push(n ? { ...q, box: shown } : q); continue; }
          n ? cut.push({ ...q, box: shown, m: share(f, true) }) : whole.push({ ...q, m: share(f, true) }); w ? cut.push({ ...q, box: old, m: share(f, false) }) : whole.push({ ...q, m: share(f, false) });
        }
        if (cut.length) { for (const t of shown.tiles) if (t.n) small.push({ t, d: 0, m: f < 1 && !old?.tiles.includes(t) ? share(f, true) : null }); if (f < 1 && old) for (const t of old.tiles) if (t.n && !shown.tiles.includes(t)) small.push({ t, d: 0, m: share(f, false) }); }
        for (const [pr, b] of [[near, near === rockP ? whole : whole.concat(small)], [fineP, near === rockP ? small : []], [hole, cut]]) if (b.length) {
          const u = common(pr, m, o); let at = null; b.sort((p, q) => p.d - q.d);
          for (const { t, m, box, late } of b) { if (box && box !== at) { at = box; gl.uniform3fv(u.uBoxA, box.a.map((v) => v + TOL)); gl.uniform3fv(u.uBoxB, box.b.map((v) => v - TOL)); } mask(m); gl.uniform4fv(u.uSlide, slideOf(t.l, late)); gl.uniform3f(u.uAt, t.x, t.y, t.z); gl.uniform3f(u.uFrom, t.x - o[0], t.y - o[1], t.z - o[2]); gl.bindVertexArray(t.vao); gl.drawElements(gl.TRIANGLES, t.n, t.type, 0); api.triangles += t.n / 3; }
          mask(null); }
        if (a.length) { const u = common(far, m, o); gl.uniform3fv(u.uFrom, o); gl.bindVertexArray(vao); for (const q of a) { mask(q.m); gl.uniform4f(u.uTile, q.x, q.z, cell(q.l), q.l === TOP ? 1e9 : reach(q.l)); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); api.triangles += idx.length / 3; } mask(null); }
      };
      const things = (list, m, o, stone, leaf, coarse, planes) => {
        for (const [pr, plant] of [[stone, false], [leaf, true]]) {
          const u = common(pr, m, o);
          if (u.uSway) gl.uniform1f(u.uSway, plant ? 1 : 0); let at = null, reached = 0;
          for (const { t, d, tier, R, m } of list) for (const s of t.sets) {
            if (s.k > 3 !== plant) continue;
            if (at !== t) { at = t; mask(m); gl.uniform3f(u.uAt, t.x, t.y, t.z); gl.uniform3f(u.uFrom, t.x - o[0], t.y - o[1], t.z - o[2]); if (R !== reached) gl.uniform1f(u.uReach, (reached = R)); }      // once a tile, not once a plant: thousands of these a frame choked it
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
            if (d > q[1] || coarse) {
              if (!s.runs) { some(s.sized || 0, s.n, level(d)); continue; }
              const l = level(d), top = lv.length - 1; let a = 0; for (let k = 0; k < 3; k++) { if (k < 2 && Math.min(top, l + k) === Math.min(top, l + k + 1)) continue; if (s.runs[k] > a) some(s.sized + a, s.runs[k] - a, Math.min(top, l + k)); a = s.runs[k]; } continue; }
            const [low1, high1] = span(t.x, t.z, S * 4);
            let from = 0, start = 0, was = -1;                      // neighbouring blocks drawn alike go together
            for (let k = 0; k < 16; k++) {
              if (!s.ends[k]) continue; const x = t.x + (k & 3) * S, z = t.z + (k >> 2) * S;
              if (planes && outside(planes, o, x - 6, low1 - 8, z - 6, x + S + 6, high1 + 12, z + S + 6)) { if (from > start) some(start, from - start, was); from += s.ends[k]; start = from; was = -1; continue; }      // behind you, or off to the side
              const l = level(Math.hypot(Math.max(x - e[0], 0, e[0] - x - S), Math.max(z - e[2], 0, e[2] - z - S), Math.max(0, e[1] - map.height(x + S / 2, z + S / 2) - 6)));
              if (l !== was) { if (from > start) some(start, from - start, was); start = from; was = l; } from += s.ends[k];
            }
            if (from > start) some(start, from - start, was);
          }
          mask(null);
        }
      };
      api.triangles = 0; api.draws = 0; api.close = shown ? shown.tiles.length : 0;
      const him = (o, hidden) => {
        const p = api.person, u = bodyU; if (u.uSilk) { gl.uniform1i(u.uSilk, SILK); gl.uniform4f(u.uSilkOn, 1, 1, 0, 0); } if (u.uDrop) { gl.uniform1i(u.uDrop, DROP); gl.uniform4f(u.uDrape, 0, 0, 0, 0); }      // he is drawn before any canopy sets it, and pointed at another kind of texture he would not be drawn at all
        gl.uniform3fv(u.uAt, p.at); gl.uniform1f(u.uWing, -1); gl.uniform1f(u.uBeat, p.beat); gl.uniform4fv(u.uBlow, p.blow); gl.uniform3f(u.uSpent, 0, 0, 0);
        const packs = p.pieces && bodyV.sky ? p.pieces.map((k) => (k === "hung" ? { vao: bodyV.open.vao, n: bodyV.open.n - bodyV.hung, from: bodyV.hung } : bodyV.sky[k])) : [p.pack === "open" ? { vao: bodyV.open.vao, n: bodyV.hung } : bodyV[p.pack]] /* the BASE rig has only the big ring (tools/integrated.py) */, some = (g) => { gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, (g.from || 0) * 4); api.draws++; api.triangles += g.n / 3; }, stiff = (q, x) => { const n = p.Q.length / 4, Q = new Float32Array(n * 4), X = new Float32Array(n * 3); for (let i = 0; i < n; i++) { Q.set(q, i * 4); X.set(x, i * 3); } gl.uniform4fv(u.uQ, Q); gl.uniform3fv(u.uX, X); gl.uniform1f(u.uReach, bodyV.reach); };
        if (u.uPaint) { gl.uniform1i(u.uPaint, UNIT.uSkin); gl.uniform1i(u.uBend, UNIT.uShape); gl.activeTexture(gl.TEXTURE0 + UNIT.uSkin); gl.bindTexture(TA, bodyV.paint); gl.activeTexture(gl.TEXTURE0 + UNIT.uShape); gl.bindTexture(TA, bodyV.bend); }
        if (!hidden) { gl.uniform4fv(u.uQ, p.Q); gl.uniform3fv(u.uX, p.X); gl.uniform1f(u.uReach, bodyV.reach); some(bodyV.man); if (!p.rig) packs.forEach(some); }
        if (p.rig) { stiff(p.rig.Q, p.rig.X); gl.uniform4fv(u.uRig, p.rig.on); packs.forEach(some); gl.uniform4f(u.uRig, 0, 0, 0, 0); }      // off his back: one stiff piece, where he put it
        for (const [name, it, far] of [["props", p.props, typeof PackWork === "object" && PackWork.REACH], ["cords", p.cords, p.cords?.reach]]) if (it?.t.length) { const g = bodyV[name] ||= (() => { const o = {}; bodyMesh(o, { it: new Uint8Array(28), itTri: new Uint32Array(3) }, ["it"]); return { ...o.it, v: o.of.it }; })(); if (g.made !== it) { g.made = it; g.n = it.t.length; gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.bufferData(gl.ARRAY_BUFFER, it.v, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, it.t, gl.DYNAMIC_DRAW); } stiff([0, 0, 0, 1], [0, 0, 0]); gl.uniform1f(u.uReach, far); some(g); }      // the small things he packs with, and a static line (exits.js)
        if (bodyV.sky) for (const h of p.loose) { stiff(h.Q, h.X); some(bodyV.sky[h.piece]); }      // a handle he has pulled
        for (const g of p.wings) {
          const k = g.packing || [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; gl.uniform4fv(u.uPkA, k[0]); gl.uniform4fv(u.uPkB, k[1]); gl.uniform4fv(u.uPkC, k[2]); gl.uniform4fv(u.uPkD, k[3]); if (k[4]) { ["uPkE", "uPkF", "uPkG", "uPkI", "uPkH"].forEach((n, i) => gl.uniform4fv(u[n], k[4 + i])); gl.uniform3fv(u.uPkL, k[9]); gl.uniform3fv(u.uPkR, k[10]); gl.uniform3fv(u.uPkN, k[11]); } else gl.uniform4f(u.uPkH, 0, 0, 0, 0); gl.uniform4fv(u.uLie, g.lie); gl.uniform1i(u.uDrop, g.drape ? g.drape.unit : DROP); gl.uniform4fv(u.uDrape, g.drape ? g.drape.at : [0, 0, 0, 0]); if (g.drape) gl.uniform1f(u.uDrapeY, g.drape.y); const e = g.tie || [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0]]; gl.uniform4fv(u.uTieA, e[0]); gl.uniform4fv(u.uTieL, e[1]); gl.uniform4fv(u.uTieD, e[2]); const h = g.haul || [[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]]; gl.uniform4fv(u.uHaulA, h[0]); gl.uniform4fv(u.uHaulB, h[1]); gl.uniform4fv(u.uHaulC, h[2]); if (u.uTear) { gl.uniform4fv(u.uTear, [0, 1, 2, 3].flatMap((i) => g.tear[i]?.slice(0, 4) || [0, 0, 0, 0])); gl.uniform4fv(u.uRip, [0, 1, 2, 3].flatMap((i) => { const r = g.tear[i]; return r ? [r[4] ?? 2, r[5] ?? 3, r[6] || 0, r[7] ?? 0.5] : [0, 0, 0, 0]; })); }
          const w = g.wing; let i = 0; while (i < w.at.length - 2 && g.t >= w.at[i + 1]) i++; const f = Math.min(1, Math.max(0, (g.t - w.at[i]) / (w.at[i + 1] - w.at[i]))), size = w.n * 8;
          vertices(w.vao, null, [[0, 3, gl.SHORT, true, 8, i * size, w.p], [6, 3, gl.SHORT, true, 8, (i + 1) * size, w.p], [1, 3, gl.BYTE, true, 4, i * size / 2, w.m], [7, 3, gl.BYTE, true, 4, (i + 1) * size / 2, w.m], [5, 4, gl.UNSIGNED_BYTE, true, 4, 0, w.c], [9, 3, gl.SHORT, true, 8, (w.at.length - 1) * size, w.p], [2, 2, gl.UNSIGNED_SHORT, true, 4, 0, w.e], [10, 4, gl.FLOAT, false, 32, 0, w.sim], [11, 4, gl.FLOAT, false, 32, 16, w.sim]]);
          { const j = g.joints; gl.uniform1i(u.uSilk, SILK + (g.silk ? g.silk.slot : 0)); gl.uniform4f(u.uSilkOn, w.sail?.U || 1, w.sail ? Sail.V : 1, g.silk ? 1 : 0, 0); if (j) { gl.uniform3fv(u.uSeat, j.seats[0]); gl.uniform3fv(u.uPoint, j.seats[1]); gl.uniform3fv(u.uKnot, j.knot); if (u.uRear) gl.uniform2fv(u.uRear, j.rear); if (u.uStow) { gl.uniform4fv(u.uStow, j.stow); gl.uniform3fv(u.uAlong, j.along); gl.uniform3fv(u.uOver, j.over); gl.uniform3fv(u.uLies, j.laid); gl.uniform1f(u.uPalm, j.palm); gl.uniform2fv(u.uHeld, j.held); } gl.uniform3fv(u.uTop, j.top); gl.uniform4fv(u.uLead, j.lead); gl.uniform4fv(u.uLink, j.link); } }
          gl.uniform1f(u.uWing, f); gl.uniform3fv(u.uSpent, g.spent); if (u.uDye) gl.uniform4fv(u.uDye, g.dye); gl.uniform1f(u.uReach, w.span); gl.uniform4fv(u.uPlan, w.plan || PLAN); gl.uniform3fv(u.uSewn, w.sewn || [0, 0.1, 4.24]); gl.uniform2fv(u.uTail, w.tail || [2.315, 2.315]); gl.uniform4fv(u.uBag, g.bag); gl.uniform4fv(u.uHeap, g.heap); gl.uniform4fv(u.uStall, g.stall); gl.uniform4fv(u.uTurn, g.q); gl.uniform4fv(u.uFly, g.fly); gl.uniform4fv(u.uPilot, g.pilot); gl.uniform4fv(u.uFault, g.fault); gl.uniform3fv(u.uFoot, g.foot); gl.uniform3fv(u.uPin, g.pin); gl.uniform3fv(u.uNose, g.nose); gl.uniform3fv(u.uAt, g.wingAt); gl.uniform3fv(u.uFrom, g.wingAt.map((v, k) => v - o[k])); gl.drawElements(gl.TRIANGLES, w.tri, w.type, 0); api.draws++; api.triangles += w.tri / 3;
          if (g.flaps?.tri.length && u.uLoose) { const f = bodyV.flaps ||= { vao: gl.createVertexArray(), v: gl.createBuffer(), e: gl.createBuffer() }; gl.bindVertexArray(f.vao); gl.bindBuffer(gl.ARRAY_BUFFER, f.v); if (f.made !== g.flaps) gl.bufferData(gl.ARRAY_BUFFER, g.flaps.v, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.e); if (f.made !== g.flaps) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.flaps.tri, gl.DYNAMIC_DRAW); f.made = g.flaps; vertices(f.vao, f.v, [[0, 3, gl.FLOAT, false, 40, 0], [1, 3, gl.FLOAT, false, 40, 12], [2, 2, gl.FLOAT, false, 40, 24], [3, 2, gl.FLOAT, false, 40, 32]]); gl.uniform1f(u.uLoose, 1); gl.drawElements(gl.TRIANGLES, g.flaps.tri.length, gl.UNSIGNED_SHORT, 0); gl.uniform1f(u.uLoose, 0); api.draws++; }      // the torn cloth that hangs out of its holes
        }
        gl.bindVertexArray(null); if (u.uPaint) { gl.activeTexture(gl.TEXTURE0 + UNIT.uSkin); gl.bindTexture(TA, T.uSkin[1]); gl.activeTexture(gl.TEXTURE0 + UNIT.uShape); gl.bindTexture(TA, T.uShape[1]); }
      }; let bodyU = null;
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
      if (api.person) {                                                    // his shadow, every frame: he never stands still for long
        const R = api.person.R, D = R * 2.1, c = api.person.mid; man = { c, R, m: new Float32Array([r[0] / R, up[0] / R, -s[0] / D, 0, r[1] / R, up[1] / R, -s[1] / D, 0, r[2] / R, up[2] / R, -s[2] / D, 0, 0, 0, 0, 1]) };
        gl.activeTexture(gl.TEXTURE0 + UNIT.uShade); gl.bindTexture(TA, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbS); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shadeT, 0, 3); gl.viewport(0, 0, SHADOW, SHADOW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
        use(bodyD); bodyU = bodyD.u; gl.uniformMatrix4fv(bodyU.uVP, false, man.m); gl.uniform3fv(bodyU.uFrom, sub(api.person.at, c)); him(c); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(TA, shadeT);
      } else man = null;
      // --- what is near first, then the country, then the sky, so nothing hidden is painted. Near and far each have their
      // own stretch of depth: one lens can't tell apart both a pebble's edge and a mesa 40 km off.
      if (e[1] < 4200) {
        const w = Math.ceil(canvas.width / 2), h = Math.ceil(canvas.height / 2); gl.activeTexture(gl.TEXTURE0 + UNIT.uPuffs); gl.bindTexture(T2, T.uPuffs[1]);
        if (w !== puffW || h !== puffH) { puffW = w; puffH = h; gl.texImage2D(T2, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T2, k, v); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, T.uPuffs[1], 0); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); use(cloudP); const u = cloudP.u;
        gl.uniformMatrix4fv(u.uInv, false, api.inv); gl.uniform3fv(u.uEye, e); gl.uniform3fv(u.uSun, api.sun); gl.uniform3fv(u.uLit, lit); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const list = choose(planesOf(api.near).slice(0, 5), e, true); api.tiles = list.length; let looks = 0; api.ahead.forEach((p, i) => { if (p.done || looks >= 2) return; looks++; let left = 0; needs(p, (id, x, z, l, tier, d) => { if (!ask(id, x, z, l, tier, 24 + i * 5 + d * (tier === undefined ? 0.8 : 1.6)).sent) left++; }); p.done = !left; });      // two places a frame, the soonest that still wants something: each look is a third of a millisecond
       list.sort((p, q) => p.d - q.d);
      gl.depthRange(0, 0.9); const seen = loose(planesOf(api.near), e, true); seen.sort((p, q) => p.d - q.d);
      if (api.hold) {                                                   // just put down somewhere: editor.js keeps the curtain shut until all that is in view is here (api.lack)
        const pl = planesOf(api.near); needs(e, (id, x, z, l, tier, d) => { if (tier !== undefined) return; const s = cell(l) * N, [a, b] = span(x, z, s); if (outside(pl, e, x - 5, a - 9, z - 5, x + s + 5, b + 6, z + s + 5)) return; if (!ask(id, x, z, l, undefined, d / 2 ** (l - LOW)).ready) lack++; });
        if (next) lack += next.need.filter(([id]) => !tiles.get(id)?.ready).length;
      }
      api.lack = lack;
      api.fading = list.filter((q) => q.m).length; if (api.fading || nowAt - boxAt < FADE || seen.some((q) => q.m)) dotted();
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); things(seen, api.near, e, stoneP, leafP, 0, planesOf(api.near)); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      if (api.person) { bodyU = common(bodyP, api.near, e); gl.uniform1f(bodyU.uUnder, 0.045); gl.uniform1f(bodyU.uPx, api.px); gl.uniform3fv(bodyU.uFrom, sub(api.person.at, e)); him(e, api.person.hidden); }
      ground(list.filter((q) => q.l <= 0 || q.d < 320), api.near, e, tileP, rockP, holeP);      // the far lens starts at 300 m: without the survey's own ground here too, there was a hole in the world wherever the rock had not come yet
      gl.depthRange(0.9, 1); ground(list.filter((q) => q.l > 0), api.far, e, tileP, rockP); gl.depthRange(0, 1);
      const hv = api.heaven, turned = GAL.map((g) => [0, 1, 2].map((k) => hv[k] * g[0] + hv[3 + k] * g[1] + hv[6 + k] * g[2])); use(skyP);
      gl.uniformMatrix4fv(skyP.u.uInv, false, api.inv); gl.uniform3fv(skyP.u.uEye, e); gl.uniform3fv(skyP.u.uSun, api.sun); gl.uniform3fv(skyP.u.uPole, hv.slice(6)); gl.uniformMatrix3fv(skyP.u.uGal, false, [0, 1, 2].flatMap((k) => turned.map((g) => g[k])));
      gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (api.sun[1] < -0.08) {
        use(starP); gl.uniform3fv(starP.u.uLit, lit); gl.uniform3fv(starP.u.uEye, e); gl.uniformMatrix4fv(starP.u.uVP, false, api.far); gl.uniformMatrix3fv(starP.u.uHeaven, false, hv); gl.uniform3fv(starP.u.uSun, api.sun); gl.uniform1f(starP.u.uPix, Math.max(1, canvas.height / 1080));
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(starV); gl.drawArrays(gl.POINTS, 0, skins.stars.byteLength / 8); gl.depthMask(true); gl.disable(gl.BLEND);
      }
      if (api.dust?.n) {
        const u = common(dustP, api.near, e); gl.uniform1f(u.uDot, 2 * Math.tan(api.fov / 2) / canvas.height); gl.bindBuffer(gl.ARRAY_BUFFER, dustB); gl.bufferData(gl.ARRAY_BUFFER, api.dust.data.subarray(0, api.dust.n * 12), gl.DYNAMIC_DRAW); gl.bindVertexArray(dustV);
        gl.depthRange(0, 0.9); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, api.dust.n); gl.depthMask(true); gl.disable(gl.BLEND); gl.depthRange(0, 1);
      }
      lay(); gl.bindVertexArray(null); hand();
    },
  };
  return api;
}
if (typeof module !== "undefined") module.exports = { loadMap, M4 };
