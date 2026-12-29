// The stone sphere of the Diquis delta: one ball, one coloured room, one light. Film side (average of N renders, bloom, rays, tone) as in web/stage.js.
import {THREE,NOISE,loadGeo,stone,chipMat,matte,leafMat,roomMat,cyc,chip,aK} from './objects.js';
import {timeline,clamp,E} from './events.js';
const Q=new URLSearchParams(location.search),EP=Q.get('ep')||'ep01',NS=+(Q.get('n')||16),SC=+(Q.get('s')||1),W=1080,H=1920,PW=Math.round(W*SC),PH=Math.round(H*SC);
const ep=await(await fetch(`../episodes/${EP}.json`)).json(),words=await(await fetch(`../out/${EP}.words.json`)).json(),TL=timeline(ep,words),X=TL.x,G=await loadGeo();
const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.setSize(PW,PH,false);document.body.prepend(R.domElement);
R.getContext().getExtension('EXT_float_blend');R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=true;
const V3=THREE.Vector3,sc=new THREE.Scene(),wallC=new THREE.Color(ep.room.wall),shC=new THREE.Color(ep.room.shadow),FL=-1.006;
sc.background=shC.clone();sc.fog=new THREE.FogExp2(wallC.clone().multiplyScalar(.42),.0);
const cam=new THREE.PerspectiveCamera(30,W/H,.05,260);
// --- reflections: the room itself plus the one soft box; turned together with the light
const envS=new THREE.Scene();{const sky=new THREE.Mesh(new THREE.SphereGeometry(20,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:wallC},b:{value:shC}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 a,b;void main(){float az=atan(d.x,d.z);float k=.5+.5*cos(az+.6);vec3 c=mix(b*.4,a*.95,smoothstep(-.35,.55,d.y)*(.25+.75*k));c=mix(c,a*.55,smoothstep(.1,-.8,d.y)*(.3+.7*k));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.62);gl_FragColor=vec4(c,1.);}`}));envS.add(sky);
 const card=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);envS.add(m);};
 const l=ep.room.light;card(0,5.5,8,5.5,4,l,9);card(-9,1.5,-3,1.2,7,l,3.2);card(8,3,-6,1.6,5,'#ff7a4a',2.4);}
const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(envS,.015).texture;
const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);},rv=(i,k)=>new V3(rnd(i,k)-.5,rnd(i,k+1)-.5,rnd(i,k+2)-.5).normalize();
const mk=(g,m,c=true,r=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=c;o.receiveShadow=r;return o;};
const Q4=THREE.Quaternion,q1=new Q4(),q2=new Q4(),q3=new Q4(),m4=new THREE.Matrix4(),v1=new V3(),v2=new V3(),v3=new V3(),UP=new V3(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0),lerp=(a,b,f)=>a+(b-a)*f;
// --- the ball: whole, in pieces, and the raw boulder around it
const U={age:{value:1},gold:{value:1},glow:{value:1}},shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,shadowSide:THREE.DoubleSide}),lone=m=>{m.shadowSide=THREE.FrontSide;return m;};
const obj=new THREE.Group();sc.add(obj);const ball=mk(G.ball,stone(U,0),false,true),ballS=mk(G.ballS,shadowOnly,true,false);ballS.scale.setScalar(.93);obj.add(ball,ballS);
const solid=(p,i,pc)=>{const g=G[p+i],o=new V3(...g.userData.o),m=mk(g,stone(U,pc,o));obj.add(m);return{m,o,out:o.clone().normalize(),r:g.userData.size,i};};
const PC=[...Array(G.meta.pieces)].map((_,i)=>solid('p',i,1)),FK=[...Array(G.meta.flakes)].map((_,i)=>solid('f',i,2));
PC.forEach((c,i)=>{const d=c.out.clone();d.y=Math.max(d.y,-.20)*.80+.12;d.x*=1.0;d.z*=.80;c.d=d.normalize();c.far=.92+.62*rnd(i,1);c.ax=rv(i,3);c.w=(1.0+1.3*rnd(i,6))*(rnd(i,7)<.5?-1:1);c.dl=.10*rnd(i,8);c.dm=.22*rnd(i,9);});
const GF=12;
function hang(c,tau,gap,p,q){ // slow motion: thrown out in a tenth of a second, then it almost stands still
 const k=tau>0?.95*(1-Math.exp(-tau/.12))+.070*tau:0;p.copy(c.o).multiplyScalar(1+gap*1.3).addScaledVector(c.d,c.far*k);const lo=FL+c.r*.80;if(tau>0&&p.y<lo)p.y=lerp(p.y,lo,Math.min(1,k*1.4));q.setFromAxisAngle(c.ax,tau>0?c.w*(.62*(1-Math.exp(-tau/.20))+.15*tau):0);}
{ // where the pieces come to rest: rounded side down, broken face up, the biggest one in front with its broken face to the lens
 const td=X.dud.t-X.blast.t,big=PC.reduce((a,b)=>b.o.z>.2&&b.r>a.r?b:a,PC.find(c=>c.o.z>.2));big.front=true;
 for(const c of PC){c.hp=new V3();c.hq=new Q4();c.tt=c.front?new V3(.74,-.64,.20).normalize():new V3((rnd(c.i,20)-.5)*1.1,-1,(rnd(c.i,21)-.75)*1.1).normalize();
  c.rq=new Q4().setFromUnitVectors(c.out,c.tt);if(!c.front)c.rq.premultiply(q1.setFromAxisAngle(c.tt,6.28*rnd(c.i,22)));const P=c.m.geometry.attributes.position;if(c.front){const N=c.m.geometry.attributes.normal,K=c.m.geometry.attributes.aK,b0=c.rq.clone(),L=new V3(-.46,.69,.55),w=new V3(0,.22,.97);let bs=-1;for(let a=0;a<36;a++){const q=q2.setFromAxisAngle(c.tt,a*Math.PI/18).multiply(b0).clone();let s=0;for(let j=0;j<N.count;j+=11){v1.fromBufferAttribute(N,j).applyQuaternion(q);const f=Math.max(0,v1.dot(w));if(K.getX(j)<.5)s+=f*(.35+Math.max(0,v1.dot(L)));else s+=f*.25;}if(s>bs){bs=s;c.rq.copy(q);}}}let lo=9,rr=0;for(let j=0;j<P.count;j+=9){v1.fromBufferAttribute(P,j).applyQuaternion(c.rq);lo=Math.min(lo,v1.y);rr=Math.max(rr,Math.hypot(v1.x,v1.z));}
  c.ry=FL-lo-.012;c.rr=rr*.86;hang(c,td-c.dl,0,c.hp,c.hq);c.rp=c.front?new V3(-.02,c.ry,1.55):new V3(c.hp.x*1.02,c.ry,c.hp.z*.95-.55);}
 for(let n=0;n<400;n++)for(const a of PC){for(const b of PC)if(a!==b){const dx=a.rp.x-b.rp.x,dz=a.rp.z-b.rp.z,d=Math.hypot(dx,dz)||.01,m=a.rr+b.rr-d;if(m>0&&!a.front){a.rp.x+=dx/d*m*.4;a.rp.z+=dz/d*m*.4;}}if(!a.front){a.rp.x=clamp(a.rp.x,-2.5,2.5);a.rp.z=clamp(a.rp.z,-3.6,2.0);}}
}
FK.forEach((c,i)=>{c.ax=rv(i,30);c.w=3+6*rnd(i,33);c.key=-c.o.y+.55*rnd(i,34);c.di=.30*rnd(i,35);});
{const s=[...FK].sort((a,b)=>a.key-b.key);s.forEach((c,k)=>{c.hit=Math.min(X.peck.hits-1,Math.floor(k*X.peck.hits/s.length));c.v=c.out.clone().multiplyScalar(1.5+1.3*rnd(c.i,36));c.v.y=Math.max(0,c.v.y*.55)+.75+.8*rnd(c.i,37);c.ry=FL+c.r*.40;});}
// --- small stones: from the blast, from every blow of the hammer, from the heavy landing
const NB=440,NK=X.peck.hits*24,ND=150,NC=NB+NK+ND,chipG=chip(),chips=new THREE.InstancedMesh(chipG,chipMat(U),NC);chipG.setAttribute('aS',new THREE.InstancedBufferAttribute(new Float32Array(NC*4).map((_,i)=>rnd(i,40)),4));chips.castShadow=chips.receiveShadow=true;chips.frustumCulled=false;sc.add(chips);
const CH=[...Array(NC)].map((_,i)=>{const ax=rv(i,43),w=5+16*rnd(i,46);if(i<NB){const d=rv(i,47),o=d.clone().multiplyScalar(.55+.45*rnd(i,50));d.y=Math.max(d.y,-.25)+.18;d.normalize();return{k:0,o,d,far:.8+2.6*Math.pow(rnd(i,51),1.5),s:.010+.042*Math.pow(rnd(i,52),3.2),ax,w};}
 if(i<NB+NK){const j=i-NB,h=Math.floor(j/24),F=FK.filter(c=>c.hit===h),c=F[j%F.length],o=c.out.clone().multiplyScalar(1.04).add(rv(i,53).multiplyScalar(.12)),v=c.out.clone().multiplyScalar(1.0+2.4*rnd(i,56)).add(rv(i,57).multiplyScalar(1.1));v.y+=.9;return{k:1,t0:TL.hits[h],o,v,s:.007+.022*Math.pow(rnd(i,60),2.4),ax,w};}
 const a=6.2832*rnd(i,61),v=new V3(Math.cos(a)*(1.4+3.2*rnd(i,62)),.6+2.2*rnd(i,63),Math.sin(a)*(1.4+3.2*rnd(i,62)));return{k:1,t0:X.lift.hitT,o:new V3(Math.cos(a)*.42,FL+.03,Math.sin(a)*.42),v,s:.007+.018*Math.pow(rnd(i,64),2.2),ax,w};});
const GR=7.84,ballistic=(c,u,p)=>{const fl=FL+c.s*.6,tl=(c.v.y+Math.sqrt(c.v.y*c.v.y+2*GR*Math.max(0,c.o.y-fl)))/GR,a=Math.min(u,tl),b=Math.max(0,u-tl),sl=.10*(1-Math.exp(-b*7));p.set(c.o.x+c.v.x*(a+sl),Math.max(fl,c.o.y+c.v.y*a-.5*GR*a*a),c.o.z+c.v.z*(a+sl));return a+sl*.6;};
// --- dust: soft cards that face the lens
const NP=130,puffG=new THREE.PlaneGeometry(1,1),puffA=new THREE.InstancedBufferAttribute(new Float32Array(NP*2),2),dU={uL:{value:new THREE.Color('#d8c3a4')},uS:{value:shC.clone().lerp(wallC,.45)},uG:{value:0},uT:{value:0}};puffG.setAttribute('aD',puffA);
const puffs=new THREE.InstancedMesh(puffG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:dU,vertexShader:`attribute vec2 aD;varying vec2 p,d,sc;varying vec3 w;void main(){p=position.xy*2.;d=aD;vec4 c0=instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);vec4 c=viewMatrix*c0;c.xy+=position.xy*s;w=c0.xyz+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y*s;gl_Position=projectionMatrix*c;}`,
 fragmentShader:NOISE+`varying vec2 p,d;varying vec3 w;uniform vec3 uL,uS;uniform float uG,uT;void main(){float r=length(p),n=fb(vec3(p*1.25+d.x*31.,d.x*17.+uT*.12)),n2=fb(vec3((p+vec2(.10,.16))*1.25+d.x*31.,d.x*17.+uT*.12));float a=smoothstep(1.,.10,r+(.50-n)*1.9)*smoothstep(1.,.66,r)*d.y*smoothstep(${(FL-.02).toFixed(3)},${(FL+.30).toFixed(3)},w.y);if(a<.003)discard;
  float li=clamp(.50+(n-n2)*3.4+p.y*.24-p.x*.16,0.,1.);vec3 c=mix(uS,uL,li)*(d.x>1.5?.92:.55);c+=vec3(1.,.50,.12)*uG*2.2*exp(-dot(w,w)*.85);gl_FragColor=vec4(c,a);}`}),NP);puffs.frustumCulled=false;puffs.renderOrder=5;sc.add(puffs);
const PF=[...Array(NP)].map((_,i)=>{const d=rv(i,70),a=6.2832*rnd(i,73);if(i<62){d.y=d.y*.7+.10;return{k:0,d,r0:.35+.4*rnd(i,74),far:.55+1.15*rnd(i,75),s:.75+1.0*rnd(i,76),a:.20+.30*rnd(i,77)};}
 if(i<62+X.peck.hits*2){const h=(i-62)>>1,F=FK.filter(c=>c.hit===h),c=F[i%F.length];return{k:1,t0:TL.hits[h],p:c.out.clone().multiplyScalar(1.12),v:c.out.clone().multiplyScalar(.5),s:.30+.25*rnd(i,78),a:.34};}
 return{k:2,t0:X.lift.hitT,c:Math.cos(a),sn:Math.sin(a),s:.42+.35*rnd(i,79),q:.7+.9*rnd(i,80),a:.32};});
// --- a person for scale, the measuring lines
const man=mk(G.man,lone(matte('#070605',.9,.30)));sc.add(man);
const gauge=new THREE.Group(),gm=new THREE.MeshBasicMaterial({color:new THREE.Color(ep.room.accent).multiplyScalar(2.4),fog:false}),bar=(w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),gm);gauge.add(m);return m;};
const jawL=bar(.018,2.3,.018),jawR=bar(.018,2.3,.018),base=bar(1,.016,.018),ticks=[...Array(26)].map((_,i)=>bar(.012,i%5===0?.17:.08,.012));sc.add(gauge);const loop=new THREE.Mesh(new THREE.RingGeometry(1.27,1.315,160,1,Math.PI/2,-2*Math.PI),new THREE.MeshBasicMaterial({color:new THREE.Color(ep.room.accent).multiplyScalar(2.4),fog:false,side:THREE.DoubleSide,transparent:true}));loop.renderOrder=7;sc.add(loop);
// --- the others: 299 more, so that 300 stand in the picture. big ones first, nobody touches anybody
const CAM_M=ep.crowdcam,OT=[];{const el=CAM_M.el*Math.PI/180,cz=CAM_M.z+CAM_M.d*Math.cos(el),cy=CAM_M.d*Math.sin(el);let k=0;const R0=[...Array(299)].map((_,i)=>i<14?.60+.36*rnd(i,90):i<66?.30+.26*rnd(i,90):.13+.17*rnd(i,90));
 for(const r of R0){for(let n=0;n<9000;n++){k++;const u=Math.pow(rnd(k,91),.90),z=2.4-u*25.0,dist=Math.hypot(cz-z,cy),hw=.1507*dist*.97-r*.55,x=(rnd(k,92)*2-1)*hw;if(Math.hypot(x,z)<1.0+r+.22||(z>0&&Math.abs(x)<.8+r&&z>1.1&&r>.3))continue;let ok=true;for(const o of OT)if((o.x-x)**2+(o.z-z)**2<(o.r+r+.03)**2){ok=false;break;}if(!ok)continue;OT.push({x,z,r,hw,i:OT.length,far:dist});break;}}
 window.CROWD=OT.length+1;}
const crowd=['b1','b2','b3'].map((n,v)=>{const Lr=OT.filter(o=>{const s=o.r/o.far;return v===(s>.034?0:s>.014?1:2);}),g=G[n].clone();g.userData=G[n].userData;const a=new Float32Array(Math.max(1,Lr.length)*4);Lr.forEach((o,i)=>{for(let j=0;j<4;j++)a[i*4+j]=rnd(o.i,95+j);});g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));const im=new THREE.InstancedMesh(g,lone(stone(U,0)),Math.max(1,Lr.length));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;sc.add(im);return{im,L:Lr.map(o=>({...o,q0:new Q4().setFromAxisAngle(rv(o.i,100),6.28*rnd(o.i,103)),sd:Math.sign(o.x)||1,ox:Math.abs(o.x)/o.hw}))};});
// --- the five of the map
const F5=[[0,-3.3,.94],[2.75,-1.6,.88],[0,-6.8,1.0],[-3.05,-5.3,.86],[-3.0,-8.5,.92]].map(([x,z,r],i)=>({x,z,r,i,dir:[[1,-.25],[1,.2],[1,-.35],[-1,.12],[-1,.12]][i],q0:new Q4().setFromAxisAngle(rv(i,110),6.28*rnd(i,113))}));
{const g=G.b1.clone(),a=new Float32Array(20);for(let i=0;i<20;i++)a[i]=rnd(i,115);g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));var five=new THREE.InstancedMesh(g,lone(stone(U,0)),5);five.castShadow=five.receiveShadow=true;five.frustumCulled=false;sc.add(five);}
// --- banana plants in rows
const PL=[];for(let r=0;r<5;r++)for(let k=-5;k<=5;k++){const z=-1.9-r*2.5+(rnd(r*20+k,120)-.5)*.6,x=(k+(r%2?.5:0))*2.05+(rnd(r*20+k,121)-.5)*.5;if(Math.abs(x)>.1507*(CAM_M.z+CAM_M.d-z)+1.2)continue;PL.push({x,z,s:.92+.34*rnd(r*20+k,122),y:6.28*rnd(r*20+k,123),v:PL.length%3,dl:r*.045+.12*rnd(r*20+k,124)});}
for(const[x,z,s]of[[-2.35,.6,1.0],[2.45,.3,1.06]])PL.push({x,z,s,y:x,v:PL.length%3,dl:.02});
const plants=[0,1,2].map(v=>{const L=PL.filter(p=>p.v===v),g=G['plant'+v].clone(),a=new Float32Array(L.length*4).map((_,i)=>rnd(i+v*99,126));g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4));const im=new THREE.InstancedMesh(g,leafMat(),L.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;sc.add(im);return{im,L};});
// --- the room; its floor carries the grid, the lines of light and the marks where balls stood
const V4=THREE.Vector4,NX=1.15,NZ=[-10.15,-9.15],SEG=[[0,0,0,-3.3],[0,-3.3,2.75,-1.6],[2.75,-1.6,0,0],[0,-6.8,-3.05,-5.3],[-3.05,-5.3,-3.0,-8.5],[-3.0,-8.5,0,-6.8],[0,1.9,0,-10.1],[0,-10.1,-.42,-9.5],[0,-10.1,.42,-9.5],[NX-.32,NZ[1],NX-.32,NZ[0]],[NX-.32,NZ[0],NX+.32,NZ[1]],[NX+.32,NZ[1],NX+.32,NZ[0]]];
const RU={wz:{value:0},grid:{value:0},seg:{value:SEG.map(s=>new V4(...s))},sk:{value:SEG.map(()=>0)},mk:{value:F5.map(f=>new V3(f.x,f.z,0))},acc:{value:new THREE.Color(ep.room.accent)},lk:{value:0}};
const room=mk(cyc(3.2),roomMat(ep.room.wall,RU),false,true);room.material.side=THREE.DoubleSide;room.position.y=FL;sc.add(room);
// --- the light
const key=new THREE.SpotLight(ep.room.light,0,0,.4,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=2;key.shadow.camera.near=2;key.shadow.camera.far=120;sc.add(key,key.target);
const dome=new THREE.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(1024,1024);dome.shadow.bias=-.0005;dome.shadow.normalBias=.03;dome.shadow.radius=3;dome.shadow.camera.near=30;dome.shadow.camera.far=100;sc.add(dome,dome.target);
const inner=new THREE.PointLight('#ffa648',0,0,1.5);inner.castShadow=true;inner.shadow.mapSize.set(1024,1024);inner.shadow.camera.near=.08;inner.shadow.camera.far=60;inner.shadow.bias=-.003;inner.shadow.radius=5;sc.add(inner);
const amb=new THREE.AmbientLight(wallC,.0);sc.add(amb);
// the glowing core has no edge: brightness falls to nothing at the rim
const orb=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;void main(){float k=max(0.,dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(3.4,1.70,.42)*pow(k,5.),1.);}'}));orb.renderOrder=6;sc.add(orb);
let S=null;
function pose(t){S=TL.state(t);obj.position.set(0,S.lift,0);obj.quaternion.setFromAxisAngle(UP,S.yaw);U.age.value=S.age;U.gold.value=S.gold;U.glow.value=S.glow;room.position.z=S.wall;RU.wz.value=S.wall;RU.grid.value=S.grid;RU.lk.value=S.end<0?clamp(S.tau/.08):0;
 ball.visible=ballS.visible=!S.pcs;
 PC.forEach((c,i)=>{const m=c.m;m.visible=S.pcs;if(!S.pcs)return;const f=S.fall-c.dl;
  if(S.end>=0||f<=0){hang(c,S.end>=0?0:S.tau,S.gap,m.position,m.quaternion);if(S.trem>0){m.position.x+=Math.sin(t*88+i*3)*.0045*S.trem;m.position.y+=Math.sin(t*79+i*5)*.0045*S.trem;}return;}
  const y0=Math.max(c.hp.y,c.ry+.02),tb=Math.sqrt(2*(y0-c.ry)/GF),u=clamp(f/tb);m.position.set(lerp(c.hp.x,c.rp.x,u),f<tb?y0-.5*GF*f*f:c.ry+Math.max(0,GF*tb*.15*(f-tb)-.5*GF*(f-tb)*(f-tb)),lerp(c.hp.z,c.rp.z,u));m.quaternion.slerpQuaternions(c.hq,c.rq,E.sin(u));
  const g=clamp((S.mend-c.dm)/(1-.22));if(g>0){const e=E.io(g);q1.copy(m.quaternion);m.position.lerp(c.o,e);m.position.y+=.75*Math.sin(Math.PI*e)*(1-.5*e);m.quaternion.slerpQuaternions(q1,q2.identity(),E.sin(g));}});
 FK.forEach(c=>{const m=c.m,u=clamp((S.rough-c.di)/(1-.30)),h=t-TL.hits[c.hit]-.035*c.di;m.visible=S.flk&&u>0;if(!m.visible)return;const e=E.out(u);
  if(h<=0){m.position.copy(c.o).addScaledVector(c.out,1.5*(1-e));m.quaternion.setFromAxisAngle(c.ax,2.2*(1-e));m.scale.setScalar(Math.max(.001,clamp(u*2.2)));return;}
  const k=ballistic({o:c.o,v:c.v,s:c.r*.55},h,m.position),sc_=1-E.in(clamp((h-.85)/.40));m.quaternion.setFromAxisAngle(c.ax,c.w*k*.55);m.scale.setScalar(Math.max(.001,sc_));if(sc_<=0)m.visible=false;});
 // small stones
 {const mend=E.in(clamp(S.mend*1.6)),K=S.cam,ka=K.az*Math.PI/180,ke=K.el*Math.PI/180,kx=Math.sin(ka)*Math.cos(ke),ky=Math.sin(ke),kz=Math.cos(ka)*Math.cos(ke),kf=K.d+(K.f||0);CH.forEach((c,i)=>{let s=c.s;if(c.k===0){if(!S.boom||S.mend>=.62||S.end>=0){chips.setMatrixAt(i,ZERO);return;}const td=Math.min(t,X.dud.t)-X.blast.t,k=1.0*(1-Math.exp(-td/.11))+.10*td;v1.copy(c.o).addScaledVector(c.d,c.far*k);v1.y=Math.max(v1.y,FL+c.s*.6);let sp=k;if(S.fall>0){v1.y=Math.max(FL+c.s*.6,v1.y-.5*GF*S.fall*S.fall);sp+=.2*S.fall;}s*=clamp(S.tau/.03)*(1-mend);q1.setFromAxisAngle(c.ax,c.w*sp*.5);}
   else{const u=t-c.t0;if(u<=0||u>1.5){chips.setMatrixAt(i,ZERO);return;}q1.setFromAxisAngle(c.ax,c.w*ballistic(c,u,v1));s*=clamp((1.5-u)/.4);}
   const o=clamp((K.ap*Math.abs(K.d-((v1.x-K.x)*kx+(v1.y-K.y)*ky+(v1.z-K.z)*kz)-kf)/kf/Math.max(s,1e-4)-1.6)/2.6);s*=1-o*o*(3-2*o);if(s<=1e-4){chips.setMatrixAt(i,ZERO);return;} // far out of focus = spread too thin to see
   chips.setMatrixAt(i,m4.compose(v1,q1,v2.set(s,s,s)));});chips.instanceMatrix.needsUpdate=true;}
 // dust
 {let any=false;PF.forEach((c,i)=>{let a=0,s=1;if(c.k===0){if(S.boom&&S.fall<.75&&S.end<0){const td=S.tau,k=.95*(1-Math.exp(-td/.13))+.075*td;v1.copy(c.d).multiplyScalar(c.r0+c.far*k);v1.y=Math.max(v1.y,FL+.25);s=c.s*(.55+.75*(1-Math.exp(-td/.35))+.10*td);a=c.a*clamp(td/.05)*(.40+.60*Math.exp(-td/1.1))*(1-clamp(S.fall/.75));}}
   else{const u=t-c.t0;if(u>0&&u<1.3){if(c.k===1){v1.copy(c.p).addScaledVector(c.v,.8*(1-Math.exp(-u/.30)));s=c.s*(.6+1.1*(1-Math.exp(-u/.25)));a=c.a*Math.exp(-u/.22)*clamp(u/.03);}else{const r=.55+c.q*1.25*(1-Math.exp(-u/.28));v1.set(c.c*r,FL+.14+.22*(1-Math.exp(-u/.4)),c.sn*r);s=c.s*(.7+1.2*(1-Math.exp(-u/.35)));a=c.a*Math.exp(-u/.42)*clamp(u/.03);}}}
   puffA.setXY(i,rnd(i,81)+(c.k?2:0),a);if(a<=.002)puffs.setMatrixAt(i,ZERO);else{any=true;puffs.setMatrixAt(i,m4.compose(v1,q1.identity(),v2.set(s,s,s)));}});puffs.visible=any;if(any){puffs.instanceMatrix.needsUpdate=true;puffA.needsUpdate=true;}dU.uG.value=S.fall<0?S.glow:S.glow*.6;dU.uT.value=t;}
 // the person
 {const m=S.man;man.visible=m.on;if(m.on){const u=E.back(clamp(m.up/.34)),d=E.in(clamp(m.down/.32)),h=S.hit>0&&S.hit<.26?.055*Math.sin(S.hit/.26*Math.PI):0;man.position.set(1.545,FL+h-1.55*(1-u)-1.7*d,.10);man.rotation.y=-.10;man.scale.setScalar(1);}}
 {const g=S.gauge;gauge.visible=g.on;if(g.on){const c=E.io(clamp(g.up/.45)),o=E.in(clamp(g.down/.3)),zz=1.03,D=S.cam.d,ce=Math.cos(S.cam.el*Math.PI/180),kk=(D-zz*ce)/D,cx=S.cam.x*(1-kk),w=(1.9+(1.012-1.9)*c+o*2.4)*kk;for(const[m,k]of[[jawL,-1],[jawR,1]]){m.position.set(cx+k*w,FL+1.15,zz);m.scale.y=clamp(g.up/.2);}base.position.set(cx,FL+.02,zz);base.scale.x=2*w;ticks.forEach((m,i)=>{const x=(i-12.5)*.08*kk;m.visible=o<=0&&Math.abs(x)<w&&clamp(g.up/.5-Math.abs(i-12.5)/28)>0;m.position.set(cx+x,FL+.02+m.geometry.parameters.height/2,zz);});}}
 // 299 others roll in from both sides, the inner ones first, and roll away again, the outer ones first
 {const r=S.roll;for(const c of crowd){c.im.visible=r.on;if(!r.on)continue;c.L.forEach((o,i)=>{const u=clamp((r.up-.62*o.ox-.22*rnd(o.i,130))/.72),d=clamp((r.down-.50*(1-o.ox)-.18*rnd(o.i,131))/.70);if(u<=0||d>=1){c.im.setMatrixAt(i,ZERO);return;}const way=(o.hw*1.06-Math.abs(o.x)+2.2*o.r+.3),dx=o.sd*way*((1-E.out(u))+d*d*1.05);
   v1.set(o.x+dx,FL+o.r*1.006,o.z);q1.setFromAxisAngle(v3.set(0,0,1),-dx/o.r).multiply(o.q0);c.im.setMatrixAt(i,m4.compose(v1,q1,v2.setScalar(o.r)));});c.im.instanceMatrix.needsUpdate=true;}}
 {const p=S.plants;for(const c of plants){c.im.visible=p.on;if(!p.on)continue;c.L.forEach((o,i)=>{const u=clamp((p.up-o.dl)/.42),d=E.in(clamp((p.down-o.dl*.4)/.34));if(u<=0||d>=1){c.im.setMatrixAt(i,ZERO);return;}const h=E.back(u)*(1-d),w=.45+.55*h;q1.setFromAxisAngle(UP,o.y).premultiply(q2.setFromAxisAngle(v3.set(0,0,1),.025*Math.sin(t*2.1+o.x+o.z)));c.im.setMatrixAt(i,m4.compose(v1.set(o.x,FL,o.z),q1,v2.set(o.s*w,Math.max(.01,o.s*h),o.s*w)));});c.im.instanceMatrix.needsUpdate=true;}}
 // five more for the map; at the end they roll away one after another and leave a dark round mark
 {const p=S.five;five.visible=p.on;F5.forEach((o,i)=>{const u=clamp((p.up-.10*i)/.72),d=clamp((p.down-.09*i)/.72),L=Math.hypot(...o.dir),dx=o.dir[0]/L,dz=o.dir[1]/L,w=8.5*((1-E.out(u))+d*d*1.08);RU.mk.value[i].z=p.on||t>X.five.t1?clamp((d-.25)/.25)*(1-clamp((t-X.glow.t-.10)/.5)):0;if(!p.on)return;if(u<=0||d>=1){five.setMatrixAt(i,ZERO);return;}
   v1.set(o.x+dx*w,FL+o.r*1.006,o.z+dz*w);q1.setFromAxisAngle(v3.set(dz,0,-dx),w/o.r).multiply(o.q0);five.setMatrixAt(i,m4.compose(v1,q1,v2.setScalar(o.r)));});five.instanceMatrix.needsUpdate=true;}
 {const r=S.ring;loop.visible=r[0]>0&&r[1]>0;if(loop.visible){loop.geometry.setDrawRange(0,6*Math.round(160*r[0]));loop.material.opacity=r[1];loop.scale.setScalar(1+.12*(1-r[1]));const a=S.cam.az*Math.PI/180,e=S.cam.el*Math.PI/180;loop.position.copy(obj.position);loop.quaternion.setFromAxisAngle(UP,a).multiply(q1.setFromAxisAngle(v3.set(1,0,0),-e));}}
 {const g=S.seg;for(let i=0;i<12;i++)RU.sk.value[i]=!g?0:i<3?g.a(i):i<6?g.b(i-3):i===6?g.n:i<9?g.ar:g.N(i-9);}
 inner.intensity=S.inner;inner.shadow.autoUpdate=S.inner>.01;if(!inner.shadow.map)inner.shadow.needsUpdate=true;orb.visible=S.inner>.01;}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const FP=960/Math.tan(15*Math.PI/180);
function view(i,n){const c=S.cam,L=S.light;const az=c.az*Math.PI/180,el=c.el*Math.PI/180;const tgt=v1.set(c.x+S.shx,c.y+S.shy,c.z);cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.d).add(tgt);cam.up.set(0,1,0);cam.lookAt(tgt);cam.updateMatrixWorld();
 const r=Math.sqrt((i+.5)/n)*c.ap,a=i*2.39996,lx=r*Math.cos(a),ly=r*Math.sin(a),f=c.d+(c.f||0);
 const right=v2.setFromMatrixColumn(cam.matrixWorld,0);cam.position.addScaledVector(right,lx);const up=v2.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(up,ly);
 const jx=hal(i+1,2)-.5,jy=hal(i+1,3)-.5;cam.setViewOffset(PW,PH,(-lx/f*FP)*SC+jx,(ly/f*FP-(c.sy??120))*SC+jy,PW,PH);
 // key light: a soft box, radius rad, sampled
 const ka=L.az*Math.PI/180,ke=L.el*Math.PI/180,ld=L.d;const kd=new V3(Math.sin(ka)*Math.cos(ke),Math.sin(ke),Math.cos(ka)*Math.cos(ke)),kr=new V3().crossVectors(UP,kd).normalize(),ku=new V3().crossVectors(kd,kr);
 const r2=Math.sqrt(hal(i+1,5))*L.rad,a2=hal(i+1,7)*6.2832;key.target.position.set(L.x,L.y,L.z);key.position.copy(key.target.position).addScaledVector(kd,ld).addScaledVector(kr,r2*Math.cos(a2)).addScaledVector(ku,r2*Math.sin(a2));key.angle=L.cone*Math.PI/180;{const s=key.shadow,c=s.camera;c.near=ld*.45;c.far=ld*2.4;c.updateProjectionMatrix();s.normalBias=Math.max(.012,1.2*2*ld*Math.tan(key.angle)/2048);}key.penumbra=1;key.intensity=L.int*Math.PI;key.target.updateMatrixWorld();
 // sky: one random direction per pass, together a soft dome in the room colour
 const u=hal(i+1,2),w=hal(i+1,3)*6.2832+.7,st=Math.sqrt(u)*.96,dy=Math.sqrt(1-st*st);dome.target.position.set(c.x,0,c.z);dome.position.set(st*Math.cos(w),dy,st*Math.sin(w)).multiplyScalar(60).add(dome.target.position);
 dome.color.copy(wallC).lerp(new THREE.Color(1,.80,.62),.25+.45*dy).multiplyScalar(1.);dome.intensity=L.fill*Math.PI;const e=S.wide?20:4.4,sh=dome.shadow.camera;if(sh.right!==e){sh.left=sh.bottom=-e;sh.right=sh.top=e;sh.updateProjectionMatrix();}
 inner.position.set(obj.position.x+(hal(i+1,5)-.5)*.22,obj.position.y+(hal(i+1,3)-.5)*.22,obj.position.z+(hal(i+1,7)-.5)*.22);orb.position.copy(obj.position);orb.scale.setScalar(.58);
 sc.environmentRotation.set(0,ka,0);sc.environmentIntensity=L.env;amb.intensity=L.amb;sc.fog.density=.016*S.fog;}
// --- film side: average, bloom, rays, tone, grain
const HF=THREE.HalfFloatType,FT=THREE.FloatType,rtO=(w,h,t=HF,o={})=>new THREE.WebGLRenderTarget(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)),{type:t,depthBuffer:false,...o});
const rt=rtO(PW,PH,HF,{depthBuffer:true}),sil=rtO(PW/2,PH/2,HF,{depthBuffer:true}),acc=rtO(PW,PH,FT),mask=rtO(PW/2,PH/2,HF,{depthBuffer:true}),r1=rtO(PW/2,PH/2),r2=rtO(PW/2,PH/2),dn=[2,4,8,16,32].map(k=>rtO(PW/k,PH/k)),upT=[2,4,8,16].map(k=>rtO(PW/k,PH/k));
const qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.Camera();qm.frustumCulled=false;qs.add(qm);
const sm=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,...o}),T=()=>({value:null});
const add=sm('uniform sampler2D t;uniform float k;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(14.));gl_FragColor=vec4(c*k,1.);}',{t:T(),k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const down=sm(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+p*vec2(-1,-1)).rgb+texture2D(t,u+p*vec2(1,-1)).rgb+texture2D(t,u+p*vec2(-1,1)).rgb+texture2D(t,u+p*vec2(1,1)).rgb;c/=8.;c=max(c-th,0.);gl_FragColor=vec4(c,1.);}`,{t:T(),p:{value:new THREE.Vector2()},th:{value:0}});
const upM=sm(`uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(t,u+p*vec2(cos(a),sin(a))*1.4).rgb;}gl_FragColor=vec4(texture2D(b,u).rgb+c/8.*k,1.);}`,{t:T(),b:T(),p:{value:new THREE.Vector2()},k:{value:.9}});
const ray=sm(`uniform sampler2D t;uniform vec2 c;uniform float len;void main(){vec2 s=(c-u)*len/64.;vec2 p=u;vec3 a=vec3(0);float w=1.,tw=0.;for(int i=0;i<64;i++){a+=texture2D(t,p).rgb*w;tw+=w;w*=.972;p+=s;}gl_FragColor=vec4(a/tw,1.);}`,{t:T(),c:{value:new THREE.Vector2()},len:{value:1}});
const fin=sm(`uniform sampler2D t,g,bl,si;uniform float k,e,sd,fl,uS;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(bl,u).rgb*.085;vec2 o=vec2(.0028,.0016);float si0=(texture2D(si,u+o).r+texture2D(si,u-o).r+texture2D(si,u+vec2(o.x,-o.y)).r+texture2D(si,u-vec2(o.x,-o.y)).r)*.25;c+=texture2D(g,u).rgb*vec3(1.,.46,.13)*k*mix(.10,1.,si0);c*=e;
 float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,uS),0.);vec3 q=c*.82;float mx=max(q.r,max(q.g,max(q.b,1e-4)));vec3 a=mix(aces(q),q/mx*aces(vec3(mx)),.28);c=pow(a,vec3(1./2.2));
 float d=length((u-vec2(.5,.46))*vec2(.85,1.));c*=1.-.25*smoothstep(.30,.80,d);
 vec2 px=floor(u*vec2(${W}.,${H}.)/1.5);float n=(h(px+sd*vec2(37.,17.))+h(px+sd*vec2(11.,71.)+9.)-1.);c+=n*.015*(1.-.5*min(l,1.4));c+=(h(u*vec2(${W}.,${H}.)+sd)-.5)/200.;gl_FragColor=vec4(c,1.);}`,{t:{value:acc.texture},si:{value:sil.texture},g:{value:r2.texture},bl:{value:upT[0].texture},k:{value:0},e:{value:1},sd:{value:0},fl:{value:0},uS:{value:ep.sat??.86}});
const pass=(m,to)=>{qm.material=m;R.setRenderTarget(to);R.render(qs,qc);};
const blk=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide,fog:false}),px=new Uint8Array(4),SHUT=.5/30;
function frame(t){pose(t);const F=NS>8&&(S.boom&&S.tau<.30||S.fall>0&&S.fall<.75||S.mend>0&&S.mend<1),N=F?3*NS:NS,SH=F?SHUT*.5:SHUT; // heavy pieces fly: three times as many renders and half the shutter, else the blur looks woven
 R.autoClear=true;R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
 for(let i=0;i<N;i++){pose(t+((i*.436+.5/N)%1-.5)*SH*(N>1?1:0));view(i,N); /* .436: the order of times that is least tied to the place on the lens */ R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);R.autoClear=false;add.uniforms.t.value=rt.texture;add.uniforms.k.value=1/N;pass(add,acc);if(i%8===7){R.setRenderTarget(null);R.getContext().readPixels(0,0,1,1,6408,5121,px);}} // short waits: a slow machine must not sit on 60 s of work at once
 R.autoClear=true;
 // bloom
 let src=acc;dn.forEach((d,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,d);src=d;});
 src=dn[4];for(let i=3;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,upT[i]);src=upT[i];}
 // rays: only the lamp seen through the holes, everything else black
 let k=0;if(S.inner>.01){pose(t);view(0,1);const bg=sc.background,sh=R.shadowMap.enabled;R.shadowMap.autoUpdate=false;sc.background=new THREE.Color(0);sc.overrideMaterial=blk;room.visible=ballS.visible=orb.visible=puffs.visible=false;blk.color.set(0);sc.background.set(0xffffff);R.setRenderTarget(sil);R.render(sc,cam);sc.background.set(0);R.setRenderTarget(mask);R.render(sc,cam);sc.overrideMaterial=null;const vis=sc.children.filter(o=>o.isLight?false:o.visible);vis.forEach(o=>o.visible=false);orb.visible=true;orb.scale.setScalar(.48);sc.background=null;R.autoClear=false;R.render(sc,cam);R.autoClear=true;vis.forEach(o=>o.visible=true);room.visible=true;ballS.visible=!S.pcs;puffs.visible=true;sc.background=bg;R.shadowMap.autoUpdate=true;
  const p=orb.position.clone().project(cam);ray.uniforms.c.value.set(p.x*.5+.5,p.y*.5+.5);ray.uniforms.t.value=mask.texture;ray.uniforms.len.value=.72;pass(ray,r1);ray.uniforms.t.value=r1.texture;ray.uniforms.len.value=.10;pass(ray,r2);k=.85*Math.min(1.6,S.inner/(ep.start.inner||1));}
 fin.uniforms.k.value=k;fin.uniforms.sd.value=Math.round(t*30)%97;fin.uniforms.e.value=S.light.exp;pass(fin,null);
 R.getContext().readPixels(0,0,1,1,6408,5121,px);
 return S;}
// --- one text at a time
document.documentElement.style.setProperty('--s',SC);const box=document.getElementById('t');box.style.color=ep.room.text;document.documentElement.style.setProperty('--hi',ep.room.accent);document.documentElement.style.setProperty('--sh',ep.room.shadow);
const TX=TL.texts.map((x,i)=>{const d=document.createElement('div');d.className='x';d.innerHTML=x.html;box.appendChild(d);const m=x.moreT;d.querySelectorAll('b').forEach(b=>{if(m)b.style.opacity=0;});return{d,m,bs:[...d.querySelectorAll('b')],t0:x.t,t1:TL.texts[i+1]?TL.texts[i+1].t:words.dur,x};});
await document.fonts.load('700 96px B');await document.fonts.ready;
window.LAYOUT=TX.filter(a=>a.x.html).map(a=>{const r=document.createRange();r.selectNodeContents(a.d);const b=r.getBoundingClientRect();return{text:a.d.innerText.replace(/\s+/g,' ').trim(),t0:+a.t0.toFixed(3),t1:+a.t1.toFixed(3),x:Math.round(b.left/SC),y:Math.round(b.top/SC),w:Math.round(b.width/SC),h:Math.round(b.height/SC),size:96};});
function text(t){TX.forEach((a,i)=>{const first=i===0,last=i===TX.length-1;const f=first?1:clamp((t-a.t0)/.12),o=last?0:clamp((t-a.t1+.06)/.08);a.d.style.opacity=t<a.t0&&!first?0:f*(1-o);if(a.m)a.bs.forEach(b=>b.style.opacity=clamp((t-a.m)/.12));a.d.style.transform=`translateY(${(1-E.out(f))*14*SC}px)`;});}
window.DUR=words.dur;window.EV=TL.ev;
window.seek=async t=>{const a=performance.now();frame(t);text(t);await new Promise(r=>requestAnimationFrame(()=>r()));return performance.now()-a;};
await window.seek(0);for(const k of['blast','dud','rough','peck','lift','rollin','plants','five'])await window.seek((k==='lift'?X.lift.hitT:X[k].t)+(k==='rollin'?1.4:.35)); // compile everything before the first frame
await window.seek(0);window.READY=true;
