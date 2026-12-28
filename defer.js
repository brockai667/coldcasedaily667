// Only for machines without a graphics card. The processor colours at least a block of 4x2 points for every triangle, and our big meshes have
// triangles of one or two points, so every point was coloured five times. Here a big mesh is first drawn with its own vertex shader into textures
// (everything that the vertex shader hands over to the colours), and then every visible point is coloured exactly once, by the author's own shader.
import * as THREE from './three.module.js';
const NV={float:1,vec2:2,vec3:3,vec4:4},XY='xyzw',C=THREE.ShaderChunk,LIB=THREE.ShaderLib.physical,BASE=['vViewPosition.x','vViewPosition.y','vViewPosition.z'];
const plain=m=>m&&m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.transparent&&!m.wireframe&&!m.flatShading&&!m.vertexColors&&!m.alphaTest&&!m.alphaHash&&m.side!==THREE.BackSide&&m.blending===THREE.NormalBlending&&m.depthTest&&m.depthWrite&&m.colorWrite&&
 !['map','alphaMap','normalMap','bumpMap','displacementMap','aoMap','lightMap','emissiveMap','roughnessMap','metalnessMap'].some(k=>m[k]);
// names of what the vertex shader hands over, one float after the other
function parts(m,R){const s={uniforms:{},vertexShader:LIB.vertexShader,fragmentShader:LIB.fragmentShader};m.onBeforeCompile(s,R);const L=[...BASE];
 for(const v of s.vertexShader.matchAll(/\bvarying\s+(float|vec[234])\s+([\w\s,]+);/g))for(const n of v[2].split(',').map(x=>x.trim()))if(n!=='vViewPosition'&&n!=='vWorldPosition')for(let k=0;k<NV[v[1]];k++)L.push(NV[v[1]]>1?n+'.'+XY[k]:n);
 const f=s.fragmentShader.replace(/fwidth\(\s*v\w+(\.\w)?\s*\)/g,'');if(/dFd[xy]|fwidth/.test(f)||!f.includes('void main() {')||!f.includes('#include <lights_physical_fragment>')||!f.includes('#include <opaque_fragment>'))return null;return L;}
const copy=m=>{const u=m.userData;m.userData={};const c=m.clone();m.userData=u;return c;};
function writer(m,L,NT,id,R){const w=copy(m);w.onBeforeCompile=s=>{m.onBeforeCompile(s,R);s.uniforms.dK={value:id};let a='uniform float dK;\n',b='gl_FragColor=vec4(gl_FrontFacing?dK:-dK,vNormal);';
  for(let k=1;k<NT;k++){a+=`layout(location=${k}) out highp vec4 dO${k};\n`;b+=`dO${k}=vec4(${[0,1,2,3].map(c=>L[(k-1)*4+c]??'0.').join(',')});`;}
  s.fragmentShader=a+s.fragmentShader.replace('#include <opaque_fragment>',b).replace(/#include <(tonemapping|colorspace|fog|premultiplied_alpha|dithering)_fragment>/g,'');};
 w.customProgramCacheKey=()=>'dW'+NT+m.customProgramCacheKey();return w;}
function reader(m,L,G,U,R){const r=copy(m),nt=1+Math.ceil(L.length/4),at=n=>{const i=L.indexOf(n);return`dG${1+(i>>2)},${i&3}`;};
 r.onBeforeCompile=s=>{m.onBeforeCompile(s,R);Object.assign(s.uniforms,U);for(let k=0;k<nt;k++)s.uniforms['dG'+k]={value:G.textures[k]};
  let a='#undef varying\n#define varying\nuniform vec4 dR;uniform mat4 dCW;bool dFace;\n',b='ivec2 dP=ivec2(gl_FragCoord.xy);';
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
  s.vertexShader='uniform vec4 dR;void main(){gl_Position=vec4(mix(dR.xy,dR.zw,position.xy),1.,1.);}';
  s.fragmentShader=a+s.fragmentShader.replace(/fwidth\(\s*(v\w+(?:\.\w)?)\s*\)/g,(_,n)=>`dDif(${at(n)})`).replace('#include <normal_fragment_begin>',C.normal_fragment_begin).replace(/gl_FrontFacing/g,'dFace')
   .replace('#include <lights_physical_fragment>',C.lights_physical_fragment.replace('abs( dFdx( nonPerturbedNormal ) )','dNor(ivec2(1,0))').replace('abs( dFdy( nonPerturbedNormal ) )','dNor(ivec2(0,1))')).replace('void main() {','void main() {\n'+b);};
 r.customProgramCacheKey=()=>'dR'+m.customProgramCacheKey();r.depthFunc=THREE.GreaterDepth;r.depthWrite=false;return r;}

export function defer(R,sc,min=4000){
 if(!C.lights_physical_fragment.includes('abs( dFdx( nonPerturbedNormal ) )'))throw new Error('defer.js: another version of three.js');
 const quad=new THREE.BufferGeometry();quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));quad.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(12),3));quad.setIndex([0,1,2,0,2,3]);
 const box=new THREE.Group(),FULL=new THREE.Vector4(-1,-1,1,1),gl=R.getContext(),hide=[0,2].map(side=>new THREE.MeshBasicMaterial({side,colorWrite:false,depthWrite:false}));box.visible=false;
 const depth=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,colorWrite:false,depthFunc:THREE.AlwaysDepth,vertexShader:'uniform vec4 dR;void main(){gl_Position=vec4(mix(dR.xy,dR.zw,position.xy),0.,1.);}',fragmentShader:'uniform highp sampler2D t;uniform float k;void main(){highp vec4 g=texelFetch(t,ivec2(gl_FragCoord.xy),0);gl_FragDepth='+fs+';}'});
 const add=(m,o,rs=false)=>{const q=new THREE.Mesh(quad,m);q.frustumCulled=false;q.renderOrder=o;q.receiveShadow=rs;box.add(q);return q;};
 let G=null,big=null,NT=0,last=null;const cw={value:new THREE.Matrix4()},rec=new Map(),v=new THREE.Vector3(),PROPS=['roughness','metalness','envMapIntensity','emissiveIntensity','opacity','visible'];
 const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
 function setup(w,h){big=[];const L=new Map();sc.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!plain(o.material))return;const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(n<min)return;const l=parts(o.material,R);if(!l||l.length>28)return;L.set(o,l);NT=Math.max(NT,1+Math.ceil(l.length/4));big.push(o);});
  if(!big.length)return;G=new THREE.WebGLRenderTarget(w,h,{count:NT,type:THREE.FloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthBuffer:true,depthTexture:new THREE.DepthTexture(w,h)});
  big.forEach((o,i)=>{const dR={value:new THREE.Vector4()},m=o.material,l=L.get(o),id=i+1;rec.set(o,{m,dR,w:writer(m,l,NT,id,R),mark:add(depth('abs(abs(g.x)-k)<.5?0.:1.',{t:{value:G.textures[0]},k:{value:id},dR}),-2e6+2*i),r:add(reader(m,l,G,{dR,dCW:cw},R),-2e6+2*i+1,o.receiveShadow)});
   const bf=o.onBeforeRender,af=o.onAfterRender;let d=null;o.onBeforeRender=function(...a){bf.apply(this,a);if(box.visible){d=[o.geometry.drawRange.start,o.geometry.drawRange.count];o.geometry.setDrawRange(0,0);}};o.onAfterRender=function(...a){if(d){o.geometry.setDrawRange(...d);d=null;}af.apply(this,a);};});
  last=add(depth('g.r',{t:{value:G.depthTexture},k:{value:0},dR:{value:FULL}}),-1e6);sc.add(box);window.DEFER={meshes:big.length,textures:NT};}
 // the part of the picture that a mesh can cover
 function rect(o,cam,to){to.copy(FULL);if(!o.frustumCulled||o.isInstancedMesh)return true;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()*1.2,[x,y,z]=v.toArray();if(z+r>-cam.near)return true;
  let a=9,b=9,c=-9,d=-9;for(let i=0;i<8;i++){v.set(x+(i&1?r:-r),y+(i&2?r:-r),z+(i&4?r:-r)).applyMatrix4(cam.projectionMatrix);a=Math.min(a,v.x);b=Math.min(b,v.y);c=Math.max(c,v.x);d=Math.max(d,v.y);}
  to.set(Math.max(a,-1),Math.max(b,-1),Math.min(c,1),Math.min(d,1));return to.x<to.z&&to.y<to.w;}
 return(cam,rt)=>{if(!big)setup(rt.width,rt.height);if(!big.length)return R.render(sc,cam);
  sc.updateMatrixWorld();if(!cam.parent)cam.updateMatrixWorld();cw.value.copy(cam.matrixWorld);const on=[];
  R.setRenderTarget(G);R.state.buffers.color.setMask(true);R.state.buffers.depth.setMask(true);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);R.autoClear=false;
  for(const o of big){const q=rec.get(o),y=shown(o)&&o.material===q.m&&rect(o,cam,q.dR.value);q.mark.visible=q.r.visible=y;if(!y)continue;on.push(o);for(const m of[q.w,q.r.material]){for(const k of PROPS)m[k]=q.m[k];m.color.copy(q.m.color);m.emissive.copy(q.m.emissive);}
   const ch=o.children;o.children=[];o.material=q.w;R.render(o,cam);o.material=q.m;o.children=ch;}
  for(const o of on)o.material=hide[rec.get(o).m.side===THREE.DoubleSide?1:0];box.visible=true;last.visible=on.length>0;
  R.setRenderTarget(rt);R.autoClear=true;R.render(sc,cam);box.visible=false;for(const o of on)o.material=rec.get(o).m;};}
