// Materials and shapes of the stone slab episode. Meshes and relief maps come from geo_slab.py.
import * as THREE from '../web/three.module.js';
export {THREE};
export const PITCH=.365,ZF=.165,SPAN=1.1,BK=1/.83;      // letter pitch, front face, size of the relief map, curvature when the slab is a column
export const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float vn(vec3 p){p=RT*p;vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=vn(p)*.5;p=RT*p;s+=vn(p*2.03+3.)*.25;p=RT*p;s+=vn(p*4.1+7.)*.125;p=RT*p;s+=vn(p*8.3+1.)*.0625;p=RT*p;return s+vn(p*17.)*.03;}`;
const VAR='varying vec3 vO,vOx,vOy,vOz;varying vec2 vK;varying float vUp;\n';
// the slab can roll itself into half a column: x becomes an angle
const BEND=`uniform float uBend;vec3 bP(vec3 p){if(uBend<1e-4)return p;float a=p.x*uBend,r=1./uBend+p.z;return vec3(r*sin(a),p.y,r*cos(a)-1./uBend);}vec3 bN(vec3 n,float x){float a=x*uBend,c=cos(a),s=sin(a);return vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}\n`;
function patch(m,{decl='',vdecl='',vert='',shift=1,height,color,rough='',metal='',normal='',glow='',uni={},bend=null}){
 m.userData.u=uni;m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);if(bend)s.uniforms.uBend=bend;const b=bend?'bN':'';
  s.vertexShader='attribute vec2 aK;\n'+VAR+vdecl+(bend?BEND:'')+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(bend?'objectNormal=bN(objectNormal,position.x);':''))
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vO=position;vK=aK;${vert}mat3 M=mat3(modelViewMatrix),Mw=mat3(modelMatrix);vec3 X=vec3(1,0,0),Z=vec3(0,0,1);
   ${bend?'transformed=bP(transformed);X=bN(X,position.x);Z=bN(Z,position.x);':''}
   #ifdef USE_INSTANCING
   ${shift?'vO+=instanceMatrix[3].xyz*3.7;':''}M=M*mat3(instanceMatrix);Mw=Mw*mat3(instanceMatrix);
   #endif
   vOx=normalize(M*X);vOy=normalize(M[1]);vOz=normalize(M*Z);vUp=normalize(Mw*objectNormal).y;`);
  s.fragmentShader=VAR+decl+NOISE+`float hgt(vec3 p){${height}}\n`+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>\nfloat AO=vK.x;${color}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n${metal}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${glow}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {float e=.0025,h0=hgt(vO);vec3 g=vec3(hgt(vO+vec3(e,0,0))-h0,hgt(vO+vec3(0,e,0))-h0,hgt(vO+vec3(0,0,e))-h0)/e;
     vec3 gv=vOx*g.x+vOy*g.y+vOz*g.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv);}${normal}`)
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=AO;reflectedLight.indirectSpecular*=smoothstep(.05,.95,AO);');};
 m.customProgramCacheKey=()=>decl+vert+height+color+rough+metal+normal+glow+!!bend+shift;return m;}
export function bendDepth(bend){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uBend=bend;s.vertexShader=BEND+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=bP(transformed);');};m.customProgramCacheKey=()=>'bend';return m;}
// red sandstone: fine grain, beds, darker weathered crust, pale dust that stays in hollows, a little lichen, volcanic ash on everything that looks up
const STONE=`
 float n1=fb(vO*1.5+3.),n2=fb(vO*5.5+5.),n3=fb(vO*24.),n4=vn(vO*150.),n5=vn(vO*61.+4.),bed=fb(vec3(vO.x*.7+vO.z*.5,vO.y*6.5+n1*1.4,vO.z*.7));
 vec3 st=mix(vec3(.46,.130,.046),vec3(.66,.255,.098),smoothstep(.30,.66,n2*.55+bed*.45));st=mix(st,vec3(.70,.33,.15),smoothstep(.50,.68,bed)*.45);
 st*=.74+.55*n3;st*=.84+.32*n4;st=mix(st,vec3(.80,.52,.33),smoothstep(.80,.93,n5)*.45);st=mix(st,vec3(.12,.045,.024),smoothstep(.84,.95,vn(vO*83.+9.))*.55);
 st=mix(st,vec3(.185,.062,.030)*(.7+.7*n3),smoothstep(.50,.66,n1*.62+n2*.40)*.50);`;
const ASHF=`{float up=smoothstep(.25,.85,vUp+(n3-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.275,.25)*(.7+.6*n3),clamp(uAsh*(up*1.1+.30*smoothstep(.45,.7,n2)),0.,1.));}`;
export function slabMat(T,U,bend){return patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:0,envMapIntensity:.55}),{bend,shift:0,
 vdecl:'uniform sampler2D tD;uniform float uFill;\n',vert:`if(uFill>.001&&position.z>${ZF}-.085&&abs(position.x)<1.05&&abs(position.y)<1.05){float l0=texture2D(tD,position.xy/${(2*SPAN).toFixed(3)}+.5).r*.15-.03;transformed.z=mix(transformed.z,${ZF}-.004,uFill*smoothstep(.010,-.004,l0));}`,uni:{tN:{value:T.n},tD:{value:T.d},...U},
 decl:'uniform sampler2D tN,tD;uniform float uG[25];uniform float uGA,uAsh,uDust,uFill;\n',
 height:`return vn(p*31.)*.0016+vn(p*78.)*.0009+vn(p*190.)*.0004;`,
 color:`vec2 uv0=vO.xy/${(2*SPAN).toFixed(3)}+.5;vec4 tn=texture2D(tN,uv0);vec2 td=texture2D(tD,uv0).rg;float ht=tn.b*.11-.075,ld=td.r*.15-.03,front=smoothstep(.022,.007,abs(vO.z-${ZF}-ht))*step(abs(vO.x),1.06)*step(abs(vO.y),1.06);
  vec3 nt=vec3(tn.rg*2.-1.,0.);nt.z=sqrt(max(.02,1.-dot(nt.xy,nt.xy)));float fl=uFill*smoothstep(.016,.002,ld);nt=normalize(mix(nt,vec3(0.,0.,1.),fl));vec3 nO=nt;float cut=smoothstep(.000,-.017,ld)*front*(1.-uFill);
  ${STONE}
  float edge=smoothstep(.10,.75,vK.y)*(1.-front*.8);st=mix(st,vec3(.80,.40,.20)*(.75+.5*n3),edge*.55);                       // fresh, lighter stone on knocked edges
  float hol=td.g*front*(1.-cut);st=mix(st,vec3(.74,.50,.31)*(.75+.5*n3),clamp(hol*.55+uDust*(.30+.5*n2)*front*(1.-cut),0.,1.)*.75);   // dust in the hollows
  st=mix(st,vec3(.34,.33,.115)*(.6+.8*n3),smoothstep(.650,.71,n2*.55+fb(vO*3.1+9.)*.5)*.34*(1.-cut));                          // lichen
  st=mix(st,vec3(.085,.030,.017)*(.7+.8*n3),cut*.78);                                                                       // old dirt inside the letters
  #ifdef USE_COLOR
  st*=vColor.rgb;
  #endif
  diffuseColor.rgb=st;AO*=mix(1.,mix(tn.a,.97,fl),front);`+ASHF,
 normal:`normal=normalize(mix(normal,vOx*nt.x+vOy*nt.y+vOz*nt.z,front));`,
 rough:`roughnessFactor=.90-.16*n3;`,
 glow:`if(uGA>.001&&front>.01){float sp=0.;for(int i=0;i<25;i++){float g=uG[i];if(g<.002)continue;vec3 q=vec3((float(i%5)-2.)*${PITCH}-vO.x,(2.-float(i/5))*${PITCH}-vO.y,.075+max(0.,${ZF}-vO.z));float r2=dot(q,q);sp+=g*max(0.,dot(nO,q)/sqrt(r2))*.013/(r2+.011);}
   vec2 c=floor(vec2(vO.x/${PITCH}+2.5,2.5-vO.y/${PITCH}));float g=c.x>-1.&&c.x<5.&&c.y>-1.&&c.y<5.?uG[int(c.y)*5+int(c.x)]:0.;
   float dp=clamp(-ld/.021,0.,1.),w=smoothstep(.0,.25,dp);
   totalEmissiveRadiance+=front*(diffuseColor.rgb*vec3(1.,.60,.20)*sp*1.5+g*(mix(vec3(1.,.30,.045),vec3(1.,.62,.19),dp)*(w*.55+2.1*dp*dp)*(.8+.4*n3)+vec3(1.,.38,.08)*.18*exp(-max(ld,0.)/.012)));}`});}
export function columnMat(U){return patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,envMapIntensity:.55}),{uni:U,decl:'uniform float uAsh;\n',
 height:`return vn(p*17.)*.0050+vn(p*43.)*.0026+vn(p*97.)*.0011+vn(p*210.)*.0004;`,
 color:STONE+`float edge=smoothstep(.05,.6,vK.y),brk=smoothstep(.25,.7,vUp);st=mix(st,vec3(.82,.60,.42)*(.7+.6*n3),clamp(edge*.6+brk*.55,0.,1.));st*=1.-.5*smoothstep(-.1,-.8,vK.y);diffuseColor.rgb=st;`+ASHF,rough:`roughnessFactor=.92-.12*n3;`});}
// wooden fire plate: turned, dark, letters burnt in. Rows in the later order (SATOR first)
export const PS=.62;
export function plateMat(T,U){return patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:0,envMapIntensity:.7}),{uni:{tN:{value:T.n},tD:{value:T.d},...U},
 decl:'uniform sampler2D tN,tD;uniform float uI[25];uniform float uE[25];uniform float uHot;\n',
 height:`return vn(vec3(p.x*3.5,p.y*70.,p.z*70.))*.0016+vn(vec3(p.x*9.,p.y*190.,p.z*190.))*.0006+.00022*sin(length(p.xy)*150.+3.*vn(p*5.))*vn(p*7.);`,
 color:`float n3=fb(vO*24.),g2=vn(vec3(vO.x*7.,vO.y*160.,vO.z*160.)),rr=length(vO.xy),wx=vO.x+.22*(vn(vec3(vO.y*2.,3.,1.))-.5);
  vec2 qx=vec2(vO.y*.92+.09*sin(wx*1.9+.6)+.24*(fb(vec3(vO.x*.6,vO.y*1.7,2.))-.5),.13+.25*wx+vO.z*.8);float R=length(qx)*15.+fb(vec3(vO.x*1.3,vO.y*6.,vO.z*6.))*1.3,s=fract(R),lw=smoothstep(.05,.82,s)*(1.-smoothstep(.90,1.,s));   // growth rings of a flat-sawn board
  float gr=lw;vec3 wd=mix(vec3(.585,.325,.135),vec3(.300,.128,.043),lw*(.62+.3*vn(vec3(floor(R),1.,2.)*3.7)));wd*=.80+.40*g2;wd*=.86+.28*fb(vO*vec3(1.6,3.,3.));
  float cy0=vO.y+.335+.03*sin(vO.x*4.)+.02*(vn(vO*14.)-.5),cw=.011*smoothstep(.10,.95,vO.x);wd*=1.-.88*smoothstep(cw,cw*.25,abs(cy0))*step(.0006,cw);
  wd*=mix(1.,.50,smoothstep(.80,1.02,rr))*mix(.80,1.,smoothstep(.0,.05,abs(rr-.855)));float face=step(.0,vO.z);
  vec2 q=vO.xy/${PS},c=floor(vec2(q.x/${PITCH}+2.5,2.5-q.y/${PITCH}));float ink=0.,em=0.;
  if(face>.5&&c.x>-1.&&c.x<5.&&c.y>-1.&&c.y<5.){vec2 s=vec2(q.x,q.y+(2.*c.y-4.)*${PITCH});float ld=texture2D(tD,s/${(2*SPAN).toFixed(3)}+.5).r*.15-.03;int id=int(c.y)*5+int(c.x);float k=smoothstep(.007,-.003,ld+(n3-.5)*.012);ink=k*uI[id]+.30*exp(-max(ld,0.)/.014)*uI[id];em=(k+.35*exp(-max(ld,0.)/.012))*uE[id];}
  float cr=rr+(vn(vO*3.1+5.)-.5)*.30+(vn(vO*8.7)-.5)*.14+(n3-.5)*.15-.42*(1.-uHot),ch=step(.001,uHot)*smoothstep(.80,.88,cr);               // the rim chars, the front creeps inwards
  wd*=mix(vec3(1.),vec3(.50,.33,.22),step(.001,uHot)*smoothstep(.58,.80,cr));wd=mix(wd,vec3(.026,.017,.013)*(.6+.9*n3),ch*.96);
  float ring=smoothstep(.011,.005,abs(rr-.775+(n3-.5)*.008))+smoothstep(.007,.003,abs(rr-.805+(n3-.5)*.008));ink=max(ink,ring*.85*face);
  diffuseColor.rgb=mix(wd,vec3(.018,.010,.006),clamp(ink,0.,1.)*.94);`,
 rough:`roughnessFactor=mix(.50+.25*gr,.85,clamp(ink,0.,1.));`,
 glow:`totalEmissiveRadiance+=vec3(1.,.34,.06)*em*3.2+vec3(1.,.17,.012)*step(.001,uHot)*(exp(-(cr-.822)*(cr-.822)/.00030)*1.8+ch*smoothstep(.60,.74,vn(vO*27.))*.9);`});}
export function plateGeo(){const p=[[0,.030],[.84,.030],[.870,.040],[.900,.075],[.930,.098],[.965,.100],[.992,.080],[1.0,.040],[.995,-.005],[.97,-.045],[.90,-.066],[.60,-.078],[0,-.080]].map(a=>new THREE.Vector2(...a));
 const out=[];for(let i=0;i<p.length-1;i++){const n=i===0||i>=10?14:5;for(let j=0;j<n;j++)out.push(p[i].clone().lerp(p[i+1],j/n));}out.push(p[p.length-1]);const g=new THREE.LatheGeometry(out.reverse(),160);g.rotateX(Math.PI/2);g.computeVertexNormals();return aK(g);}
// loose letters: the light that sat in the grooves, now solid
export function letterMat(){const u={uE:{value:0},uSeed:{value:Math.random()}};return patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.34,metalness:1,envMapIntensity:1.}),{uni:u,decl:'uniform float uE,uSeed;\n',
 height:`return vn(p*41.)*.0016+vn(p*110.)*.0008;`,
 color:`float n3=fb(vO*34.+uSeed);float cav=smoothstep(.1,-.6,vK.y);diffuseColor.rgb=mix(vec3(1.,.62,.20),vec3(.62,.27,.07),clamp(cav*.8+smoothstep(.5,.7,n3)*.35,0.,1.));`,rough:`roughnessFactor=.30+.25*n3;`,
 glow:`totalEmissiveRadiance+=vec3(1.,.58,.18)*uE*(.55+.9*max(0.,normal.z));`});}
export const gritMat=(c1=[.30,.10,.045],c2=[.72,.38,.19])=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,envMapIntensity:.5}),{height:`return vn(p*30.)*.006;`,
 color:`diffuseColor.rgb=mix(vec3(${c1}),vec3(${c2}),vn(vO*9.));`});
export const roomMat=(col,U)=>patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{uni:U,decl:'uniform float uAsh;\n',
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,
 color:`float n1=fb(vO*.55),n2=fb(vO*3.),n3=fb(vO*17.);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.265,.24)*(.65+.7*n3),clamp(uAsh*smoothstep(.55,1.,vUp+(n2-.5)*.6)*1.1,0.,1.));`});
export async function loadGeo(name){
 const M=await(await fetch(`geo/${name}.json`)).json(),B=await(await fetch(`geo/${name}.bin`)).arrayBuffer(),G={meta:M};
 for(const k in M){const m=M[k];if(!m||m.nv===undefined)continue;const ib=new THREE.InterleavedBuffer(new Float32Array(B,m.v,m.nv*8),8),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('aK',new THREE.InterleavedBufferAttribute(ib,2,6));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(B,m.i,m.ni),1));G[k]=g;}
 const tex=async(f,n,fmt)=>{const t=new THREE.DataTexture(new Uint8Array(await(await fetch(`geo/${f}`)).arrayBuffer()),n,n,fmt);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
 G.n=await tex(name+'.n.bin',4096,THREE.RGBAFormat);G.d=await tex(name+'.d.bin',2048,THREE.RGFormat);return G;}
export function aK(g,a=1,b=0){const n=g.attributes.position.count,k=new Float32Array(n*2);for(let i=0;i<n;i++){k[2*i]=a;k[2*i+1]=b;}g.setAttribute('aK',new THREE.BufferAttribute(k,2));return g;}
// curved backdrop: floor runs into the wall, wall plane at z=0
export function cyc(rad=3){const P=[];P.push([90,0]);for(let z=60;z>rad;z-=1.5)P.push([z,0]);for(let i=0;i<=40;i++){const a=i/40*Math.PI/2;P.push([rad-rad*Math.sin(a),rad-rad*Math.cos(a)]);}for(let y=rad+2;y<60;y+=4)P.push([0,y]);
 const xs=[];for(let x=-60;x<=60;x+=4)xs.push(x);const pos=[],nor=[],idx=[];
 P.forEach(([z,y],i)=>{let a=0;if(z<rad)a=Math.min(1,(y>=rad?1:Math.acos(Math.max(-1,Math.min(1,(rad-y)/rad)))/(Math.PI/2)))*Math.PI/2;xs.forEach(x=>{pos.push(x,y,z);nor.push(0,Math.cos(a),Math.sin(a));});});
 const n=xs.length;for(let i=0;i<P.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return aK(g);}
export function rock(det=1){const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),k=.92+.18*Math.sin(v.x*2.6+1)*Math.cos(v.y*2.9)+.12*Math.sin(v.z*3.3);p.setXYZ(i,v.x*k*1.2,v.y*k*.8,v.z*k);}g.computeVertexNormals();return aK(g);}
// charred logs under the flames
export function logGeo(L,r,seed){const g=new THREE.CylinderGeometry(r,r*.92,L,48,60,false),p=g.attributes.position,v=new THREE.Vector3(),h=(a,b,c)=>{const x=Math.sin(a*127.1+b*311.7+c*74.7+seed*9.1)*43758.5453;return x-Math.floor(x);};
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=Math.atan2(v.z,v.x),k=1+.10*Math.sin(a*3+v.y*2.1+seed)+.055*Math.sin(a*11+3*Math.sin(v.y*3+seed))+.045*Math.sin(a*23+v.y*9+seed*2)+.05*Math.sin(v.y*13+a*2);p.setXYZ(i,v.x*k,v.y+.02*Math.sin(a*5+seed),v.z*k);}g.computeVertexNormals();return aK(g);}
export const logMat=U=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,envMapIntensity:.3}),{uni:U,decl:'uniform float uFire;\n',height:`return vn(vec3(p.x*26.,p.y*7.,p.z*26.))*.011+vn(p*60.)*.0035;`,
 color:`float n3=fb(vO*11.),c1=vn(vec3(vO.x*17.,vO.y*8.,vO.z*17.)),ck=smoothstep(.10,.0,abs(c1-.5));diffuseColor.rgb=mix(vec3(.020,.014,.011),vec3(.115,.060,.030),smoothstep(.45,.75,n3));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.20,.185),smoothstep(.6,.8,n3)*max(0.,vUp)*.6);`,
 glow:`totalEmissiveRadiance+=vec3(1.,.20,.02)*uFire*(ck*1.6*smoothstep(.35,.6,n3)+.10*n3);`});
// tiling 3D noise for flames, smoke and ash: R = gradient noise, G = round billows (inverted cell noise)
export function noise3(N=64){const h=(x,y,z,s)=>{const q=Math.sin(x*127.1+y*311.7+z*74.7+s*53.3)*43758.5453;return q-Math.floor(q);},n3=N*N*N,A=new Float32Array(n3),C=new Float32Array(n3),out=new Uint8Array(n3*2);
 for(const[P,w]of[[4,.50],[8,.27],[16,.15],[32,.08]]){const gx=new Float32Array(P*P*P),gy=gx.slice(),gz=gx.slice();for(let i=0;i<P*P*P;i++){const a=i%P,b=Math.floor(i/P)%P,c=Math.floor(i/P/P),z=2*h(a,b,c,P)-1,f=6.2832*h(a,b,c,P+7),r=Math.sqrt(1-z*z);gx[i]=r*Math.cos(f);gy[i]=r*Math.sin(f);gz[i]=z;}
  const ix=[...Array(N)].map((_,i)=>{const x=i/N*P,j=Math.floor(x),t=x-j;return[j%P,(j+1)%P,t,t*t*t*(t*(t*6-15)+10)];}),d=(a,b,c,x,y,z)=>{const i=a+b*P+c*P*P;return gx[i]*x+gy[i]*y+gz[i]*z;};
  for(let z=0;z<N;z++){const[z0,z1,fz,q]=ix[z];for(let y=0;y<N;y++){const[y0,y1,fy,v]=ix[y];for(let x=0;x<N;x++){const[x0,x1,fx,u]=ix[x];
   const a=(d(x0,y0,z0,fx,fy,fz)*(1-u)+d(x1,y0,z0,fx-1,fy,fz)*u)*(1-v)+(d(x0,y1,z0,fx,fy-1,fz)*(1-u)+d(x1,y1,z0,fx-1,fy-1,fz)*u)*v,b=(d(x0,y0,z1,fx,fy,fz-1)*(1-u)+d(x1,y0,z1,fx-1,fy,fz-1)*u)*(1-v)+(d(x0,y1,z1,fx,fy-1,fz-1)*(1-u)+d(x1,y1,z1,fx-1,fy-1,fz-1)*u)*v;A[x+y*N+z*N*N]+=w*(a*(1-q)+b*q);}}}}
 for(const[P,w]of[[4,.55],[8,.29],[16,.16]]){const F=new Float32Array(P*P*P*3);for(let i=0;i<P*P*P;i++)for(let k=0;k<3;k++)F[i*3+k]=.12+.76*h(i%P,Math.floor(i/P)%P,Math.floor(i/P/P),P+20+k);
  for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x/N*P,Y=y/N*P,Z=z/N*P,i0=Math.floor(X),j0=Math.floor(Y),k0=Math.floor(Z);let m=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const i=((i0+a+P)%P+((j0+b+P)%P)*P+((k0+c+P)%P)*P*P)*3,dx=i0+a+F[i]-X,dy=j0+b+F[i+1]-Y,dz=k0+c+F[i+2]-Z,q=dx*dx+dy*dy+dz*dz;if(q<m)m=q;}C[x+y*N+z*N*N]+=w*(1-Math.min(1,m*1.15));}}
 const nrm=(f,k,sd)=>{let m=0,v=0;for(const x of f)m+=x;m/=n3;for(const x of f)v+=(x-m)**2;v=Math.sqrt(v/n3);for(let i=0;i<n3;i++)out[2*i+k]=Math.max(0,Math.min(255,(.5+(f[i]-m)/v*sd)*255));};nrm(A,0,.175);nrm(C,1,.185);
 const t=new THREE.Data3DTexture(out,N,N,N);t.format=THREE.RGFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;}
