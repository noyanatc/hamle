// HAMLE 5 — stilize (toon) ışık: MeshLambertMaterial'ı yamalar.
// Yumuşak 3 kademeli ışık geçişi, mor-mavi tonlu gölge (siyah değil), hafif kenar parlaması (rim light).
(function (H) {
  const T = THREE;
  const TOON = H.TOON = {
    rim: { value: 0.32 },
    tint: { value: new T.Vector3(0.9, 0.86, 1.14) }, // gölgedeki ortam ışığı: mor-mavi
    warm: { value: new T.Vector3(1.06, 1.0, 0.92) } // aydınlık taraf: hafif sıcak
  };
  function chunk(soft) {
    const ramp = soft
      // arazi ve dağlar: geniş, yumuşak geçiş (tepeler bantlanmasın)
      ? 'float tR = smoothstep(-0.15, 0.25, tD) * 0.6 + smoothstep(0.25, 0.75, tD) * 0.4;'
      // askerler, ağaçlar, kayalar: belirgin ama yumuşak kenarlı 3 kademe
      : 'float tR = smoothstep(-0.04, 0.1, tD) * 0.58 + smoothstep(0.42, 0.56, tD) * 0.42;';
    return T.ShaderChunk.lights_lambert_pars_fragment.replace(
      /float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/,
      `float tD = dot( geometryNormal, directLight.direction ); ${ramp}
	vec3 irradiance = tR * directLight.color * uToonWarm;`);
  }
  /** malzemeyi toon yap (önceki onBeforeCompile korunur). o.soft: arazi gibi geniş yüzeyler. o.rim: kenar parlaması çarpanı */
  H.toon = function (mat, o) {
    o = o || {};
    if (!mat || !mat.isMeshLambertMaterial || mat.userData.toon) return mat;
    mat.userData.toon = true;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey && mat.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;
    const rimK = o.rim == null ? 1 : o.rim;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.uniforms.uToonRim = TOON.rim; sh.uniforms.uToonTint = TOON.tint; sh.uniforms.uToonWarm = TOON.warm;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uToonRim; uniform vec3 uToonTint; uniform vec3 uToonWarm;')
        .replace('#include <lights_lambert_pars_fragment>', chunk(o.soft))
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= uToonTint;')
        .replace('#include <opaque_fragment>', `{ float tRim = pow(1.0 - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 3.0);
  outgoingLight += tRim * uToonRim * ${rimK.toFixed(2)} * (diffuseColor.rgb * 0.7 + vec3(0.22, 0.18, 0.12)); }
#include <opaque_fragment>`);
    };
    const src = prev ? prev.toString() : '';
    mat.customProgramCacheKey = () => 'toon' + (o.soft ? 'S' : '') + rimK + '|' + (prevKey ? prevKey() : src);
    mat.needsUpdate = true;
    return mat;
  };
  /** indekssiz (çokyüzlü) geometride aynı konumdaki köşelerin normallerini ortala: köşeli yüzey kalmaz */
  H.smoothGeo = function (g) {
    g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, map = new Map();
    const key = (i) => Math.round(p.getX(i) * 1000) + ',' + Math.round(p.getY(i) * 1000) + ',' + Math.round(p.getZ(i) * 1000);
    for (let i = 0; i < p.count; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, (a = [0, 0, 0])); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { const a = map.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
    n.needsUpdate = true;
    return g;
  };
})(globalThis.Hamle = globalThis.Hamle || {});
