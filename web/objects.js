// Object builders and materials. Meshes come from geo.py (distance fields), everything else is computed here.
import * as THREE from './three.module.js';
export {THREE};
const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float vn(vec3 p){p=RT*p;vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=vn(p)*.5;p=RT*p;s+=vn(p*2.03+3.)*.25;p=RT*p;s+=vn(p*4.1+7.)*.125;p=RT*p;s+=vn(p*8.3+1.)*.0625;p=RT*p;return s+vn(p*17.)*.03;}`;
const HEAD=`varying vec3 vO;varying vec2 vK;varying vec3 vOx,vOy,vOz;varying float vIn,vZ;float holeD=0.,holeG=0.;\n`;
function patch(m,{height,color,rough='',metal='',glow='',boost='1.',uni={}}){
 m.userData.u=uni;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
  s.vertexShader='attribute vec2 aK;varying vec3 vO;varying vec2 vK;varying vec3 vOx,vOy,vOz;varying float vIn,vZ;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vO=position;vK=aK;vZ=0.;vIn=step(dot(normal,position),0.);mat3 M=mat3(modelViewMatrix);
   #ifdef USE_INSTANCING
   vO+=instanceMatrix[3].xyz*3.7;vZ=instanceMatrix[3].z;M=M*mat3(instanceMatrix);
   #endif
   vOx=normalize(M[0]);vOy=normalize(M[1]);vOz=normalize(M[2]);`);
  const U=Object.keys(uni).map(k=>`uniform ${uni[k].value&&(uni[k].value.isColor||uni[k].value.isVector3)?'vec3':uni[k].value&&uni[k].value.isVector2?'vec2':'float'} ${k};`).join('');
  s.fragmentShader=HEAD+U+NOISE+`float hgt(vec3 p){${height}}\n`+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>\n${color}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n${metal}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${glow}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {float e=.0025,h0=hgt(vO);vec3 g=vec3(hgt(vO+vec3(e,0,0))-h0,hgt(vO+vec3(0,e,0))-h0,hgt(vO+vec3(0,0,e))-h0)/e;
     vec3 gv=vOx*g.x+vOy*g.y+vOz*g.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv);}`)
   .replace('#include <aomap_fragment>',`
    float AO=vK.x;reflectedLight.indirectDiffuse*=AO;reflectedLight.indirectSpecular*=smoothstep(.05,.95,AO);float LB=${boost};reflectedLight.directDiffuse*=LB;reflectedLight.directSpecular*=LB;reflectedLight.indirectDiffuse*=LB;reflectedLight.indirectSpecular*=LB;`);};
 m.customProgramCacheKey=()=>height+color+rough+metal+glow+boost;return m;}
const C=x=>({value:new THREE.Color(x)});
export function bronze(o={}){return patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4}),{
 uni:{uB:C(o.bare??0xB98A50),uD:C(o.dark??0x4a2f1c),uP:C(o.patina??0x33685a),uL:C(o.light??0x83a893),uAmt:{value:o.amount??.5},uHb:o.hb??{value:1},uOff:o.off??{value:-999},uCl:o.clean??{value:0},uFn:o.fn??{value:new THREE.Vector3(0,1,0)},uFu:o.fu??{value:new THREE.Vector3(1,0,0)},uFr:o.fr??{value:.3},uRun:o.run??{value:-9},uRk:o.rk??{value:0}},
 height:`return vn(p*46.)*.0011+vn(p*95.)*.0006+vn(p*210.)*.00025;`,
 color:`float n1=fb(vO*2.6+11.),n2=fb(vO*9.+5.),n3=fb(vO*38.),n4=vn(vO*120.);
  float cav=smoothstep(.0,-.7,vK.y)+.55*smoothstep(.75,.35,vK.x),edge=smoothstep(.25,.95,vK.y);
  float pat=smoothstep(.37,.62,uAmt+(n1-.485)*1.5+(n2-.485)*.9+(n3-.48)*.75+cav*.34-edge*.30-.30*smoothstep(.4,.6,vIn));
  float oxi=smoothstep(.36,.62,.52+(n2-.485)*1.6+(n3-.48)*.8-edge*.45+cav*.3);pat=mix(pat,mix(1.-.92*smoothstep(.12,.55,edge),pat*.75,smoothstep(.99,1.05,length(vO))),uCl);oxi*=1.-.9*uCl;
  vec3 bare=uB*(.72+.55*n3),dk=uD*(.7+.9*n3);
  vec3 gr=mix(uP*(.55+.9*n3),uL,smoothstep(.50,.72,n2*.6+n3*.4+(n4-.5)*.10+cav*.06));gr=mix(gr,uP*.38,smoothstep(.55,.40,n1)*.55);
  vec3 bc=mix(bare,dk,oxi*.85);diffuseColor.rgb=mix(bc,gr,pat);diffuseColor.rgb*=mix(1.,.45,clamp(cav,0.,1.)*.7);`,
 rough:`roughnessFactor=mix(mix(.27,.46,oxi),.74,pat)+(n3-.48)*.25;`,
 metal:`metalnessFactor=mix(mix(1.,.86,oxi),.12,pat);`,
 boost:`uHb*mix(.07,1.,smoothstep(-.35,.35,vZ-uOff))`,
 glow:`{float h=dot(vO,uFn);vec3 q=vO-uFn*h;float r=length(q),a=atan(dot(q,cross(uFn,uFu)),dot(q,uFu));totalEmissiveRadiance+=vec3(1.,.58,.18)*uRk*step(.70,h)*exp(-pow((r-uFr)/.024,2.))*(2.3*exp(-(1.-cos(a-uRun))*9.)+.25*step(a,uRun));}`});}
export const soilMat=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:.35}),{
 height:`return vn(p*19.)*.009+vn(p*47.)*.0045+vn(p*110.)*.0018;`,
 color:`float n1=fb(vO*3.),n3=fb(vO*24.);diffuseColor.rgb=mix(vec3(.105,.045,.022),vec3(.33,.165,.082),smoothstep(.25,.72,n1*.55+n3*.5));
  diffuseColor.rgb*=.72+.7*vn(vO*90.);diffuseColor.rgb+=vec3(.16,.10,.06)*smoothstep(.83,.90,vn(vO*33.));`});
export const roomMat=(col)=>patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,
 color:`float n1=fb(vO*.55);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);`});
export const woodMat=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.52,metalness:0,envMapIntensity:.6}),{
 height:`return vn(vec3(p.x*60.,p.y*3.,p.z*60.))*.0018;`,
 color:`float g=fb(vec3(vO.x*13.,vO.y*1.1,vO.z*13.)),g2=vn(vec3(vO.x*80.,vO.y*5.,vO.z*80.));diffuseColor.rgb=mix(vec3(.20,.075,.028),vec3(.52,.25,.10),smoothstep(.3,.7,g*.75+g2*.25));`});
export const yarnMat=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0,envMapIntensity:.5}),{
 height:`return 0.;`,
 color:`float st=.5+.5*sin(vK.x*230.+vK.y*12.566);diffuseColor.rgb=vec3(1.,.66,.30)*(.52+.55*st)*(.9+.2*vn(vec3(vK.x*300.,vK.y*9.,1.)));`});
yarnMat.noAO=true;
// --- the sky disc: blue-green bronze with a coat of earth that can fall off (uMud 1 -> 0), rim holes punched one after another (uHoles)
const MUD=`vec3 mO=vO+vec3(uOf,0.);float md=smoothstep(-.10,.10,uMud*1.35-.17-(fb(mO*3.1+2.)*.75+fb(mO*13.)*.38-.08));vec3 mudC=mix(vec3(.060,.028,.014),vec3(.21,.108,.055),smoothstep(.25,.7,fb(mO*7.)*.6+fb(vO*30.)*.5));`;
const AI=(()=>{const u=(x,y)=>[(x-450)/398,(440-y)/398],[a,b,c]=[u(712,188),u(793,430),u(732,668)],A=2*(b[0]-a[0]),B=2*(b[1]-a[1]),C2=2*(c[0]-a[0]),D=2*(c[1]-a[1]),n=p=>p[0]*p[0]+p[1]*p[1],e=n(b)-n(a),f=n(c)-n(a),k=A*D-B*C2,x=(e*D-B*f)/k,y=(A*f-e*C2)/k;return[x,y,Math.hypot(a[0]-x,a[1]-y)].map(v=>v.toFixed(5));})();
// where the lost left band was: only a shallow groove
const GRO=p=>`float ga=atan(${p}.y,-${p}.x)-.02,gr0=length(${p}.xy),gd=max(max(gr0-.972,${AI[2]}-length(vec2(-${p}.x,${p}.y)-vec2(${AI[0]},${AI[1]}))),(abs(ga)-.7156)*gr0);`;
export const holeAt=j=>{const m=(x,n)=>x,b=((j+.5)/39-.5)*2*Math.PI+.03*Math.sin(j*5.3),r=.950+.006*Math.sin(j*3.1);return[Math.cos(b)*r,Math.sin(b)*r,(29-j+39)%39];};
export function discBronze(u){return patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.5}),{
 uni:{uMud:u.mud,uHoles:u.holes,uGr:u.gr,uOf:{value:new THREE.Vector2(0,0)}},
 height:GRO('p')+`return vn(p*42.)*.0016+vn(p*90.)*.0009+vn(p*200.)*.0003-.012*uGr*smoothstep(.007,-.007,gd);`,
 color:`{float a=atan(vO.y,vO.x)/6.2831853+.5,i=floor(a*39.);float hh=0.;for(int k=-1;k<=1;k++){float j=mod(i+float(k)+39.,39.),b=((j+.5)/39.-.5)*6.2831853+.03*sin(j*5.3);vec2 q=vec2(cos(b),sin(b))*(.950+.006*sin(j*3.1));float r=.0225+.003*sin(j*7.7),d=length(vO.xy-q),o=mod(29.-j+39.,39.);if(o<uHoles){if(d<r)discard;hh=max(hh,smoothstep(r*1.7,r*1.05,d));float g=uHoles-o;holeG+=exp(-g/9.)*(2.0*exp(-pow((d-r)/.016,2.))+.16*exp(-pow((d-r)/.045,2.)));}}diffuseColor.a=1.-hh*.0;holeD=hh;}
  float n1=fb(vO*2.1+4.),n2=fb(vO*8.+5.),n3=fb(vO*34.),n4=vn(vO*110.);float cav=smoothstep(.0,-.8,vK.y),edge=smoothstep(.3,.95,vK.y);
  float pat=smoothstep(.34,.62,.70+(n1-.485)*1.3+(n2-.485)*.9+(n3-.48)*.7+cav*.3-edge*.25);
  vec3 dk=vec3(.115,.070,.040)*(.6+n3),gr=mix(vec3(.022,.105,.105)*(.5+n3),vec3(.075,.235,.205),smoothstep(.46,.74,n2*.55+n3*.45+cav*.05));gr=mix(gr,vec3(.020,.062,.105),smoothstep(.42,.60,n1)*.65);
  diffuseColor.rgb=mix(dk,gr,pat);diffuseColor.rgb+=vec3(.012,.024,.020)*smoothstep(.70,.88,n4)*pat;diffuseColor.rgb*=1.-.6*holeD;`+GRO('vO')+`{float gi=smoothstep(.007,-.007,gd)*uGr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.062,.030)*(.55+.9*n3),gi*.85);diffuseColor.rgb*=1.-.7*uGr*exp(-pow(gd/.009,2.));}`+MUD+`diffuseColor.rgb=mix(diffuseColor.rgb,mudC,md);`,
 rough:`roughnessFactor=mix(mix(.42,.66,pat),1.,md)+(n3-.48)*.25;`,metal:`metalnessFactor=mix(mix(.85,.22,pat),0.,md);`,glow:`totalEmissiveRadiance+=vec3(1.,.60,.18)*holeG;`});}
export function gold(u,of){return patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.3}),{
 uni:{uMud:u.mud,uOf:{value:new THREE.Vector2(...of)},uGlow:{value:0},uTr:{value:-9},uSg:{value:1},uLo:{value:0},uHi:{value:0},uTk:{value:0},uLift:u.lift},
 height:`return vn(p*26.)*.0018+vn(p*60.)*.0010+vn(p*170.)*.0003;`,
 color:`float n2=fb(vO*7.+uOf.x*5.),n3=fb(vO*30.+uOf.y*5.);float cav=smoothstep(.1,-.7,vK.y);diffuseColor.rgb=vec3(.95,.60,.17)*(.80+.40*n2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.17,.05),clamp(smoothstep(.52,.72,n3*.6+n2*.4)*.55+cav*.6,0.,1.));`+MUD+`diffuseColor.rgb=mix(diffuseColor.rgb,mudC,md);`,
 rough:`roughnessFactor=mix(.30+.22*n3+cav*.2,1.,md);`,metal:`metalnessFactor=mix(1.,0.,md);`,
 glow:`float an=atan(vO.y+uOf.y,(vO.x+uOf.x)*uSg);totalEmissiveRadiance+=vec3(1.,.62,.20)*(uGlow+uTk*(1.6*exp(-pow((an-uTr)/.10,2.))+.55*smoothstep(uLo-.02,uLo+.02,an)*smoothstep(uHi+.02,uHi-.02,an)))*(1.-md)+diffuseColor.rgb*uLift*(1.-md);`});}
export async function loadGeo(name='dod'){
 const M=await(await fetch(`../web/geo/${name}.json`)).json(),B=await(await fetch(`../web/geo/${name}.bin`)).arrayBuffer(),G={meta:M};
 for(const k in M){const m=M[k];if(!m||m.nv===undefined)continue;const ib=new THREE.InterleavedBuffer(new Float32Array(B,m.v,m.nv*8),8),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('aK',new THREE.InterleavedBufferAttribute(ib,2,6));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(B,m.i,m.ni),1));g.userData=m;G[k]=g;}
 return G;}
export function aK(g,a=1,b=0){const n=g.attributes.position.count,k=new Float32Array(n*2);for(let i=0;i<n;i++){k[2*i]=a;k[2*i+1]=b;}g.setAttribute('aK',new THREE.BufferAttribute(k,2));return g;}
// curved backdrop: floor runs into the wall, wall plane at z=0
export function cyc(rad=3){const P=[];P.push([90,0]);for(let z=60;z>rad;z-=1.5)P.push([z,0]);for(let i=0;i<=40;i++){const a=i/40*Math.PI/2;P.push([rad-rad*Math.sin(a),rad-rad*Math.cos(a)]);}for(let y=rad+2;y<60;y+=4)P.push([0,y]);
 const xs=[];for(let x=-60;x<=60;x+=4)xs.push(x);const pos=[],nor=[],idx=[];
 P.forEach(([z,y],i)=>{let a=0;if(z<rad)a=Math.min(1,(y>=rad?1:Math.acos(Math.max(-1,Math.min(1,(rad-y)/rad)))/(Math.PI/2)))*Math.PI/2;xs.forEach(x=>{pos.push(x,y,z);nor.push(0,Math.cos(a),Math.sin(a));});});
 const n=xs.length;for(let i=0;i<P.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return aK(g);}
export function shaft(){const p=[[0,-1.95],[.10,-1.95],[.128,-1.92],[.135,-1.87],[.118,-1.8],[.105,-1.7],[.108,-1.5],[.118,-1.2],[.13,-.95],[.142,-.7],[.146,.0],[.144,.72],[.135,.86],[.10,.90],[0,.90]].map(a=>new THREE.Vector2(...a));
 const c=new THREE.SplineCurve(p.slice(1,-1)).getPoints(120);return aK(new THREE.LatheGeometry([p[0],...c,p[p.length-1]],64));}
export function rock(){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),k=.92+.14*Math.sin(v.x*2.6+1)*Math.cos(v.y*2.9)+.08*Math.sin(v.z*3.3);p.setXYZ(i,v.x*k*1.15,v.y*k*.85,v.z*k);}g.computeVertexNormals();return aK(g);}
