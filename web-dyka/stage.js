// ep06 iron dagger of Tutankhamun. Same camera, light and film as web/stage.js (every frame = average of N renders with moved light, lens and time); other object, other verbs.
import {THREE,loadGeo,bladeMat,BURN,haftMat,grainMat,sheathMat,rockMat,MELT,sliceMat,tabMat,roomMat,cutShadow,crystal,CRY,cyc,chunk,chunkMat,aK} from './objects.js';
import {timeline,clamp,E} from './events.js';
const Q=new URLSearchParams(location.search),EP=Q.get('ep')||'ep06',NS=+(Q.get('n')||16),SC=+(Q.get('s')||1),W=1080,H=1920,PW=Math.round(W*SC),PH=Math.round(H*SC);let NSv=NS;
const ep=await(await fetch(`../episodes/${EP}.json`)).json(),words=await(await fetch(`../out/${EP}.words.json`)).json(),TL=timeline(ep,words),G=await loadGeo('dagger');
const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.setSize(PW,PH,false);document.body.prepend(R.domElement);
R.getContext().getExtension('EXT_float_blend');R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=true;
const V3=THREE.Vector3,QT=THREE.Quaternion,sc=new THREE.Scene(),wallC=new THREE.Color(ep.room.wall),shC=new THREE.Color(ep.room.shadow),accC=new THREE.Color(ep.room.accent),FL=-2.75;sc.background=shC.clone();
const cam=new THREE.PerspectiveCamera(30,W/H,.05,260);
// --- reflections: the room itself plus the soft box; turned together with the light
const envS=new THREE.Scene();{const sky=new THREE.Mesh(new THREE.SphereGeometry(20,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:wallC},b:{value:shC}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b;void main(){float az=atan(d.x,d.z);float k=.5+.5*cos(az+.6);vec3 c=mix(b*.5,a*.95,smoothstep(-.35,.55,d.y)*(.25+.75*k));c=mix(c,a*.60,smoothstep(.1,-.8,d.y)*(.3+.7*k));c=mix(vec3(dot(c,vec3(.45,.45,.1)))*vec3(1.,.93,.88),c,.26);gl_FragColor=vec4(c,1.);}`}));envS.add(sky);
 const card=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envS.add(m);};
 const l=ep.room.light;card(0,5.5,8,5.5,4,l,9);card(-9,1.5,-3,1.2,7,l,3.2);card(8,3,-6,1.6,5,'#ffb0a0',2.4);card(5,.5,8,1.0,5,l,1.6);card(1.2,9,-2.6,4.2,2.6,l,3.4);card(-4.5,8,1.5,.8,5,l,3.0);}
const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(envS,.012).texture;
const mk=(g,m,c=true,r=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=c;o.receiveShadow=r;return o;},f1=v=>({value:v});
const room=mk(cyc(3.2),roomMat(ep.room.wall),false,true);room.material.side=THREE.DoubleSide;room.position.y=FL;sc.add(room);
// --- the dagger. K = dagger group: y = 0 where the blade leaves the haft, knob up, point at y = -2.12
const K=new THREE.Group(),all=new THREE.Group();sc.add(all);all.add(K);
const U={uH:f1(0),uR:f1(0),uB:f1(0),uS:f1(0),uP:f1(0),uL:f1(0),uU:f1(1)},blade=cutShadow(mk(G.blade,bladeMat(U)),{uB:U.uB},BURN),haft=mk(G.haft,haftMat());K.add(blade,haft);
{const n=G.meta.gran.n,g=new THREE.InstancedMesh(aK(new THREE.IcosahedronGeometry(1,1)),grainMat(),n+50),m=new THREE.Matrix4(),q=new QT(),s=new V3();g.castShadow=g.receiveShadow=true;g.frustumCulled=false;for(let i=0;i<n;i++)g.setMatrixAt(i,m.compose(new V3(G.gran[i*4],G.gran[i*4+1],G.gran[i*4+2]),q,s.setScalar(G.gran[i*4+3]*1.02)));
 for(let i=0;i<50;i++){const a=i/50*6.28318;g.setMatrixAt(n+i,m.compose(new V3(Math.sin(a)*.1425,1.030,Math.cos(a)*.1335),q,s.setScalar(.0088)));}K.add(g);}
const CU={uWall:f1(wallC),uKey:f1(new V3(0,0,1)),uLc:f1(new THREE.Color(ep.room.light)),uPo:f1(new V3(0,0,1)),uHotP:f1(new V3()),uWz:f1(-2),uInt:f1(1),uFill:f1(.2),uHot:f1(0),uTo:f1(0),uTM:f1(new THREE.Matrix4())},knob=crystal(CU);knob.castShadow=true;K.add(knob);
const Sh=new THREE.Group();Sh.add(mk(G.sheath,sheathMat()));K.add(Sh);
// --- the stone it was made from, with its fire
const RU={uK:f1(0),uH:f1(0)},rock=cutShadow(mk(G.rock,rockMat(RU)),{uK:RU.uK},MELT),Rg=new THREE.Group();Rg.add(rock);K.add(Rg);
const FU={uT:f1(0),uF:f1(0)},fire=new THREE.Mesh(new THREE.SphereGeometry(1,96,72),new THREE.ShaderMaterial({uniforms:FU,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`varying vec3 n,w,p;uniform float uT;void main(){p=position;vec3 q=position;float y=q.y;float u=max(0.,y);q.xz*=1.-.62*u*u;q.xz*=1.+.10*sin(y*7.-uT*11.+atan(q.x,q.z)*3.)*u;q.y=y>0.?y*2.35:y*.86;q*=vec3(.64,.80,.58);n=normalize(normalMatrix*vec3(position.x,position.y*.5,position.z));vec4 v=modelViewMatrix*vec4(q,1.);w=-v.xyz;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec3 n,w,p;uniform float uT,uF;float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float v(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){float f=abs(dot(normalize(n),normalize(w)));vec3 q=normalize(p)*vec3(7.,0.,7.)+vec3(0.,p.y*2.6-uT*7.,0.);float s=v(q)*.6+v(q*2.3+4.)*.4;float a=pow(f,3.0)*smoothstep(.28,.80,s+.10*(1.-p.y))*(1.-smoothstep(.20,.95,p.y))*mix(.25,1.,smoothstep(-.95,.15,p.y));gl_FragColor=vec4((vec3(3.2,.95,.16)*a+vec3(2.4,1.5,.7)*a*a*a)*uF,1.);}`}));fire.renderOrder=5;fire.frustumCulled=false;Rg.add(fire);
const slice=mk(G.slice,sliceMat()),TU={uLy:f1(G.meta.tablet.line.y),uLp:f1(-9),uLk:f1(0),uLc:f1(accC)},tab=mk(G.tablet,tabMat(TU));all.add(slice,tab);
// --- the skin of the stone, thrown off
const NC=130,CH={uC:f1(0)},chips=new THREE.InstancedMesh(chunk(),chunkMat(CH),NC),rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);},CR=[];chips.castShadow=chips.receiveShadow=true;chips.frustumCulled=false;all.add(chips);
// --- embers: small and bright, they stay behind the falling end
const NE=150,emb=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff}),NE);emb.frustumCulled=false;K.add(emb);const EM=[];for(let i=0;i<NE;i++){const a=rnd(i,1)*6.283,c=rnd(i,2)*2-1,s=Math.sqrt(1-c*c);EM.push({d:new V3(Math.cos(a)*s,c,Math.sin(a)*s),r:Math.max(1,Math.round(words.dur*(.8+1.1*rnd(i,3))))/words.dur,h:rnd(i,4),v:.7+1.5*rnd(i,5),o:.12+.55*rnd(i,6),z:.0035+.0085*Math.pow(rnd(i,7),2.5),w:rnd(i,8)*6.28});}
// --- X-ray: a thin fan of cold light across the blade
const fan=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:f1(0)},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k;void main(){float x=u.x/max(.02,u.y);float a=smoothstep(1.,.55,abs(x))*pow(u.y,1.6)*(.75+.25*cos(x*40.));gl_FragColor=vec4(vec3(.42,.70,1.10)*a*k*.42+vec3(1.4,2.1,2.9)*k*smoothstep(.975,1.,u.y)*smoothstep(1.,.45,abs(x)),1.);}'}));
{const n=24,p=[],uv=[],ix=[];for(let i=0;i<=n;i++){const v=i/n;p.push(-.36*v-.01,0,1.15*(1-v)+.012,.36*v+.01,0,1.15*(1-v)+.012);uv.push(-v,v,v,v);if(i<n){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}}fan.geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));fan.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fan.geometry.setIndex(ix);}fan.renderOrder=6;K.add(fan);
// --- the light
const key=new THREE.SpotLight(ep.room.light,0,0,.4,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0005;key.shadow.normalBias=.010;key.shadow.radius=4;key.shadow.camera.near=2;key.shadow.camera.far=120;sc.add(key,key.target);
const dome=new THREE.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(1024,1024);dome.shadow.bias=-.001;dome.shadow.normalBias=.016;dome.shadow.radius=3;dome.shadow.camera.near=1;dome.shadow.camera.far=140;sc.add(dome,dome.target);
const amb=new THREE.AmbientLight(wallC,.0);sc.add(amb);const hotL=new THREE.PointLight('#ff6a1e',0,7,1.5);all.add(hotL);
// --- pose of everything at time t
const q1=new QT(),m4=new THREE.Matrix4(),v1=new V3(),v2=new V3(),v3=new V3(),UP=new V3(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0),eu=new THREE.Euler(),D=Math.PI/180;let S=null,ALL=false;const cT=new THREE.Color();
const setP=(o,p)=>{o.position.set(p.x,p.y,p.z);o.quaternion.setFromEuler(eu.set(p.tx*D,p.ry*D,p.tz*D,'ZXY'));if(p.s!==undefined)o.scale.setScalar(Math.max(.001,p.s));};
const drift=(t,p)=>{const ph=6.28318*t/words.dur;return{...p,y:p.y+.012*Math.sin(ph*9),tz:p.tz+.55*Math.sin(ph*7+1),ry:p.ry+.9*Math.sin(ph*8+2)};};
function pose(t){S=TL.state(t);setP(K,drift(t,S.dag));K.updateMatrixWorld();room.position.z=S.wall.z;const st=S.stone;
 U.uH.value=S.heat.k;U.uR.value=S.heat.r;U.uB.value=S.burn.r;U.uS.value=S.scan.s;U.uP.value=S.pat.k;U.uL.value=S.scan.k;U.uU.value=S.rust.k;blade.visible=ALL||S.burn.r<.99;
 Sh.position.set(S.sheath.x,S.sheath.y,S.sheath.z);Sh.visible=ALL||S.sheath.on>.5;
 Rg.position.set(0,st.y,0);Rg.scale.setScalar(Math.max(.001,st.s));rock.rotation.y=st.ry*D;Rg.visible=ALL||(st.s>.01&&st.k<.995);RU.uK.value=st.k;RU.uH.value=st.h;FU.uT.value=t;FU.uF.value=st.f*(.92+.08*Math.sin(t*31));fire.visible=ALL||st.f>.01;
 setP(slice,S.slice);slice.visible=ALL||S.slice.on>.5;setP(tab,S.tab);tab.visible=ALL||S.tab.on>.5;CU.uTo.value=tab.visible?1:0;tab.updateMatrixWorld();CU.uTM.value.copy(tab.matrixWorld).invert();TU.uLk.value=S.line.k;TU.uLp.value=S.line.p;
 fan.visible=ALL||S.scan.k>.01;fan.position.y=.055-2.175*S.scan.s;fan.material.uniforms.k.value=S.scan.k*S.scan.f;
 // embers
 const ek=S.emb.k,em=S.emb.m;emb.visible=ALL||ek>.01;if(emb.visible){for(let i=0;i<NE;i++){const e=EM[i],f=(t*e.r+e.h)%1;if(rnd(i,9)>ek){emb.setMatrixAt(i,ZERO);continue;}const lt=f/e.r;
   if(em<.5){const s0=.72+.28*rnd(i,11);v1.set(e.d.x*.12*(1.05-s0*.75),.055-2.175*s0,e.d.z*.03).addScaledVector(v2.set(e.d.x*.32,e.v*.85,e.d.z*.45+.12),lt);}
   else{v1.set(e.d.x*.50,st.y+e.d.y*.58,e.d.z*.46).multiplyScalar(1).addScaledVector(v2.set(e.d.x*e.o,e.v*1.05,e.d.z*e.o),lt);}
   v1.x+=.035*Math.sin(t*0+f*9+e.w)*f;v1.z+=.035*Math.cos(f*8+e.w)*f;const b=Math.pow(1-f,1.4);m4.compose(v1,q1.identity(),v2.setScalar(e.z*(em<.5?.72:1)*Math.min(1,f*14)*(.35+.65*b)));emb.setMatrixAt(i,m4);emb.setColorAt(i,cT.setRGB(8.5*b+.5,3.1*b*b+.08,.75*b*b*b));}emb.instanceMatrix.needsUpdate=true;if(emb.instanceColor)emb.instanceColor.needsUpdate=true;}
 // skin of the stone
 const tau=S.tau;chips.visible=ALL||(tau>0&&tau<1.6);CH.uC.value=Math.max(0,1-tau*1.5);if(chips.visible)for(let i=0;i<NC;i++){const c=CR[i];if(!c)continue;const T=tau;v1.copy(c.o).addScaledVector(c.v,(1-Math.exp(-T*1.35))/1.35);v1.y-=3.6*T*T;if(v1.y<FL+c.s*.4){chips.setMatrixAt(i,ZERO);continue;}m4.compose(v1,q1.setFromAxisAngle(c.ax,c.w*T),v2.setScalar(c.s*Math.min(1,T*30)));chips.setMatrixAt(i,m4);}chips.instanceMatrix.needsUpdate=true;
 // glow of the hot end on wall and gold
 const w=Math.min(1,st.l);v1.set(0,-1.75+(1.75+st.y)*Math.min(1,st.s),.25).applyMatrix4(K.matrixWorld);hotL.position.copy(v1);hotL.intensity=(st.l*2.6+S.heat.k*.30*(1-w))*(.93+.07*Math.sin(t*23));CU.uHotP.value.copy(v1);CU.uHot.value=st.l+S.heat.k*.10;}
{const b=TL.burst;if(b){pose(b.t);Rg.updateMatrixWorld();const p=G.rock.attributes.position,M=rock.matrixWorld;for(let i=0;i<NC;i++){const o=new V3().fromBufferAttribute(p,Math.floor(rnd(i,21)*p.count)),d=o.clone().normalize();o.applyMatrix4(M);d.transformDirection(M);d.x+=(rnd(i,22)-.5)*.7;d.y+=(rnd(i,23)-.25)*.8;d.z+=(rnd(i,24)-.5)*.7;const s=.010+.062*Math.pow(rnd(i,25),2.8);CR.push({o,v:d.multiplyScalar((1.5+3.6*rnd(i,26))*(1-.35*Math.min(1,s*9))),s,ax:new V3(rnd(i,27)-.5,rnd(i,28)-.5,rnd(i,29)-.5).normalize(),w:4+15*rnd(i,30)});}}}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const FP=960/Math.tan(15*Math.PI/180);
function view(i,n){const c=S.cam,L=S.light;const az=c.az*D,el=c.el*D;const tgt=v1.set(c.x,c.y,c.z);cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.d).add(tgt);cam.up.set(Math.sin(c.ro*D),Math.cos(c.ro*D),0);cam.lookAt(tgt);cam.updateMatrixWorld();
 const r=Math.sqrt((i+.5)/n)*c.ap,a=i*2.39996,lx=r*Math.cos(a),ly=r*Math.sin(a),f=c.d+(c.f||0);
 const right=v2.setFromMatrixColumn(cam.matrixWorld,0);cam.position.addScaledVector(right,lx);const up=v2.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(up,ly);
 const jx=hal(i+1,2)-.5,jy=hal(i+1,3)-.5;cam.setViewOffset(PW,PH,(-lx/f*FP)*SC+jx,(ly/f*FP-(c.sy??120))*SC+jy,PW,PH);cam.updateMatrixWorld();
 const ka=L.az*D,ke=L.el*D,ld=L.d;const kd=new V3(Math.sin(ka)*Math.cos(ke),Math.sin(ke),Math.cos(ka)*Math.cos(ke)),kr=new V3().crossVectors(UP,kd).normalize(),ku=new V3().crossVectors(kd,kr);
 const r2=Math.sqrt(hal(i+1,5))*L.rad,a2=hal(i+1,7)*6.2832;key.target.position.set(L.x,L.y,L.z);key.position.copy(key.target.position).addScaledVector(kd,ld).addScaledVector(kr,r2*Math.cos(a2)).addScaledVector(ku,r2*Math.sin(a2));key.angle=L.cone*D;key.penumbra=1;key.intensity=L.int*Math.PI;key.target.updateMatrixWorld();
 {const s=(L.z-S.wall.z)/Math.max(.15,kd.z);CU.uPo.value.set(L.x-kd.x*s,L.y-kd.y*s,ld*Math.tan(L.cone*D)*.62);CU.uKey.value.copy(kd);CU.uWz.value=S.wall.z;CU.uInt.value=L.int;CU.uFill.value=L.fill;}
 const u=hal(i+1,2),w=hal(i+1,3)*6.2832+.7,st=Math.sqrt(u)*.96,dy=Math.sqrt(1-st*st);dome.target.position.set(c.x,c.y,c.z);dome.position.set(st*Math.cos(w),dy,st*Math.sin(w)).multiplyScalar(60).add(dome.target.position);
 dome.color.copy(wallC).lerp(new THREE.Color(1,.84,.70),.34+.45*dy);dome.intensity=L.fill*Math.PI;const e=3.0,sh=dome.shadow.camera;if(sh.right!==e){sh.left=sh.bottom=-e;sh.right=sh.top=e;sh.updateProjectionMatrix();}
 sc.environmentRotation.set(0,ka+(L.er||0)*D,0);sc.environmentIntensity=L.env;amb.intensity=L.amb;}
// --- film side: average, bloom, tone, grain
const HF=THREE.HalfFloatType,FT=THREE.FloatType,rtO=(w,h,t=HF,o={})=>new THREE.WebGLRenderTarget(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)),{type:t,depthBuffer:false,...o});
const rt=rtO(PW,PH,HF,{depthBuffer:true}),acc=rtO(PW,PH,FT),dn=[2,4,8,16,32].map(k=>rtO(PW/k,PH/k)),upT=[2,4,8,16].map(k=>rtO(PW/k,PH/k));
const qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.Camera();qm.frustumCulled=false;qs.add(qm);
const sm=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,...o}),T=()=>({value:null});
const add=sm('uniform sampler2D t;uniform float k;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(14.));gl_FragColor=vec4(c*k,1.);}',{t:T(),k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const down=sm(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+p*vec2(-1,-1)).rgb+texture2D(t,u+p*vec2(1,-1)).rgb+texture2D(t,u+p*vec2(-1,1)).rgb+texture2D(t,u+p*vec2(1,1)).rgb;c/=8.;c=max(c-th,0.);gl_FragColor=vec4(c,1.);}`,{t:T(),p:{value:new THREE.Vector2()},th:{value:0}});
const upM=sm(`uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(t,u+p*vec2(cos(a),sin(a))*1.4).rgb;}gl_FragColor=vec4(texture2D(b,u).rgb+c/8.*k,1.);}`,{t:T(),b:T(),p:{value:new THREE.Vector2()},k:{value:.9}});
const fin=sm(`uniform sampler2D t,bl;uniform float e,sd,uS;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(bl,u).rgb*.085;c*=e;
 float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,uS),0.);vec3 q=c*.82;float mx=max(q.r,max(q.g,max(q.b,1e-4)));vec3 a=mix(aces(q),q/mx*aces(vec3(mx)),.28);c=pow(a,vec3(1./2.2));
 float d=length((u-vec2(.5,.46))*vec2(.85,1.));c*=1.-.25*smoothstep(.30,.80,d);
 vec2 px=floor(u*vec2(${W}.,${H}.)/1.5);float n=(h(px+sd*vec2(37.,17.))+h(px+sd*vec2(11.,71.)+9.)-1.);c+=n*.015*(1.-.5*l);c+=(h(u*vec2(${W}.,${H}.)+sd)-.5)/200.;gl_FragColor=vec4(c,1.);}`,{t:{value:acc.texture},bl:{value:upT[0].texture},e:{value:1},sd:{value:0},uS:{value:ep.sat??.86}});
const pass=(m,to)=>{qm.material=m;R.setRenderTarget(to);R.render(qs,qc);},px=new Uint8Array(4),SHUT=.5/30;
function frame(t){const NS=NSv;R.autoClear=true;R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
 for(let i=0;i<NS;i++){pose(t+((i*0.61803398875)%1-.5)*SHUT*(NS>1?1:0));view(i,NS);R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);R.autoClear=false;add.uniforms.t.value=rt.texture;add.uniforms.k.value=1/NS;pass(add,acc);}
 R.autoClear=true;let src=acc;dn.forEach((d,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,d);src=d;});
 src=dn[4];for(let i=3;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,upT[i]);src=upT[i];}
 fin.uniforms.sd.value=Math.round(t*30)%97;fin.uniforms.e.value=S.light.exp;pass(fin,null);R.getContext().readPixels(0,0,1,1,6408,5121,px);return S;}
// --- one text at a time
document.documentElement.style.setProperty('--s',SC);const box=document.getElementById('t');box.style.color=ep.room.text;document.documentElement.style.setProperty('--hi',ep.room.accent);
const TX=TL.texts.map((x,i)=>{const d=document.createElement('div');d.className='x';d.innerHTML=x.html;box.appendChild(d);const m=x.moreT;d.querySelectorAll('b').forEach(b=>{if(m)b.style.opacity=0;});return{d,m,bs:[...d.querySelectorAll('b')],nu:d.querySelector('u'),t0:x.t,t1:x.t1!==undefined?x.t1:TL.texts[i+1]?TL.texts[i+1].t:words.dur,x};});
await document.fonts.load('700 96px B');await document.fonts.ready;
window.LAYOUT=TX.filter(a=>a.x.html).map(a=>{const r=document.createRange();r.selectNodeContents(a.d);const b=r.getBoundingClientRect();return{text:a.d.innerText.replace(/\s+/g,' ').trim(),t0:+a.t0.toFixed(3),t1:+a.t1.toFixed(3),x:Math.round(b.left/SC),y:Math.round(b.top/SC),w:Math.round(b.width/SC),h:Math.round(b.height/SC),size:96};});
function text(t){TX.forEach((a,i)=>{const first=i===0,last=i===TX.length-1&&a.x.t1===undefined;const f=first?1:clamp((t-a.t0)/.12),o=last?0:clamp((t-a.t1+.06)/.08);a.d.style.opacity=t<a.t0&&!first?0:f*(1-o);if(a.m)a.bs.forEach(b=>b.style.opacity=clamp((t-a.m)/.12));if(a.nu&&a.x.count){const[p,q]=a.x.count,k=p+(q-p)*E.out(clamp((t-a.t0)/(a.x.toT-a.t0))),st=a.x.step||1;a.nu.textContent=(Math.round(k/st)*st).toLocaleString('en-US');}a.d.style.transform=`translateY(${(1-E.out(f))*14*SC}px)`;});}
window.DUR=words.dur;window.EV=TL.ev;
window.seek=async t=>{const a=performance.now();frame(t);text(t);await new Promise(r=>requestAnimationFrame(()=>r()));return performance.now()-a;};
{ALL=true;NSv=1;await window.seek(0);await window.seek(words.dur*.5);ALL=false;NSv=NS;} // compile everything before the first frame
await window.seek(0);window.READY=true;
