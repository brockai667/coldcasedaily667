// ep06 iron dagger: materials and builders. Meshes come from geo_dyka.py; aK = ambient, curvature, two free numbers per mesh.
import * as THREE from '../web/three.module.js';
export {THREE};
const NOISE=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
const mat3 RT=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60);
float vn(vec3 p){p=RT*p;vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=vn(p)*.5;p=RT*p;s+=vn(p*2.03+3.)*.25;p=RT*p;s+=vn(p*4.1+7.)*.125;p=RT*p;s+=vn(p*8.3+1.)*.0625;p=RT*p;return s+vn(p*17.)*.03;}
vec2 pit(vec3 p,float dens){p=RT*p;vec3 i=floor(p-.5),f=p-i;float m=0.,id=0.;for(int k=0;k<8;k++){vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)),c=i+o;float h=h31(c+7.7);if(h>dens)continue;
 vec3 j=vec3(h31(c+13.1),h31(c+29.7),h31(c+41.3));float r=.14+.28*h31(c+3.3);vec3 d=f-o-.5-(j-.5)*.42;float w=1.-smoothstep(.45,1.,length(d*vec3(1.,1.+.9*j.x,1.+.9*j.y))/r);if(w>m){m=w;id=h/dens;}}return vec2(m,id);}
// etched iron meteorite: long bands of nickel-poor metal in three (rarely four) directions, thin bright rims, a fine hatch between them. x = tone, y = rim, zw = tilt of the band
vec4 wid(vec2 p,float w){vec4 o=vec4(.16+.20*vn(vec3(p/w*3.1,1.)),0.,0.,0.);const float AN[4]=float[4](.40,1.43,2.47,1.95),TN[4]=float[4](.46,.70,.90,.58);
 for(int k=0;k<10;k++){float fk=float(k);int m4=k==6?3:k%3;bool sm=k<3;float W=w*(sm?.42:1.),a=AN[m4],c=cos(a),s=sin(a);vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y)+fk*vec2(.373,.197);
  float P=W*(sm?1.55:2.1+.5*float(k%4)),i=floor(q.y/P),L=W*(16.+26.*h31(vec3(i,fk,4.))),x=q.x/L+h31(vec3(i,fk,8.)),j=floor(x),id=h31(vec3(i,j,fk));if(id<(sm?.10:.42))continue;
  float u=abs(x-j-.5)*2./(.70+.28*id);if(u>1.)continue;float hw=W*(.34+.26*h31(vec3(j,i,fk+5.)))*(1.-smoothstep(.84,1.,u)),y=(q.y/P-i-.5)*P+(h31(vec3(j,i,fk+2.))-.5)*W*.5;if(abs(y)>hw+W*.06)continue;y+=W*.10*(vn(vec3(q.x/W*.35,i,fk+3.))-.5);
  float d=abs(y)-hw;if(d<0.){float r=smoothstep(-W*(sm?.22:.17),-W*.03,d),t=TN[m4]+.16*(fract(id*7.3)-.5)+.07*(vn(vec3(q.x/W*.5,q.y/W*9.,fk))-.5),z=(fract(id*13.7)-.5)*.5+(float(m4)-1.)*.35;o=vec4(sm?t*.8:t,sm?r*.6:r,vec2(-s,c)*z);}}
 return o;}
vec3 bb(float h){h=max(h,0.);return vec3(5.6*pow(h,1.25),2.7*pow(h,2.5),1.35*pow(h,4.6));}
vec3 bi(float h){h=max(h,0.);return vec3(6.4*pow(h,1.3),2.9*pow(h,2.9),.75*pow(h,5.5));}`;
const HEAD=`varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n`,typ=v=>v&&v.isTexture?'sampler2D':v&&(v.isColor||v.isVector3)?'vec3':v&&v.isVector2?'vec2':'float';
const VTX=s=>'attribute vec4 aK;varying vec3 vO;varying vec4 vK;varying vec3 vOx,vOy,vOz;varying float vIn;\n'+s.replace('#include <begin_vertex>',`#include <begin_vertex>
 vO=position;vK=aK;vIn=0.;mat3 M=mat3(modelViewMatrix);
 #ifdef USE_INSTANCING
 vO+=instanceMatrix[3].xyz*3.7;M=M*mat3(instanceMatrix);
 #endif
 vOx=normalize(M[0]);vOy=normalize(M[1]);vOz=normalize(M[2]);`);
function patch(m,{height='return 0.;',color='',rough='',metal='',glow='',uni={},ao='vK.x',clip='',pre='',nrm='',e='.0025'}){
 m.userData.u=uni;const U=Object.keys(uni).map(k=>`uniform ${typ(uni[k].value)} ${k};`).join('');
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=VTX(s.vertexShader);
  s.fragmentShader=HEAD+U+NOISE+pre+`float hgt(vec3 p){${height}}\n`+s.fragmentShader
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\n${clip}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n${color}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${rough}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n${metal}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${glow}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {float e=${e},h0=hgt(vO);vec3 g=vec3(hgt(vO+vec3(e,0,0))-h0,hgt(vO+vec3(0,e,0))-h0,hgt(vO+vec3(0,0,e))-h0)/e;
     vec3 gv=vOx*g.x+vOy*g.y+vOz*g.z;gv-=normal*dot(gv,normal);normal=normalize(normal-gv);}\n${nrm}`)
   .replace('#include <aomap_fragment>',`float AO=clamp(${ao},0.,1.);reflectedLight.indirectDiffuse*=AO;reflectedLight.indirectSpecular*=smoothstep(.05,.95,AO);`);};
 const key=height+color+rough+metal+glow+ao+clip+pre+nrm;m.customProgramCacheKey=()=>key;return m;}
// a shadow that has the same hole as the thing itself
export function cutShadow(m,uni,clip){const d=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});const U=Object.keys(uni).map(k=>`uniform ${typ(uni[k].value)} ${k};`).join('');d.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');s.fragmentShader='varying vec3 vO;'+U+NOISE+'\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+clip);};d.customProgramCacheKey=()=>'cut'+clip;m.customDepthMaterial=d;return m;}
const std=o=>new THREE.MeshStandardMaterial({color:0xffffff,...o});
// a bump from a number that only exists on the surface (screen derivatives)
const SCR=(h,k)=>`{float H=${h};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 q=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2)*${k};float ad=abs(dt);if(ad>0.)normal=normalize(ad*normal-clamp(q,-ad*.8,ad*.8));}`;
// --- blade: bright iron that hardly rusted. s = 0 at the haft, 1 at the point
export const BURN=`{float bs=(.055-vO.y)/2.175;if(uB>.002&&bs-(1.-uB*1.24)+(fb(vO*vec3(15.,8.,15.)+3.)-.48)*.36>0.)discard;}`;
export const bladeMat=u=>patch(std({metalness:1,roughness:.35,envMapIntensity:1.0}),{uni:u,clip:BURN,
 pre:`float spot(vec3 p){vec3 j=vec3(vn(p*32.),vn(p*32.+9.),0.)-.5;return max(pit(vec3(p.x*24.,p.y*17.,p.z*8.+sign(p.z)*3.)+j*.75,.12).x,.8*pit(vec3(p.x*60.,p.y*48.,p.z*8.+sign(p.z)*5.)+j*.9,.16).x);}
  const vec4 RS[7]=vec4[7](vec4(.071,-.62,.016,1.),vec4(-.083,-1.02,.012,1.),vec4(.030,-1.47,.014,1.),vec4(-.098,-.27,.010,1.),vec4(.095,-1.18,.008,1.),vec4(-.036,-1.80,.009,1.),vec4(-.02,-.83,.008,1.));`,
 height:`return vn(vec3(p.x*620.,p.y*11.,p.z*30.))*.00015+vn(vec3(p.x*300.,p.y*7.,p.z*30.))*.00018+vn(vec3(p.x*115.,p.y*6.,p.z*30.))*.00014+vn(p*vec3(26.,13.,20.))*.0013+vn(p*vec3(90.,60.,60.))*.00026-.00008*spot(p);`,
 color:`float s=vK.w,n1=fb(vec3(vO.x*4.,vO.y*2.1,vO.z*4.)+3.),n2=fb(vO*vec3(17.,10.,17.)+5.),n3=fb(vO*54.),st=vn(vec3(vO.x*560.,vO.y*10.,2.)),s2=vn(vec3(vO.x*230.,vO.y*7.,5.)),edge=smoothstep(.25,.95,vK.y),sl=smoothstep(.80,.95,vn(vec3((vO.x+.13*vO.y)*520.,vO.y*3.1,9.)))+smoothstep(.82,.95,vn(vec3((vO.x-.24*vO.y)*560.,vO.y*3.7,19.)));
  vec3 c=vec3(.545,.580,.630)*(.76+.34*n1+.10*st+.07*s2+.16*sl);float du=smoothstep(.45,.62,n2*.6+n1*.4);c=mix(c,vec3(.200,.212,.232)*(.7+.6*n3),du*.44);
  float sp=spot(vO);c=mix(c,vec3(.030,.028,.029),smoothstep(.0,.20,sp)*.93);
  float ru=0.,ra=0.,rc=0.;for(int i=0;i<7;i++){float d=length((vO.xy-RS[i].xy)*vec2(1.,.82))/RS[i].z+(n2-.48)*3.0+(n3-.48)*2.4;ru=max(ru,smoothstep(1.05,.62,d));rc=max(rc,smoothstep(1.50,1.04,d));ra=max(ra,smoothstep(2.6,.8,d));}ru*=uU;ra*=uU;rc*=uU;
  c=mix(c,vec3(.235,.160,.110),ra*.48);c=mix(c,mix(vec3(.040,.015,.009),vec3(.112,.041,.015),smoothstep(.34,.66,n3)),rc*.95);c=mix(c,c*1.25,edge*.5);
  vec4 wd=vec4(0.);float pk=0.;if(uP>.001){wd=wid(vO.xy+7.,.0145);pk=uP*smoothstep(uS+.004,uS-.012,s);vec3 pc=mix(vec3(.050,.075,.115),vec3(.56,.70,.84),smoothstep(.14,1.,wd.x));pc=mix(pc,vec3(.86,.93,1.),wd.y*.75);c=mix(c,pc,pk*.93);ru*=1.-pk;sp*=1.-pk;}
  float hs=clamp((s-(1.-uR*1.35))/.42,0.,1.);hs=hs*hs*(3.-2.*hs)*uH*(1.-.46*pow(abs(vK.z),1.8))*(.70+.30*smoothstep(-.02,.38,s))*(.97+.40*(n2-.48)+.10*(s2-.5));hs*=1.-.34*smoothstep(.64,.72,fb(vO*vec3(34.,13.,34.)+11.)+.12*(n3-.48));c*=1.-.92*smoothstep(.08,.42,hs);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=mix(.27+.12*n1+.16*du+.05*s2+.05*st,.85,ru);roughnessFactor=mix(roughnessFactor,.78,sp);roughnessFactor=mix(roughnessFactor,.30+.18*(1.-wd.x),pk);`,
 metal:`metalnessFactor=1.-.92*ru-.85*sp;`,
 nrm:`normal=normalize(normal+(vOx*wd.z+vOy*wd.w)*pk*.34);`,
 glow:`{float bs=(.055-vO.y)/2.175,bf=bs-(1.-uB*1.24)+(fb(vO*vec3(15.,8.,15.)+3.)-.48)*.36;float rim=uB>.002?smoothstep(-.11,-.01,bf):0.;totalEmissiveRadiance+=bi(max(hs,rim*1.05));
  float ls=(s-uS)*2.12;totalEmissiveRadiance+=uL*(vec3(2.6,3.9,5.2)*exp(-ls*ls/.00006)+vec3(.20,.42,.80)*exp(-abs(ls)*16.))+pk*vec3(.030,.055,.085)*(wd.x+.6*wd.y);}`});
// --- haft: gold with inlays between twisted wires
const CLOI=`float zsc(float y){return y<0.?.43:y<.125?mix(.43,.58,y/.125):y<.30?mix(.58,.76,(y-.125)/.175):y<.60?mix(.76,.84,(y-.30)/.30):y<.90?mix(.84,.89,(y-.60)/.30):mix(.89,.94,(y-.90)/.13);}
float petal(vec2 p,float h,float w){float t=clamp(p.y/h,0.,1.);float r=w*pow(max(0.,sin(3.14159*pow(t,.62))),.75);return min((r-abs(p.x))*.80,min(p.y,h-p.y));}
vec2 cloi(vec3 p){float y=p.y,a=atan(p.x,p.z/zsc(y))/6.28318+.5;if(y<.128||y>.955)return vec2(0.);float C,ym;int k;
 if(y<.235){k=0;ym=.180;C=.640;}else if(y<.325)return vec2(0.);else if(y<.425){k=1;ym=.375;C=.560;}else if(y<.51)return vec2(0.);else if(y<.605){k=2;ym=.5575;C=.545;}else if(y<.69)return vec2(0.);else if(y<.785){k=3;ym=.7375;C=.570;}else if(y<.87)return vec2(0.);else{k=4;ym=.9125;C=.650;}
 float Y=y-ym,H=k==0?.041:k==4?.028:.0335;
 if(k==0){float n=12.,x=a*n,i=floor(x),X=(x-i-.5)*C/n;vec2 q=vec2(X,.040-Y);float d=petal(q,.079,.0225),e=petal(q-vec2(0.,.014),.044,.0105);if(e>.0)return vec2(e,mod(i,2.)<.5?3.:5.);if(d>0.)return vec2(min(d,-e),mod(i,2.)<.5?2.:1.);float X2=(fract(x+.5)-.5)*C/n;float g=petal(vec2(X2,.043-Y-.010),.050,.0085);if(g>0.)return vec2(g,4.);return vec2(min(-d,-g),3.);}
 if(k==1){float n=9.,x=a*n,i=floor(x),X=(x-i-.5)*C/n,r=length(vec2(X,Y));if(r<.0105)return vec2(.0105-r,mod(i,2.)<.5?5.:6.);if(r<.0215)return vec2(min(r-.0105,.0215-r),mod(i,2.)<.5?1.:2.);return vec2(min(r-.0215,C/n*.5-abs(X)),3.);}
 if(k==2){float n=11.,x=a*n,X=(fract(x)-.5)*C/n,q=(Y+abs(X)*1.05)/.0150,j=floor(q+20.),f=fract(q);float m=mod(j,4.);return vec2(min(min(f,1.-f)*.0150*.72,min(abs(X)+.0004,C/n*.5-abs(X)+.0004)),m<.5?1.:m<1.5?3.:m<2.5?2.:5.);}
 if(k==3){float n=14.,x=a*n,i=floor(x),X=(x-i-.5)*C/n;float d=petal(vec2(X,Y+.034),.066,.0178);if(d>0.){float e=petal(vec2(X,Y+.026),.036,.0085);if(e>0.)return vec2(e,4.);return vec2(min(d,-e),mod(i,3.)<.5?1.:mod(i,3.)<1.5?2.:1.);}return vec2(-d,3.);}
 float n=13.,x=a*n,i=floor(x),X=(x-i-.5)*C/n,d=.0225-abs(X)-abs(Y)*.92;if(d>0.){float r=length(vec2(X,Y));if(r<.0068)return vec2(.0068-r,5.);return vec2(min(d*.7,r-.0068),mod(i,2.)<.5?2.:3.);}return vec2(-d*.7,1.);}
vec3 pal(float i){return i<1.5?vec3(.016,.036,.235):i<2.5?vec3(.040,.400,.420):i<3.5?vec3(.430,.026,.014):i<4.5?vec3(.085,.330,.220):i<5.5?vec3(.820,.500,.085):vec3(.210,.520,.760);}`;
const GOLD=`vec3 gold(float a,float b){return mix(vec3(1.,.715,.300),vec3(.960,.565,.175),smoothstep(.36,.64,a))*(.84+.26*b);}`;
export const haftMat=()=>patch(std({metalness:1,roughness:.3,envMapIntensity:1.05}),{pre:CLOI+GOLD,e:'.0011',
 height:`vec2 q=cloi(p);return vn(p*38.)*.0011+vn(p*120.)*.00032-.0021*smoothstep(.0011,.0032,q.x)+.00025*vn(p*260.);`,
 color:`float n1=fb(vO*5.+3.),n2=fb(vO*19.+5.),n3=fb(vO*70.),cav=smoothstep(.0,-.85,vK.y),edge=smoothstep(.15,.9,vK.y),rp=smoothstep(.1,.6,vK.w);vec2 ce=cloi(vO);float il=smoothstep(.0014,.0024,ce.x)*(1.-rp);
  float dirt=clamp(cav*.75+smoothstep(.0036,.0016,ce.x)*step(.0001,ce.x)*.25+smoothstep(.56,.70,n2)*.20,0.,1.);vec3 g=mix(gold(n1,n3),vec3(.300,.105,.028),dirt*.72);g=mix(g,g*1.12,edge*.5);
  vec3 q=pal(ce.y);float ch=smoothstep(.600,.660,fb(vO*26.+40.));q*=.62+.75*n3;q=mix(q,q*.35+vec3(.10,.085,.07),smoothstep(.0052,.0024,ce.x)*.5);q=mix(q,vec3(.29,.235,.18),ch*.65);q+=vec3(.55,.40,.14)*step(.80,vn(vO*300.))*step(ce.y,1.5)*.35;diffuseColor.rgb=mix(g,q,il);`,
 rough:`roughnessFactor=mix(.23+.18*n2+.22*dirt,mix(.13+.10*n3,.62,ch),il);`,metal:`metalnessFactor=1.-il;`});
export const grainMat=()=>patch(std({metalness:1,roughness:.24,envMapIntensity:1.1}),{pre:GOLD,color:`diffuseColor.rgb=gold(vn(vO*2.),vn(vO*9.));`});
// --- gold sheath: pressed feathers, a frieze, the head of a jackal
export const sheathMat=()=>patch(std({metalness:1,roughness:.33,envMapIntensity:1.0,side:THREE.DoubleSide}),{pre:GOLD,
 height:`return vn(p*34.)*.0016+vn(p*95.)*.00045+vn(p*230.)*.00016;`,
 color:`float n1=fb(vO*3.4+8.),n2=fb(vO*15.+5.),n3=fb(vO*64.),cav=smoothstep(.02,-.85,vK.y),edge=smoothstep(.10,.9,vK.y),kd=floor(vK.w*.5+.001),bb_=clamp(vK.w-kd*2.,0.,1.),aa=vK.z,ins=step(5.5,kd);
  float fe=step(kd,.5)*smoothstep(1.,.90,abs(aa))*smoothstep(.02,.10,bb_)*smoothstep(1.,.93,bb_),rib=smoothstep(.055,.10,abs(aa)),ph=(bb_*.140-abs(aa)*.030)/.0056,bar=(.5+.5*cos(ph*6.28318))*rib*fe;
  float dirt=clamp(cav*.85+smoothstep(.55,.70,n2)*.16,0.,1.);vec3 g=mix(gold(n1,n3),vec3(.330,.110,.030),dirt*.78);g*=1.-.20*bar;g=mix(g,g*1.12+.01,edge*.6);g=mix(g,vec3(.16,.06,.02),ins*.8);diffuseColor.rgb=g;`,
 rough:`roughnessFactor=.26+.16*n2+.20*dirt+.10*bar;`,nrm:SCR('-.00055*bar','1.')});
// --- iron meteorite: dark skin, bright where it was rubbed, fire in the hollows
export const MELT=`if(uK>.002&&fb(vO*3.4+7.)+.20*(vn(vO*11.)-.5)<mix(.13,.80,uK))discard;`;
export const rockMat=u=>patch(std({metalness:.6,roughness:.55,envMapIntensity:.95}),{uni:u,clip:MELT,
 height:`return vn(p*24.)*.0050+vn(p*58.)*.0030+vn(p*140.)*.0011-.0060*pit(p*26.,.30).x;`,
 color:`float n1=fb(vO*3.+2.),n2=fb(vO*10.+5.),n3=fb(vO*40.),cav=smoothstep(.10,-.75,vK.y),edge=smoothstep(.15,.85,vK.y);
  vec3 c=mix(vec3(.078,.064,.056),vec3(.200,.150,.115),smoothstep(.38,.62,n2*.6+n1*.4))*(.6+.8*n3);c=mix(c,vec3(.36,.175,.075),smoothstep(.56,.68,n1*.5+n3*.5)*.45);c=mix(c,vec3(.55,.51,.47),edge*edge*.62*smoothstep(.40,.60,n3+.12));c*=1.-.55*cav;
  float he=clamp(-.13+.66*cav+1.9*(n1-.47)+1.5*(n2-.48)+.34*smoothstep(.15,-.60,vO.y),0.,1.)*(.60+.78*n3)*uH;float cr=1.-smoothstep(.0,.026,abs(fb(vO*4.4+11.)-.47));he=max(he,cr*uH*(.52+.5*smoothstep(.2,-.5,vO.y)));c*=1.-.6*smoothstep(.2,.6,he);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=.62-.26*edge+.20*(n3-.48);`,metal:`metalnessFactor=.35+.60*edge;`,
 glow:`{float rk=fb(vO*3.4+7.)+.20*(vn(vO*11.)-.5)-mix(.13,.80,uK);float rim=uK>.002?smoothstep(.055,.008,rk):0.;totalEmissiveRadiance+=bb(max(he*.92,rim*1.1));}`});
// cut and etched slice of the same stone
export const sliceMat=()=>patch(std({metalness:1,roughness:.35,envMapIntensity:1.05}),{
 height:`return abs(p.z)>.0375?0.:vn(p*30.)*.006+vn(p*80.)*.002;`,
 color:`float fl=smoothstep(.0360,.0380,abs(vO.z)),n1=fb(vO*3.+2.),n3=fb(vO*40.);vec4 wd=wid(vO.xy+3.,.0330);vec3 c=mix(vec3(.105,.100,.104),vec3(.700,.695,.690),smoothstep(.10,1.,wd.x));c=mix(c,vec3(.93,.92,.90),wd.y*.80);float tr=smoothstep(1.,.78,length((vO.xy-vec2(.19,-.24))*vec2(1.,1.7))/.050+(fb(vO*17.)-.48)*2.6);c=mix(c,vec3(.050,.040,.034)*(.7+.7*n3),tr);
  c=mix(vec3(.105,.080,.064)*(.6+.9*n3),c,fl);diffuseColor.rgb=c;`,
 rough:`roughnessFactor=mix(.72,.24+.22*(1.-wd.x)+.3*tr,fl);`,metal:`metalnessFactor=mix(.4,1.-.7*tr,fl);`,nrm:`normal=normalize(normal+(vOx*wd.z+vOy*wd.w)*fl*.44);`,ao:'1.'});
// --- clay letter
export const tabMat=u=>patch(std({metalness:0,roughness:.9,envMapIntensity:.5}),{uni:u,
 height:`return vn(p*46.)*.0016+vn(p*110.)*.0011+vn(p*240.)*.0005-.0036*pit(p*24.,.20).x-.0018*pit(p*60.,.28).x;`,
 color:`float n1=fb(vO*2.3+4.),n2=fb(vO*7.+9.),n3=fb(vO*30.),n4=vn(vO*130.),cav=smoothstep(.05,-.75,vK.y),edge=smoothstep(.25,.95,vK.y);vec3 c=mix(vec3(.640,.430,.250),vec3(.430,.262,.140),smoothstep(.36,.64,n1*.6+n2*.4));c*=.76+.44*n3;
  c=mix(c,vec3(.270,.150,.080)*(.7+.6*n3),smoothstep(.54,.68,n2)*.55);c=mix(c,vec3(.700,.560,.390)*(.75+.5*n4),smoothstep(.57,.64,fb(vO*3.1+21.))*.6);c=mix(c,vec3(.600,.400,.235)*(.66+.7*n3),vK.w*.75);vec2 gr=pit(vO*48.+3.,.26);c=mix(c,vec3(.13,.075,.04),gr.x*.45);
  c*=1.-.62*cav;c*=1.-.40*vK.z;c=mix(c,c*1.28+.015,edge*.55);c*=mix(1.,mix(.34,.66,smoothstep(.066,.050,abs(vO.y-uLy))*smoothstep(.0,-.05,vO.x)),uLk*smoothstep(-.72,-.35,uLp));diffuseColor.rgb=c;`,
 rough:`roughnessFactor=.88+.10*n3;`,
 glow:`{float r=smoothstep(.054,.044,abs(vO.y-uLy)),q=smoothstep(uLp+.02,uLp-.02,vO.x)*step(-.62,vO.x);vec3 gc=vec3(1.,.47,.07);totalEmissiveRadiance+=gc*r*q*uLk*(4.2*smoothstep(.08,.60,vK.z)+.045)+uLc*uLk*1.6*exp(-pow((vO.x-uLp)/.034,2.))*r*step(vO.x,-.02)*(.12+smoothstep(.1,.6,vK.z));}`});
export const roomMat=col=>patch(new THREE.MeshStandardMaterial({color:col,roughness:.93,metalness:0,envMapIntensity:0}),{
 height:`return vn(p*38.)*.0008+vn(p*9.)*.0014;`,color:`float n1=fb(vO*.55);diffuseColor.rgb*=.90+.20*n1+.05*(vn(vO*60.)-.5);`});
// --- rock crystal: light goes in, bends, meets the gold foil below or the far side
export const CRY={c:[0,1.133,0],a:[.180,.150,.166],y:1.026};
export function crystal(uni){const g=new THREE.SphereGeometry(1,128,96);g.scale(...CRY.a);g.translate(...CRY.c);const f=a=>`vec3(${a.map(x=>x.toFixed(4)).join(',')})`;
 const m=new THREE.ShaderMaterial({uniforms:uni,vertexShader:'varying vec3 vP,vC,vW;void main(){vP=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vP,vC,vW;uniform vec3 uWall,uKey,uLc,uPo,uHotP;uniform float uWz,uInt,uFill,uHot,uTo;uniform mat4 modelMatrix,uTM;${NOISE}
 const vec3 C=${f(CRY.c)},A=${f(CRY.a)};const float FY=${CRY.y.toFixed(4)};
 vec3 nr(vec3 p){return normalize((p-C)/(A*A));}
 vec3 env(vec3 p,vec3 d){p=(modelMatrix*vec4(p,1.)).xyz;d=normalize(mat3(modelMatrix)*d);vec3 c;if(d.z<-.02){vec3 h=p+d*((uWz-p.z)/d.z);vec2 q=h.xy-uPo.xy;c=uWall*(uFill*1.6+uInt*(.15+.80*exp(-dot(q,q)/(uPo.z*uPo.z))));}else c=uWall*(uFill*.4+uInt*.07+.10*smoothstep(-.4,.8,d.y));
  if(uTo>.5){vec3 a=(uTM*vec4(p,1.)).xyz,b=mat3(uTM)*d;float tt=(.132-a.z)/min(b.z,-1e-4);if(b.z<-.001&&tt>0.){vec2 h=(a+b*tt).xy;float ro=(h.y-.1125)/.1175,rf=abs(fract(ro+.5)-.5),sg=smoothstep(.40,.34,rf)*smoothstep(.50,.62,.55*vn(vec3(h.x*46.,floor(ro+.5)*9.,1.))+.45*vn(vec3(h.x*60.,h.y*34.,5.)));vec3 k=vec3(.560,.365,.205)*(.80+.40*vn(vec3(h*5.,2.)));k=mix(k,vec3(.130,.070,.036),max(sg*.85,.5*smoothstep(.47,.495,rf)));c=mix(c,k*(uFill*.7+uInt*.36),smoothstep(.0,.03,min(.645-abs(h.x),.855-abs(h.y))));}}
  float k=dot(d,uKey);c+=uLc*(5.5*smoothstep(.952,.975,k)+.10*smoothstep(.80,1.,k));c+=uLc*1.5*smoothstep(.965,.985,dot(d,normalize(vec3(-uKey.z,.35,uKey.x))))+uLc*2.2*smoothstep(.90,.96,dot(d,normalize(vec3(.1,.95,-.2))));c+=vec3(4.,1.3,.25)*uHot*smoothstep(.80,.97,dot(d,normalize(uHotP-p)));return c;}
 vec3 foil(vec3 p,vec3 d){vec3 n=normalize(vec3(vn(p*34.)-.5,1.3,vn(p*34.+7.)-.5)+.6*vec3(vn(p*90.)-.5,0.,vn(p*90.+3.)-.5));vec3 r=env(p,reflect(d,n));return vec3(1.,.66,.24)*(r*.85+uLc*.30*uInt*max(0.,dot(normalize(mat3(modelMatrix)*n),uKey))+uWall*.05);}
 void main(){vec3 rd=normalize(vP-vC),n=nr(vP);n=normalize(n+(vec3(vn(vP*30.),vn(vP*30.+5.),vn(vP*30.+9.))-.5)*.030);float cs=max(0.,dot(-rd,n)),fr=.045+.955*pow(1.-cs,5.);vec3 rf=env(vP,reflect(rd,n)),d=refract(rd,n,1./1.545),p=vP,col=vec3(0.),th=vec3(1.);float ve=0.;
  for(int i=0;i<4;i++){vec3 o=(p-C)/A,q=d/A;float t=-2.*dot(o,q)/dot(q,q),tf=d.y<0.?(FY-p.y)/d.y:1e9;float l=min(t,tf);if(i<2)for(int j=0;j<3;j++){vec3 pn=j==0?vec3(.351,.802,.482):j==1?vec3(-.722,.301,.622):vec3(.554,-.352,.754);float dn=dot(d,pn),tp=((j==0?.018:j==1?-.050:.066)+.010*(vn(p*20.)-.5)-dot(p-C,pn))/(abs(dn)<.02?.02:dn);if(tp>0.&&tp<l){vec3 m=p+d*tp;ve+=smoothstep(.53,.70,fb(m*15.+float(j)*7.)+.30*(fb(m*52.)-.48))*smoothstep(.150,.045,length(m-C))*(i==0?1.:.4)*.30/max(.30,abs(dn));}}
   if(tf<t){col+=th*foil(p+d*tf,d);th*=0.;break;}p+=d*t;vec3 m=-nr(p),r=refract(d,m,1.545);float c2=max(0.,dot(-d,m)),fx=dot(r,r)<.01?1.:.045+.955*pow(1.-min(c2*1.25,1.),5.);col+=th*(1.-fx)*(fx>.99?vec3(0.):env(p,r));th*=fx;d=reflect(d,m);if(p.y<FY+.004){col+=th*foil(p,d);break;}}
  col=col*vec3(.965,.985,1.)*(1.-.25*min(1.,ve))+uLc*(uInt*.085+.02)*min(1.,ve);col=mix(col,rf,fr);gl_FragColor=vec4(col,1.);}`});return new THREE.Mesh(g,m);}
export async function loadGeo(name='dagger'){
 const M=await(await fetch(`../web-dyka/geo/${name}.json`)).json(),B=await(await fetch(`../web-dyka/geo/${name}.bin`)).arrayBuffer(),G={meta:M};
 for(const k in M){const m=M[k];if(m.f!==undefined){G[k]=new Float32Array(B,m.f,m.n*4);continue;}if(m.nv===undefined)continue;const ib=new THREE.InterleavedBuffer(new Float32Array(B,m.v,m.nv*10),10),g=new THREE.BufferGeometry();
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
export function chunk(){const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),k=.86+.24*Math.sin(v.x*2.6+1)*Math.cos(v.y*2.9)+.14*Math.sin(v.z*4.3+v.x*2.);p.setXYZ(i,v.x*k*1.15,v.y*k*.44,v.z*k);}g.computeVertexNormals();return aK(g);}
export const chunkMat=u=>patch(std({metalness:.45,roughness:.6}),{uni:u,height:`return vn(p*4.)*.05;`,e:'.03',color:`float n1=fb(vO*2.),n3=fb(vO*7.);diffuseColor.rgb=mix(vec3(.050,.040,.036),vec3(.19,.145,.115),smoothstep(.4,.62,n3));`,glow:`totalEmissiveRadiance+=bb(uC*smoothstep(.47,.62,n1*.6+n3*.4)*1.2);`});
