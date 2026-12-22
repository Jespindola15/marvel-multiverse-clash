import { useGLTF } from "@react-three/drei";
import { Color, MeshPhysicalMaterial } from "three";

// Compatibilidad genérica con glTF 2.0 que utiliza el flujo antiguo spec/gloss.
// Three actual no implementa KHR_materials_pbrSpecularGlossiness de forma nativa.
// No toca el GLB: el material se adapta únicamente durante su lectura.
export const EXT_SPEC_GLOSS = "KHR_materials_pbrSpecularGlossiness";
export function extensionSpecGloss(parser) {
  const datos = (i) => parser.json.materials?.[i]?.extensions?.[EXT_SPEC_GLOSS];
  return {
    name: EXT_SPEC_GLOSS,
    getMaterialType(i) {
      return datos(i) ? MeshPhysicalMaterial : null;
    },
    extendMaterialParams(i, params) {
      const sg = datos(i);
      if (!sg) return null;
      const d = sg.diffuseFactor ?? [1, 1, 1, 1];
      const sp = sg.specularFactor ?? [1, 1, 1];
      params.color = new Color().setRGB(d[0], d[1], d[2]);
      params.opacity = d[3] ?? 1;
      params.metalness = 0;
      params.roughness = Math.max(0.045, 1 - (sg.glossinessFactor ?? 1));
      // Aproximación al flujo moderno dieléctrico. Si existe una textura combinada
      // spec/gloss se aprovecha su componente RGB; el brillo usa el factor escalar.
      params.specularColor = new Color().setRGB(sp[0], sp[1], sp[2]);
      const pendientes = [];
      if (sg.diffuseTexture) pendientes.push(parser.assignTexture(params, "map", sg.diffuseTexture, "srgb"));
      if (sg.specularGlossinessTexture) pendientes.push(parser.assignTexture(params, "specularColorMap", sg.specularGlossinessTexture, "srgb"));
      return Promise.all(pendientes);
    },
  };
}

function configurar(loader) {
  loader.register(extensionSpecGloss);
}

export function useModeloPersonaje(url) {
  return useGLTF(url, true, true, configurar);
}

export function precargarModeloPersonaje(url) {
  return useGLTF.preload(url, true, true, configurar);
}

// Normaliza canales UV no representados por el mesh, por instancia, sin alterar
// materiales compartidos por el caché ni la geometría del archivo original.
export function prepararMallas(escena, { ocultar = null, recibirSombras = true } = {}) {
  const filtro = ocultar ? new RegExp(ocultar, "i") : null;
  const canales = ["uv", "uv1", "uv2", "uv3"];
  const materialMap = new Map();
  escena.traverse((o) => {
    if (!o.isMesh) return;
    if (filtro?.test(o.name)) { o.visible = false; return; }
    o.castShadow = true;
    o.receiveShadow = recibirSombras;
    o.frustumCulled = false;
    const adaptar = (original) => {
      if (!original) return original;
      // El mismo material puede usarse en geometrías con distintos juegos UV.
      const geometria = o.geometry?.uuid ?? o.uuid;
      const id = original.uuid + ":" + geometria;
      if (materialMap.has(id)) return materialMap.get(id);
      const m = original.clone();
      m.userData.emisivo0 = m.emissive?.clone();
      m.userData.intensidad0 = m.emissiveIntensity ?? 1;
      for (const k in m) {
        const t = m[k];
        if (t?.isTexture && t.channel > 0 && !o.geometry?.attributes?.[canales[t.channel] ?? "_"]) {
          m[k] = t.clone();
          m[k].channel = 0;
        }
      }
      materialMap.set(id, m);
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(adaptar) : adaptar(o.material);
  });
}
