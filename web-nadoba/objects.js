// ep05 Baghdad jar: materials and builders. Meshes come from geo_nadoba.py; aK = ambient, curvature, depth in the clay wall, distance to the next break (or solder seam).
import * as THREE from '../web/three.module.js';
export {THREE};
const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float vn(vec3 p){p=RT*p;vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=vn(p)*.5;p=RT*p;s+=vn(p*2.03+3.)*.25;p=RT*p;s+=vn(p*4.1+7.)*.125;p=RT*p;s+=vn(p*8.3+1.)*.0625;p=RT*p;return s+vn(p*17.)*.03;}
vec2 pit(vec3 p,float dens){p=RT*p;vec3 i=floor(p-.5),f=p-i;float m=0.,id=0.;for(int k=0;k<8;k++){vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)),c=i+o;float h=h31(c+7.7);if(h>dens)continue;
 vec3 j=vec3(h31(c+13.1),h31(c+29.7),h31(c+41.3));float r=.14+.28*h31(c+3.3);vec3 d=f-o-.5-(j-.5)*.42;float w=1.-smoothstep(.45,1.,length(d*vec3(1.,1.+.9*j.x,1.+.9*j.y))/r);if(w>m){m=w;id=h/dens;}}return vec2(m,id);}`;
const HEAD=`varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n`,typ=v=>v&&v.isTexture?'sampler2D':v&&(v.isColor||v.isVector3)?'vec3':v&&v.isVector2?'vec2':'float';
const VTX=s=>'attribute vec4 aK;varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n'+s.replace('#include <begin_vertex>',`#include <begin_vertex>
 vO=position;vK=aK;vIn=0.;mat3 M=mat3(modelViewMatrix);
 #ifdef OBJECTSPACE_NORMALMAP
 #endif
 #ifdef USE_INSTANCING
 vO+=instanceMatrix[3].xyz*3.7;M=M*mat3(instanceMatrix);
 #endif
 vOx=normalize(M[0]);vOy=normalize(M[1]);vOz=normalize(M[2]);`);
function patch(m,{height='return 0.;',color='',rough='',metal='',glow='',uni={},ao='vK.x',clip='',off='vec3(0.)'}){
 m.userData.u=uni;const U=Object.keys(uni).map(k=>`uniform ${typ(uni[k].value)} ${k};`).join(''),pre=HEAD+U+NOISE;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=VTX(s.vertexShader).replace('vIn=0.;','vIn=dot(normal.xz,position.xz)<0.?1.:0.;');
  s.fragmentShader=pre+`float hgt(vec3 p){${height}}\n`+s.fragmentShader
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\n${clip}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n${color}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n${metal}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${glow}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {float e=.0025,h0=hgt(vO);vec3 g=vec3(hgt(vO+vec3(e,0,0))-h0,hgt(vO+vec3(0,e,0))-h0,hgt(vO+vec3(0,0,e))-h0)/e;
     vec3 gv=vOx*g.x+vOy*g.y+vOz*g.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv);}`)
   .replace('#include <aomap_fragment>',`float AO=clamp(${ao},0.,1.);reflectedLight.indirectDiffuse*=AO;reflectedLight.indirectSpecular*=smoothstep(.05,.95,AO);`);};
 const key=height+color+rough+metal+glow+ao+clip;m.customProgramCacheKey=()=>key;return m;}
// a shadow that has the same hole as the thing itself
export function cutShadow(m,uni,clip){const d=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});const U=Object.keys(uni).map(k=>`uniform ${typ(uni[k].value)} ${k};`).join('');d.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');s.fragmentShader='varying vec3 vO;'+U+NOISE+'\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+clip);};d.customProgramCacheKey=()=>'cut'+clip;m.customDepthMaterial=d;return m;}
const std=o=>new THREE.MeshStandardMaterial({color:0xffffff,...o});
// yellow clay: thrown on a wheel, buried, broken, glued. Fresh break shows a grey core between two orange layers.
export const clayMat=(off=new THREE.Vector3())=>patch(std({roughness:.93,metalness:0,envMapIntensity:.55}),{uni:{uOf:{value:off}},
 height:`vec3 q=p+uOf;float a=atan(q.x,q.z);return vn(q*42.)*.0021+vn(q*88.)*.0013+vn(q*190.)*.0006+.0011*vn(vec3(a*1.5,q.y*62.,2.))+.0007*vn(vec3(a*3.,q.y*150.,5.))-.0050*pit(q*21.,.24).x-.0026*pit(q*52.+9.,.34).x;`,
 color:`vec3 q=vO+uOf;float a=atan(q.x,q.z),n1=fb(q*1.5+4.),n2=fb(q*5.+9.),n3=fb(q*21.),n4=vn(q*95.),cav=smoothstep(.0,-.75,vK.y),edge=smoothstep(.30,.95,vK.y);vec2 gr=pit(q*44.+3.,.34);float gd=gr.x*step(gr.y,.58),gl=gr.x*step(.58,gr.y);
  float w0=vn(vec3(a*1.2,q.y*34.,1.))*.6+vn(vec3(a*2.,q.y*92.,4.))*.4;
  vec3 c=mix(vec3(.660,.400,.142),vec3(.450,.215,.070),smoothstep(.36,.64,n1+(n2-.48)*.5));
  c*=.80+.42*n3;c*=.93+.14*w0;
  float low=smoothstep(-.15,-1.0,q.y+(n1-.48)*.9);c=mix(c,vec3(.200,.098,.040)*(.7+.7*n3),clamp(low*.72+smoothstep(.57,.70,n2+(n3-.48)*.4)*.62,0.,.9));
  float lime=smoothstep(.560,.615,fb(q*2.7+21.)+(n3-.48)*.40+(n4-.5)*.05);c=mix(c,vec3(.700,.580,.400)*(.72+.5*n3),lime*.80);
  c=mix(c,vec3(.105,.056,.026),gd*.55);c=mix(c,vec3(.74,.62,.44),gl*.50);
  float br=vK.w*.08+(n3-.48)*.010;float fil=smoothstep(.047,.034,br)*smoothstep(.47,.53,fb(q*3.3+40.));c=mix(c,vec3(.735,.600,.395)*(.86+.25*n4),fil*.92);
  c=mix(c,vec3(.120,.058,.024),smoothstep(.0135,.004,vK.w*.08)*.85);
  float d=vK.z;float inner=smoothstep(.86,1.0,d);vec3 ci=mix(vec3(.400,.215,.080),vec3(.225,.112,.043),smoothstep(.3,.7,n1+(w0-.5)*.5))*(.75+.55*n3);ci=mix(ci,vec3(.52,.42,.28),lime*.45);c=mix(c,ci,inner);
  float cut=smoothstep(.045,.10,d)*smoothstep(.955,.90,d);vec3 cc=mix(vec3(.560,.285,.105),vec3(.250,.180,.118),smoothstep(.17,.40,d+(n2-.48)*.25)*smoothstep(.86,.66,d+(n2-.48)*.25))*(.72+.65*n3);cc=mix(cc,vec3(.10,.06,.035),gd*.65);cc=mix(cc,vec3(.80,.70,.52),gl*.65);
  c=mix(c,cc,cut);c*=mix(1.,.42,cav*.8*(1.-cut*.5));c=mix(c,c*1.32+.02,edge*.5);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=.90+.10*n3-.10*lime;`});
// where the front of the tube is folded away (uA = half angle of the opening)
export const TCLIP=`{float ta=abs(atan(vO.x,vO.z)),tn=(vn(vO*13.)-.5)*.10+(vn(vO*37.)-.5)*.035,ty=max(vO.y-.745,-.800-vO.y);float te=max(ta-uA-tn*step(.01,uA),(ty+tn*.35)*4.);if(uA>.01&&te<0.)discard;}`;
export const copperMat=u=>patch(std({metalness:1,roughness:.45,side:THREE.DoubleSide}),{uni:{uA:u.open,uIn:u.in_,uHot:u.hot,uGl:u.glow},clip:TCLIP,ao:`mix(vK.x,vK.x*mix(.74,.60,vIn),uIn)`,
 height:`return vn(p*40.)*.0016+vn(p*88.)*.0009+vn(p*200.)*.0004+.0006*vn(vec3(p.x*30.,p.y*9.,p.z*30.));`,
 color:`float n1=fb(vO*2.3+3.),n2=fb(vO*8.+5.),n3=fb(vO*33.),n4=vn(vO*120.),cav=smoothstep(.0,-.7,vK.y),edge=smoothstep(.25,.95,vK.y);
  float pat=smoothstep(.36,.60,.60-.34*vIn+(n1-.485)*1.7+(n2-.485)*1.0+(n3-.48)*.8+cav*.30-edge*.38);
  float oxi=smoothstep(.34,.62,.52+(n2-.485)*1.6+(n3-.48)*.8-edge*.45+cav*.3);
  vec3 bare=vec3(.86,.36,.17)*(.60+.75*n3),dk=vec3(.200,.074,.036)*(.6+.9*n3);
  vec3 gr=mix(vec3(.034,.205,.150)*(.55+n3),vec3(.270,.520,.400),smoothstep(.47,.70,n2*.55+n3*.45+cav*.06));gr=mix(gr,vec3(.026,.110,.215)*(.6+n3),smoothstep(.560,.640,fb(vO*4.2+30.))*.75);gr=mix(gr,vec3(.018,.090,.070),smoothstep(.46,.36,n1)*.6);
  vec3 c=mix(mix(bare,dk,oxi*.78),gr,pat);
  float so=smoothstep(.62,.30,vK.w+(n3-.48)*.6)*step(abs(vO.y),.86);c=mix(c,mix(vec3(.255,.245,.215),vec3(.085,.105,.085),smoothstep(.40,.58,n2+(n3-.48)*.5))*(.7+.7*n3),so*.80);
  float ta=abs(atan(vO.x,vO.z)),tn=(vn(vO*13.)-.5)*.10+(vn(vO*37.)-.5)*.035,te=uA>.01?max(ta-uA-tn,(max(vO.y-.745,-.800-vO.y)+tn*.35)*4.):9.;float rim=smoothstep(.040,.012,te),capF=(!gl_FrontFacing&&uA>.01)?1.:0.;c=mix(c,vec3(.96,.46,.22),max(rim*.8,capF));cav*=1.-capF;
  diffuseColor.rgb=c*mix(1.,.45,cav*.7);`,
 rough:`roughnessFactor=mix(mix(mix(.30,.50,oxi),.76,pat),.55,so)+(n3-.48)*.25;roughnessFactor=mix(roughnessFactor,.42,max(rim,capF));`,metal:`metalnessFactor=mix(mix(mix(1.,.84,oxi),.10,pat),.45,so);metalnessFactor=mix(metalnessFactor,.55,max(rim,capF));`,
 glow:`totalEmissiveRadiance+=vec3(.95,.42,.18)*max(rim*.6,capF)*(.10+uHot*2.2)+vec3(.55,.80,1.)*uGl*(.05+.35*max(rim,capF))*(.4+.6*vIn);`});
export const ironMat=u=>patch(std({metalness:.2,roughness:.9,envMapIntensity:.8}),{uni:{uIn:u.in_,uGl:u.glow,uLv:u.lvl},ao:`mix(vK.x,vK.x*.72,uIn)`,
 height:`return vn(p*60.)*.0026+vn(p*130.)*.0016+vn(p*260.)*.0007;`,
 color:`float n1=fb(vO*4.+3.),n2=fb(vO*13.+5.),n3=fb(vO*42.),n4=vn(vO*150.),cav=smoothstep(.0,-.7,vK.y),edge=smoothstep(.2,.9,vK.y);
  vec3 c=mix(vec3(.078,.034,.020),vec3(.330,.108,.030),smoothstep(.36,.62,n2*.7+n1*.3+(n3-.48)*.5));c=mix(c,vec3(.620,.255,.062),smoothstep(.56,.68,n2*.4+n3*.6)*.85);c=mix(c,vec3(.032,.020,.022),smoothstep(.55,.66,n1+(n3-.48)*.5)*.8);
  c=mix(c,vec3(.50,.36,.20),smoothstep(.60,.68,fb(vO*7.+50.))*.45);c*=.8+.4*n4;c*=mix(1.,.38,cav*.8);c=mix(c,c*1.5,edge*.4);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=.88-.25*edge+(n3-.48)*.2;`,metal:`metalnessFactor=.10+.45*edge;`,glow:`totalEmissiveRadiance+=vec3(.55,.82,1.)*uGl*(.25+1.1*pow(max(0.,1.-abs(dot(normalize(vNormal),normalize(vViewPosition)))),1.5));`});
export const tarMat=()=>patch(std({metalness:0,roughness:.4,envMapIntensity:1.25}),{
 height:`return vn(p*17.)*.0060+vn(p*44.)*.0022+vn(p*120.)*.0007;`,
 color:`float n2=fb(vO*9.+5.),n3=fb(vO*38.),cav=smoothstep(.1,-.6,vK.y);vec3 c=vec3(.0140,.0112,.0100)*(.6+n3);float du=smoothstep(.47,.74,n2*.5+n3*.5+cav*.10);c=mix(c,vec3(.150,.090,.046)*(.4+n3),du*.34);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=mix(.20+.34*n3,.95,du*.75);`});
export const roomMat=col=>{const m=patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,color:`float n1=fb(vO*.55);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);`});const f=m.onBeforeCompile;
 // the shadow is sharp at the foot of the jar and soft on the wall (4.6 behind it)
 m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('spotLightShadow.shadowRadius,','spotLightShadow.shadowRadius*mix(10.,1.,smoothstep(-3.6,-.3,vO.z-4.6)),'));};return m;};
// papyrus: two crossed layers of fibre, ink written by a pen (strokes only, not a real text)
function ink(){const c=document.createElement('canvas');c.width=2048;c.height=1100;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2048,1100);let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};x.lineCap='round';
 for(let col=0;col<3;col++){const x0=130+col*640,w=520;for(let l=0;l<13;l++){let px=x0+w-r()*16,y=112+l*70+(r()-.5)*8;const end=x0+(l===12?w*.5:r()*46);while(px>end){const h=26+r()*10,g=.55+.45*r();x.strokeStyle=`rgba(255,255,255,${g})`;
    const k=Math.floor(r()*7);x.beginPath();const T=(a,b,wd)=>{x.lineWidth=wd;};T(0,0,5.5+r()*3);
    if(k===0){x.moveTo(px,y-h*.6);x.quadraticCurveTo(px-4,y+4,px-20,y+h*.25);}else if(k===1){x.moveTo(px,y-h*.3);x.lineTo(px-22,y-h*.35);x.lineTo(px-24,y+h*.35);}else if(k===2){x.arc(px-11,y-2,9+r()*3,.4,5.6);}else if(k===3){x.moveTo(px,y-h*.2);x.quadraticCurveTo(px-14,y-h*.7,px-22,y-h*.1);x.lineTo(px-20,y+h*.8);}else if(k===4){x.moveTo(px-4,y-h*.5);x.lineTo(px-9,y+h*.35);x.moveTo(px-20,y-h*.4);x.lineTo(px-16,y+h*.3);}else if(k===5){x.moveTo(px,y+h*.2);x.quadraticCurveTo(px-16,y+h*.4,px-30,y+h*.12);x.moveTo(px-8,y-h*.5);x.lineTo(px-13,y-h*.35);}else{x.moveTo(px,y-h*.35);x.quadraticCurveTo(px-20,y-h*.2,px-8,y+h*.1);x.quadraticCurveTo(px-2,y+h*.3,px-24,y+h*.32);}
    x.stroke();px-=26+r()*12+(r()<.18?22:0);}}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
export const papMat=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:0,envMapIntensity:.5,side:THREE.DoubleSide}),{uni:{uInk:{value:ink()}},ao:`1.`,
 clip:`{float ex=min(vK.x*2.3,(1.-vK.x)*9.),ey=min(vK.y,1.-vK.y)*1.25,nn=fb(vec3(vK.x*9.,vK.y*5.,1.)),n9=vn(vec3(vK.x*70.,vK.y*36.,3.));if(min(ex,ey)<.004+.075*max(0.,nn-.43)+.010*n9)discard;float ho=fb(vec3(vK.x*13.,vK.y*8.,7.));if(ho>.715)discard;}`,
 color:`float fv=vn(vec3(vK.x*560.,vK.y*7.,1.)),fh=vn(vec3(vK.x*9.,vK.y*230.,2.)),st=vn(vec3(vK.x*64.,vK.y*1.5,5.)),n1=fb(vec3(vK.x*5.,vK.y*3.,9.)),n3=fb(vec3(vK.x*50.,vK.y*27.,4.));
  vec3 c=mix(vec3(.640,.420,.165),vec3(.400,.225,.075),smoothstep(.34,.66,n1));c*=.72+.26*fv+.20*fh+.12*st;c=mix(c,vec3(.215,.100,.034),smoothstep(.55,.68,n1*.5+n3*.5)*.65);float ed=min(min(vK.x*2.3,(1.-vK.x)*2.3),min(vK.y,1.-vK.y)*1.25);c*=mix(.55,1.,smoothstep(.0,.055,ed));
  float ik=texture2D(uInk,vec2(vK.x,vK.y)).r*smoothstep(.30,.52,n3+.18)*(.80+.30*fv)*(gl_FrontFacing?1.:.12);c=mix(c,vec3(.022,.013,.010),clamp(ik*1.15,0.,.94));diffuseColor.rgb=c;`,
 height:`return vn(vec3(vK.x*560.,vK.y*7.,1.)+p*.0)*.0;`,rough:`roughnessFactor=.80+.15*n3;`});
export async function loadGeo(name='jar'){
 const M=await(await fetch(`../web-nadoba/geo/${name}.json`)).json(),B=await(await fetch(`../web-nadoba/geo/${name}.bin`)).arrayBuffer(),G={meta:M};
 for(const k in M){const m=M[k];if(!m||m.nv===undefined)continue;const ib=new THREE.InterleavedBuffer(new Float32Array(B,m.v,m.nv*10),10),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('aK',new THREE.InterleavedBufferAttribute(ib,4,6));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(B,m.i,m.ni),1));g.userData=m;G[k]=g;}
 return G;}
export function aK(g){const n=g.attributes.position.count,k=new Float32Array(n*4).fill(1);for(let i=0;i<n;i++)k[4*i+1]=0;g.setAttribute('aK',new THREE.BufferAttribute(k,4));return g;}
// curved backdrop: floor runs into the wall, wall plane at z=0
export function cyc(rad=3){const P=[];P.push([90,0]);for(let z=60;z>rad;z-=1.5)P.push([z,0]);for(let i=0;i<=40;i++){const a=i/40*Math.PI/2;P.push([rad-rad*Math.sin(a),rad-rad*Math.cos(a)]);}for(let y=rad+2;y<60;y+=4)P.push([0,y]);
 const xs=[];for(let x=-60;x<=60;x+=4)xs.push(x);const pos=[],nor=[],idx=[];
 P.forEach(([z,y])=>{let a=0;if(z<rad)a=Math.min(1,(y>=rad?1:Math.acos(Math.max(-1,Math.min(1,(rad-y)/rad)))/(Math.PI/2)))*Math.PI/2;xs.forEach(x=>{pos.push(x,y,z);nor.push(0,Math.cos(a),Math.sin(a));});});
 const n=xs.length;for(let i=0;i<P.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return aK(g);}
export function rock(){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),k=.92+.14*Math.sin(v.x*2.6+1)*Math.cos(v.y*2.9)+.08*Math.sin(v.z*3.3);p.setXYZ(i,v.x*k*1.15,v.y*k*.75,v.z*k);}g.computeVertexNormals();return aK(g);}
