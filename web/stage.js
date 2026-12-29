// One object, one coloured room, one light. Every frame is the average of N slightly different renders
// (light position, lens position, sky direction, time), which gives soft shadows, depth of field and motion blur like a film camera.
import {THREE,loadGeo,bronze,discBronze,gold,soilMat,roomMat,woodMat,yarnMat,cyc,shaft,rock,aK,holeAt} from './objects.js';
import {timeline,clamp,E} from './events.js';
const Q=new URLSearchParams(location.search),EP=Q.get('ep')||'ep01',NS=+(Q.get('n')||16),SC=+(Q.get('s')||1),W=1080,H=1920,PW=Math.round(W*SC),PH=Math.round(H*SC);
const ep=await(await fetch(`../episodes/${EP}.json`)).json(),words=await(await fetch(`../out/${EP}.words.json`)).json(),TL=timeline(ep,words),G=await loadGeo(),DISC=ep.object==='disc',GD=DISC?await loadGeo('disc'):null;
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
// --- the object
const amt=ep.patina??.50,HU={hb:{value:1},clean:{value:0},fn:{value:new THREE.Vector3(0,1,0)},fu:{value:new THREE.Vector3(1,0,0)},fr:{value:.3},run:{value:-9},rk:{value:0}},OFF={value:-999},matB=bronze({amount:amt,...HU}),matS=soilMat(),shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
const obj=new THREE.Group();sc.add(obj);
const mk=(g,m,c=true,r=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=c;o.receiveShadow=r;return o;};
const DU={mud:{value:1},holes:{value:0},gr:{value:0},lift:{value:0}},hero=mk(DISC?GD.disc:G.hero,DISC?discBronze(DU):matB,false,true);obj.add(hero);const heroS=mk(DISC?GD.discS:G.shadow,shadowOnly,true,false);obj.add(heroS);if(DISC)hero.material.side=THREE.DoubleSide;
const PT=[];if(DISC){const addP=(name,g,sx=1,i=0)=>{const o=g.userData.o,m=mk(g,gold(DU,[o[0],o[1]]),true,true);m.material.side=THREE.DoubleSide;m.scale.x=sx;m.material.customUni=1;obj.add(m);PT.push({name,m,o:new THREE.Vector3(...o),sx,i});};
 for(const n of['sun','crescent','arcR','boat'])addP(n,GD[n]);addP('arcL',GD.arcR,-1);for(let i=0;i<GD.meta.dots;i++)addP('dots',GD['dot'+i],1,i);}
// ep02: small lamps behind the punched holes, and the setting sun that runs along the band and draws the angle
const HL=[],sunM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{an:{value:0},lo:{value:0},hi:{value:0},k:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float an,lo,hi,k;void main(){float r=length(p),a=atan(p.y,p.x)-.02;vec2 d=vec2(cos(an+.02),sin(an+.02));float D=length(p-d*.925);float o=7.*smoothstep(.062,.050,D)+1.5*exp(-pow(D/.12,2.))+.18*exp(-pow(D/.26,2.));
  float in_=smoothstep(.90,.88,r);o+=in_*step(0.,dot(p,d))*1.3*exp(-pow((p.x*d.y-p.y*d.x)/.0075,2.));o+=in_*.16*smoothstep(lo-.01,lo+.01,a)*smoothstep(hi+.01,hi-.01,a);
  for(int i=0;i<2;i++){float b=(i==0?lo:hi)+.02;vec2 e=vec2(cos(b),sin(b));o+=in_*step(0.,dot(p,e))*.45*exp(-pow((p.x*e.y-p.y*e.x)/.005,2.));}
  gl_FragColor=vec4(vec3(1.,.66,.22)*o*k,1.);}`}),sunP=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.8),sunM);
if(DISC){sunP.position.z=.075;obj.add(sunP);const mt=new THREE.MeshBasicMaterial({color:new THREE.Color(3.6,1.9,.5),fog:false}),cg=new THREE.CircleGeometry(.031,16);const hq=new THREE.PlaneGeometry(2,2),hm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float d=length(p),k=max(0.,1.-d);float st=exp(-abs(p.x)*22.)+exp(-abs(p.y)*22.);gl_FragColor=vec4(vec3(1.,.60,.18)*(1.5*k*k*k+2.2*st*k*k),1.);}'});for(let j=0;j<39;j++){const[x,y,o]=holeAt(j),m=new THREE.Mesh(cg,mt);m.position.set(x,y,-.055);m.userData.o=o;obj.add(m);HL.push(m);const h=new THREE.Mesh(hq,hm);h.position.set(x,y,.052);h.userData.o=o;h.userData.halo=1;obj.add(h);HL.push(h);}}
const room=mk(cyc(3.2),roomMat(ep.room.wall),false,true);room.material.side=THREE.DoubleSide;room.position.y=FL;sc.add(room);
// soil pieces + crumbs
const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
const soil=new THREE.Group();sc.add(soil);const PC=[];
for(let i=0;i<G.meta.soil;i++){const g=G['s'+i],o=new V3(...g.userData.o),m=mk(g,matS);soil.add(m);
 const dir=o.clone().normalize();dir.y=Math.max(dir.y,-.25)+.30+.25*rnd(i,1);dir.z+=.55;dir.x*=1.15;dir.normalize();
 PC.push({m,o,v:dir.multiplyScalar(5.2+4.2*rnd(i,2)),ax:new V3(rnd(i,3)-.5,rnd(i,4)-.5,rnd(i,5)-.5).normalize(),w:4+9*rnd(i,6)});}
const NCR=900,crumbs=new THREE.InstancedMesh(rock(),matS,NCR);crumbs.castShadow=crumbs.receiveShadow=true;crumbs.frustumCulled=false;sc.add(crumbs);
const CR=[];for(let i=0;i<NCR;i++){const p=PC[Math.floor(rnd(i,7)*PC.length)],o=p.o.clone().add(new V3(rnd(i,8)-.5,rnd(i,9)-.5,rnd(i,10)-.5).multiplyScalar(.42)),d=o.clone().normalize();d.y=Math.abs(d.y)*.5+.35+.9*rnd(i,11);d.z+=.35;d.normalize();
 CR.push({o,v:d.multiplyScalar(1.6+6.5*Math.pow(rnd(i,12),1.6)),s:.010+.040*Math.pow(rnd(i,13),3.2),ax:new V3(rnd(i,14)-.5,rnd(i,15)-.5,rnd(i,16)-.5).normalize(),w:5+18*rnd(i,17)});}
// crowd: 129 more. rows widen with distance so that every one is in the picture
const crowd=[];{const list=[];let c=0;const z0=-2.6;for(let r=0;c<129;r++){const z=z0-r*2.35,dist=10.6-z,w=.3014*dist*1.02,n=Math.max(2,Math.round(w/(2.25+.018*r)));for(let k=0;k<n&&c<129;k++){let x=(k-(n-1)/2)*(w/n)*1.0+(rnd(c,20)-.5)*.35;if(r<1)x+=Math.sign(x)*.45;list.push({x,z:z+(rnd(c,21)-.5)*.7,s:.55+.5*rnd(c,22),r,y:rnd(c,23)*6.28,v:c%4,tilt:c%3,far:r>5});c++;}}
 crowd.rows=list[list.length-1].r+1;crowd.zm=Math.min(...list.map(a=>a.z));
 for(const far of[false,true])for(let v=0;v<4;v++){const L=list.filter(a=>a.far===far&&a.v===v);if(!L.length)continue;const mt=bronze({amount:[.40,.56,.48,.62][v],bare:[0xC08A4A,0xB07A3E,0xC99a5a,0xA8743E][v],patina:[0x3F8A6E,0x357a66,0x4c9576,0x3a7f72][v],off:OFF});
  const im=new THREE.InstancedMesh(G[(far?'f':'n')+v],mt,L.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;sc.add(im);crowd.push({im,L});}}
const small=mk(G.m1,bronze({amount:.42})),large=mk(G.m2,bronze({amount:.56}));sc.add(small,large);
// measuring gauge: two thin lines of light with a scale between them
const gauge=new THREE.Group(),gm=new THREE.MeshBasicMaterial({color:new THREE.Color(ep.room.accent).multiplyScalar(2.6),fog:false}),bar=(w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),gm);gauge.add(m);return m;};
const jawL=bar(.018,2.5,.018),jawR=bar(.018,2.5,.018),base=bar(1,.014,.018),ticks=[...Array(23)].map((_,i)=>bar(.012,i%5===1?.17:.09,.012));sc.add(gauge);
const stick=mk(shaft(),woodMat());sc.add(stick);
// yarn: tube rebuilt from its centre line
const YN=900,YS=7,yarn=mk(new THREE.BufferGeometry(),yarnMat());{const p=new Float32Array(YN*YS*3),ix=[];const k=new Float32Array(YN*YS*2);yarn.geometry.setAttribute('position',new THREE.BufferAttribute(p,3));yarn.geometry.setAttribute('normal',new THREE.BufferAttribute(p.slice(),3));yarn.geometry.setAttribute('aK',new THREE.BufferAttribute(k,2));
 for(let i=0;i<YN-1;i++)for(let j=0;j<YS;j++){const a=i*YS+j,b=i*YS+(j+1)%YS;ix.push(a,a+YS,b,b,a+YS,b+YS);}yarn.geometry.setIndex(ix);yarn.material.side=THREE.DoubleSide;yarn.frustumCulled=false;sc.add(yarn);}
// --- the light
const key=new THREE.SpotLight(ep.room.light,0,0,.4,1,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=2;key.shadow.camera.near=2;key.shadow.camera.far=120;sc.add(key,key.target);
const dome=new THREE.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(1024,1024);dome.shadow.bias=-.001;dome.shadow.normalBias=.03;dome.shadow.radius=3;dome.shadow.camera.near=1;dome.shadow.camera.far=140;sc.add(dome,dome.target);
const inner=new THREE.PointLight('#ffa648',0,0,1.5);inner.castShadow=true;inner.shadow.mapSize.set(1024,1024);inner.shadow.camera.near=.08;inner.shadow.camera.far=60;inner.shadow.bias=-.003;inner.shadow.radius=5;sc.add(inner);
const amb=new THREE.AmbientLight(wallC,.0);sc.add(amb);
const orb=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshBasicMaterial({color:new THREE.Color(5.5,2.5,.62),fog:false}));sc.add(orb);
// --- pose of everything at time t
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),m4=new THREE.Matrix4(),v1=new V3(),v2=new V3(),UP=new V3(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0);
function fly(p,tau,floor){const g=-9.5;v1.copy(p.v).multiplyScalar(tau);v1.y+=.5*g*tau*tau;v1.add(p.o);if(v1.y<floor){v1.y=floor;}return v1;}
let KN=null;
function yarnLine(k,yaw,pose){ // centre line in world space
 const pts=[],T=G.meta.V.filter(v=>v[1]>.79),A=T.map(v=>Math.atan2(v[2],v[0])).sort((a,b)=>a-b),rr=.612,rk=.082;
 const loop=u=>{ // u in turns (positive), hull around five necks
  const a=u*2*Math.PI+k.a0-A[0],s=2*Math.PI/5,i=Math.floor(a/s),f=a/s-i,a0=A[0]+i*s;// between neck i and i+1
  const w=.17;let x,z;const cx=Math.cos(a0),cz=Math.sin(a0),dx=Math.cos(a0+s),dz=Math.sin(a0+s);const mid=a0+s/2,nx=Math.cos(mid),nz=Math.sin(mid);
  if(f<w){const pv=a0-s/2,b=pv+(mid-pv)*(.5+.5*f/w);x=cx*rr+Math.cos(b)*rk;z=cz*rr+Math.sin(b)*rk;}
  else if(f>1-w){const nxm=mid+s,b=mid+(nxm-mid)*(.5*(f-1+w)/w);x=dx*rr+Math.cos(b)*rk;z=dz*rr+Math.sin(b)*rk;}
  else{const h=(f-w)/(1-2*w);const sag=1-.045*Math.sin(Math.PI*h)*(1-k.tight);x=(cx*rr+nx*rk)*(1-h)+(dx*rr+nx*rk)*h;z=(cz*rr+nz*rk)*(1-h)+(dz*rr+nz*rk)*h;x*=sag;z*=sag;}
  return [x,z,f<w||f>1-w?0:Math.sin(Math.PI*(f-w)/(1-2*w))];};
 const have=k.turns,off=Math.max(0,k.off),sp=new V3(3.6,-.35,3.4);
 const n=YN-140,rotY=yaw;let last=null;
 for(let i=0;i<n;i++){const u=have*i/(n-1);const [x,z,sg]=loop(u);let y=.785+.034*u+.006*Math.sin(u*17.)-sg*(.075+.03*Math.sin(u*23.))*(1-k.tight*.62);const loose=1+.05*(1-k.tight)*Math.sin(u*9.)*(k.a>.98?1:.4);
  const c=Math.cos(rotY),s=Math.sin(rotY);let px=(x*loose)*c+(z*loose)*s,pz=-(x*loose)*s+(z*loose)*c,py=y;
  px=px*pose.s+pose.x;py=py*pose.s+pose.y;pz=pz*pose.s+pose.z;
  if(off>0){const up=E.out(clamp(off/.22)),fl=Math.max(0,off-.16-.13*(.5+.5*Math.sin(u*9.+1.))-.10*(1-i/(n-1))),q=clamp(fl/.5),ra=Math.hypot(px,pz)||1,ro=1.34+.30*Math.sin(u*5.3+1.)+.16*Math.sin(u*13.);const w=E.sin(clamp(off/.45));px+=px/ra*(ro-ra)*w+.16*Math.sin(u*15.+off*5.)*w;pz+=pz/ra*(ro-ra)*w+.16*Math.cos(u*12.+off*4.)*w;py+=up*(.30+.10*Math.sin(u*7.)+.06*Math.sin(u*19.));py=Math.max(FL+.03+.02*Math.abs(Math.sin(u*3.)),py-6.2*fl*fl);}
  pts.push([px,py,pz]);}
 last=pts[n-1];const pull=off>0?off*off*6:0,dr=off>0?Math.min(1,off*off*3.2):0;for(let i=1;i<=140;i++){const f=i/140,e=[sp.x+pull,sp.y+(FL+.03-sp.y)*dr,sp.z];pts.push([last[0]+(e[0]-last[0])*f,last[1]+(e[1]-last[1])*f-.34*Math.sin(Math.PI*f)*(1-k.tight*.62)*(1-dr),last[2]+(e[2]-last[2])*f]);}
 return pts;}
const YR=.0195;
function setYarn(pts){const P=yarn.geometry.attributes.position,Nn=yarn.geometry.attributes.normal,K=yarn.geometry.attributes.aK;let len=0;const t=new V3(),a=new V3(0,1,0),b=new V3();
 for(let i=0;i<YN;i++){const p=pts[i],q=pts[Math.min(YN-1,i+1)],o=pts[Math.max(0,i-1)];t.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]);const L=t.length()||1e-6;t.multiplyScalar(1/L);len+=L*.5;b.crossVectors(t,UP).normalize();a.crossVectors(b,t).normalize();
  for(let j=0;j<YS;j++){const w=j/YS*6.2832,c=Math.cos(w),s=Math.sin(w),n=i*YS+j;const x=b.x*c+a.x*s,y=b.y*c+a.y*s,z=b.z*c+a.z*s;P.setXYZ(n,p[0]+x*YR,p[1]+y*YR,p[2]+z*YR);Nn.setXYZ(n,x,y,z);K.setXY(n,len,j/YS);}}
 P.needsUpdate=Nn.needsUpdate=K.needsUpdate=true;}
function discPose(t){DU.mud.value=S.mud;DU.holes.value=S.holes;DU.gr.value=S.gr;DU.lift.value=S.lift;HL.forEach(m=>{m.visible=S.back>0&&m.userData.o<S.holes;m.scale.setScalar(Math.max(.01,S.back*(m.userData.halo?.055+.15*Math.exp(-(S.holes-m.userData.o)/6):1)));});sunP.visible=!!S.trace;if(S.trace){sunM.uniforms.an.value=S.trace.an;sunM.uniforms.lo.value=S.trace.lo;sunM.uniforms.hi.value=S.trace.hi;sunM.uniforms.k.value=S.trace.k;}const arc=S.part('arcR',0,1).v;
 for(const p of PT){const a=S.part(p.name,p.i,32),m=p.m,un=m.material.userData.u;m.visible=a.v>.002&&!(p.name==='dots'&&p.i>=30&&arc>.9);const away=1-a.v;m.position.copy(p.o);m.position.z+=.55*away;if(p.name==='arcR')m.position.x+=.5*away;if(p.name==='arcL'){m.position.x-=.5*away;m.position.z-=.05*(1-S.left);if(S.left<=0)m.visible=false;}if(p.name==='boat')m.position.y-=.35*away;
  const s=p.name==='dots'||p.name==='sun'?Math.max(.001,a.v):Math.max(.001,.6+.4*a.v);m.scale.set(s*p.sx,s,s);m.rotation.set(0,0,0);
  if(p.name==='boat'){const c=v1.set(.02,-.62,0),r=S.rock+Math.PI*S.flip;const x=-c.x,y=-c.y;m.rotation.z=r;m.position.x+=c.x+x*Math.cos(r)-y*Math.sin(r)-S.rock*.5;m.position.y+=c.y+x*Math.sin(r)+y*Math.cos(r)+.12*Math.sin(Math.PI*S.flip)-.12*S.flip;m.position.z+=.05*S.flip+Math.abs(S.rock)*.12;m.position.y+=Math.min(.10,Math.abs(S.rock)*.7);}
  if(!un)continue;un.uGlow.value=(a.hit>=0?1.5*Math.exp(-a.hit/.32):0)+(p.name==='boat'?.0:0);un.uSg.value=1;const tr=S.trace,on=tr&&(p.name==='arcR'||p.name==='arcL');un.uTk.value=on?tr.k:0;if(on){un.uTr.value=tr.an;un.uLo.value=tr.lo;un.uHi.value=tr.hi;}}}
let S=null;const GL=1.5;const opos=(p,o)=>o.set(p.x-p.piv*GL*Math.sin(p.tz),p.y+p.piv*GL*(Math.cos(p.tz)-1),p.z);
function pose(t){S=TL.state(t);const p=S.pose;
 opos(p,obj.position);obj.scale.setScalar(p.s);q1.setFromAxisAngle(UP,S.yaw);q2.setFromEuler(new THREE.Euler(p.tx,0,p.tz));obj.quaternion.copy(q2).multiply(q1);
 if(p.s<1)obj.position.y+=FL*(1-p.s); // a smaller one still stands on the floor
 room.position.z=S.wall;
 // soil
 soil.visible=crumbs.visible=S.soilOn;if(S.soilOn){const tr=S.trem;PC.forEach((c,i)=>{c.m.position.copy(fly(c,S.tau,FL-3));const k=S.tau>0?0:tr*tr*.05;c.m.position.addScaledVector(c.v,k*.16);c.m.position.x+=Math.sin(t*91+i*3)*.006*tr;c.m.position.y+=Math.sin(t*83+i*5)*.006*tr;c.m.quaternion.setFromAxisAngle(c.ax,c.w*S.tau);});
  CR.forEach((c,i)=>{const s=c.s*clamp(S.tau/.05)*clamp((2.2-S.tau)/.9);if(s<=0){crumbs.setMatrixAt(i,ZERO);return;}const f=fly(c,S.tau,FL+c.s*.7);const st=Math.min(S.tau,(c.v.y+Math.sqrt(c.v.y*c.v.y+19*Math.max(0,c.o.y-FL)))/9.5);if(S.tau>st){f.x=c.o.x+c.v.x*(st+.12*(1-Math.exp(-(S.tau-st)*6)));f.z=c.o.z+c.v.z*(st+.12*(1-Math.exp(-(S.tau-st)*6)));}m4.compose(f,q1.setFromAxisAngle(c.ax,c.w*st),v2.set(s,s,s));crumbs.setMatrixAt(i,m4);});crumbs.instanceMatrix.needsUpdate=true;}
 if(DISC)discPose(t);
 // crowd
 const M=S.mult;for(const c of crowd){c.im.visible=M.on;if(!M.on)continue;c.L.forEach((a,i)=>{const u=clamp((M.up-.06-a.r/crowd.rows*.62-.05*rnd(i,31))/.30),dn=clamp((M.down-(a.r/crowd.rows)*.15)/.32);const h=E.back(u)*(1-E.in(dn));if(u<=0||dn>=1){c.im.setMatrixAt(i,ZERO);return;}
   v1.set(a.x,FL+1.006*a.s-2.3*a.s*(1-h),a.z);q1.setFromAxisAngle(UP,a.y+.28*t);{const w=M.wave-(-a.z)*.022;if(w>0&&w<.42)v1.y+=.55*Math.sin(w/.42*Math.PI);}m4.compose(v1,q1,v2.setScalar(a.s));c.im.setMatrixAt(i,m4);});c.im.instanceMatrix.needsUpdate=true;}
 {const M=S.mult,f=M.on?clamp((M.up-.1)/.4)*(1-clamp((M.down+.05)/.3)):0;HU.hb.value=1+1.35*f;OFF.value=M.on&&M.off>0?crowd.zm-1+(-1.2-crowd.zm+1)*M.off:-999;HU.clean.value=S.clean;const r=S.run;HU.rk.value=r&&r.f>0&&r.f<1.5?clamp(r.f/.12)*clamp((1.5-r.f)/.4):0;
  if(HU.rk.value>0){if(!HU.i){const s0=TL.state(r.t0),vd=new V3(.55,.35,.75),qy=new THREE.Quaternion().setFromAxisAngle(UP,s0.yaw);let b=-9;G.meta.N.forEach((n,i)=>{if(i<2)return;const d=new V3(...n).applyQuaternion(qy).dot(vd);if(d>b){b=d;HU.i=i;}});const n=new V3(...G.meta.N[HU.i]);HU.fn.value.copy(n);HU.fu.value.crossVectors(UP,n).normalize().negate();HU.fr.value=G.meta.holes[HU.i]+.069;}HU.run.value=-Math.PI+2*Math.PI*Math.min(1,r.f);}}
 // three sizes
 const Z=S.sizes;small.visible=large.visible=Z.on;if(Z.on){const f=(d,s)=>E.back(clamp((Z.up-d)/.34))*(1-E.in(clamp(Z.down/.3)));for(const[m,x,z,s,d]of[[small,-1.40,1.15,.40,0],[large,.80,-1.75,1.18,.42]]){const h=f(d,s);m.scale.setScalar(s);m.position.set(x,FL+1.006*s-2.4*s*(1-h),z);m.quaternion.setFromAxisAngle(UP,-.5*S.yaw+x);}}
 let g=S.gauge;const rc=S.recap;if(rc&&rc.i===0)g={on:true,up:rc.u*4,down:rc.u-(rc.step-.07)};gauge.visible=g.on;if(g.on){const c=E.io(clamp(g.up/.55)),o=E.in(clamp(g.down/.3)),w=2.1+(1.135-2.1)*c+o*2.4,zz=1.02;for(const[m,k]of[[jawL,-1],[jawR,1]]){m.position.set(k*w,FL+1.25,zz);m.scale.y=clamp(g.up/.2);}base.position.set(0,FL+.02,zz);base.scale.x=2*w;ticks.forEach((m,i)=>{const x=(i-11)*.1;m.visible=Math.abs(x)<w-.02&&o<=0&&clamp(g.up/.5-Math.abs(i-11)/22)>0;m.position.set(x,FL+.02+m.geometry.parameters.height/2,zz);});}
 // handle: goes through two holes, one swing, falls off
 const h=S.handle;stick.visible=h.on;if(rc&&rc.i===1){const a=E.back(clamp(rc.u/.14));stick.visible=true;stick.quaternion.setFromAxisAngle(new V3(1,0,0),Math.PI);stick.position.set(obj.position.x,obj.position.y-.5+1.1*(1-a),obj.position.z);}
 if(h.on){const inn=E.out(clamp(h.a/.16)),ax=v2.set(0,1,0).applyQuaternion(obj.quaternion).clone();
  if(h.drop<=0){stick.quaternion.copy(q2);stick.position.copy(obj.position).addScaledVector(ax,-3.2*(1-inn));}
  else{const d=h.drop,g=-10;const ax0=new V3(0,1,0).applyQuaternion(q2.setFromEuler(new THREE.Euler(h.tx0??.1,0,h.tz0??-.6)));const st=.0;
   // slides out along its axis, then falls and bounces
   const sl=E.in(clamp(d/.20))*1.9;const base=KN||(KN={});const p0=base.p||(base.p=(()=>{const s0=TL.state(TL.at(TL.handle.drop)-1e-4),e=new THREE.Euler(s0.pose.tx,0,s0.pose.tz);return{pos:opos(s0.pose,new V3()),q:new THREE.Quaternion().setFromEuler(e),tz:s0.pose.tz,tx:s0.pose.tx};})());
   const axis=new V3(0,1,0).applyQuaternion(p0.q);stick.position.copy(p0.pos).addScaledVector(axis,-sl);const f=Math.max(0,d-.14);
   // vertical: fall with two bounces of the centre
   const fl=FL+.15,y0=stick.position.y-.7*axis.y;let y=y0+.5*g*f*f,tb=Math.sqrt(Math.max(0,2*(y0-fl)/-g)),rot=0;const rest=f>tb;if(rest){let e=f-tb,vv=-g*tb*.38,yy=0;for(let b=0;b<3;b++){const T=2*vv/-g;if(e<T){yy=vv*e+.5*g*e*e;break;}e-=T;vv*=.4;}y=fl+yy;}
   const lie=E.out(clamp(f/(tb+.10)));const ang=p0.tz+( -Math.PI/2-p0.tz)*lie;stick.quaternion.setFromEuler(new THREE.Euler(p0.tx*(1-lie),.86*lie,ang));
   const ax2=new V3(0,1,0).applyQuaternion(stick.quaternion);const cx=stick.position.x-.7*axis.x,cz=stick.position.z-.7*axis.z,go=Math.max(0,f-tb-.12),rl=.25*go+2.9*go*go,pd=new V3(-ax2.z,0,ax2.x).normalize();if(pd.z<0)pd.negate();stick.position.x=cx+(-.40-cx)*lie+ax2.x*.52+pd.x*rl;stick.position.y=y+ax2.y*.52;stick.position.z=cz+(1.25-cz)*lie+ax2.z*.52+pd.z*rl;stick.rotateY(rl/.14);}}
 // yarn
 let k=S.knit;if(rc&&rc.i===2)k={on:true,a:1,tight:0,off:-1,turns:.3+1.9*E.out(clamp(rc.u/.3)),a0:-.68+S.yaw};yarn.visible=k.on&&k.a>0;if(yarn.visible)setYarn(yarnLine(k,S.yaw,p));
 // light inside
 inner.intensity=S.inner;inner.shadow.autoUpdate=S.inner>.01;if(!inner.shadow.map)inner.shadow.needsUpdate=true;orb.visible=S.inner>.01;}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
const FP=960/Math.tan(15*Math.PI/180);
function view(i,n){const c=S.cam,L=S.light;const az=c.az*Math.PI/180,el=c.el*Math.PI/180;const tgt=v1.set(c.x,c.y,c.z);cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(c.d).add(tgt);cam.up.set(0,1,0);cam.lookAt(tgt);cam.updateMatrixWorld();
 const r=Math.sqrt((i+.5)/n)*c.ap,a=i*2.39996,lx=r*Math.cos(a),ly=r*Math.sin(a),f=c.d+(c.f||0);
 const right=v2.setFromMatrixColumn(cam.matrixWorld,0);cam.position.addScaledVector(right,lx);const up=v2.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(up,ly);
 const jx=hal(i+1,2)-.5,jy=hal(i+1,3)-.5;cam.setViewOffset(PW,PH,(-lx/f*FP)*SC+jx,(ly/f*FP-(c.sy??120))*SC+jy,PW,PH);
 // key light: a soft box, radius rad, sampled
 const ka=L.az*Math.PI/180,ke=L.el*Math.PI/180,ld=L.d;const kd=new V3(Math.sin(ka)*Math.cos(ke),Math.sin(ke),Math.cos(ka)*Math.cos(ke)),kr=new V3().crossVectors(UP,kd).normalize(),ku=new V3().crossVectors(kd,kr);
 const r2=Math.sqrt(hal(i+1,5))*L.rad,a2=hal(i+1,7)*6.2832;key.target.position.set(L.x,L.y,L.z);key.position.copy(key.target.position).addScaledVector(kd,ld).addScaledVector(kr,r2*Math.cos(a2)).addScaledVector(ku,r2*Math.sin(a2));key.angle=L.cone*Math.PI/180;key.penumbra=1;key.intensity=L.int*Math.PI;key.target.updateMatrixWorld();
 // sky: one random direction per pass, together a soft dome in the room colour
 const u=hal(i+1,2),w=hal(i+1,3)*6.2832+.7,st=Math.sqrt(u)*.96,dy=Math.sqrt(1-st*st);dome.target.position.set(c.x,0,c.z-(S.mult.on?9:0));dome.position.set(st*Math.cos(w),dy,st*Math.sin(w)).multiplyScalar(60).add(dome.target.position);
 dome.color.copy(wallC).lerp(new THREE.Color(1,.80,.62),.25+.45*dy).multiplyScalar(1.);dome.intensity=L.fill*Math.PI;const e=S.mult.on?22:4.2,sh=dome.shadow.camera;if(sh.right!==e){sh.left=sh.bottom=-e;sh.right=sh.top=e;sh.updateProjectionMatrix();}
 inner.position.set(obj.position.x+(hal(i+1,5)-.5)*.22,obj.position.y+(hal(i+1,3)-.5)*.22,obj.position.z+(hal(i+1,7)-.5)*.22);orb.position.copy(obj.position);orb.scale.setScalar(.17);
 sc.environmentRotation.set(0,ka,0);sc.environmentIntensity=L.env;amb.intensity=L.amb;sc.fog.density=S.mult.on?.020*clamp(S.mult.up/.3)*(1-clamp(S.mult.down/.4)):0;}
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
 vec2 px=floor(u*vec2(${W}.,${H}.)/1.5);float n=(h(px+sd*vec2(37.,17.))+h(px+sd*vec2(11.,71.)+9.)-1.);c+=n*.015*(1.-.5*l);c+=(h(u*vec2(${W}.,${H}.)+sd)-.5)/200.;gl_FragColor=vec4(c,1.);}`,{t:{value:acc.texture},si:{value:sil.texture},g:{value:r2.texture},bl:{value:upT[0].texture},k:{value:0},e:{value:1},sd:{value:0},fl:{value:0},uS:{value:ep.sat??.86}});
const pass=(m,to)=>{qm.material=m;R.setRenderTarget(to);R.render(qs,qc);};
const blk=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide,fog:false}),px=new Uint8Array(4),SHUT=.5/30;
function frame(t){R.autoClear=true;R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
 for(let i=0;i<NS;i++){pose(t+((i*0.61803398875)%1-.5)*SHUT*(NS>1?1:0));view(i,NS);R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);R.autoClear=false;add.uniforms.t.value=rt.texture;add.uniforms.k.value=1/NS;pass(add,acc);}
 R.autoClear=true;
 // bloom
 let src=acc;dn.forEach((d,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(1/src.width,1/src.height);down.uniforms.th.value=i?0:.9;pass(down,d);src=d;});
 src=dn[4];for(let i=3;i>=0;i--){upM.uniforms.t.value=src.texture;upM.uniforms.b.value=dn[i].texture;upM.uniforms.p.value.set(1/src.width,1/src.height);pass(upM,upT[i]);src=upT[i];}
 // rays: only the lamp seen through the holes, everything else black
 let k=0;if(S.inner>.01){pose(t);view(0,1);const bg=sc.background,sh=R.shadowMap.enabled;R.shadowMap.autoUpdate=false;sc.background=new THREE.Color(0);sc.overrideMaterial=blk;room.visible=heroS.visible=orb.visible=false;blk.color.set(0);sc.background.set(0xffffff);R.setRenderTarget(sil);R.render(sc,cam);sc.background.set(0);R.setRenderTarget(mask);R.render(sc,cam);sc.overrideMaterial=null;const vis=sc.children.filter(o=>o.isLight?false:o.visible);vis.forEach(o=>o.visible=false);orb.visible=true;orb.scale.setScalar(.34);sc.background=null;R.autoClear=false;R.render(sc,cam);R.autoClear=true;vis.forEach(o=>o.visible=true);room.visible=heroS.visible=true;sc.background=bg;R.shadowMap.autoUpdate=true;
  const p=orb.position.clone().project(cam);ray.uniforms.c.value.set(p.x*.5+.5,p.y*.5+.5);ray.uniforms.t.value=mask.texture;ray.uniforms.len.value=.72;pass(ray,r1);ray.uniforms.t.value=r1.texture;ray.uniforms.len.value=.10;pass(ray,r2);k=.85*Math.min(1.6,S.inner/(ep.start.inner||1));}
 fin.uniforms.k.value=k;fin.uniforms.sd.value=Math.round(t*30)%97;fin.uniforms.e.value=S.light.exp;pass(fin,null);
 R.getContext().readPixels(0,0,1,1,6408,5121,px);
 return S;}
// --- one text at a time
document.documentElement.style.setProperty('--s',SC);const box=document.getElementById('t');box.style.color=ep.room.text;document.documentElement.style.setProperty('--hi',ep.room.accent);
const TX=TL.texts.map((x,i)=>{const d=document.createElement('div');d.className='x';d.innerHTML=x.html;box.appendChild(d);const m=x.moreT;d.querySelectorAll('b').forEach(b=>{if(m)b.style.opacity=0;});return{d,m,bs:[...d.querySelectorAll('b')],t0:x.t,t1:TL.texts[i+1]?TL.texts[i+1].t:words.dur,x};});
await document.fonts.load('700 96px B');await document.fonts.ready;
window.LAYOUT=TX.filter(a=>a.x.html).map(a=>{const r=document.createRange();r.selectNodeContents(a.d);const b=r.getBoundingClientRect();return{text:a.d.innerText.replace(/\s+/g,' ').trim(),t0:+a.t0.toFixed(3),t1:+a.t1.toFixed(3),x:Math.round(b.left/SC),y:Math.round(b.top/SC),w:Math.round(b.width/SC),h:Math.round(b.height/SC),size:96};});
function text(t){TX.forEach((a,i)=>{const first=i===0,last=i===TX.length-1;const f=first?1:clamp((t-a.t0)/.12),o=last?0:clamp((t-a.t1+.06)/.08);a.d.style.opacity=t<a.t0&&!first?0:f*(1-o);if(a.m)a.bs.forEach(b=>b.style.opacity=clamp((t-a.m)/.12));a.d.style.transform=`translateY(${(1-E.out(f))*14*SC}px)`;});}
window.DUR=words.dur;window.EV=TL.ev;
window.seek=async t=>{const a=performance.now();frame(t);text(t);await new Promise(r=>requestAnimationFrame(()=>r()));return performance.now()-a;};
await window.seek(0);for(const e of TL.ev.filter(e=>['multiply','sizes','handle','thread'].includes(e.do)))await window.seek(e.t+.4); // compile everything before the first frame
await window.seek(0);window.READY=true;
