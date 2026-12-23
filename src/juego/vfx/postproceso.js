import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset, KernelSize, Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { N8AOPostPass } from "n8ao";

// 0.11 · Contornos sutiles de cómic: discontinuidades de profundidad (siluetas de personajes,
// bordes de edificios y objetos) oscurecidas, solo en el primer plano (se desvanecen con la
// distancia para no ensuciar el skyline).
const FRAG_CONTORNO = /* glsl */ `
uniform vec2 texel;
uniform float fuerza;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  float z = getViewZ(depth);
  float zl = getViewZ(readDepth(uv - vec2(texel.x, 0.0)));
  float zr = getViewZ(readDepth(uv + vec2(texel.x, 0.0)));
  float zu = getViewZ(readDepth(uv + vec2(0.0, texel.y)));
  float zd = getViewZ(readDepth(uv - vec2(0.0, texel.y)));
  float dz = max(max(abs(zl - z), abs(zr - z)), max(abs(zu - z), abs(zd - z)));
  float rel = dz / max(1.0, -z);
  float borde = smoothstep(0.035, 0.14, rel) * (1.0 - smoothstep(22.0, 60.0, -z));
  outputColor = vec4(mix(inputColor.rgb, inputColor.rgb * 0.3, borde * fuerza), inputColor.a);
}`;
class EfectoContorno extends Effect {
  constructor(fuerza = 0.55) {
    super("ContornoComic", FRAG_CONTORNO, { attributes: EffectAttribute.DEPTH, uniforms: new Map([["texel", new THREE.Uniform(new THREE.Vector2(1 / 1920, 1 / 1080))], ["fuerza", new THREE.Uniform(fuerza)]]) });
  }
  setSize(w, h) { this.uniforms.get("texel").value.set(1 / Math.max(1, w), 1 / Math.max(1, h)); }
}

// 0.11 · Corrección de color cinematográfica: sombras levemente frías, luces cálidas,
// algo más de contraste y saturación, y viñeta suave (los personajes destacan en el centro).
const FRAG_GRADACION = /* glsl */ `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.07);
  c += mix(vec3(-0.008, 0.0, 0.018), vec3(0.022, 0.008, -0.016), smoothstep(0.15, 0.75, l));
  c = (c - 0.5) * 1.03 + 0.5;
  float v = smoothstep(1.0, 0.4, length(uv - 0.5));
  c *= mix(0.9, 1.0, v);
  outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
}`;
class EfectoGradacion extends Effect { constructor() { super("GradacionCine", FRAG_GRADACION); } }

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
  // 0.11: oclusión ambiental (N8AO, ISC) a media resolución con eliminación de ruido.
  let ao = null;
  if (calidad === "alta" || calidad === "media") {
    ao = new N8AOPostPass(scene, camera, 1920, 1080);
    Object.assign(ao.configuration, { aoRadius: 1.2, distanceFalloff: 1.0, intensity: calidad === "alta" ? 1.35 : 1.15, halfRes: true, depthAwareUpsampling: true, color: new THREE.Color("#1a1512"), gammaCorrection: false });
    ao.setQualityMode(calidad === "alta" ? "Medium" : "Low");
    composer.addPass(ao);
  }
  const contorno = new EfectoContorno(calidad === "alta" ? 0.55 : 0.45);
  const gradacion = new EfectoGradacion();
  const calor = new EfectoCalor();
  // La distorsión transforma UV: va en su propio pase (no puede compartir shader con SMAA).
  composer.addPass(new EffectPass(camera, calor));
  const efectos = [contorno, bloom, tono, gradacion];
  if (calidad === "alta") efectos.push(new SMAAEffect({ preset: SMAAPreset.MEDIUM }));
  composer.addPass(new EffectPass(camera, ...efectos));
  const tam = new THREE.Vector2();
  let ultimo = "";
  return {
    composer, bloom, ao,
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
