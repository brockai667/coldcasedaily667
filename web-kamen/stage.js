// ep07 Viking sunstone. Same camera, light and film as web/stage.js (every frame = average of N renders with moved light, lens and time); other object, other verbs.
import {THREE,loadGeo,roomMat,cyc,aK,WU,CU,crystalMat,backMat,runeTex,shipTex,woodMat,sandMat,gunMat,brassMat,cardMat,FOOT,overMat,dashMat,veilMat,specks,speckMat,puffMat} from './objects.js';
import {timeline,clamp,E} from './events.js';
const Q=new URLSearchParams(location.search),EP=Q.get('ep')||'ep07',NS=+(Q.get('n')||16),SC=+(Q.get('s')||1),W=1080,H=1920,PW=Math.round(W*SC),PH=Math.round(H*SC);
const ep=await(await fetch(`../episodes/${EP}.json`)).json(),words=await(await fetch(`../out/${EP}.words.json`)).json(),TL=timeline(ep,words),G=await loadGeo('kamen'),ME=G.meta;
const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.setSize(PW,PH,false);document.body.prepend(R.domElement);
R.getContext().getExtension('EXT_float_blend');R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=true;
const V3=THREE.Vector3,QT=THREE.Quaternion,sc=new THREE.Scene(),wallC=new THREE.Color(ep.room.wall),shC=new THREE.Color(ep.room.shadow),accC=new THREE.Color(ep.room.accent),FL=-1.006;sc.background=shC.clone();
const cam=new THREE.PerspectiveCamera(30,W/H,.05,260);
// --- reflections: the room itself plus the soft box; turned together with the light
const envS=new THREE.Scene();{const sky=new THREE.Mesh(new THREE.SphereGeometry(20,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:wallC},b:{value:shC}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b;void main(){float az=atan(d.x,d.z);float k=.5+.5*cos(az+.6);vec3 c=mix(b*.4,a*.95,smoothstep(-.35,.55,d.y)*(.25+.75*k));c=mix(c,a*.55,smoothstep(.1,-.8,d.y)*(.3+.7*k));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.55);gl_FragColor=vec4(c,1.);}`}));envS.add(sky);
 const card=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envS.add(m);};
 const l=ep.room.light;card(0,5.5,8,5.5,4,l,9);card(-9,1.5,-3,1.2,7,l,3.2);card(8,3,-6,1.6,5,'#c9f0de',2.8);card(5,.5,8,1.0,5,l,1.6);}
const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(envS,.015).texture;
const cubeT=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});new THREE.CubeCamera(.1,60,cubeT).update(R,envS);CU.uEnv.value=cubeT.texture;
const mk=(g,m,c=true,r=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=c;o.receiveShadow=r;return o;},shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
const room=mk(cyc(3.2),roomMat(ep.room.wall),false,true);room.material.side=THREE.DoubleSide;room.material.depthWrite=false;room.renderOrder=-10;room.position.y=FL;sc.add(room);sc.fog=new THREE.FogExp2(new THREE.Color(.030,.095,.080),0);
// --- the board with runes; the sea floor with the gun and the dividers
const setA=new THREE.Group(),setC=new THREE.Group();sc.add(setA,setC);WU.uShT.value=shipTex();
const board=mk(G.board,woodMat(runeTex()));board.position.y=FL;setA.add(board);
const sand=mk(G.sand,sandMat(),false,true),gun=mk(G.cannon,gunMat()),div=mk(G.divid,brassMat());sand.position.y=FL;setC.add(sand,gun,div);
const P0=G.sand.attributes.position,sandY=(x,z)=>{let b=9,y=0;for(let i=0;i<P0.count;i++){const dx=P0.getX(i)-x,dz=P0.getZ(i)-z,d=dx*dx+dz*dz;if(d<b){b=d;y=P0.getY(i);}}return FL+y;};
{const p=ep.props;gun.scale.setScalar(p.gun.s);gun.position.set(p.gun.x,sandY(p.gun.x,p.gun.z)+p.gun.y,p.gun.z);gun.rotation.set(p.gun.tx*Math.PI/180,p.gun.ry*Math.PI/180,p.gun.tz*Math.PI/180,'YXZ');div.scale.setScalar(p.div.s);div.position.set(p.div.x,sandY(p.div.x,p.div.z)+p.div.y,p.div.z);div.rotation.set(p.div.tx*Math.PI/180,p.div.ry*Math.PI/180,p.div.tz*Math.PI/180,'YXZ');}
const SY=sandY(0,0),MI4=new THREE.Matrix4().set(...ME.Mi[0],0,...ME.Mi[1],0,...ME.Mi[2],0,0,0,0,1),FM=new THREE.Matrix4();
// --- the crystal: the drawn stone, and a plain rhomb that only throws the (thin) shadow
const CG=new THREE.Group();sc.add(CG);const cry=mk(G.crystal,crystalMat(ME),false,false);CG.add(cry);const Mm=ME.M,cor=(a,b,c)=>new V3(Mm[0][0]*a+Mm[0][1]*b+Mm[0][2]*c,Mm[1][0]*a+Mm[1][1]*b+Mm[1][2]*c,Mm[2][0]*a+Mm[2][1]*b+Mm[2][2]*c);
const pg=new THREE.BufferGeometry();{const p=[];for(let i=0;i<8;i++)p.push(...cor(i&1?1:-1,i&2?1:-1,i&4?1:-1).toArray());pg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));pg.setIndex([0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3]);pg.computeVertexNormals();}
const prox=mk(pg,shadowOnly,true,false);CG.add(prox);
// --- the card with one hole
const cardG=new THREE.Group();sc.add(cardG);{const p=ep.props.card,s=new THREE.Shape(),rr=i=>{const x=Math.sin(i*127.1+3.3)*43758.5453;return x-Math.floor(x)-.5;},P=[],w=p.w,h=p.t,b=p.b;let k=1;const go=(ax,ay,bx,by,n)=>{for(let i=0;i<=n;i++){const f=i/n,e=.010*rr(k++),L=Math.hypot(bx-ax,by-ay);P.push([ax+(bx-ax)*f+(by-ay)/L*e,ay+(by-ay)*f-(bx-ax)/L*e]);}};
 // three planks, sawn by hand: the ends are not quite level
 go(-w,b+.015,-.274,b+.010,7);go(-.266,b-.012,.266,b-.016,7);go(.274,b+.004,w,b+.012,7);go(w,b+.03,w,h-.03,32);go(w,h-.012,.274,h-.006,7);go(.266,h+.016,-.266,h+.010,7);go(-.274,h-.010,-w,h-.004,7);go(-w,h-.03,-w,b+.03,32);P.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
 const q=new THREE.Path();q.absarc(0,0,p.hr,0,Math.PI*2,true);s.holes.push(q);const g=new THREE.ExtrudeGeometry(s,{depth:.045,bevelEnabled:true,bevelThickness:.010,bevelSize:.007,bevelSegments:3,curveSegments:60});g.translate(0,0,-.055);cardG.add(mk(aK(g),cardMat(),false,false));}
const spotM=new THREE.Mesh(new THREE.CircleGeometry(ep.props.card.hr*1.02,48),new THREE.MeshBasicMaterial({color:0xffffff}));spotM.position.z=-.03;cardG.add(spotM);
// --- the empty place: the twelve edges of the stone, dashed
const DU={dr:{value:0},al:{value:1},co:{value:accC}},out=new THREE.Group();sc.add(out);let LT=0;{const ed=[[[-1,-1,-1],[1,-1,-1]],[[1,-1,-1],[1,1,-1]],[[1,1,-1],[-1,1,-1]],[[-1,1,-1],[-1,-1,-1]],[[-1,-1,-1],[-1,-1,1]],[[1,-1,-1],[1,-1,1]],[[1,1,-1],[1,1,1]],[[-1,1,-1],[-1,1,1]],[[-1,-1,1],[1,-1,1]],[[1,-1,1],[1,1,1]],[[1,1,1],[-1,1,1]],[[-1,1,1],[-1,-1,1]]];
 const st=[0,.6,1.2,1.8,2.2,2.3,2.4,2.5,3.2,3.6,4.0,4.4];ed.forEach(([a,b],i)=>{const A=cor(...a),B_=cor(...b),L=A.distanceTo(B_);const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A,B_),1,.0115,8,false),dashMat(DU,st[i],L));m.frustumCulled=false;m.renderOrder=6;const k=[0,1,2].find(q=>a[q]!==b[q]);m.userData.f=[0,1,2].filter(q=>q!==k).map(q=>[q,a[q]]);out.add(m);LT=Math.max(LT,st[i]+L);});}
// --- sheets over the whole picture: sky, light drawing, veil; specks and the puff of sand
const PI_={value:new THREE.Matrix4()},full=new THREE.PlaneGeometry(2,2),sheet=(m,o)=>{const q=new THREE.Mesh(full,m);q.frustumCulled=false;q.renderOrder=o;sc.add(q);return q;};
const back=sheet(backMat(PI_),1),OU={uPx:{value:SC},uA:{value:new THREE.Vector2()},uB:{value:new THREE.Vector2()},uO:{value:new THREE.Vector2()},uE:{value:new THREE.Vector2()},uWd:{value:new THREE.Vector4()},uRg:{value:new THREE.Vector2()},uCo:{value:accC.clone()}},over=sheet(overMat(OU),8);
const VU={uV:{value:0},uVc:{value:new THREE.Color()}},veil=sheet(veilMat(VU),9);
const SU={uPxs:{value:SC},uBub:{value:0},uC:{value:new V3()}},spk=new THREE.Points(specks(420),speckMat(SU));spk.frustumCulled=false;spk.renderOrder=5;sc.add(spk);
const PU={uP:{value:-1},uPxs:{value:SC},uC:{value:new V3()}},puff=new THREE.Points(specks(70),puffMat(PU));puff.frustumCulled=false;puff.renderOrder=4;sc.add(puff);
// --- the light
const key=new THREE.SpotLight(ep.room.light,0,0,.4,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.010;key.shadow.radius=5;key.shadow.camera.near=2;key.shadow.camera.far=120;sc.add(key,key.target);
const dome=new THREE.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(1024,1024);dome.shadow.bias=-.001;dome.shadow.normalBias=.024;dome.shadow.radius=3;dome.shadow.camera.near=1;dome.shadow.camera.far=140;sc.add(dome,dome.target);
const amb=new THREE.AmbientLight(wallC,.0);sc.add(amb);
// --- pose of everything at time t
const v1=new V3(),v2=new V3(),v3=new V3(),UP=new V3(0,1,0),eu=new THREE.Euler(),D=Math.PI/180,keyC=new THREE.Color(ep.room.light),grC=new THREE.Color(.50,1.,.82);let S=null;
const POL=ep.pol,puffT=TL.ev.find(e=>e.do==='puff')?.t??99;
function pose(t){S=TL.state(t);const c=S.cr,A=S.set.v<.5,air=S.sky.k*(1-S.set.v);
 setA.visible=A&&S.sky.k<.999;setC.visible=!A;room.visible=S.sky.k<.999&&A;back.visible=S.sky.k>.001;
 CG.visible=c.on>.5;CG.position.set(c.x,c.y+air*.030*Math.sin(t*1.9),c.z);CG.quaternion.setFromEuler(eu.set((c.tx+air*1.2*Math.sin(t*1.3))*D,c.ry*D,(c.tz+air*1.0*Math.sin(t*1.6+1.))*D,'ZXY'));CG.scale.setScalar(c.s);CG.updateMatrixWorld();CU.uMW.value.copy(cry.matrixWorld);CU.uMilk.value=c.milk;FOOT.uFk.value=A||c.on<.5?0:clamp(1-(c.y-ep.props.rest)/.45);if(FOOT.uFk.value>0)FOOT.uFt.value.copy(cry.matrixWorld).invert().premultiply(MI4).multiply(FM.makeTranslation(0,FL,0));
 // the world outside
 WU.uT.value=t;WU.uK.value=S.sky.k;WU.uLv.value=S.sky.lv;WU.uSunK.value=S.sun.k;WU.uSea.value=S.sky.sea;WU.uSd.value.set(Math.sin(S.sun.az*D)*Math.cos(S.sun.el*D),Math.sin(S.sun.el*D),-Math.cos(S.sun.az*D)*Math.cos(S.sun.el*D));
 WU.uShip.value.set(S.ship.x,S.ship.y+.05*Math.sin(t*1.5),S.ship.z,S.ship.w);WU.uShipK.value=S.ship.k;sc.fog.density=S.fog.d;
 // card, hole, the two brightnesses: the sky is partly polarised, so the two pictures share its light by the angle between stone and sky
 const K=S.card,on=K.on>.5;cardG.visible=on;cardG.position.set(K.x,K.y,K.z);const hr=ep.props.card.hr;CU.uCd.value.set(K.x,K.y,K.z,on?ep.props.card.w:0);CU.uCt.value.set(ep.props.card.t,ep.props.card.b);CU.uHr.value=hr;const psi=(45+(c.ry-POL.match))*D,m=POL.p*Math.cos(2*psi);CU.uI.value.set(1-m,1+m);CU.uSp.value.setRGB(1.,.975,.88).multiplyScalar(K.sp);spotM.material.color.setRGB(1.,.975,.88).multiplyScalar(K.sp);
 CU.uPo.value=S.sky.k<.999||!A?1:0;CU.uPl.value=A?FL+.156:SY+.01;
 // the empty place, light drawing, veil, water
 const o=S.out;out.visible=o.k>.01&&o.d>.001;if(out.visible){const h=ep.start.cr;out.position.set(h.x,h.y,h.z);out.quaternion.setFromEuler(eu.set(0,o.ry*D,0,'ZXY'));out.scale.setScalar(h.s);DU.dr.value=o.d*LT;DU.al.value=o.k;out.updateMatrixWorld();
  const C=S.cam,ca=C.az*D,ce=C.el*D,eye=new V3(Math.sin(ca)*Math.cos(ce),Math.sin(ce),Math.cos(ca)*Math.cos(ce)).multiplyScalar(C.d).add(new V3(C.x,C.y,C.z));out.worldToLocal(eye);
  out.children.forEach(m=>{const see=Math.max(...m.userData.f.map(([q,g])=>eye.x*ME.FN[q][0]*g+eye.y*ME.FN[q][1]*g+eye.z*ME.FN[q][2]*g-ME.HT[q]));m.material.uniforms.hd.value=.26+.74*clamp(see/.25);});}
 OU.uWd.value.set(S.wedge.d,S.wedge.deg*D,S.wedge.k,60);OU.uRg.value.set(S.ring.k,0);over.visible=S.wedge.k*S.wedge.d>.001||S.ring.k>.001;
 VU.uV.value=S.veil.k;veil.visible=S.veil.k>.002;VU.uVc.value.setRGB(S.veil.r,S.veil.g,S.veil.b);spk.visible=!A||S.sky.lv>-1;SU.uBub.value=S.bub.k;puff.visible=t>puffT&&t<puffT+5;PU.uP.value=t-puffT;PU.uC.value.set(c.x,SY+.02,c.z);
 room.position.z=S.wall.z;}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const FP=960/Math.tan(15*Math.PI/180);
function view(i,n){const c=S.cam,L=S.light;const az=c.az*D,el=c.el*D;const tgt=v1.set(c.x,c.y,c.z);cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.d).add(tgt);cam.up.set(0,1,0);cam.lookAt(tgt);cam.updateMatrixWorld();
 const r=Math.sqrt((i+.5)/n)*c.ap,a=i*2.39996,lx=r*Math.cos(a),ly=r*Math.sin(a),f=c.d+(c.f||0);
 {const q=S.fog.d*cam.position.distanceTo(CG.position);CU.uFg.value=S.set.v>.5?1-Math.exp(-q*q):0;}
 const right=v2.setFromMatrixColumn(cam.matrixWorld,0);cam.position.addScaledVector(right,lx);const up=v2.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(up,ly);
 const jx=hal(i+1,2)-.5,jy=hal(i+1,3)-.5;cam.setViewOffset(PW,PH,(-lx/f*FP)*SC+jx,(ly/f*FP-(c.sy??120))*SC+jy,PW,PH);cam.updateMatrixWorld();
 const ka=L.az*D,ke=L.el*D,ld=L.d;const kd=new V3(Math.sin(ka)*Math.cos(ke),Math.sin(ke),Math.cos(ka)*Math.cos(ke)),kr=new V3().crossVectors(UP,kd).normalize(),ku=new V3().crossVectors(kd,kr);
 const r2=Math.sqrt(hal(i+1,5))*L.rad,a2=hal(i+1,7)*6.2832;key.target.position.set(L.x,L.y,L.z);key.position.copy(key.target.position).addScaledVector(kd,ld).addScaledVector(kr,r2*Math.cos(a2)).addScaledVector(ku,r2*Math.sin(a2));key.angle=L.cone*D;key.penumbra=1;key.intensity=L.int*Math.PI;key.target.updateMatrixWorld();
 const u=hal(i+1,2),w=hal(i+1,3)*6.2832+.7,st=Math.sqrt(u)*.96,dy=Math.sqrt(1-st*st);dome.target.position.set(c.x,0,c.z);dome.position.set(st*Math.cos(w),dy,st*Math.sin(w)).multiplyScalar(60).add(dome.target.position);
 dome.color.copy(wallC).lerp(new THREE.Color(1,.84,.70),.30+.45*dy);dome.intensity=L.fill*Math.PI;const e=4.2,sh=dome.shadow.camera;if(sh.right!==e){sh.left=sh.bottom=-e;sh.right=sh.top=e;sh.updateProjectionMatrix();}
 sc.environmentRotation.set(0,ka,0);sc.environmentIntensity=L.env;amb.intensity=L.amb;
 key.color.copy(keyC).lerp(grC,L.gr);CU.uKa.value=ka;CU.uKd.value.copy(kd);CU.uKc.value.copy(key.color).multiplyScalar(L.int*.42);CU.uAvg.value.copy(S.set.v>.5?WU.uDp2.value:wallC).multiplyScalar(S.set.v>.5?.55:.34);PI_.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
 // the places on the picture that the light drawing needs (full-size pixels, origin bottom left)
 const px2=(v,o)=>{v.project(cam);o.set((v.x*.5+.5)*W,(v.y*.5+.5)*H);};if(over.visible){const c2=S.cr,K=S.card,s=c2.s*.1184,a2=c2.ry*D;px2(v3.copy(CG.position),OU.uA.value);px2(v3.copy(cam.position).addScaledVector(WU.uSd.value,150),OU.uB.value);px2(v3.set(K.x,K.y,K.z+.04),OU.uO.value);px2(v3.set(K.x-s*Math.sin(a2),K.y+s*Math.cos(a2),K.z+.04),OU.uE.value);OU.uRg.value.y=ep.props.card.hr*1.32*FP/c.d;}}
// --- the board (or the sand) as the stone sees it: from straight above, without the stone. Only every second sub-picture, the light is averaged anyway
const TS=2.2,topCam=new THREE.OrthographicCamera(-TS/2,TS/2,TS/2,-TS/2,.1,9);topCam.up.set(0,0,-1);let topRT=null;
function topView(i){const hide=[cry,back,over,veil,spk,puff,out,cardG],was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);const cx=S.cr.x,cz=S.cr.z,j=TS/topRT.width;topCam.position.set(cx+(hal(i+1,2)-.5)*j,FL+4.2,cz+(hal(i+1,3)-.5)*j);topCam.lookAt(topCam.position.x,FL,topCam.position.z);topCam.updateMatrixWorld();CU.uTc.value.set(cx,cz,TS);const f=sc.fog.density;sc.fog.density=0;R.setRenderTarget(topRT);R.autoClear=true;R.render(sc,topCam);sc.fog.density=f;hide.forEach((o,k)=>o.visible=was[k]);}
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
topRT=rtO(Math.max(560,1000*SC),Math.max(560,1000*SC),HF,{depthBuffer:true});CU.uTop.value=topRT.texture;WU.uRes.value.set(PW,PH);
const pass=(m,to)=>{qm.material=m;R.setRenderTarget(to);R.render(qs,qc);},px=new Uint8Array(4),SHUT=.5/30;
function frame(t){R.autoClear=true;R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
 for(let i=0;i<NS;i++){pose(t+((i*0.61803398875)%1-.5)*SHUT*(NS>1?1:0));view(i,NS);R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;prox.visible=CG.visible&&S.sky.k*(1-S.set.v)<.9&&i%3<(S.cr.milk>.3?2:1);if(CU.uPo.value>.5&&CG.visible&&i%2===0)topView(i);R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);R.autoClear=false;add.uniforms.t.value=rt.texture;add.uniforms.k.value=1/NS;pass(add,acc);}
 R.autoClear=true;let src=acc;dn.forEach((d,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,d);src=d;});
 src=dn[4];for(let i=3;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,upT[i]);src=upT[i];}
 fin.uniforms.sd.value=Math.round(t*30)%97;fin.uniforms.e.value=S.light.exp;pass(fin,null);R.getContext().readPixels(0,0,1,1,6408,5121,px);return S;}
// --- one text at a time
document.documentElement.style.setProperty('--s',SC);const box=document.getElementById('t');box.style.color=ep.room.text;document.documentElement.style.setProperty('--hi',ep.room.accent);
const TX=TL.texts.map((x,i)=>{const d=document.createElement('div');d.className='x';d.innerHTML=x.html;box.appendChild(d);const m=x.moreT;d.querySelectorAll('b').forEach(b=>{if(m)b.style.opacity=0;});return{d,m,bs:[...d.querySelectorAll('b')],nu:d.querySelector('u'),t0:x.t,t1:x.t1!==undefined?x.t1:TL.texts[i+1]?TL.texts[i+1].t:words.dur,x};});
await document.fonts.load('700 96px B');await document.fonts.ready;
window.LAYOUT=TX.filter(a=>a.x.html).map(a=>{const r=document.createRange();r.selectNodeContents(a.d);const b=r.getBoundingClientRect();return{text:a.d.innerText.replace(/\s+/g,' ').trim(),t0:+a.t0.toFixed(3),t1:+a.t1.toFixed(3),x:Math.round(b.left/SC),y:Math.round(b.top/SC),w:Math.round(b.width/SC),h:Math.round(b.height/SC),size:96};});
function text(t){TX.forEach((a,i)=>{const first=i===0,last=i===TX.length-1&&a.x.t1===undefined;const f=first?1:clamp((t-a.t0)/.12),o=last?0:clamp((t-a.t1+.06)/.08);a.d.style.opacity=t<a.t0&&!first?0:f*(1-o);if(a.m)a.bs.forEach(b=>b.style.opacity=clamp((t-a.m)/.12));if(a.nu&&a.x.count){const[p,q]=a.x.count;a.nu.textContent=(p+(q-p)*E.out(clamp((t-a.t0)/(a.x.toT-a.t0)))).toFixed(1);}a.d.style.transform=`translateY(${(1-E.out(f))*14*SC}px)`;});}
window.DUR=words.dur;window.EV=TL.ev;
window.seek=async t=>{const a=performance.now();frame(t);text(t);await new Promise(r=>requestAnimationFrame(()=>r()));return performance.now()-a;};
await window.seek(0);{const seen=new Set();for(const e of TL.ev)if(['sky','card','ship','wedge','ring','set','veil','out','puff'].includes(e.do)&&!seen.has(e.do)){seen.add(e.do);await window.seek(e.t+.3);}} // compile everything before the first frame
await window.seek(0);window.READY=true;
