// Materials of the stone sphere episode. Meshes come from geo_gule.py; colour, grain, lichen and crystals are computed per pixel here.
import * as THREE from '../web/three.module.js';
export {THREE};
export const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float vn(vec3 p){p=RT*p;p+=.35*sin(1.7*p.yzx+vec3(.3,1.9,4.1));vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
// gradient noise for the pecked skin: value noise showed its square grid on the first frame
// x = value, yzw = its slope, so one look-up per layer is enough for the relief
vec4 gnd(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);
 vec3 A=h33(i)*2.-1.,B=h33(i+vec3(1,0,0))*2.-1.,C=h33(i+vec3(0,1,0))*2.-1.,D=h33(i+vec3(1,1,0))*2.-1.,E=h33(i+vec3(0,0,1))*2.-1.,F=h33(i+vec3(1,0,1))*2.-1.,G=h33(i+vec3(0,1,1))*2.-1.,H=h33(i+vec3(1,1,1))*2.-1.;
 float a=dot(A,w),b=dot(B,w-vec3(1,0,0)),c=dot(C,w-vec3(0,1,0)),d=dot(D,w-vec3(1,1,0)),e=dot(E,w-vec3(0,0,1)),f=dot(F,w-vec3(1,0,1)),g=dot(G,w-vec3(0,1,1)),h=dot(H,w-vec3(1,1,1));
 vec3 k=vec3(b,c,e)-a,m=vec3(a-b-c+d,a-c-e+g,a-b-e+f);float q=-a+b+c-d+e-f-g+h;
 return vec4(a+dot(u,k)+dot(u*u.yzx,m)+u.x*u.y*u.z*q,A+u.x*(B-A)+u.y*(C-A)+u.z*(E-A)+u.x*u.y*(A-B-C+D)+u.y*u.z*(A-C-E+G)+u.z*u.x*(A-B-E+F)+u.x*u.y*u.z*(-A+B+C-D+E-F-G+H)+du*(k+u.yzx*m+u.zxy*m.zxy+u.yzx*u.zxy*q));}
float fb(vec3 p){float s=vn(p)*.5;p=RT*p;s+=vn(p*2.03+3.)*.25;p=RT*p;s+=vn(p*4.1+7.)*.125;p=RT*p;s+=vn(p*8.3+1.)*.0625;p=RT*p;return s+vn(p*17.)*.03;}
vec4 cel(vec3 p){p=RT*p;vec3 b=floor(p-.5);float d1=9.,d2=9.;vec3 id=vec3(0.);for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)),h=h33(c),v=c+.1+.8*h-p;float d=dot(v,v);if(d<d1){d2=d1;d1=d;id=h;}else if(d<d2)d2=d;}return vec4(id,sqrt(d2)-sqrt(d1));}`;
// height/colour/... are GLSL; vO = place in the stone (does not move when the stone moves), vK = (occlusion or skin flag, curvature), vL = lichen fields, vS = seed of a copy
function patch(m,{decl='',height='return 0.;',color='',rough='',metal='',glow='',bend='',ao='vK.x',uni={}}){
 m.userData.u=uni;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
  const ty=v=>v.isColor||v.isVector3?'vec3':v.isVector4?'vec4':v.isVector2?'vec2':'float',U=Object.keys(uni).map(k=>{const v=uni[k].value;return Array.isArray(v)?`uniform ${ty(v[0])} ${k}[${v.length}];`:`uniform ${ty(v)} ${k};`;}).join('');
  s.vertexShader='attribute vec2 aK,aL;\n#ifdef USE_INSTANCING\nattribute vec4 aS;\n#endif\nuniform vec3 uO;varying vec3 vO;varying vec2 vK,vL;varying vec4 vS;varying vec3 vOx,vOy,vOz;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vO=position+uO;vK=aK;vL=aL;vS=vec4(0.,0.,0.,.5);mat3 M=mat3(modelViewMatrix);
   #ifdef USE_INSTANCING
   vS=aS;M=M*mat3(instanceMatrix);
   #endif
   vOx=normalize(M[0]);vOy=normalize(M[1]);vOz=normalize(M[2]);`);
  s.fragmentShader='varying vec3 vO;varying vec2 vK,vL;varying vec4 vS;varying vec3 vOx,vOy,vOz;'+U.replace('uniform vec3 uO;','')+NOISE+decl+`float hgt(vec3 p){${height}}\n`+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>\n${color}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n${metal}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${glow}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 q=vO+vS.xyz*9.;float e=.0024,h0=hgt(q);vec3 g=vec3(hgt(q+vec3(e,0,0))-h0,hgt(q+vec3(0,e,0))-h0,hgt(q+vec3(0,0,e))-h0)/e;${bend}
     vec3 gv=vOx*g.x+vOy*g.y+vOz*g.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv);}`)
   .replace('#include <aomap_fragment>',`float AO=${ao};reflectedLight.indirectDiffuse*=AO;reflectedLight.indirectSpecular*=smoothstep(.05,.95,AO);`);};
 if(!uni.uO)uni.uO={value:new THREE.Vector3()};const K=decl+height+color+rough+metal+glow+bend+ao+Object.keys(uni).map(k=>k+(Array.isArray(uni[k].value)?uni[k].value.length:'')).join();m.customProgramCacheKey=()=>K;return m;}
// The stone. uPc 0 whole ball, 1 piece of the ball, 2 flake of the raw boulder. On pieces vK.x tells skin (1) from broken face (0).
// uAge 0 freshly carved .. 1 weathered; uGold 1 = the inside is gold (what they believed), 0 = what it is
export function stone(u,pc=0,o=null){const uni={uPc:{value:pc},uAge:u.age,uGold:u.gold,uGlow:u.glow,uO:{value:o||new THREE.Vector3()}};
 return patch(new THREE.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.9,envMapIntensity:.55}),{uni,ao:'uPc>.5?1.:vK.x',
 decl:`float sIn=0.,gM=0.,gE=0.;vec3 gP=vec3(0.);vec4 cC=vec4(0.);float skin(){return uPc>.5?smoothstep(.45,.55,vK.x):1.;}`,
 height:`if(skin()>.5)return vn(p*200.)*.0005;
  return mix(vn(p*36.)*.0042+vn(p*90.)*.0022+vn(p*190.)*.0007,vn(p*13.)*.030+vn(p*31.)*.010+vn(p*75.)*.0016,uGold);`,
 color:`{vec3 p=vO+vS.xyz*9.;float n1=fb(p*1.5+11.),n2=fb(p*5.2+5.),n3=fb(p*21.),g1=vn(p*150.),g2=vn(p*86.+9.),k=skin();sIn=1.-k;vec3 c;
  if(k>.5){
   vec4 a1=gnd(RT*(p*34.)),a2=gnd(RT*(RT*(p*53.))),a3=gnd(RT*(RT*(RT*(p*88.))));vec3 tt=clamp((vec3(a1.x,a2.x,a3.x)-.07)*3.3,0.,1.),dt=6.*tt*(1.-tt)*3.3;tt=tt*tt*(3.-2.*tt);          // pecked by hammer stones: three layers of small dents
    gP=-(.0029*34.*dt.x*(a1.yzw*RT)+.0018*53.*dt.y*((a2.yzw*RT)*RT)+.0012*88.*dt.z*(((a3.yzw*RT)*RT)*RT));
    float pit=tt.x*.68+tt.y*.42,y=vO.y+(n1-.48)*1.1;
   c=mix(vec3(.135,.098,.068),vec3(.300,.262,.212),smoothstep(.36,.62,n2*.65+n1*.35+(n3-.48)*.35));
   c=mix(c,vec3(.115,.052,.030),smoothstep(.10,-.85,y)*.72);                                                       // rust brown where it stood in the wet soil
   float run=vn(vec3(atan(vO.x,vO.z)*6.5+vS.x*40.,vO.y*1.1+n2*.8,3.+vS.y*20.));c*=1.-.42*smoothstep(.54,.76,run)*smoothstep(-.55,.35,vO.y);       // dark runs of rain water
   c=mix(c,c*.42,smoothstep(.62,.80,g2));c+=vec3(.105,.098,.085)*smoothstep(.70,.86,g1);c*=1.-.34*pit;
   float sp=clamp(-vL.x-1.,0.,1.)*step(vS.y,.36);c=mix(c,mix(vec3(.235,.135,.075),vec3(.345,.245,.165),smoothstep(.36,.62,n3*.6+n2*.4))*(.72+.5*g2),sp*.86);     // peeled skin
   c*=mix(1.,.30,smoothstep(-.10,-.85,vK.y));c*=1.+.35*smoothstep(.12,.6,vK.y);
   float e=(n3-.48)*1.15+(g2-.5)*.34,L=vL.x+e,m=smoothstep(.02,.09,L)*step(-1.,vL.x-.0001),r=smoothstep(.34,.05,L);
   if(uPc>1.5){L=(fb(p*3.1+20.)-.545)*7.+e*.6;m=smoothstep(.02,.12,L);r=smoothstep(.4,.05,L);}
   vec3 lc=mix(vec3(.315,.325,.250),vec3(.470,.465,.385),smoothstep(.35,.62,n3))*(.66+.55*g1);lc=mix(lc,vec3(.150,.170,.125),r*.55);c=mix(c,lc,m*.78);gP*=1.-.5*m;
   float Lo=vL.y+e*1.1;c=mix(c,mix(vec3(.390,.190,.055),vec3(.490,.310,.120),n3)*(.7+.5*g1),smoothstep(.02,.12,Lo)*step(-1.,vL.y-.0001)*step(vS.z,.42)*.58);
   if(uPc<.5&&uAge<1.){vec3 f=mix(vec3(.245,.250,.250),vec3(.415,.420,.418),smoothstep(.3,.7,n3*.5+n2*.5));f=mix(f,vec3(.085,.088,.088),smoothstep(.60,.76,g2)*.85);f+=vec3(.16)*smoothstep(.70,.86,g1);f+=vec3(.13,.13,.12)*pit;c=mix(f,c,smoothstep(0.,.16,uAge*1.5-.06-n1*.7-n2*.5+(n3-.48)*.4));}
  }else{
   cC=cel(p*56.);vec4 c2=cel(p*118.+5.);
   vec3 fe=mix(vec3(.400,.388,.360),vec3(.590,.575,.535),c2.x),gy=vec3(.215,.218,.215)*(.7+.6*c2.y),dk=vec3(.034,.040,.038)*(.6+.9*c2.z);c=cC.x<.46?fe:cC.x<.68?gy:cC.x<.93?dk:vec3(.105,.082,.052);
   c=mix(c,c2.x>.72?vec3(.050,.055,.052):c*1.12,step(.60,c2.y)*.8);c*=.62+.62*smoothstep(.0,.10,cC.w)*(.75+.5*n3);c*=mix(.62,1.,smoothstep(-.55,.05,vK.y));
   float d=length(vO);c=mix(c,vec3(.300,.150,.062)*(.6+.8*n3),smoothstep(.885,.985,d+(n3-.48)*.10)*(uPc>1.5?0.:.80));c=mix(c,vec3(.245,.140,.070)*(.5+n3),smoothstep(.55,.72,n2+(g2-.5)*.10)*.55);
   float q=uGold*1.5-.05-fb(vO*3.2+2.)*1.0-.35*vn(vO*24.);gM=smoothstep(0.,.05,q);gE=gM*smoothstep(.16,.04,q)*step(uGold,.985);
   c=mix(c,mix(vec3(.72,.33,.045),vec3(1.,.63,.17),smoothstep(.2,.75,n3))*(.70+.45*g2),gM);
  }diffuseColor.rgb=c;}`,
 rough:`roughnessFactor=sIn>.5?mix(cC.x<.46?.62:cC.x<.68?.8:.34,.20+.26*vn(vO*31.),gM):.93-.10*vK.x*step(uPc,.5);`,metal:`metalnessFactor=gM;`,
 bend:`g+=gP;if(sIn>.5&&gM<.5){vec3 t=(cC.xyz-.5);g+=t*.62;}`,
 glow:`if(sIn>.5){float d=length(vO);totalEmissiveRadiance+=vec3(1.,.42,.06)*gM*uGlow*(.055+.60*pow(smoothstep(1.02,.0,d),2.))+vec3(1.,.62,.20)*gE*2.6;}`});}
export const chipMat=u=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,envMapIntensity:.5}),{ao:'1.',uni:{uGold:u.gold},
 height:`return vn(p*3.)*.05;`,color:`{float n=vn(vO*2.+vS.xyz*30.);diffuseColor.rgb=mix(vec3(.12,.085,.058),vec3(.47,.455,.42),smoothstep(.25,.75,vS.w+.3*(n-.5)));if(vS.w>.93)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.62,.16),uGold);}`,
 metal:`if(vS.w>.93)metalnessFactor=uGold;`,rough:`if(vS.w>.93)roughnessFactor=mix(.9,.25,uGold);`,glow:`if(vS.w>.93)totalEmissiveRadiance+=vec3(1.,.5,.1)*.5*uGold;`});
export const matte=(col,r=.86,sp=1)=>patch(new THREE.MeshPhysicalMaterial({color:col,roughness:r,metalness:0,envMapIntensity:.55,specularIntensity:sp}),{height:`return vn(p*60.)*.0010+vn(vec3(p.x*190.,p.y*60.,p.z*190.))*.0005;`,color:`diffuseColor.rgb*=.86+.30*fb(vO*9.);`});
export const leafMat=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.50,metalness:0,side:THREE.DoubleSide,envMapIntensity:.55}),{
 height:`return vL.x<1.5?.0:vn(vec3(p.x*40.,p.y*3.,p.z*40.))*.004;`,
 color:`{float u=vL.x,v=abs(vL.y),n=fb(vO*2.4+vS.xyz*7.),n3=vn(vO*30.);vec3 c;if(u<1.5){float ve=.5+.5*sin(u*330.+v*5.),v2=.5+.5*sin(u*52.+v*4.+n*6.);c=mix(vec3(.030,.098,.014),vec3(.115,.245,.030),smoothstep(.30,.66,n+.12*v2));c*=.80+.30*ve;c=mix(c,vec3(.22,.33,.06),smoothstep(.10,.0,v)*.6);
   c=mix(c,mix(vec3(.34,.20,.045),vec3(.13,.065,.022),n3),smoothstep(.62,.98,vK.y+(n-.5)*.9+(n3-.5)*.3)*.9*smoothstep(.34,.08,fwidth(vK.y)));}
  else if(u<2.99){float s=vn(vec3(vL.y*26.,u*5.,1.));c=mix(vec3(.155,.170,.050),vec3(.085,.045,.018),smoothstep(.35,.7,s+(2.55-u)*.35));}else c=vec3(.235,.300,.075);diffuseColor.rgb=c;}`,
 glow:`if(vL.x<1.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.13,.03);`});
// the room; on its floor: round marks where balls stood, the survey grid, lines of light with an arrow
export function roomMat(col,f){const m=patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{ao:'1.',uni:{uWz:f.wz,uGrid:f.grid,uSeg:f.seg,uSk:f.sk,uMk:f.mk,uAcc:f.acc,uLk:f.lk},
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,
 color:`float n1=fb(vO*.55);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);vec2 wp=vec2(vO.x,vO.z+uWz);float fl=step(vO.y,.03);
  float mr=0.;bool mo=fl>.5&&uMk[0].z+uMk[1].z+uMk[2].z+uMk[3].z+uMk[4].z>0.;if(mo){mr=.20*(vn(vec3(wp*2.4,3.))-.5)+.10*(vn(vec3(wp*6.,8.))-.5)+.05*(vn(vec3(wp*13.,1.))-.5);float mg=.70+.60*vn(vec3(wp*16.,4.));for(int i=0;i<5;i++)diffuseColor.rgb*=1.-uMk[i].z*.46*smoothstep(1.02,.40,(length(wp-uMk[i].xy)+mr)/.78)*mg;}`,
  // the hollow a heavy ball leaves in the ground: a bowl with a low rim, lit by the same lamp
  bend:`if(mo)for(int i=0;i<5;i++){vec2 e2=wp-uMk[i].xy;float l2=length(e2)+1e-4,r2=(l2+mr)/.78,z2=(r2-1.10)/.15;g.xz+=e2/l2/.78*uMk[i].z*((r2<1.?1.10*r2*(1.-r2*r2):0.)-.42*z2*exp(-z2*z2));}`,
 glow:`if(fl>.5){float a=0.;for(int i=0;i<uSeg.length();i++)if(uSk[i]>0.){vec4 s=uSeg[i];vec2 b=mix(s.xy,s.zw,min(1.,uSk[i])),ab=b-s.xy,q=wp-s.xy;float d=length(q-ab*clamp(dot(q,ab)/max(1e-5,dot(ab,ab)),0.,1.)),k=min(1.,uSk[i]*8.)*(uSk[i]>1.?2.-uSk[i]:1.);a+=k*(1.5*smoothstep(.052,.034,d)+.20*exp(-d*d/.030));}
  vec2 g=abs(fract(wp/1.25)-.5)*1.25;float gl=smoothstep(.605,.617,max(g.x,g.y));totalEmissiveRadiance+=uAcc*a+uAcc*gl*uGrid*.30*smoothstep(12.5,5.,length((wp+vec2(0.,3.4))*vec2(1.25,1.)));}`});
 const f0=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f0(s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('IncidentLight directLight;','IncidentLight directLight;vec3 dC0=material.diffuseContribution;material.diffuseContribution=mix(dC0,vec3(.120,.100,.070),.85);').replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );directLight.color*=mix(smoothstep(1.,3.2,length(wp)),1.,uLk);').replace('SpotLight spotLight;','material.diffuseContribution=dC0;SpotLight spotLight;'));};return m;}
export async function loadGeo(){const M=await(await fetch('geo/gule.json')).json(),B=await(await fetch('geo/gule.bin')).arrayBuffer(),G={meta:M};
 for(const k in M){const m=M[k];if(!m||m.nv===undefined)continue;const ib=new THREE.InterleavedBuffer(new Float32Array(B,m.v,m.nv*10),10),g=new THREE.BufferGeometry();
  [['position',3,0],['normal',3,3],['aK',2,6],['aL',2,8]].forEach(([n,s,o])=>g.setAttribute(n,new THREE.InterleavedBufferAttribute(ib,s,o)));g.setIndex(new THREE.BufferAttribute(new Uint32Array(B,m.i,m.ni),1));g.userData=m;G[k]=g;}
 return G;}
export function aK(g,a=1,b=0){const n=g.attributes.position.count,k=new Float32Array(n*2),l=new Float32Array(n*2).fill(-1);for(let i=0;i<n;i++){k[2*i]=a;k[2*i+1]=b;}g.setAttribute('aK',new THREE.BufferAttribute(k,2));g.setAttribute('aL',new THREE.BufferAttribute(l,2));return g;}
// curved backdrop: floor runs into the wall, wall plane at z=0
export function cyc(rad=3){const P=[];P.push([90,0]);for(let z=60;z>rad;z-=1.5)P.push([z,0]);for(let i=0;i<=40;i++){const a=i/40*Math.PI/2;P.push([rad-rad*Math.sin(a),rad-rad*Math.cos(a)]);}for(let y=rad+2;y<60;y+=4)P.push([0,y]);
 const xs=[];for(let x=-60;x<=60;x+=4)xs.push(x);const pos=[],nor=[],idx=[];
 P.forEach(([z,y])=>{let a=0;if(z<rad)a=Math.min(1,(y>=rad?1:Math.acos(Math.max(-1,Math.min(1,(rad-y)/rad)))/(Math.PI/2)))*Math.PI/2;xs.forEach(x=>{pos.push(x,y,z);nor.push(0,Math.cos(a),Math.sin(a));});});
 const n=xs.length;for(let i=0;i<P.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return aK(g);}
export function chip(){const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),k=.86+.24*Math.sin(v.x*2.6+1)*Math.cos(v.y*2.9)+.16*Math.sin(v.z*3.3);p.setXYZ(i,v.x*k*1.2,v.y*k*.72,v.z*k);}g.computeVertexNormals();return aK(g);}
