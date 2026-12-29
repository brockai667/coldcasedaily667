// One stone, one coloured room, one light. Same film method as web/stage.js: every frame is the average of N slightly different
// renders (light position, lens position, sky direction, time). New here: a flame, ash and smoke volume that knows the depth of the scene.
import {THREE,loadGeo,slabMat,bendDepth,columnMat,plateMat,plateGeo,letterMat,gritMat,logGeo,logMat,roomMat,cyc,rock,aK,noise3,PITCH,ZF,BK} from './objects.js';
import {timeline,clamp,mix,rnd,E} from './events.js';
const Q=new URLSearchParams(location.search),EP=Q.get('ep')||'ep03',NS=+(Q.get('n')||16),SC=+(Q.get('s')||1),W=1080,H=1920,PW=Math.round(W*SC),PH=Math.round(H*SC);
const ep=await(await fetch(`../episodes/${EP}.json`)).json(),words=await(await fetch(`../out/${EP}.words.json`)).json(),G=await loadGeo('slab'),TL=timeline(ep,words,G.meta.rows),AB=G.meta.rows.join('');
const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.setSize(PW,PH,false);document.body.prepend(R.domElement);
R.getContext().getExtension('EXT_float_blend');R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=true;
const V3=THREE.Vector3,sc=new THREE.Scene(),wallC=new THREE.Color(ep.room.wall),shC=new THREE.Color(ep.room.shadow),keyC=new THREE.Color(ep.room.light),redC=new THREE.Color(1,.20,.05),emb=new THREE.Color(.30,.055,.02),FL=-1.006,FZ=ep.fireZ??-2.0;
sc.background=shC.clone();const cam=new THREE.PerspectiveCamera(30,W/H,.05,260);
// --- reflections: the room itself plus the one soft box; turned together with the light
const envS=new THREE.Scene();{const sky=new THREE.Mesh(new THREE.SphereGeometry(20,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:wallC},b:{value:shC}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b;void main(){float az=atan(d.x,d.z);float k=.5+.5*cos(az+.6);vec3 c=mix(b*.4,a*.95,smoothstep(-.35,.55,d.y)*(.25+.75*k));c=mix(c,a*.55,smoothstep(.1,-.8,d.y)*(.3+.7*k));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.62);gl_FragColor=vec4(c,1.);}`}));envS.add(sky);
 const card=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envS.add(m);};
 const l=ep.room.light;card(0,5.5,8,5.5,4,l,9);card(-9,1.5,-3,1.2,7,l,3.2);card(8,3,-6,1.6,5,'#ff9a4a',2.4);}
const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(envS,.015).texture;
// --- the stone, the column it becomes, the wooden plate, the loose letters
const mk=(g,m,c=true,r=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=c;o.receiveShadow=r;return o;};
const T={n:G.n,d:G.d},U={uG:{value:new Float32Array(25)},uGA:{value:0},uAsh:{value:0},uDust:{value:0},uFill:{value:0}},bend={value:0},obj=new THREE.Group();sc.add(obj);
const slab=mk(G.slab,slabMat(T,U,bend));slab.material.shadowSide=THREE.FrontSide;slab.customDepthMaterial=bendDepth(bend);slab.frustumCulled=false;obj.add(slab);
const col=mk(G.column,columnMat({uAsh:U.uAsh}));col.position.z=-1/BK;obj.add(col);
const PU={uI:{value:new Float32Array(25)},uE:{value:new Float32Array(25)},uHot:{value:0}},plate=mk(plateGeo(),plateMat(T,PU));plate.material.side=THREE.DoubleSide;sc.add(plate);
const LM=[...AB].map((c,i)=>{const m=mk(G['L'+c],letterMat());m.material.userData.u.uSeed.value=rnd(i,50)*9;sc.add(m);return m;});
const RU={uAsh:{value:0}},room=mk(cyc(3.2),roomMat(ep.room.wall,RU),false,true);room.material.side=THREE.DoubleSide;room.position.y=FL;sc.add(room);
// copies: the same stone in other materials, they slide out from behind the first one
const CP=[];{for(const[z,xs]of[[-2.3,[-1.42,1.42]],[-4.6,[-2.75,0,2.75]],[-7.1,[-1.55,1.55,-4.6,4.6]],[-9.8,[-3.2,0,3.2,-6.3,6.3]]])for(const x of xs)CP.push({x,z,k:CP.length});}
const cu={uG:{value:new Float32Array(25)},uGA:{value:0},uAsh:{value:0},uDust:{value:.2},uFill:{value:0}},copies=new THREE.InstancedMesh(G.slabS,slabMat(T,cu,null),CP.length);copies.castShadow=copies.receiveShadow=true;copies.frustumCulled=false;sc.add(copies);
{const c=new THREE.Color(),K=[[1.15,2.15,4.1],[.55,.95,1.35],[1.25,2.7,6.0],[.72,1.55,2.1],[1.,1.,1.],[1.05,1.75,2.6],[.42,.62,.9],[1.2,2.5,5.2]];CP.forEach((p,i)=>copies.setColorAt(i,c.setRGB(...K[i%K.length])));}
// --- small things: grit that jumps out of a letter, embers, fire sparks, ash flakes
const inst=(g,m,n,sh=true)=>{const o=new THREE.InstancedMesh(g,m,n);o.castShadow=o.receiveShadow=sh;o.frustumCulled=false;sc.add(o);return o;},cx=i=>(i%5-2)*PITCH,cy=i=>(2-Math.floor(i/5))*PITCH;
const PG=[];TL.IG.forEach((q,a)=>{const n=Math.round(13*q.dust);for(let k=0;k<n;k++){const s=a*31+k,hot=k%4===3;PG.push({t:q.t+.05*rnd(s,1),x:cx(q.i)+(rnd(s,2)-.5)*.2,y:cy(q.i)+(rnd(s,3)-.5)*.22,vx:(rnd(s,4)-.5)*1.5,vy:.15+1.5*rnd(s,5),vz:.45+2.0*rnd(s,6),s:hot?.0035+.004*rnd(s,7):.0035+.0085*Math.pow(rnd(s,7),2.5),hot,w:9*rnd(s,8),l:.7+.7*rnd(s,9)});}});
const hotM=new THREE.MeshBasicMaterial({color:new THREE.Color(6.5,2.6,.55),fog:false}),gA=PG.filter(p=>!p.hot),gB=PG.filter(p=>p.hot),grit=inst(rock(0),gritMat(),Math.max(1,gA.length)),emI=inst(rock(0),hotM,Math.max(1,gB.length),false);
const FU={uFire:{value:0}},logs=new THREE.Group();logs.position.set(0,FL,FZ);sc.add(logs);for(let k=0;k<7;k++){const a=k*.8976+.35+(rnd(k,90)-.5)*.35,L=1.15+.35*rnd(k,91),r=.085+.045*rnd(k,92),m=mk(logGeo(L,r,k),logMat(FU));m.quaternion.setFromUnitVectors(new V3(0,1,0),new V3(Math.cos(a),-.17-.06*rnd(k,93),Math.sin(a)*.9).normalize());m.position.set(Math.cos(a)*.52,r*.9+.09,Math.sin(a)*.46);logs.add(m);}
const NSP=420,NFL=900,spark=inst(rock(0),new THREE.MeshBasicMaterial({color:new THREE.Color(17,4.7,.62),fog:false}),NSP,false),flake=inst(rock(0),gritMat([.055,.048,.045],[.30,.27,.25]),NFL);
{const c=new THREE.Color();for(let i=0;i<NSP;i++){const k=rnd(i,77);spark.setColorAt(i,c.setRGB(.45+.75*k,.30+1.0*k*k,.2+1.6*k*k*k));}}spark.matrixAutoUpdate=emI.matrixAutoUpdate=false;
const fxE=TL.ev.find(e=>e.do==='flakes'),fire=TL.ev.find(e=>e.do==='fire'),HIT=TL.thr?TL.thr.t+TL.thr.dur:1e9;
// --- light
const key=new THREE.SpotLight(ep.room.light,0,0,.4,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00025;key.shadow.normalBias=.005;key.shadow.radius=1.5;key.shadow.camera.near=2;key.shadow.camera.far=120;sc.add(key,key.target);
const dome=new THREE.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(1024,1024);dome.shadow.bias=-.001;dome.shadow.normalBias=.03;dome.shadow.radius=3;dome.shadow.camera.near=1;dome.shadow.camera.far=140;sc.add(dome,dome.target);
const amb=new THREE.AmbientLight(wallC,0);sc.add(amb);const PL=[0,1,2,3].map(()=>{const l=new THREE.PointLight('#ff9a3c',0,0,1.6);sc.add(l);return l;});
// --- pose of everything at time t
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m4=new THREE.Matrix4(),v1=new V3(),v2=new V3(),UP=new V3(0,1,0),XX=new V3(1,0,0),ax=new V3(),ZERO=new THREE.Matrix4().makeScale(0,0,0),GV=11;
const put=(m,i,x,y,z,s,w=0,sz=1)=>{if(!(s>1e-5)){m.setMatrixAt(i,ZERO);return;}q1.setFromAxisAngle(ax.set(rnd(i,60)-.5,rnd(i,61)-.5,rnd(i,62)-.5).normalize(),w+rnd(i,63)*6);m4.compose(v1.set(x,y,z),q1,v2.set(s,s*sz,s));m.setMatrixAt(i,m4);};
const jump=(m,L,t)=>{let on=false;L.forEach((p,i)=>{const u=t-p.t;if(u<=0||u>p.l){m.setMatrixAt(i,ZERO);return;}on=true;const k=(1-Math.exp(-2.4*u))/2.4;put(m,i,p.x+p.vx*k,Math.max(FL+.006,p.y+p.vy*k-1.9*u*u),ZF+p.vz*k,p.s*clamp(u/.03)*clamp((p.l-u)/.25),p.w*u*3,.8);});m.visible=on;m.instanceMatrix.needsUpdate=true;};
let S=null;const LP=[];
function letters(t){const v=S.v,X=S.cross;LM.forEach((m,i)=>{const c=i%5,r=Math.floor(i/5),u=m.material.userData.u;m.visible=false;LP[i]=0;
  if(X){const g=TL.map[i],k=rnd(i,40),a=E.out(clamp((X.l-.02*(Math.abs(c-2)+Math.abs(r-2)))/.42)),b=E.io(clamp((X.f-.10*k)/.42));if(X.l<=0)return;m.visible=true;
   const sz=mix(1,.545,b),x0=cx(i),y0=cy(i);let x=mix(x0*(1+.10*a),g.x,b),y=mix(y0*(1+.10*a),g.y,b)+.004*Math.sin(t*1.9+i),z=mix(ZF-.05,ZF+.40+.22*k,a);z=mix(z,.50,b)+.30*Math.sin(Math.PI*b)*(k-.2);
   q1.setFromAxisAngle(ax.set(k-.5,1,rnd(i,41)-.5).normalize(),(1-b)*a*.5*(k-.5)+(k>.5?1:-1)*2*Math.PI*b);
   const am=S.arm[g.w==='n'?'h':g.w],at=am-(g.w==='ao'?0:g.k*.045),an=g.w==='n'&&S.arm.v>.22?S.arm.v-.225:at;let e=.16+.75*a*(1-b)+(at>0?1.0+1.9*Math.exp(-at/.16):0)+(g.w==='n'&&S.arm.v>.225?1.6*Math.exp(-an/.16):0);
   if(X.d>0){const D=Math.max(0,X.d-.26*rnd(i,42)-.10*Math.abs(g.y+.2)),yf=FL+.022,h0=y-yf,t1=Math.sqrt(2*h0/GV),vb=GV*t1*.30,t2=t1+2*vb/GV,o=Math.min(D,t2+.12);if(D<t1)y-=.5*GV*D*D;else if(D<t2)y=yf+vb*(D-t1)-.5*GV*(D-t1)**2;else y=yf;
    x+=(rnd(i,43)-.5)*1.5*o;z+=(.1+.95*rnd(i,44))*o;const f=E.sin(clamp(D/t2));q2.setFromAxisAngle(UP,(rnd(i,45)-.5)*5.5*f).multiply(q1.setFromAxisAngle(XX,-(Math.PI/2+(rnd(i,46)>.5?2*Math.PI:0))*f));m.quaternion.copy(q2);e=D>0?e*Math.exp(-D/.22):e;}else m.quaternion.copy(q1);
   m.position.set(x,y,z);m.scale.setScalar(sz*(1-clamp(v.gone)));if(v.gone>=1)m.visible=false;u.uE.value=e*v.lit;LP[i]=e*v.lit;return;}
  if(r===3&&v.up>.001){const a=clamp(v.up*1.5-.125*c);if(a<=0)return;const f=E.sin(a);m.visible=true;m.position.set(cx(i)*(1+.05*f),cy(i)+.035*f,ZF-.05+.40*f+.012*Math.sin(t*3+c));m.quaternion.setFromAxisAngle(UP,.10*Math.sin(t*2.1+c*1.3)*f);m.scale.setScalar(1);u.uE.value=1.15*Math.min(1,f*3);LP[i]=u.uE.value;}});}
function pose(t){S=TL.state(t);const v=S.v;
 U.uG.value.set(S.g);U.uGA.value=Math.max(...S.g);U.uAsh.value=RU.uAsh.value=v.ash;U.uDust.value=v.dust;U.uFill.value=v.fill;bend.value=BK*v.bend;
 obj.visible=S.slab>0;obj.rotation.y=S.yaw;col.visible=v.col>.001;col.position.y=-2.75*(1-v.col);room.position.z=S.wall??v.wall;letters(t);
 plate.visible=!!S.plate;if(S.plate){const p=S.plate,f=p.fly;PU.uI.value.set(p.ink);PU.uE.value.set(p.em);PU.uHot.value=v.hot;if(f<=0){plate.position.set(0,0,.02);plate.rotation.set(0,p.yaw,0);}
  else{const u=clamp(f/TL.thr.dur),e=E.sin(u);plate.position.set(.10*Math.sin(Math.PI*u),mix(0,-.03,e)+.85*u*(1-u)*2,mix(.02,FZ+.12,mix(u,e,.5)));plate.rotation.set(-1.25*Math.sin(Math.PI*u)-.30*e,0,2*Math.PI*E.sin(u));}}
 logs.visible=!!S.plate&&!!fire&&t>fire.t;logs.position.y=FL-.42*(1-E.out(clamp((t-(fire?fire.t:0))/.4)));FU.uFire.value=Math.min(1.2,v.fire+v.hot*.4);
 copies.visible=v.copies>.001;if(copies.visible){CP.forEach((p,i)=>{const u=clamp(v.copies*1.55-.045*p.k),e=E.io(u);if(u<=0){copies.setMatrixAt(i,ZERO);return;}m4.compose(v1.set(p.x*e,.10*Math.sin(Math.PI*e),mix(-.40,p.z,e)),q1.setFromAxisAngle(UP,-.10*p.x/3*e),v2.setScalar(mix(.90,1,e)));copies.setMatrixAt(i,m4);});copies.instanceMatrix.needsUpdate=true;}
 jump(grit,gA,t);jump(emI,gB,t);
 // sparks over the fire: some all the time, many when the plate lands
 spark.visible=!!fire&&t>fire.t&&t<fire.t1+1.3;if(spark.visible){for(let i=0;i<NSP;i++){const b=i<150,l=.55+.9*rnd(i,70),t0=b?HIT+.05*rnd(i,71):fire.t+.15+(fire.t1-fire.t)*rnd(i,71),u=t-t0;if(u<=0||u>l){spark.setMatrixAt(i,ZERO);continue;}const a=6.283*rnd(i,72),r=b?.3:.9*rnd(i,73),vr=b?.6+1.9*rnd(i,74):.25,up=b?1.2+3.4*rnd(i,75):1.5+1.6*rnd(i,75);
   put(spark,i,r*Math.cos(a)+vr*Math.cos(a)*u+.10*Math.sin(u*3+i),FL+.35+up*u-(b?1.1*u*u:0),FZ+.4*r*Math.sin(a)+vr*.8*Math.sin(a)*u+.10*Math.cos(u*3+i*2),(.0024+.0040*rnd(i,76))*clamp((l-u)/.3),u*9,.6);}spark.instanceMatrix.needsUpdate=true;}
 flake.visible=!!fxE&&t>fxE.t&&t<fxE.t1;if(flake.visible){for(let i=0;i<NFL;i++){const sp=.75+.95*rnd(i,80),Hh=4.9,t0=fxE.t-.9*rnd(i,81)+Hh/sp*rnd(i,82)*.55,u=t-t0;if(u<=0){flake.setMatrixAt(i,ZERO);continue;}const d=(u*sp)%Hh,x=(rnd(i,83)-.5)*6.2,z=-3.4+8.2*rnd(i,84);
   put(flake,i,x+.22*Math.sin(u*1.7+i)+.35*u*.3,FL+Hh-d,z+.16*Math.cos(u*1.4+i*3),(.006+.022*Math.pow(rnd(i,85),3))*(z>2.6?.55:1),u*(1+3*rnd(i,86)),.35);}flake.instanceMatrix.needsUpdate=true;}}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const FP=960/Math.tan(15*Math.PI/180);
// moments of the sub-pictures: evenly spaced over the open shutter, in an order that has nothing to do with the lens spiral (in step they draw a "c")
const TJ={},tj=n=>TJ[n]||(TJ[n]=[...Array(n).keys()].map(i=>hal(i+1,2)).map((v,_,a)=>(a.filter(q=>q<v).length+.5)/n));
function view(i,n){const c=S.cam,L=S.light,v=S.v,t=S.t,az=c.az*Math.PI/180,el=c.el*Math.PI/180,sh=v.shake*.035;v1.set(c.x+sh*(Math.sin(t*61)+Math.sin(t*37+1)),c.y+sh*(Math.sin(t*53+2)+Math.sin(t*71)),c.z);const tgt=v1.clone();cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.d).add(tgt);cam.up.set(Math.sin((c.roll||0)*Math.PI/180),1,0);cam.lookAt(tgt);cam.updateMatrixWorld();
 const r=Math.sqrt((i+.5)/n)*c.ap,a=i*2.39996,lx=r*Math.cos(a),ly=r*Math.sin(a),f=c.d+(c.f||0);
 {const F=new V3().setFromMatrixColumn(cam.matrixWorld,2).negate(),lo=new V3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(lx).addScaledVector(v2.setFromMatrixColumn(cam.matrixWorld,1),ly),q=1+cam.position.dot(F)/f;for(const o of[spark,emI]){o.matrix.set(1-lo.x*F.x/f,-lo.x*F.y/f,-lo.x*F.z/f,lo.x*q,-lo.y*F.x/f,1-lo.y*F.y/f,-lo.y*F.z/f,lo.y*q,-lo.z*F.x/f,-lo.z*F.y/f,1-lo.z*F.z/f,lo.z*q,0,0,0,1);o.matrixWorldNeedsUpdate=true;}}
 cam.position.addScaledVector(v2.setFromMatrixColumn(cam.matrixWorld,0),lx);cam.position.addScaledVector(v2.setFromMatrixColumn(cam.matrixWorld,1),ly);cam.updateMatrixWorld();
 const jx=hal(i+1,2)-.5,jy=hal(i+1,3)-.5;cam.setViewOffset(PW,PH,(-lx/f*FP)*SC+jx,(ly/f*FP-(c.sy??120))*SC+jy,PW,PH);
 // key light: a soft box, radius rad, sampled
 const ka=L.az*Math.PI/180,ke=L.el*Math.PI/180,kd=new V3(Math.sin(ka)*Math.cos(ke),Math.sin(ke),Math.cos(ka)*Math.cos(ke)),kr=new V3().crossVectors(UP,kd).normalize(),ku=new V3().crossVectors(kd,kr);
 const r2=Math.sqrt(hal(i+1,5))*L.rad,a2=hal(i+1,7)*6.2832;key.target.position.set(L.x,L.y,L.z);key.position.copy(key.target.position).addScaledVector(kd,L.d).addScaledVector(kr,r2*Math.cos(a2)).addScaledVector(ku,r2*Math.sin(a2));key.angle=L.cone*Math.PI/180;key.penumbra=1;key.intensity=L.int*Math.PI;key.color.copy(keyC).lerp(redC,L.red);key.target.updateMatrixWorld();
 // sky: one random direction per pass, together a soft dome in the room colour
 const wide=v.copies>.001,u=hal(i+1,2),w=hal(i+1,3)*6.2832+.7,st=Math.sqrt(u)*.96,dy=Math.sqrt(1-st*st);dome.target.position.set(c.x,0,c.z-(wide?4:0));dome.position.set(st*Math.cos(w),dy,st*Math.sin(w)).multiplyScalar(60).add(dome.target.position);dome.target.updateMatrixWorld();
 dome.color.copy(wallC).lerp(new THREE.Color(1,.80,.62),.25+.45*dy).lerp(emb,L.red*.8);dome.intensity=L.fill*Math.PI;const e=wide?12:4.2,shc=dome.shadow.camera;if(shc.right!==e){shc.left=shc.bottom=-e;shc.right=shc.top=e;shc.updateProjectionMatrix();}
 sc.environmentRotation.set(0,ka,0);sc.environmentIntensity=L.env;amb.color.copy(wallC).lerp(emb,L.red*.7);amb.intensity=L.amb;
 // small warm lamps: the glowing letters, or the fire
 const j=k=>(hal(i+1,[2,3,5,7][k%4])-.5);if(v.fire>.01){const fk=.78+.22*Math.sin(t*23)*Math.sin(t*31+1)+.10*Math.sin(t*47);[[-.55,.25,.7],[.55,.45,.2],[0,1.15,.3],[0,.45,1.5]].forEach((p,k)=>{PL[k].position.set(p[0]+j(k)*.5,FL+p[1]*1.1+j(k+1)*.4,FZ+p[2]+j(k+2)*.4);PL[k].intensity=v.fire*fk*[3.0,3.0,3.6,2.0][k];PL[k].color.setRGB(1,.40,.10);});}
 else if(S.cross){const g={h0:0,h1:0,v0:0,v1:0};TL.map.forEach((m,q)=>{const e=LP[q]||0;if(m.w==='h'||m.w==='n')g[m.x<0?'h0':'h1']+=e;if(m.w==='v'||m.w==='n')g[m.y>0?'v0':'v1']+=e;});[['h0',-.55,0],['h1',.55,0],['v0',0,.55],['v1',0,-.55]].forEach((p,k)=>{PL[k].position.set(p[1]+j(k)*.7,p[2]+j(k+1)*.7*(k>1?1:.2),.70+j(k+2)*.2);PL[k].intensity=.085*g[p[0]];PL[k].color.setRGB(1,.52,.17);});}
 else PL.forEach((p,k)=>{const e=v.up>.001?LP[15+k]||0:0;p.position.set(cx(15+k)+.18+j(k)*.2,cy(15)+j(k+1)*.1,ZF+.40+j(k+2)*.1);p.intensity=.15*e;p.color.setRGB(1,.52,.17);});}
// --- ash, smoke and fire: a ray walks through 3D noise up to the first solid surface
const HF=THREE.HalfFloatType,FT=THREE.FloatType,rtO=(w,h,t=HF,o={})=>new THREE.WebGLRenderTarget(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)),{type:t,depthBuffer:false,...o});
const rt=rtO(PW,PH,HF,{depthBuffer:true,depthTexture:new THREE.DepthTexture(PW,PH)}),vol=rtO(PW/2,PH/2),acc=rtO(PW,PH,FT),dn=[2,4,8,16,32].map(k=>rtO(PW/k,PH/k)),upT=[2,4,8,16].map(k=>rtO(PW/k,PH/k));
const qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.Camera();qm.frustumCulled=false;qs.add(qm);
const sm=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,...o}),TT=()=>({value:null});
const VU={dep:{value:rt.depthTexture},nz:{value:noise3(64)},Pi:{value:cam.projectionMatrixInverse},Mw:{value:cam.matrixWorld},T:{value:0},jt:{value:0},cf:{value:0},cd:{value:0},cx:{value:0},ck:{value:0},fi:{value:0},Fc:{value:new V3(0,FL,FZ)},Ld:{value:new V3()},Lc:{value:new THREE.Color()}};
const volM=sm(`precision highp sampler3D;uniform sampler2D dep;uniform sampler3D nz;uniform mat4 Pi,Mw;uniform float T,jt,cf,cd,cx,ck,fi;uniform vec3 Fc,Ld,Lc;
 float N(vec3 p){return textureLod(nz,p,0.).r;}float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float cn(vec3 p){vec3 w=p+(vec3(N(p*.10+.3),N(p.zxy*.10+.6),N(p.yzx*.10+.9))-.5)*2.6;return textureLod(nz,w*.075+vec3(0.,-T*.05,-T*.10),0.).r*.26+textureLod(nz,w*.135+vec3(.3,-T*.07,-T*.16),0.).g*.40+textureLod(nz,w*.37+vec3(.7,-T*.16,-T*.30),0.).g*.22+textureLod(nz,w*.95+vec3(.1,-T*.3,-T*.5),0.).r*.12;}
 vec3 fc(float x){return vec3(1.,.185,.015)*x*.80+vec3(1.,.47,.075)*x*x*x*1.30;}
 float flame(vec3 q){float y=q.y;vec3 w=vec3(q.x*.30,q.y*.16-T*.62,q.z*.30);vec2 dv=vec2(N(w+.1),N(w.zyx+vec3(.4,0.,.7)))-.5;vec2 xz=q.xz+dv*(.12+.85*y);
  float n=N(vec3(xz.x*.50,y*.21-T*1.05,xz.y*.50+.3)),n2=N(vec3(xz.x*1.25,y*.46-T*1.95,xz.y*1.25))*.80+N(vec3(xz.x*2.9,y*1.05-T*3.3,xz.y*2.9)+.4)*.20,r=length(xz*vec2(1.,1.2))/1.32;
  float hh=fi*max(.02,2.95-1.9*r*r)*(.42+1.15*n),d=clamp(1.-y/hh,0.,1.)*smoothstep(1.12,.62,r);return d*smoothstep(.36,.68,n2*.62+n*.38+.16*d-.05)*mix(.45,1.,smoothstep(.0,.55,y));}
 void main(){float d=texture2D(dep,u).r;vec4 a=Pi*vec4(u*2.-1.,d*2.-1.,1.);vec3 ro=Mw[3].xyz,rd=(Mw*vec4(a.xyz/a.w,1.)).xyz-ro;float tm=length(rd);rd/=tm;vec3 fcol=vec3(0.),col=vec3(0.);float ft=1.,tr=1.,j=fract(jt+h(gl_FragCoord.xy));
  if(fi>.004){vec3 iv=1./rd,t0=(Fc+vec3(-1.8,0.,-1.25)-ro)*iv,t1=(Fc+vec3(1.8,3.9,1.25)-ro)*iv,mn=min(t0,t1),mx=max(t0,t1);float n0=max(max(mn.x,mn.y),max(mn.z,.1)),n1=min(min(mx.x,mx.y),min(mx.z,tm));
   if(n1>n0){float ds=(n1-n0)/36.,s=n0+ds*j;for(int i=0;i<36;i++){float x=flame(ro+rd*s-Fc);if(x>.002){float al=1.-exp(-x*1.5*ds);fcol+=ft*fc(x)*ds*3.4;ft*=1.-al;}s+=ds;}}}
  if(cd>.002){float s1=min(tm,15.),ds=(s1-.3)/38.,s=.3+ds*j;for(int i=0;i<38;i++){if(tr<.015)break;vec3 p=ro+rd*s;float n=cn(p),f=cf-p.z+(n-.5)*7.5,q=smoothstep(0.,.42,f)*smoothstep(cx*1.25-.30,cx*1.25,n+.06);
    if(q>.004){float al=1.-exp(-q*cd*3.4*ds),li=clamp(.34+(n-cn(p+Ld*.28))*4.2+(n-cn(p+Ld*.85))*1.7,0.,1.)*mix(1.,.5,smoothstep(.3,2.6,f));vec3 c=mix(mix(vec3(.020,.017,.017),vec3(.43,.375,.335),li),mix(vec3(.040,.038,.036),vec3(.62,.58,.53),li),ck)*Lc;c+=vec3(1.,.15,.015)*(1.-ck)*.50*smoothstep(.50,.30,n)*smoothstep(1.8,-1.2,p.y)+vec3(1.,.30,.05)*fi*.55*exp(-length(p-Fc-vec3(0.,.7,0.))*1.25);col+=tr*al*c;tr*=1.-al;}s+=ds;}}
  gl_FragColor=vec4(col+tr*fcol,1.-tr*ft);}`,VU);
// --- film side: average, bloom, tone, grain
const add=sm('uniform sampler2D t,v;uniform float k,on;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(14.));if(on>.5){vec4 q=texture2D(v,u);c=c*(1.-q.a)+q.rgb;}gl_FragColor=vec4(c*k,1.);}',{t:TT(),v:{value:vol.texture},k:{value:1},on:{value:0}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const down=sm(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+p*vec2(-1,-1)).rgb+texture2D(t,u+p*vec2(1,-1)).rgb+texture2D(t,u+p*vec2(-1,1)).rgb+texture2D(t,u+p*vec2(1,1)).rgb;c/=8.;c=max(c-th,0.);gl_FragColor=vec4(c,1.);}`,{t:TT(),p:{value:new THREE.Vector2()},th:{value:0}});
const upM=sm(`uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(t,u+p*vec2(cos(a),sin(a))*1.4).rgb;}gl_FragColor=vec4(texture2D(b,u).rgb+c/8.*k,1.);}`,{t:TT(),b:TT(),p:{value:new THREE.Vector2()},k:{value:.9}});
const fin=sm(`uniform sampler2D t,bl;uniform float e,sd,uS;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(bl,u).rgb*.085;c*=e;
 float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,uS),0.);vec3 q=c*.82;float mx=max(q.r,max(q.g,max(q.b,1e-4)));vec3 a=mix(aces(q),q/mx*aces(vec3(mx)),.28);c=pow(a,vec3(1./2.2));
 float d=length((u-vec2(.5,.46))*vec2(.85,1.));c*=1.-.25*smoothstep(.30,.80,d);
 vec2 px=floor(u*vec2(${W}.,${H}.)/1.5);float n=(h(px+sd*vec2(37.,17.))+h(px+sd*vec2(11.,71.)+9.)-1.);c+=n*.015*(1.-.5*l);c+=(h(u*vec2(${W}.,${H}.)+sd)-.5)/200.;gl_FragColor=vec4(c,1.);}`,{t:{value:acc.texture},bl:{value:upT[0].texture},e:{value:1},sd:{value:0},uS:{value:ep.sat??.86}});
const pass=(m,to)=>{qm.material=m;R.setRenderTarget(to);R.render(qs,qc);},px=new Uint8Array(4),SHUT=.5/30;
function frame(t){R.autoClear=true;R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
 for(let i=0;i<NS;i++){pose(t+(tj(NS)[i]-.5)*SHUT*(NS>1?1:0));view(i,NS);R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);const v=S.v,on=v.cd>.002||v.fire>.004;
  if(on){VU.T.value=S.t;VU.jt.value=(i*.61803398875)%1;VU.cf.value=v.cf;VU.cd.value=v.cd;VU.cx.value=v.cx;VU.ck.value=v.ck;VU.fi.value=v.fire;VU.Ld.value.copy(key.position).sub(key.target.position).normalize();VU.Lc.value.copy(key.color).lerp(keyC,.45).multiplyScalar(.30+.30*S.light.int);pass(volM,vol);}
  R.autoClear=false;add.uniforms.t.value=rt.texture;add.uniforms.on.value=on?1:0;add.uniforms.k.value=1/NS;pass(add,acc);}
 R.autoClear=true;let src=acc;dn.forEach((d,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,d);src=d;});
 src=dn[4];for(let i=3;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,upT[i]);src=upT[i];}
 fin.uniforms.sd.value=Math.round(t*30)%97;fin.uniforms.e.value=S.light.exp;pass(fin,null);R.getContext().readPixels(0,0,1,1,6408,5121,px);return S;}
// --- one text at a time
document.documentElement.style.setProperty('--s',SC);const box=document.getElementById('t');box.style.color=ep.room.text;document.documentElement.style.setProperty('--hi',ep.room.accent);document.documentElement.style.setProperty('--sh',ep.room.shadow);document.body.style.background=ep.room.shadow;
const TX=TL.texts.map((x,i)=>{const d=document.createElement('div');d.className='x';d.innerHTML=x.html;box.appendChild(d);const m=x.moreT;d.querySelectorAll('b').forEach(b=>{if(m)b.style.opacity=0;});return{d,m,bs:[...d.querySelectorAll('b')],t0:x.t,t1:TL.texts[i+1]?TL.texts[i+1].t:words.dur,x};});
await document.fonts.load('700 96px B');await document.fonts.ready;
window.LAYOUT=TX.filter(a=>a.x.html).map(a=>{const r=document.createRange();r.selectNodeContents(a.d);const b=r.getBoundingClientRect();return{text:a.d.innerText.replace(/\s+/g,' ').trim(),t0:+a.t0.toFixed(3),t1:+a.t1.toFixed(3),x:Math.round(b.left/SC),y:Math.round(b.top/SC),w:Math.round(b.width/SC),h:Math.round(b.height/SC),size:96};});
function text(t){TX.forEach((a,i)=>{const first=i===0,last=i===TX.length-1;const f=first?1:clamp((t-a.t0)/.12),o=last?0:clamp((t-a.t1+.06)/.08);a.d.style.opacity=t<a.t0&&!first?0:f*(1-o);if(a.m)a.bs.forEach(b=>b.style.opacity=clamp((t-a.m)/.12));a.d.style.transform=`translateY(${(1-E.out(f))*14*SC}px)`;});}
window.DUR=words.dur;window.EV=TL.ev;window.STATE=t=>TL.state(t);
window.seek=async t=>{const a=performance.now();frame(t);text(t);await new Promise(r=>requestAnimationFrame(()=>r()));return performance.now()-a;};
if(!Q.get('quick'))for(const s of ep.warm||[])await window.seek(TL.at(s)); // compile everything before the first frame
await window.seek(0);window.READY=true;
