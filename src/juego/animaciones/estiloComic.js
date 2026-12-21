import * as THREE from "three";

// Estilo cómic opcional para personajes con materiales PBR originales:
//  - Sombreado toon de 3 bandas conservando las texturas (color, normal, emisivo).
//  - Luz de borde (rim) para separar la silueta del fondo.
//  - Contorno por "casco invertido" compatible con mallas con esqueleto.
// aplicarEstilo(raiz, true/false) alterna sin perder los materiales originales.

let rampa = null;
function rampaToon() {
  if (rampa) return rampa;
  const datos = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  rampa = new THREE.DataTexture(datos, 3, 1, THREE.RGBAFormat);
  rampa.minFilter = rampa.magFilter = THREE.NearestFilter;
  rampa.needsUpdate = true;
  return rampa;
}

function materialToon(orig) {
  const m = new THREE.MeshToonMaterial({
    color: orig.color, map: orig.map, normalMap: orig.normalMap, normalScale: orig.normalScale,
    emissive: orig.emissive, emissiveMap: orig.emissiveMap, emissiveIntensity: orig.emissiveIntensity,
    aoMap: orig.aoMap, gradientMap: rampaToon(),
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); // vViewPosition apunta a la cámara
       outgoingLight += vec3(0.55, 0.65, 1.0) * smoothstep(0.45, 0.75, rim) * 0.6;
       #include <opaque_fragment>`,
    );
  };
  return m;
}

function materialContorno(grosor) {
  const m = new THREE.MeshBasicMaterial({ color: 0x050507, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      "#include <project_vertex>",
      `#ifdef USE_SKINNING
         transformed += normalize(objectNormal) * ${grosor.toFixed(4)};
       #else
         transformed += normalize(normal) * ${grosor.toFixed(4)};
       #endif
       #include <project_vertex>`,
    );
  };
  return m;
}

export function aplicarEstilo(raiz, activo, { grosor = 0.012 } = {}) {
  const mallas = [];
  raiz.traverse((o) => { if (o.isMesh && !o.userData.esContorno) mallas.push(o); });
  mallas.forEach((o) => {
    if (activo) {
      if (!o.userData.matOriginal) o.userData.matOriginal = o.material;
      o.material = Array.isArray(o.userData.matOriginal) ? o.userData.matOriginal.map(materialToon) : materialToon(o.userData.matOriginal);
      if (!o.userData.contorno) {
        const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, materialContorno(grosor)) : new THREE.Mesh(o.geometry, materialContorno(grosor));
        if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
        c.userData.esContorno = true;
        c.frustumCulled = false;
        c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
        o.parent.add(c);
        o.userData.contorno = c;
      }
      o.userData.contorno.visible = true;
    } else if (o.userData.matOriginal) {
      o.material = o.userData.matOriginal;
      if (o.userData.contorno) o.userData.contorno.visible = false;
    }
  });
}
