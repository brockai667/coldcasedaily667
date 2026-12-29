// Only for machines without a graphics card. The processor colours at least a block of 4x2 points for every triangle, and our big meshes have
// triangles of one or two points, so every point was coloured five times. Here a big mesh is first drawn with its own vertex shader into textures
// (everything that the vertex shader hands over to the colours), and then every visible point is coloured exactly once, by the author's own shader.
import * as THREE from './three.module.js';
const NV={float:1,vec2:2,vec3:3,vec4:4},XY='xyzw',C=THREE.ShaderChunk,LIB=THREE.ShaderLib.physical,BASE=['vViewPosition.x','vViewPosition.y','vViewPosition.z'];
const plain=m=>m&&m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.transparent&&!m.wireframe&&!m.flatShading&&!m.vertexColors&&!m.alphaTest&&!m.alphaHash&&m.side!==THREE.BackSide&&m.blending===THREE.NormalBlending&&m.depthTest&&m.depthWrite&&m.colorWrite&&
 !['map','alphaMap','normalMap','bumpMap','displacementMap','aoMap','lightMap','emissiveMap','roughnessMap','metalnessMap'].some(k=>m[k]);
// names of what the vertex shader hands over, one float after the other
function parts(m,R){const s={uniforms:{},vertexShader:LIB.vertexShader,fragmentShader:LIB.fragmentShader};m.onBeforeCompile(s,R);const L=[...BASE],used=n=>(s.fragmentShader.match(new RegExp('\\b'+n+'\\b','g'))||[]).length>1;
 for(const v of s.vertexShader.matchAll(/\bvarying\s+(float|vec[234])\s+([\w\s,]+);/g))for(const n of v[2].split(',').map(x=>x.trim()))if(n!=='vViewPosition'&&n!=='vWorldPosition'&&used(n))for(let k=0;k<NV[v[1]];k++)L.push(NV[v[1]]>1?n+'.'+XY[k]:n);
 const f=s.fragmentShader.replace(/fwidth\(\s*v\w+(\.\w)?\s*\)/g,'');if(/dFd[xy]|fwidth/.test(f)||!f.includes('void main() {')||!f.includes('#include <lights_physical_fragment>')||!f.includes('#include <opaque_fragment>'))return null;return L;}
const copy=m=>{const u=m.userData;m.userData={};const c=m.clone();m.userData=u;return c;};
function writer(m,L,NT,id,R){const w=copy(m);w.onBeforeCompile=s=>{m.onBeforeCompile(s,R);s.uniforms.dK={value:id};let a='uniform float dK;\n',b='gl_FragColor=vec4(gl_FrontFacing?dK:-dK,vNormal);';
  for(let k=1;k<NT;k++){a+=`layout(location=${k}) out highp vec4 dO${k};\n`;b+=`dO${k}=vec4(${[0,1,2,3].map(c=>L[(k-1)*4+c]??'0.').join(',')});`;}
  s.fragmentShader=a+s.fragmentShader.replace('#include <opaque_fragment>',b).replace(/#include <(tonemapping|colorspace|fog|premultiplied_alpha|dithering)_fragment>/g,'');};
 w.customProgramCacheKey=()=>'dW'+NT+m.customProgramCacheKey();return w;}
function reader(m,L,G,U,R){const r=copy(m),nt=1+Math.ceil(L.length/4),at=n=>{const i=L.indexOf(n);return`dG${1+(i>>2)},${i&3}`;};
 r.onBeforeCompile=s=>{m.onBeforeCompile(s,R);Object.assign(s.uniforms,U);for(let k=0;k<nt;k++)s.uniforms['dG'+k]={value:G.textures[k]};
  let a='#undef varying\n#define varying\nuniform mat4 dCW;bool dFace;\n',b='ivec2 dP=ivec2(gl_FragCoord.xy);';
  for(let k=0;k<nt;k++){a+=`uniform highp sampler2D dG${k};\n`;b+=`vec4 dA${k}=texelFetch(dG${k},dP,0);`;}
  a+=`#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
#endif
// change to the next point, only on the same surface (the nearer one of the two neighbours)
bool dSame(vec4 g,vec4 g0,float z,float z0){return abs(g.x-g0.x)<.5&&abs(z-z0)<.004*abs(z0);}
void dNext(ivec2 o,out ivec2 q,out bool ok){ivec2 P=ivec2(gl_FragCoord.xy);vec4 g0=texelFetch(dG0,P,0);float z0=texelFetch(dG1,P,0).z,za=texelFetch(dG1,P+o,0).z,zb=texelFetch(dG1,P-o,0).z;
 bool a=dSame(texelFetch(dG0,P+o,0),g0,za,z0),b=dSame(texelFetch(dG0,P-o,0),g0,zb,z0);ok=a||b;q=a&&(!b||abs(za-z0)<=abs(zb-z0))?P+o:P-o;}
vec3 dNor(ivec2 o){ivec2 q;bool ok;dNext(o,q,ok);return ok?abs(normalize(texelFetch(dG0,q,0).yzw)-normalize(texelFetch(dG0,ivec2(gl_FragCoord.xy),0).yzw)):vec3(0.);}
float dDif(highp sampler2D s,int c){ivec2 q;bool ok;float v=texelFetch(s,ivec2(gl_FragCoord.xy),0)[c],w=0.;dNext(ivec2(1,0),q,ok);if(ok)w+=abs(texelFetch(s,q,0)[c]-v);dNext(ivec2(0,1),q,ok);if(ok)w+=abs(texelFetch(s,q,0)[c]-v);return w;}
`;
  const V={};L.forEach((n,i)=>{const[v]=n.split('.');(V[v]??=[]).push(`dA${1+(i>>2)}.${XY[i&3]}`);});
  b+='dFace=dA0.x>0.;vNormal=dA0.yzw;'+Object.entries(V).map(([v,c])=>`${v}=${c.length>1?`vec${c.length}(${c})`:c};`).join('')+`
#ifdef USE_FOG
vFogDepth=vViewPosition.z;
#endif
#if NUM_SPOT_LIGHT_COORDS > 0 || defined( USE_SHADOWMAP )
vec3 dN=(vec4(vNormal,0.)*viewMatrix).xyz;vec4 dW=dCW*vec4(-vViewPosition,1.);
#endif
#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
vDirectionalShadowCoord[ i ]=directionalShadowMatrix[ i ]*(dW+vec4(dN*directionalLightShadows[ i ].shadowNormalBias,0.));
}
#pragma unroll_loop_end
#endif
#if NUM_POINT_LIGHT_SHADOWS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
vPointShadowCoord[ i ]=pointShadowMatrix[ i ]*(dW+vec4(dN*pointLightShadows[ i ].shadowNormalBias,0.));
}
#pragma unroll_loop_end
#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
#pragma unroll_loop_start
for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
vSpotLightCoord[ i ]=dW;
#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
vSpotLightCoord[ i ].xyz+=dN*spotLightShadows[ i ].shadowNormalBias;
#endif
vSpotLightCoord[ i ]=spotLightMatrix[ i ]*vSpotLightCoord[ i ];
}
#pragma unroll_loop_end
#endif
`;
  s.vertexShader='uniform vec4 dR;uniform float dZ;void main(){gl_Position=vec4(mix(dR.xy,dR.zw,position.xy),dZ,1.);}';
  s.fragmentShader=a+s.fragmentShader.replace(/fwidth\(\s*(v\w+(?:\.\w)?)\s*\)/g,(_,n)=>`dDif(${at(n)})`).replace('#include <normal_fragment_begin>',C.normal_fragment_begin).replace(/gl_FrontFacing/g,'dFace')
   .replace('#include <lights_physical_fragment>',C.lights_physical_fragment.replace('abs( dFdx( nonPerturbedNormal ) )','dNor(ivec2(1,0))').replace('abs( dFdy( nonPerturbedNormal ) )','dNor(ivec2(0,1))')).replace('void main() {','void main() {\n'+b);};
 r.customProgramCacheKey=()=>'dR'+m.customProgramCacheKey();r.depthFunc=THREE.EqualDepth;r.depthWrite=false;return r;}

export function defer(R,sc,min=4000){
 if(!C.lights_physical_fragment.includes('abs( dFdx( nonPerturbedNormal ) )'))throw new Error('defer.js: another version of three.js');
 const quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));quad.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(12),3));quad.setIndex([0,1,2,0,2,3]);
 const box=new THREE.Group(),gl=R.getContext();box.visible=false;
 const add=(m,o,rs=false)=>{const q=new THREE.Mesh(quad,m);q.frustumCulled=false;q.renderOrder=o;q.receiveShadow=rs;box.add(q);return q;};
 const depth=(o,fs,t)=>add(new THREE.ShaderMaterial({uniforms:{t:{value:t}},colorWrite:false,depthFunc:THREE.AlwaysDepth,vertexShader:'void main(){gl_Position=vec4(position.xy*2.-1.,0.,1.);}',fragmentShader:'uniform highp sampler2D t;void main(){gl_FragDepth='+fs+';}'}),o);
 let G=null,big=null,NT=0;const cw={value:new THREE.Matrix4()},grp=[],of=new Map(),v=new THREE.Vector3(),PROPS=['roughness','metalness','envMapIntensity','emissiveIntensity','opacity','visible'];
 const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
 function setup(w,h){big=[];const K=new Map();sc.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!plain(o.material))return;const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(n<min)return;
   const m=o.material,k=m.uuid+o.receiveShadow;if(!K.has(k)){const L=parts(m,R);K.set(k,L&&L.length<29&&grp.length<255?{m,L,rs:o.receiveShadow,id:0}:null);const q=K.get(k);if(q){grp.push(q);q.id=grp.length;NT=Math.max(NT,1+Math.ceil(L.length/4));}}
   if(K.get(k)){big.push(o);of.set(o,K.get(k));}});
  if(!big.length)return;G=new THREE.WebGLRenderTarget(w,h,{count:NT,type:THREE.FloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthBuffer:true,depthTexture:new THREE.DepthTexture(w,h)});
  depth(-3e6,'abs(texelFetch(t,ivec2(gl_FragCoord.xy),0).x)/256.',G.textures[0]);depth(-1e6,'texelFetch(t,ivec2(gl_FragCoord.xy),0).x',G.depthTexture);
  for(const q of grp){q.dR={value:new THREE.Vector4()};q.h=new THREE.MeshBasicMaterial({side:q.m.side,shadowSide:q.m.shadowSide,colorWrite:false,depthWrite:false});q.w=writer(q.m,q.L,NT,q.id,R);q.r=add(reader(q.m,q.L,G,{dR:q.dR,dCW:cw,dZ:{value:q.id/128-1}},R),-2e6+q.id,q.rs);}
  for(const o of big){const bf=o.onBeforeRender,af=o.onAfterRender;let d=null;o.onBeforeRender=function(...a){bf.apply(this,a);if(box.visible){d=[o.geometry.drawRange.start,o.geometry.drawRange.count];o.geometry.setDrawRange(0,0);}};o.onAfterRender=function(...a){if(d){o.geometry.setDrawRange(...d);d=null;}af.apply(this,a);};}
  sc.add(box);window.DEFER={meshes:big.length,materials:grp.length,textures:NT};}
 // the part of the picture that a mesh can cover
 function rect(o,cam){if(!o.frustumCulled||o.isInstancedMesh)return[-1,-1,1,1];const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()*1.2,[x,y,z]=v.toArray();if(z+r>-cam.near)return[-1,-1,1,1];
  let a=9,b=9,c=-9,d=-9;for(let i=0;i<8;i++){v.set(x+(i&1?r:-r),y+(i&2?r:-r),z+(i&4?r:-r)).applyMatrix4(cam.projectionMatrix);a=Math.min(a,v.x);b=Math.min(b,v.y);c=Math.max(c,v.x);d=Math.max(d,v.y);}
  a=Math.max(a,-1);b=Math.max(b,-1);c=Math.min(c,1);d=Math.min(d,1);return a<c&&b<d?[a,b,c,d]:null;}
 return(cam,rt)=>{const off=window.DEFER_OFF;if(!off&&!big)setup(rt.width,rt.height);if(off||!big.length){R.setRenderTarget(rt);R.autoClear=true;return R.render(sc,cam);}
  sc.updateMatrixWorld();if(!cam.parent)cam.updateMatrixWorld();cw.value.copy(cam.matrixWorld);const on=[];
  for(const q of grp){q.R=null;for(const m of[q.w,q.r.material]){for(const k of PROPS)m[k]=q.m[k];m.color.copy(q.m.color);m.emissive.copy(q.m.emissive);}}
  R.setRenderTarget(G);R.state.buffers.color.setMask(true);R.state.buffers.depth.setMask(true);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);R.autoClear=false;
  for(const o of big){const q=of.get(o),e=shown(o)&&o.material===q.m&&rect(o,cam);if(!e)continue;on.push(o);q.R=q.R?[Math.min(q.R[0],e[0]),Math.min(q.R[1],e[1]),Math.max(q.R[2],e[2]),Math.max(q.R[3],e[3])]:e;
   const ch=o.children;o.children=[];o.material=q.w;R.render(o,cam);o.material=q.m;o.children=ch;}
  for(const q of grp)if(q.r.visible=!!q.R)q.dR.value.fromArray(q.R);
  for(const o of on)o.material=of.get(o).h;box.visible=on.length>0;
  R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);box.visible=false;for(const o of on)o.material=of.get(o).m;};}
