// ep07 Viking sunstone: materials and builders. Meshes come from geo_kamen.py; aK = ambient, curvature, free, free (crystal: edge, distance to the outer edge, chip, free).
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
const PLK=`float nail(vec2 h){return length(vec2(abs(h.x)-.54*step(.27,abs(h.x)),min(abs(h.y-.60),abs(h.y+.92))));}
vec3 plank(vec2 h){float i=clamp(floor((h.x+.81)/.54),0.,2.),o=i*7.3;float g=vn(vec3(h.x*8.+o,h.y*.8+o,o))*.58+vn(vec3(h.x*25.+o,h.y*1.5,o+5.))*.42,f=vn(vec3(h.x*85.,h.y*4.,o)),kn=length((h-vec2(-.55+.54*i+.07*i*(2.-i),i<.5?.36:i<1.5?-.70:-.30))*vec2(1.,.55));
 g+=.35*sin(kn*95.)*exp(-kn*13.);vec3 c=mix(vec3(.66,.372,.185),vec3(.295,.148,.066),smoothstep(.28,.70,g))*(.70+.60*f)*(.86+.14*sin(i*2.4+1.));c*=mix(1.,.45,exp(-kn*kn*900.));
 c*=mix(.10,1.,smoothstep(.003,.014,abs(abs(h.x)-.27)));float n=nail(h);return mix(c,vec3(.055,.052,.052)*(1.+1.4*smoothstep(.016,.0,nail(h+vec2(.006,-.008)))),smoothstep(.024,.019,n));}`;
const CAU=`float cau(vec2 p,float t){vec2 q=p*1.55;float a=vn(vec3(q+vec2(t*.22,0.),t*.45)),b=vn(vec3(q*1.7+vec2(3.,-t*.28),t*.55+4.));return pow(1.-min(1.,abs(a-b)*1.75),7.)*1.55;}`;
const HEAD=`varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n`,typ=v=>v&&v.isTexture?'sampler2D':v&&(v.isColor||v.isVector3)?'vec3':v&&v.isVector2?'vec2':v&&v.isMatrix4?'mat4':'float';
const VTX=s=>'attribute vec4 aK;varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n'+s.replace('#include <begin_vertex>',`#include <begin_vertex>
 vO=position;vK=aK;vIn=0.;mat3 M=mat3(modelViewMatrix);
 #ifdef OBJECTSPACE_NORMALMAP
 #endif
 #ifdef USE_INSTANCING
 vO+=instanceMatrix[3].xyz*3.7;M=M*mat3(instanceMatrix);
 #endif
 vOx=normalize(M[0]);vOy=normalize(M[1]);vOz=normalize(M[2]);`);
function patch(m,{height='return 0.;',color='',rough='',metal='',glow='',uni={},ao='vK.x',clip='',pre:pr=''}){
 m.userData.u=uni;const U=Object.keys(uni).map(k=>`uniform ${typ(uni[k].value)} ${k};`).join(''),pre=HEAD+U+NOISE+CAU+pr;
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
 const key=height+color+rough+metal+glow+ao+clip+pr;m.customProgramCacheKey=()=>key;return m;}
const std=o=>new THREE.MeshStandardMaterial({color:0xffffff,...o});
export const roomMat=col=>{const m=patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,color:`float n1=fb(vO*.55);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);`});const f=m.onBeforeCompile;
 // the shadow is sharp at the foot of the jar and soft on the wall (4.6 behind it)
 m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('spotLightShadow.shadowRadius,','spotLightShadow.shadowRadius*mix(10.,1.,smoothstep(-3.6,-.3,vO.z-4.6)),'));};return m;};
export async function loadGeo(name='kamen'){
 const M=await(await fetch(`../web-kamen/geo/${name}.json`)).json(),B=await(await fetch(`../web-kamen/geo/${name}.bin`)).arrayBuffer(),G={meta:M};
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
// ---------------------------------------------------------------- the world far away: overcast sky, sea, ship in the haze, deep water. The crystal and the backdrop use the same functions, so what you see through the stone is the same sky.
const C3=(r,g,b)=>({value:new THREE.Color(r,g,b)}),V=n=>({value:n});
export const WU={uT:V(0),uK:V(0),uLv:V(-2),uSunK:V(0),uSea:V(-1.006),uSd:{value:new THREE.Vector3(0,0,-1)},uHz:C3(.330,.395,.350),uSk1:C3(.42,.49,.44),uSk2:C3(.082,.112,.100),uDp1:C3(.008,.040,.036),uDp2:C3(.105,.265,.222),uWarm:C3(1.,.70,.33),
 uShip:{value:new THREE.Vector4(0,0,-44,9)},uShipK:V(0),uShT:{value:null},uRes:{value:new THREE.Vector2(1,1)}};
const decl=u=>Object.keys(u).map(k=>{const v=u[k].value;return `uniform ${v===null||v.isTexture&&!v.isCubeTexture?'sampler2D':v.isCubeTexture?'samplerCube':v.isColor||v.isVector3?'vec3':v.isVector4?'vec4':v.isVector2?'vec2':v.isMatrix3?'mat3':v.isMatrix4?'mat4':Array.isArray(v)?'vec3':'float'} ${k}${Array.isArray(v)?`[${v.length}]`:''};`;}).join('');
const WORLD=`
float cf(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=RT*p*2.07+11.;a*=.5;}return s/.9375;}
vec3 sky(vec3 d){float y=max(d.y,0.);vec2 p=d.xz/(y+.17);vec3 q=vec3(p.x*.85+uT*.10,uT*.05,p.y*.62);float a=cf(q),b=cf(q*2.5+a*2.4+5.);float n=a*.60+b*.40;
 vec3 c=mix(uSk2,uSk1*1.06,smoothstep(.33,.65,n));c=mix(uHz,c,smoothstep(-.02,.17,y));c*=mix(1.,.36,smoothstep(.10,.36,y));
 float s=dot(d,uSd),g=.62*exp((s-1.)*1500.)+.42*exp((s-1.)*170.)+.20*exp((s-1.)*26.);c+=uSunK*uWarm*g*(1.55-1.25*n);
 c+=uSunK*smoothstep(.50,.92,uSunK)*vec3(1.,.90,.66)*2.6*smoothstep(.99978,.99990,s)*(1.35-1.2*n);return c;}
float hw(vec2 q){return vn(vec3(q*vec2(.42,1.0)+uT*vec2(.25,.45),uT*.30))*.95+vn(vec3(q*vec2(1.5,3.0)-uT*vec2(.2,.6),uT*.5))*.32+vn(vec3(q*vec2(5.,8.),uT*.9))*.075;}
vec3 sea(vec3 P,vec3 d){float t=min((uSea-P.y)/min(d.y,-1e-3),700.);vec2 p=P.xz+d.xz*t;float e=.05+.004*t,h=hw(p);vec2 g=vec2(hw(p+vec2(e,0.))-h,hw(p+vec2(0.,e))-h)/e*(.62/(1.+t*.030));
 vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(d,n);r.y=abs(r.y)+.02;float F=.03+.97*pow(1.-max(0.,dot(n,-d)),4.);vec3 s=mix(uHz,uSk1*.8,smoothstep(0.,.5,r.y))+uSunK*uWarm*1.1*pow(max(0.,dot(normalize(r),uSd)),70.);
 return mix(uHz,mix(uDp1*1.5,s,F),exp(-t*.013));}
vec3 deep(vec3 d){float u=d.y;vec3 c=mix(uDp1,uDp2,smoothstep(-.40,.62,u));float x=d.x/(1.30+u);float r=vn(vec3(x*10.+u*1.5,uT*.25,3.))*.6+vn(vec3(x*25.+u*3.,uT*.40,9.))*.4;return c*(1.+1.9*smoothstep(-.30,.60,u)*(r-.42));}
vec3 above(vec3 P,vec3 d){vec3 c=d.y>0.?sky(d):sea(P,d);
 if(uShipK>0.){float t=(uShip.z-P.z)/d.z;if(t>0.){vec3 h=P+d*t;vec2 u=vec2((h.x-uShip.x)/uShip.w+.5,(h.y-uSea-uShip.y)/(uShip.w*.643)+.278);if(u.x>.002&&u.x<.998&&u.y>.002&&u.y<.998){u.x+=u.y<.278?.006*sin(u.y*190.+uT*5.):0.;vec4 s=texture2D(uShT,u);c=mix(c,mix(uDp1*1.6,uHz*1.05,.10+.62*s.r),s.a*uShipK);}}}return c;}
vec3 far(vec3 P,vec3 d){float m=0.,ln=0.;if(uLv>-1.5){vec2 s=gl_FragCoord.xy/uRes;float l=uLv+.050*sin(s.x*4.+uT*5.)+.022*sin(s.x*11.-uT*8.)-(s.y*2.-1.);m=smoothstep(-.003,.003,l);ln=exp(-pow(l/.012,2.))+.35*exp(-max(0.,l)/.10)*m;}
 vec3 c=vec3(0.);if(m<1.)c=above(P,d);if(m>0.)c=mix(c,deep(d),m);return c+vec3(.55,.80,.68)*ln*step(-1.5,uLv);}`;
// the sky itself: a sheet behind everything that is drawn after the solid things
export const backMat=PI=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...WU,uPI:PI},vertexShader:'uniform mat4 uPI;varying vec3 vW;void main(){vec4 q=uPI*vec4(position.xy,1.,1.);vW=q.xyz/q.w;gl_Position=vec4(position.xy,.999999,1.);}',
 fragmentShader:`varying vec3 vW;${decl(WU)}${NOISE}${WORLD}void main(){vec3 d=normalize(vW-cameraPosition);float a=uK;if(a<1.){float n=vn(vec3(d.xy*7.,uT*.8))*.6+vn(vec3(d.xy*19.,uT))*.4;a=smoothstep(0.,.45,uK*1.45-n);}if(a<=0.)discard;gl_FragColor=vec4(far(cameraPosition,d),a);}`});
// ---------------------------------------------------------------- the crystal. Both rays are traced with Snell's law: ordinary n=1.6584; extraordinary n depends on the angle to the optic axis (1.4864 to 1.6584) and its ray leaves the wave normal.
export const CU={uMi:{value:new THREE.Matrix3()},uF:{value:[0,1,2].map(()=>new THREE.Vector3())},uAX:{value:new THREE.Vector3()},uMW:{value:new THREE.Matrix4()},uTop:V(null),uTc:{value:new THREE.Vector3(0,0,2.6)},uPl:V(0),uPo:V(1),uEnv:{value:new THREE.CubeTexture()},uKa:V(0),uKd:{value:new THREE.Vector3(0,1,0)},uKc:C3(1,1,1),
 uCd:{value:new THREE.Vector4(0,0,0,0)},uCt:{value:new THREE.Vector2(.75,-1.6)},uFg:V(0),uCc:C3(.105,.118,.104),uHr:V(.05),uSp:C3(7.,6.9,6.2),uI:{value:new THREE.Vector2(1,1)},uMilk:V(0),uAvg:C3(.12,.15,.13),uEd:V(1)};
export function crystalMat(meta){CU.uMi.value.set(...meta.Mi.flat());meta.FN.forEach((n,i)=>CU.uF.value[i].set(...n));CU.uAX.value.set(...meta.AX);const U={...WU,...CU};
 return new THREE.ShaderMaterial({uniforms:U,vertexShader:`attribute vec4 aK;varying vec3 vP,vN,vV;varying vec4 vK;void main(){vP=position;vN=normal;vK=aK;vV=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vP,vN,vV;varying vec4 vK;${decl(U)}${NOISE}${PLK}${WORLD}
 vec3 roomE(vec3 d){float c=cos(uKa),s=sin(uKa);return textureCube(uEnv,vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z)).rgb;}
 vec3 envR(vec3 d){vec3 c=vec3(0.);if(uK<1.)c=roomE(d);if(uK>0.)c=mix(c,uLv>1.4?deep(d):above((uMW*vec4(vP,1.)).xyz,d),uK);return c;}
 // what a ray meets after it has left the stone
 vec3 world(vec3 P,vec3 d,float I){
  if(uCd.w>.01&&d.z<-.001){float t=(uCd.z-P.z)/d.z;if(t>-.05){vec2 h=P.xy+d.xy*max(t,0.)-uCd.xy;if(abs(h.x)<uCd.w&&h.y<uCt.x&&h.y>uCt.y)return mix(uCc*plank(h),uSp*I,smoothstep(uHr+.004,uHr-.004,length(h)));}}
  if(uPo>.5&&d.y<-.001){float t=max(0.,(uPl-P.y)/d.y);vec3 h=P+d*t;vec2 u=vec2((h.x-uTc.x)/uTc.z+.5,.5-(h.z-uTc.y)/uTc.z);if(u.x>.003&&u.y>.003&&u.x<.997&&u.y<.997){vec3 c=texture2D(uTop,u).rgb;return uK>.99?mix(deep(d),c,exp(-t*.10)):c;}}
  vec3 c=vec3(0.);if(uK<1.)c=roomE(d);if(uK>0.)c=mix(c,far(P,d),uK);return c;}
 float nE(float c){return 1./sqrt(c*c/2.7503+(1.-c*c)/2.2094);}
 vec3 rayE(vec3 k){return normalize(2.7503*k-.5409*dot(k,uAX)*uAX);}
 vec3 film(float x){return .5+.5*cos(6.2832*(x*vec3(1.,1.21,1.42)+vec3(0.,.02,.05)));}
 // inner cleavage cracks: thin gaps parallel to the faces, they shine in rainbow colours; and a few thin veils
 void crack(vec3 q,vec3 d,float t,int ax,float s0,vec2 ce,float rd,float sd,inout vec3 c,inout vec3 w){float qa=q[ax],da=d[ax];if(abs(da)<1e-4)return;float x=(s0-qa)/da;if(x<=0.||x>=t)return;vec3 h=q+d*x;vec2 a=(ax==0?h.yz:ax==1?h.xz:h.xy)-ce;
  float n=vn(vec3(a*3.4,sd)),m=smoothstep(0.,.10,rd*(.62+.75*n)-length(a*vec2(1.,1.35)));if(m<=0.)return;float e=smoothstep(0.,.35,rd*(.62+.75*n)-length(a*vec2(1.,1.35)));float th=.35+2.1*vn(vec3(a*2.1,sd+4.))+.55*(1.-e)+.25*n;
  vec3 f=film(th);float g=m*(.30+.70*(1.-e));c+=w*mix(vec3(dot(f*f,vec3(.33))),f*f,.80)*g*.30*(uKc*.55+uAvg*1.6);w*=1.-.26*g;}
 vec3 trace(vec3 p,vec3 k,bool ex,float I){vec3 c=vec3(0.),w=vec3(1.);for(int b=0;b<5;b++){float n=ex?nE(dot(k,uAX)):1.6584;vec3 T=ex?rayE(k):k,q=uMi*p,d=uMi*T,s=sign(d),a=(s-q)*s/(abs(d)+1e-6);float t=max(0.,min(a.x,min(a.y,a.z)));int x=a.x<=t+1e-6?0:a.y<=t+1e-6?1:2;vec3 N=uF[x]*s[x];
   if(b<2){crack(q,d,t,2,.40,vec2(.76,-.66),.36,1.,c,w);crack(q,d,t,0,.76,vec2(-.40,-.05),.42,5.,c,w);crack(q,d,t,1,-.80,vec2(.05,.30),.38,9.,c,w);
    vec3 mq=q+d*t*.5;float v=smoothstep(.60,.86,vn(mq*vec3(2.1,2.9,1.7)+3.))*.085+smoothstep(.72,.9,vn(mq*vec3(9.,3.,11.)))*.05;c+=w*v*(uKc*.30+uAvg);w*=1.-v;}
   p+=T*t;w*=exp(-vec3(.085,.040,.062)*t);vec3 o=refract(k,-N,n);float F=1.;
   if(dot(o,o)>.5){float ci=max(0.,dot(o,N));F=.061+.939*pow(1.-ci,5.);c+=w*(1.-F)*world((uMW*vec4(p,1.)).xyz,normalize(mat3(uMW)*o),b<1?I:I*.003);if(F<.35)return c;}
   w*=F;k=normalize(k-2.*dot(k,N)*N);p=mix(p,vec3(0.),.0005);}
  return c+w*uAvg;}
 void main(){vec3 V=normalize(vV),N=normalize(vN);N=normalize(N+.016*(vec3(vn(vP*5.),vn(vP*5.+9.),vn(vP*5.+19.))-.5)+.010*vK.y*(vec3(vn(vP*vec3(3.,40.,3.)))-.5));float ci=-dot(V,N);if(ci<.02){N=normalize(N-V*(.02-ci));ci=-dot(V,N);}
  float F=.061+.939*pow(1.-ci,5.);vec3 ko=refract(V,N,1./1.6584),ke=refract(V,N,1./1.55);for(int i=0;i<3;i++)ke=refract(V,N,1./nE(dot(ke,uAX)));
  float fl=max(abs(dot(N,uF[0])),max(abs(dot(N,uF[1])),abs(dot(N,uF[2])))),st=smoothstep(.9985,.9998,fl);
   vec3 c=.5*(trace(vP,ko,false,uI.x*st)+trace(vP,ke,true,uI.y*st));
  mat3 M=mat3(uMW);vec3 Nw=normalize(M*N),r=normalize(M*reflect(V,N));vec3 er=envR(r);if(uK<1.&&r.z<0.){float el=1.0472-asin(clamp(r.y,-1.,1.)),gx=-r.x*.77+el*.64,gy=r.x*.64+el*.77;er+=uKc*2.3*(1.-uK)*smoothstep(.010,.125,gx)*smoothstep(.40,.28,gx)*smoothstep(.34,.24,abs(gy));}c=mix(c,er,F);c+=uKc*2.2*pow(max(0.,dot(r,uKd)),260.);
  // broken edges, steps and chips scatter light: thin bright lines
  float g=vn(vP*46.),g2=vn(vP*17.+4.),lit=.38+.62*max(0.,dot(Nw,uKd));vec3 sc=(uKc*.85*lit+uAvg*1.8+er*.22)*(1.+.9*uK*step(uLv,-1.5));float ed=smoothstep(.10,.62,vK.x)*(.42+.58*g2);c=mix(c,sc*(.75+.5*g),clamp(ed*.72*uEd,0.,1.));
  float cp=vK.z*smoothstep(.25,.8,g*.55+g2*.6);c=mix(c,sc*(.55+.6*g),.42*cp*uEd);float rim=smoothstep(.16,.0,vK.y)*smoothstep(.45,.95,vn(vP*vec3(9.,9.,9.)+31.));c=mix(c,sc*.8,.30*rim*uEd);
  if(uMilk>0.){float m=cf(vP*3.2+7.),m2=vn(vP*24.),pt=smoothstep(.60,.78,cf(vP*5.+21.));vec3 al=mix(vec3(.80,.83,.76),vec3(.52,.53,.42),smoothstep(.45,.75,m));al=mix(al,vec3(.30,.27,.19),.55*pt);vec3 li=uKc*(.16+.84*max(0.,dot(Nw,uKd)))*.80+uAvg*1.5;
   c=mix(c,al*li*(.80+.35*m2),uMilk*clamp(.50+.85*(m-.40)+.25*pt+.35*vK.x,0.,1.));}
  gl_FragColor=vec4(mix(c,vec3(.030,.095,.080),uFg),1.);}`});}
// ---------------------------------------------------------------- runes: "sularstain" = sunstone in the letters of the Viking Age, drawn by us
const RN={s:[[[0,1],[0,.42],[1,.62],[1,0]],.62],u:[[[0,0],[0,1],[.42,.96],[.78,.82],[1,.56],[1,0]],.70],l:[[[0,0],[0,1],[1,.70]],.50],a:[[[.5,0],[.5,1]],.66,[[0,.42],[1,.62]]],r:[[[0,0],[0,1],[.92,.80],[.86,.62],[.26,.50],[1,0]],.68],t:[[[.5,0],[.5,1]],.72,[[0,.70],[.5,1],[1,.70]]],i:[[[0,0],[0,1]],.0],n:[[[.5,0],[.5,1]],.66,[[0,.62],[1,.42]]]};
const SUNS=[[-.78,-.09],[-.02,-.09],[.74,-.09]];
export function runeTex(){const W=2048,H=1658,k=W/2.15,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);const pc=document.createElement('canvas');pc.width=W;pc.height=H;const q=pc.getContext('2d');q.lineCap='round';q.lineJoin='round';const X=x=>(x+1.075)*k,Y=z=>(z+.871)*k;let sd=1;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647-.5;};
 const line=(P,w)=>{for(let i=1;i<P.length;i++){const[a,b]=[P[i-1],P[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/.03));for(let j=0;j<n;j++){const f=j/n,h=(j+1)/n,ww=w*(1+.16*rn())*(P.length<40&&(i===1&&j===0||i===P.length-1&&j===n-1)&&L>.02?.72:1);q.lineWidth=ww*k;q.beginPath();q.moveTo(X(a[0]+(b[0]-a[0])*f)+rn()*2.5,Y(a[1]+(b[1]-a[1])*f)+rn()*2.5);q.lineTo(X(a[0]+(b[0]-a[0])*h)+rn()*2.5,Y(a[1]+(b[1]-a[1])*h)+rn()*2.5);q.stroke();}}};
 const draw=(col,ws,bl)=>{sd=77;q.clearRect(0,0,W,H);q.strokeStyle=col;
  // three equal sun signs in a row, the word in runes in a band along the front edge
  const h=.25,w='sularstain',z0=.60,wd=[...w].map(c=>RN[c][1]*.155),gap=(1.76-wd.reduce((a,b)=>a+b,0))/(w.length-1);let x=-.88;[...w].forEach((c,i)=>{const R=RN[c];[R[0],R[2]].forEach(p=>{if(p)line(p.map(([u,v])=>[x+u*wd[i],z0+h/2-v*h]),.027*ws);});x+=wd[i]+gap;});
  SUNS.forEach(([x,z])=>{line(Array.from({length:49},(_,i)=>[x+.168*Math.cos(i*Math.PI/24),z+.168*Math.sin(i*Math.PI/24)]),.036*ws);line([[x-.004,z],[x+.004,z]],.072*(ws>1?1.25:1));});
  [-.66,.43,.77].forEach(z=>line([[-.94,z+.006*rn()],[.94,z+.006*rn()]],.019*ws));
  g.filter=bl?`blur(${bl}px)`:'none';g.drawImage(pc,0,0);};
 g.globalCompositeOperation='lighter';draw('#ff0000',1,9);draw('#00ff00',1.0,1.6);draw('#0000ff',1.7,15);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
export const woodMat=ru=>patch(std({roughness:.62,envMapIntensity:.9}),{uni:{uRu:{value:ru}},
 height:`float g=vn(vec3(p.x*1.5,p.y*14.,p.z*14.+.8*sin(p.x*2.1)))*.55+vn(vec3(p.x*4.,p.y*46.,p.z*46.))*.30+vn(vec3(p.x*9.,p.y*120.,p.z*120.))*.15;float ad=.006*sin(p.x*21.+3.*vn(vec3(p.x*2.,0.,p.z*3.)))*vn(vec3(p.x*3.,1.,p.z*2.));vec4 r=texture2D(uRu,vec2((p.x+1.075)/2.15,.5-p.z/1.742));return -g*.0085+ad*.35-r.r*.020*step(.10,p.y);`,
 color:`vec3 q=vec3(vO.x*1.1,vO.y*9.,vO.z*9.+.7*sin(vO.x*1.7)+1.1*vn(vec3(vO.x*1.1,0.,vO.z*1.6)));float g=fb(q),g2=vn(vec3(vO.x*3.,vO.y*70.,vO.z*70.)),ln=pow(vn(vec3(vO.x*.8,q.y*2.3,q.z*2.3)),3.);vec3 c=mix(vec3(.56,.375,.210),vec3(.33,.200,.105),smoothstep(.30,.68,g));c*=.80+.34*g2;c=mix(c,vec3(.23,.140,.075),.62*smoothstep(.16,.50,ln));c=mix(c,vec3(.50,.47,.40),.24*smoothstep(.45,.70,vn(vO*2.3+9.)));
  vec4 r=texture2D(uRu,vec2((vO.x+1.075)/2.15,.5-vO.z/1.742))*step(.10,vO.y);c=mix(c,c*vec3(.60,.48,.40),.75*r.b);c=mix(c,vec3(.0065,.0045,.0040)*(.7+.9*g2),smoothstep(.10,.50,r.g)*.985);c*=1.-.45*max(0.,-vK.y);c=mix(c,c*1.35,.6*max(0.,vK.y));diffuseColor.rgb=c;`,
 rough:`roughnessFactor=mix(mix(.50,.80,g),1.,smoothstep(.10,.50,r.g));`});
export const FOOT={uFt:{value:new THREE.Matrix4()},uFk:V(0)};
export const sandMat=()=>patch(std({roughness:.95,envMapIntensity:.25}),{uni:{uT:WU.uT,...FOOT},height:`return vn(p*42.)*.0055+vn(p*95.)*.0030+vn(p*14.)*.010;`,
 color:`float g=fb(vO*1.3),s=vn(vO*88.),s2=h31(floor(vO*70.));vec3 c=mix(vec3(.42,.405,.305),vec3(.27,.275,.205),g*1.2);c*=.78+.42*s;c=mix(c,vec3(.75,.74,.62),step(.965,s2)*.7);c=mix(c,vec3(.10,.10,.08),step(s2,.030)*.6);c*=1.+.34*vK.y;c*=.74+.40*cau(vO.xz,uT);if(uFk>0.){vec3 q=(uFt*vec4(vO,1.)).xyz;float dd=max(0.,max(abs(q.x),abs(q.y))-.96);c*=1.-uFk*(.62*exp(-dd*9.)+.26*exp(-dd*2.6));}diffuseColor.rgb=c;`});
export const gunMat=()=>patch(std({roughness:.8,metalness:.15,envMapIntensity:.5}),{uni:{uT:WU.uT},height:`return vn(p*13.)*.022+vn(p*34.)*.011+vn(p*80.)*.004;`,
 color:`float g=fb(vO*2.6),h=fb(vO*7.+3.),s=vn(vO*40.);vec3 c=mix(vec3(.105,.085,.062),vec3(.27,.120,.045),smoothstep(.36,.62,g));c=mix(c,vec3(.44,.43,.32),smoothstep(.50,.66,h)*.85);c=mix(c,vec3(.13,.20,.115),.6*smoothstep(.50,.70,fb(vO*3.4+17.)));c*=.72+.50*s;c*=1.+.45*vK.y;c*=.62+.75*cau(vO.xz*.9+vO.y*.6,uT);diffuseColor.rgb=c;`});
export const brassMat=()=>patch(std({roughness:.36,metalness:.92,envMapIntensity:1.5}),{uni:{uT:WU.uT},height:`return vn(p*22.)*.0035+vn(p*70.)*.0018;`,
 color:`float g=fb(vO*4.),s=vn(vO*30.);float pa=smoothstep(.40,.62,g+.20*(1.-vK.x)-.14*vK.y);vec3 c=mix(vec3(.92,.62,.235),vec3(.60,.36,.12),s*.6);c=mix(c,vec3(.13,.33,.245),pa*.78);c*=.80+.55*cau(vO.xz,uT);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=mix(.30,.85,pa);`,metal:`metalnessFactor=mix(.95,.15,pa);`});
export const cardMat=()=>patch(std({roughness:.70,envMapIntensity:.8}),{pre:PLK,height:`float g=vn(vec3(p.x*26.,p.y*1.6,3.))*.006+vn(vec3(p.x*85.,p.y*4.,1.))*.003,n=nail(p.xy);return g-.020*(1.-smoothstep(.003,.016,abs(abs(p.x)-.27)))+.010*smoothstep(.026,.010,n);`,color:`diffuseColor.rgb=plank(vO.xy);`,ao:'1.'});
// ---------------------------------------------------------------- the ship: a flat silhouette in the haze, with its reflection
export function shipTex(){const W=1400,H=900,WL=650,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),tone=v=>{const n=Math.round(v*255);return `rgb(${n},${n},${n})`;};
 const ship=()=>{g.lineCap='round';g.lineJoin='round';
  // rigging, mast, sail
  g.strokeStyle=tone(.10);g.lineWidth=3;[[700,92,1238,330],[700,92,196,350],[700,150,860,560],[700,150,540,560]].forEach(([a,b,c,d])=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();});g.lineWidth=15;g.beginPath();g.moveTo(700,600);g.lineTo(700,78);g.stroke();
  const sail=new Path2D();sail.moveTo(462,138);sail.quadraticCurveTo(700,122,938,138);sail.quadraticCurveTo(985,300,955,462);sail.quadraticCurveTo(720,520,470,462);sail.quadraticCurveTo(436,300,462,138);g.fillStyle=tone(.62);g.fill(sail);g.save();g.clip(sail);for(let i=0;i<8;i+=2){g.fillStyle=tone(.34);g.beginPath();const x=455+i*64;g.moveTo(x,110);g.quadraticCurveTo(x+(i-3.5)*9,300,x+4,540);g.lineTo(x+66,540);g.quadraticCurveTo(x+66+(i-2.5)*9,300,x+62,110);g.fill();}
  const sh=g.createLinearGradient(0,130,0,500);sh.addColorStop(0,'rgba(0,0,0,.32)');sh.addColorStop(.35,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=sh;g.fillRect(400,100,620,460);g.restore();g.strokeStyle=tone(.06);g.lineWidth=13;g.beginPath();g.moveTo(444,136);g.quadraticCurveTo(700,120,956,136);g.stroke();
  // people behind the shields
  for(let i=0;i<9;i++){const x=372+i*74+(i%3)*9,y=548-Math.sin((x-250)/900*Math.PI)*-14;g.fillStyle=tone(.09);g.beginPath();g.arc(x,y-28-(i%2)*7,13,0,7);g.fill();g.beginPath();g.ellipse(x,y+10,21,30,0,0,7);g.fill();}
  // hull
  g.fillStyle=tone(.07);g.beginPath();g.moveTo(176,318);g.bezierCurveTo(196,470,270,640,420,668);g.lineTo(1000,668);g.bezierCurveTo(1150,640,1224,470,1246,286);g.bezierCurveTo(1251,236,1296,214,1318,246);g.bezierCurveTo(1332,268,1312,292,1292,280);g.bezierCurveTo(1300,262,1284,256,1276,276);g.bezierCurveTo(1262,420,1236,520,1150,560);g.bezierCurveTo(960,590,470,590,286,556);g.bezierCurveTo(226,520,206,420,196,316);g.bezierCurveTo(188,280,158,268,146,292);g.bezierCurveTo(140,314,164,322,176,318);g.fill();
  g.strokeStyle=tone(.20);g.lineWidth=3;[14,32,52].forEach(d=>{g.beginPath();g.moveTo(262+d*.7,566+d);g.bezierCurveTo(470,592+d,960,592+d,1172-d*.7,564+d);g.stroke();});
  for(let i=0;i<14;i++){const x=322+i*58,y=580+10*Math.sin(i/13*Math.PI);g.fillStyle=tone(i%2?.50:.26);g.beginPath();g.arc(x,y,25,0,7);g.fill();g.fillStyle=tone(i%2?.18:.62);g.beginPath();g.arc(x,y,8,0,7);g.fill();}};
 g.save();g.beginPath();g.rect(0,0,W,WL);g.clip();ship();g.restore();g.save();g.globalAlpha=1;g.translate(0,2*WL);g.scale(1,-1);g.beginPath();g.rect(0,WL-250,W,250);g.clip();ship();g.restore();
 // the reflection fades out downwards
 g.globalCompositeOperation='destination-out';const f=g.createLinearGradient(0,WL,0,WL+245);f.addColorStop(0,'rgba(0,0,0,.45)');f.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=f;g.fillRect(0,WL,W,H-WL);
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.premultiplyAlpha=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t;}
// ---------------------------------------------------------------- what is only light: the angle to the sun, the two rings, the empty place
export const overMat=u=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`${decl(u)}
 void main(){vec2 p=gl_FragCoord.xy/uPx;vec3 c=vec3(0.);if(uWd.x>0.){vec2 a=uB-uA;float L=length(a);a/=L;vec2 q=p-uA;float s=dot(q,a),e=abs(dot(q,vec2(-a.y,a.x)));float en=L*uWd.x;if(s>uWd.w&&s<en){float w=max(3.,s*tan(uWd.y));float in_=smoothstep(w,w-2.5,e),ln=smoothstep(3.6,1.4,abs(e-w));float f=smoothstep(uWd.w,uWd.w+60.,s);c+=uCo*(in_*.34+ln*.95)*f*uWd.z;}}
  if(uRg.x>0.){float a=abs(length(p-uO)-uRg.y),b=abs(length(p-uE)-uRg.y);c+=uCo*uRg.x*(smoothstep(5.,2.4,a)+smoothstep(5.,2.4,b));}
  if(c.r<=0.)discard;gl_FragColor=vec4(c,1.);}`});
export const dashMat=(u,o,L)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...u,o:V(o),L:V(L),hd:V(1)},vertexShader:'varying float s;void main(){s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float s;uniform float o,L,dr,al,hd;uniform vec3 co;void main(){float x=o+s*L;if(x>dr||fract(s*floor(L/.105+.5)+.18)>.60)discard;gl_FragColor=vec4(co*al*hd*(1.+3.5*smoothstep(.10,.0,dr-x)),1.);}'});
// silt or fog that covers the picture for a moment
export const veilMat=u=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{...u,uT:WU.uT},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform float uT,uV;uniform vec3 uVc;${NOISE}void main(){vec2 p=u*vec2(1.,1.78);float n=vn(vec3(p*1.6+vec2(0.,-uT*1.4),uT*.9))*.55+vn(vec3(p*3.7+vec2(uT*.6,-uT*2.),uT*1.3))*.30+vn(vec3(p*9.,uT*2.))*.15;float a=smoothstep(0.,.42,uV*1.42-n);if(a<=0.)discard;gl_FragColor=vec4(uVc*(.62+.75*n),a);}`});
// drifting specks in the water, bubbles, and the puff of sand
export function specks(n){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),k=new Float32Array(n*4);const r=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x);};for(let i=0;i<n;i++){p.set([r(i,1),r(i,2),r(i,3)],i*3);k.set([r(i,4),r(i,5),r(i,6),r(i,7)],i*4);}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aS',new THREE.BufferAttribute(k,4));return g;}
export const speckMat=u=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...u,uT:WU.uT},vertexShader:`attribute vec4 aS;varying float a;varying float ty;uniform float uT,uPxs,uBub;uniform vec3 uC;void main(){ty=step(aS.w,.30);vec3 b=vec3(5.,5.5,7.);vec3 v=mix(vec3(.10*(aS.x-.5)+.06,.05-.10*aS.y,.05),vec3(.10*sin(uT*3.+aS.x*20.),1.5+1.6*aS.y,0.),ty);vec3 p=(fract(position+v*uT/b)-.5)*b+uC;p.x+=.05*sin(uT*1.3+aS.z*30.);vec4 q=modelViewMatrix*vec4(p,1.);float z=-q.z;a=mix(.30+.5*aS.z,uBub*.9,ty)*smoothstep(1.5,3.,z)*smoothstep(12.,8.,z);gl_Position=projectionMatrix*q;gl_PointSize=a<=0.?0.:uPxs*mix(.010+.020*aS.z*aS.z,.020+.045*aS.z*aS.z,ty)/z*3583.;}`,
 fragmentShader:`varying float a;varying float ty;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float s=mix(exp(-r*r*3.),smoothstep(1.,.82,r)*(.16+.9*pow(r,5.))+1.2*smoothstep(.34,.12,length(q-vec2(-.35,-.38))),ty);gl_FragColor=vec4(vec3(.50,.72,.60)*s*a*.55,1.);}`});
export const puffMat=u=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 aS;varying float a;uniform float uP,uPxs;uniform vec3 uC;void main(){float g=6.2832*aS.x,r=(.42+.95*aS.y)*(1.-exp(-uP*(2.2+2.*aS.z)));vec3 p=uC+vec3(sin(g)*(.35+r),.03+(.10+.34*aS.w)*(1.-exp(-uP*2.4))*(.5+aS.z),cos(g)*(.30+r*.8));vec4 q=modelViewMatrix*vec4(p,1.);a=.30*exp(-uP*1.15)*smoothstep(0.,.05,uP);gl_Position=projectionMatrix*q;gl_PointSize=uPxs*(.16+.62*(1.-exp(-uP*1.6))*(.5+aS.z))/-q.z*3583.;}`,
 fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float s=exp(-r*r*2.6)*smoothstep(1.,.6,r);gl_FragColor=vec4(vec3(.20,.26,.205),s*a);}`});
