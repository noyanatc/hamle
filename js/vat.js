/*! © Hamle */(function(h){"use strict";const t=THREE,s=h.VAT={models:{},rigs:{},uTime:{value:0},ready:!1},D=`
uniform highp sampler2D uBones;
uniform float uTime;
uniform float uPQ;
attribute vec4 aAnim;
attribute vec4 aFx;
attribute vec4 aPrev;
attribute vec4 aSkI;
attribute vec4 aSkW;
attribute float aWave;
varying float vOpa;
varying float vHit;
mat4 vatBone(int r, float j) {
int x = int(j + 0.5) * 3;
vec4 a = texelFetch(uBones, ivec2(x, r), 0);
vec4 b = texelFetch(uBones, ivec2(x + 1, r), 0);
vec4 c = texelFetch(uBones, ivec2(x + 2, r), 0);
return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
int vatRow(vec4 a) {
float el = (uTime - a.z) * abs(a.w);
float f = a.w > 0.0 ? mod(el, a.y) : clamp(el, 0.0, a.y - 1.0);
return int(a.x + floor(max(f, 0.0)));
}
mat4 vatAt(int r) {
mat4 m = vatBone(r, aSkI.x) * aSkW.x;
if (aSkW.y > 0.0) m += vatBone(r, aSkI.y) * aSkW.y;
if (aSkW.z > 0.0) m += vatBone(r, aSkI.z) * aSkW.z;
if (aSkW.w > 0.0) m += vatBone(r, aSkI.w) * aSkW.w;
return m;
}
mat4 vatSkin() {
mat4 m = vatAt(vatRow(aAnim));
float cf = (uTime - aFx.w) / 0.22;
if (cf < 1.0 && aPrev.y > 0.0) { float k = smoothstep(0.0, 1.0, max(cf, 0.0)); m = vatAt(vatRow(aPrev)) * (1.0 - k) + m * k; }
return m;
}
vec3 vatPos() {
vec3 p = position * uPQ;
if (aWave > 0.0) p += normal * aWave * aWave * sin(uTime * 7.0 + p.x * 2.6 + p.y * 1.3 + aFx.z * 6.28) * 0.22;
return p;
}
mat4 gSkin;
`;function U(g,a){g.onBeforeCompile=e=>{e.uniforms.uBones=g.userData.uBones,e.uniforms.uTime=s.uTime,e.uniforms.uPQ=g.userData.uPQ,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
`+D).replace("#include <begin_vertex>",a?"gSkin = vatSkin(); vec3 transformed = (gSkin * vec4(vatPos(), 1.0)).xyz; vOpa = aFx.x; vHit = aFx.y;":"vec3 transformed = (gSkin * vec4(vatPos(), 1.0)).xyz; vOpa = aFx.x; vHit = aFx.y;"),a||(e.vertexShader=e.vertexShader.replace("#include <beginnormal_vertex>","gSkin = vatSkin(); vec3 objectNormal = normalize(mat3(gSkin) * normal);").replace("#include <color_vertex>",`
vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);
#ifdef USE_INSTANCING_COLOR
vColor.rgb *= instanceColor.rgb;
#endif`)),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
          varying float vOpa; varying float vHit;
          float bayer4(vec2 p) { ivec2 i = ivec2(mod(p, 4.0)); int k = i.x + i.y * 4;
            float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[k] + 0.5) / 16.0; }`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if (vOpa < 0.999 && vOpa < bayer4(gl_FragCoord.xy)) discard;`),a||(e.fragmentShader=e.fragmentShader.replace("#include <opaque_fragment>",`outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.6, 0.9, 0.75) + vec3(0.08, 0.02, 0.0), clamp(vHit, 0.0, 1.0) * 0.6);
#include <opaque_fragment>`))},g.customProgramCacheKey=()=>a?"vatD":"vatC"}function R(g,a){const e={uBones:{value:g.tex},uPQ:{value:a}},l=new t.MeshLambertMaterial({vertexColors:!0,side:t.DoubleSide});l.userData=e,U(l,!1),h.toon&&h.toon(l);const o=new t.MeshDepthMaterial({depthPacking:t.RGBADepthPacking});return o.userData=e,U(o,!0),{m:l,d:o}}class F{constructor(a,e,l,o,c,x){this.name=a,this.info=e,this.rig=o,this.cap=c;const w=e.layout,y=e.nv,m=(r,i)=>new i(l,w[r].off,w[r].len/i.BYTES_PER_ELEMENT),n=new t.InterleavedBuffer(m("pos",Int16Array),4),u=new t.InterleavedBuffer(m("nor",Int8Array),4),d=new t.InterleavedBuffer(m("col",Uint8Array),4),p={position:new t.InterleavedBufferAttribute(n,3,0,!0),normal:new t.InterleavedBufferAttribute(u,3,0,!0),color:new t.InterleavedBufferAttribute(d,3,0,!0),aWave:new t.InterleavedBufferAttribute(d,1,3,!0),aSkI:new t.BufferAttribute(m("si",Uint8Array),4,!1),aSkW:new t.BufferAttribute(m("sw",Uint8Array),4,!0)},b=new t.BufferAttribute(m("idx",Uint16Array),1),S=R(o,e.pq);this.lods=e.lods.map((r,i)=>{const f=new t.BufferGeometry;for(const I in p)f.setAttribute(I,p[I]);f.setIndex(b),f.setDrawRange(r.start,r.count),f.boundingSphere=new t.Sphere(new t.Vector3,1e5);const k=new t.InstancedBufferAttribute(new Float32Array(c*4),4);k.setUsage(t.DynamicDrawUsage);const A=new t.InstancedBufferAttribute(new Float32Array(c*4),4);A.setUsage(t.DynamicDrawUsage);const B=new t.InstancedBufferAttribute(new Float32Array(c*4),4);B.setUsage(t.DynamicDrawUsage),f.setAttribute("aPrev",B),f.setAttribute("aAnim",k),f.setAttribute("aFx",A);const v=new t.InstancedMesh(f,S.m,c);return v.instanceMatrix.setUsage(t.DynamicDrawUsage),v.instanceColor=new t.InstancedBufferAttribute(new Float32Array(c*3),3),v.instanceColor.setUsage(t.DynamicDrawUsage),v.customDepthMaterial=S.d,v.castShadow=i<2,v.receiveShadow=!1,v.frustumCulled=!1,v.count=0,x.add(v),{mesh:v,anim:k.array,fx:A.array,prev:B.array,mat:v.instanceMatrix.array,col:v.instanceColor.array,n:0}})}begin(){for(const a of this.lods)a.n=0}push(a,e,l,o,c,x,w,y,m,n,u,d,p,b,S){const r=this.lods[a];if(r.n>=this.cap)return;const i=r.n++;r.mat.set(e,i*16);const f=l;r.anim[i*4]=f.row,r.anim[i*4+1]=f.frames,r.anim[i*4+2]=o,r.anim[i*4+3]=f.loop?f.fps*c:-f.fps*c,r.fx[i*4]=x,r.fx[i*4+1]=w,r.fx[i*4+2]=y,r.fx[i*4+3]=d?S:-1e4,d?(r.prev[i*4]=d.row,r.prev[i*4+1]=d.frames,r.prev[i*4+2]=p,r.prev[i*4+3]=d.loop?d.fps*b:-d.fps*b):r.prev[i*4+1]=0,r.col[i*3]=m,r.col[i*3+1]=n,r.col[i*3+2]=u}end(){for(const a of this.lods){const e=a.mesh;if(e.count=a.n,!a.n)continue;e.instanceMatrix.needsUpdate=!0,e.instanceMatrix.clearUpdateRanges(),e.instanceMatrix.addUpdateRange(0,a.n*16),e.instanceColor.needsUpdate=!0,e.instanceColor.clearUpdateRanges(),e.instanceColor.addUpdateRange(0,a.n*3);const l=e.geometry.attributes.aAnim,o=e.geometry.attributes.aFx;l.needsUpdate=!0,l.clearUpdateRanges(),l.addUpdateRange(0,a.n*4),o.needsUpdate=!0,o.clearUpdateRanges(),o.addUpdateRange(0,a.n*4);const c=e.geometry.attributes.aPrev;c.needsUpdate=!0,c.clearUpdateRanges(),c.addUpdateRange(0,a.n*4)}}clip(a){return this.rig.clips[a]||this.rig.clips.idle}}s.Batch=F,s.load=async function(g,a,e,l){s.base=g,s.scene=a,s.man||(s.man=await(await fetch(g+"models.json")).json());const o=s.man,c=Object.keys(e).filter(n=>o.models[n]&&!s.models[n]),w=Object.keys(o.rigs).filter(n=>!s.rigs[n]).map(n=>"rig_"+n+".bin").concat(c.map(n=>o.models[n].file));let y=0;const m={};await Promise.all(w.map(async n=>{const u=await fetch(g+n);if(!u.ok)throw new Error(n+" yüklenemedi");m[n]=await u.arrayBuffer(),y++,l&&l(y/w.length)}));for(const[n,u]of Object.entries(o.rigs)){if(s.rigs[n])continue;const d=new Uint16Array(m["rig_"+n+".bin"]),p=new t.DataTexture(d,u.J*3,u.rows,t.RGBAFormat,t.HalfFloatType);p.minFilter=p.magFilter=t.NearestFilter,p.generateMipmaps=!1,p.needsUpdate=!0,s.rigs[n]={tex:p,clips:u.clips,J:u.J}}for(const n of c){const u=o.models[n];s.models[n]=new F(n,u,m[u.file],s.rigs[u.rig],e[n]||64,a)}return s.ready=!0,s}})(globalThis.Hamle=globalThis.Hamle||{});