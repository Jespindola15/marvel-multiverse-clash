import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset, KernelSize, Effect } from "postprocessing";

// Distorsión por calor (Human Torch): desplaza las UV de pantalla con ruido animado dentro de
// hasta 2 círculos (proyección de las fuentes de calor). Sin fuentes, intensidad 0 y el costo
// es una comprobación por píxel.
const FRAG_CALOR = /* glsl */ `
uniform vec4 fuentes[2]; // xy = centro en UV de pantalla, z = radio (UV), w = intensidad
uniform float tiempo;
uniform float aspecto;
float ruido(vec2 p) { return sin(p.x * 31.0 + tiempo * 9.0) * sin(p.y * 37.0 - tiempo * 11.0) + 0.5 * sin((p.x + p.y) * 53.0 + tiempo * 7.0); }
void mainUv(inout vec2 uv) {
  for (int i = 0; i < 2; i++) {
    vec4 f = fuentes[i];
    if (f.w <= 0.0) continue;
    vec2 d = (uv - f.xy) * vec2(aspecto, 1.0);
    float k = 1.0 - smoothstep(0.0, f.z, length(d));
    if (k <= 0.0) continue;
    // Más fuerte arriba de la fuente (el aire caliente sube).
    float sube = smoothstep(-0.2 * f.z, 0.6 * f.z, uv.y - f.xy.y);
    uv += vec2(ruido(uv), ruido(uv.yx + 3.1)) * 0.0045 * f.w * k * (0.4 + 0.6 * sube);
  }
}`;
class EfectoCalor extends Effect {
  constructor() {
    super("DistorsionCalor", FRAG_CALOR, { uniforms: new Map([
      ["fuentes", new THREE.Uniform([new THREE.Vector4(), new THREE.Vector4()])],
      ["tiempo", new THREE.Uniform(0)], ["aspecto", new THREE.Uniform(1)],
    ]) });
  }
}

// Postproceso 0.6 con pmndrs/postprocessing (Zlib). Un solo EffectPass combina los efectos
// en un único shader de pantalla completa:
//  - Bloom con mipmap blur y umbral alto: solo brillan rayos, repulsores, fuego, magia y
//    emisivos (toneMapped:false o muy por encima de 1), no el escenario.
//  - Tono ACES Filmic (el mismo que usaba el renderer en 0.5; al pasar por un composer el
//    renderer deja de aplicarlo, así que se mueve aquí).
//  - SMAA (el antialias MSAA del canvas no actúa sobre los render targets del composer).
export function crearPostproceso(gl, scene, camera, calidad) {
  const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
  const render = new RenderPass(scene, camera);
  composer.addPass(render);
  const bloom = new BloomEffect({
    mipmapBlur: true, luminanceThreshold: 0.92, luminanceSmoothing: 0.18,
    intensity: calidad === "alta" ? 1.15 : 0.9, radius: 0.62, levels: calidad === "alta" ? 6 : 5, kernelSize: KernelSize.MEDIUM,
  });
  const tono = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const calor = new EfectoCalor();
  // La distorsión transforma UV: va en su propio pase (no puede compartir shader con SMAA).
  composer.addPass(new EffectPass(camera, calor));
  const efectos = [bloom, tono];
  if (calidad === "alta") efectos.push(new SMAAEffect({ preset: SMAAPreset.MEDIUM }));
  composer.addPass(new EffectPass(camera, ...efectos));
  const tam = new THREE.Vector2();
  let ultimo = "";
  return {
    composer, bloom,
    // fuentes: [{x, y, z, radio, intensidad}] en mundo; se proyectan a pantalla.
    calor(cam, fuentes, t) {
      const u = calor.uniforms.get("fuentes").value;
      gl.getSize(tam);
      calor.uniforms.get("aspecto").value = tam.x / Math.max(1, tam.y);
      calor.uniforms.get("tiempo").value = t;
      for (let i = 0; i < 2; i++) {
        const f = fuentes[i];
        if (!f) { u[i].w = 0; continue; }
        const p = new THREE.Vector3(f.x, f.y, f.z).project(cam);
        const dist = cam.position.distanceTo(new THREE.Vector3(f.x, f.y, f.z));
        if (p.z > 1) { u[i].w = 0; continue; }
        u[i].set((p.x + 1) / 2, (p.y + 1) / 2, Math.min(0.5, (f.radio / Math.max(1, dist)) * 1.2), f.intensidad);
      }
    },
    render(cam, dt) {
      gl.getSize(tam);
      const clave = `${tam.x}x${tam.y}@${gl.getPixelRatio()}`;
      if (clave !== ultimo) { composer.setSize(tam.x, tam.y, false); ultimo = clave; }
      if (render.mainCamera !== cam) composer.setMainCamera(cam);
      composer.render(dt);
    },
    dispose() { composer.dispose(); },
  };
}
