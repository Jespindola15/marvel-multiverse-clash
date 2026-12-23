import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { IKPies } from "./ikPies.js";
const PIES_APOYADOS = new Set(["idle", "ataque", "bloqueo", "bloqueoStun", "aterrizaje", "golpeado", "levantarse"]);
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as clonarEsqueleto } from "three/examples/jsm/utils/SkeletonUtils.js";
import { ControladorAnimacion } from "./ControladorAnimacion.js";
import { aplicarEstilo } from "./estiloComic.js";
import { useHud } from "../../store/gameStore.js";
import { SOCKETS } from "../../datos/generado/sockets.js";
import { desregistrar, registrarModelo } from "../../juego/poderes/render/registro.js";

// Personaje definitivo (GLB con esqueleto). La simulación manda: el controlador
// solo elige y escala clips; la posición/orientación vienen de VistaLuchador.
export function PersonajeGLB({ def, obtener }) {
  const gltf = useGLTF(def.modelo.url);
  const escena = useMemo(() => {
    const c = clonarEsqueleto(gltf.scene);
    const ocultar = def.sockets?.ocultarMallas ? new RegExp(def.sockets.ocultarMallas, "i") : null;
    c.traverse((o) => {
      if (!o.isMesh) return;
      // Mallas del GLB que no son geometría del personaje (tarjetas de efectos) o armas
      // que el juego reemplaza por las suyas (katanas/pistolas de Deadpool).
      if (ocultar && ocultar.test(o.name)) { o.visible = false; return; }
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      // Materiales propios por instancia (los efectos de estado los modifican: coraza, furia).
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      for (const m of [o.material].flat()) { m.userData.emisivo0 = m.emissive?.clone(); m.userData.intensidad0 = m.emissiveIntensity ?? 1; estiloPersonaje(m); }
      // Algunos GLB del roster (Human Torch: cabeza, ojos, pelo) referencian canales UV que la
      // malla no tiene (texCoord 4) y el shader no compila (la cara desaparecía). Se remapean
      // al canal 0 si el atributo no existe.
      const canales = ["uv", "uv1", "uv2", "uv3"];
      for (const m of [o.material].flat()) for (const k in m) {
        const t = m[k];
        if (t?.isTexture && t.channel > 0 && !o.geometry.attributes[canales[t.channel] ?? "_"]) { m[k] = t.clone(); m[k].channel = 0; }
      }
    });
    return c;
  }, [gltf.scene]);
  const ctrl = useMemo(() => {
    const c = new ControladorAnimacion(escena, gltf.animations, def.modelo.animaciones);
    c.prepararHuesos(escena);
    c.ik = new IKPies(escena);   // 0.10: IK de pies en tiempo real
    return c;
  }, [escena, gltf.animations, def]);
  const estilo = useHud((s) => s.config?.estiloComic ?? false);

  useEffect(() => { aplicarEstilo(escena, estilo); }, [escena, estilo]);
  // Registro de huesos para la etapa de poderes (por id de luchador de la simulación).
  useEffect(() => {
    const id = obtener()?.id;
    if (!id) return;
    registrarModelo(id, def, escena);
    return () => desregistrar(id, escena);
  }, [escena, def, obtener]);
  useEffect(() => {
    // Gancho de depuración/pruebas: controlador accesible por id de luchador.
    const reg = (window.__mmcAnim ??= {});
    reg[def.id] = ctrl;
    return () => { ctrl.detener(); if (reg[def.id] === ctrl) delete reg[def.id]; };
  }, [ctrl, def.id]);
  useEffect(() => {
    const t = setTimeout(() => { if (ctrl.faltantes.size) console.warn(`[${def.id}] clips no encontrados:`, [...ctrl.faltantes]); }, 3000);
    return () => clearTimeout(t);
  }, [ctrl, def.id]);

  useFrame((_, dt) => {
    const l = obtener();
    if (!l) return;
    ctrl.seguir(l);
    ctrl.actualizar(Math.min(dt, 0.05), l.hitstop > 0);
    anclarPelvis(escena, ctrl);
    ctrl.capaReaccion(l);
    ctrl.capaMirada(l, dt);
    // 0.10: pies apoyados (anti-deslizamiento) en estados con apoyo; nunca bajo el suelo.
    if (useHud.getState().config?.ikPies !== false) ctrl.ik.aplicar(escena, l.pos.y, l.enSuelo && PIES_APOYADOS.has(l.estado), Math.min(dt, 0.05), def.modelo.altura / 1.8);
    efectoMaterial(escena, l);
    if ((ctrl.cuadro = (ctrl.cuadro ?? 0) + 1) % 10 === 0) ctrl.validar(l);
  });

  // Escala y orientación compartidas con la simulación: la tabla de sockets mide el modelo
  // (altura en pose de bind y hacia dónde mira) y `modelo.altura` fija su altura en metros.
  const tabla = SOCKETS[def.id];
  const escala = def.modelo.escala ?? (tabla ? def.modelo.altura / tabla.alto : 1);
  const rotY = def.modelo.rotacionY ?? tabla?.rotacionY ?? 0;
  return <primitive object={escena} scale={escala} rotation={[0, rotY, 0]} />;
}

// Anclaje por la pelvis: los clips con desplazamiento propio (acrobacias de mocap, lunges)
// no deben sacar al modelo de su posición en la simulación. Se recoloca la escena para
// que la pelvis quede sobre el origen del luchador en XZ (la tabla de sockets usa lo mismo).
const vAncla = new THREE.Vector3();
function anclarPelvis(escena, ctrl) {
  const p = ctrl.huesos?.pelvis, padre = escena.parent;
  if (!p || !padre) return;
  escena.position.set(0, 0, 0);
  padre.updateWorldMatrix(true, false);
  escena.updateWorldMatrix(false, true);
  p.getWorldPosition(vAncla);
  padre.worldToLocal(vAncla);
  escena.position.set(-vAncla.x, 0, -vAncla.z);
}

// Efectos de estado sobre los materiales: coraza simbionte (brillo frío pulsante),
// furia gamma (resplandor verde), campo/efectos sin cambio. Vuelve al original al terminar.
const C_CORAZA = new THREE.Color("#5f7bd8"), C_FURIA = new THREE.Color("#3cff4f");
const C_CINETICA = new THREE.Color("#9b5cff"), C_BERSERKER = new THREE.Color("#ff3a1a"), C_ELECTRICO = new THREE.Color("#7fc8ff"), C_FUEGO = new THREE.Color("#ff6a12");
// 0.6: energía cinética (Black Panther, crece con la carga), berserker, electricidad (Thor)
// y combustión (Human Torch: el cuerpo arde siempre en combate y más fuerte en combustión).
function colorEstado(l, t) {
  const e = l.efectos ?? {};
  if (e.coraza > 0) return [C_CORAZA, 0.35 + Math.sin(t * 6) * 0.15];
  // 0.7: resplandor más contenido (antes tapaba el modelo y la lectura de los golpes).
  if (e.furiaGamma > 0) return [C_FURIA, 0.05 + Math.sin(t * 9) * 0.03];
  if (e.berserker > 0) return [C_BERSERKER, 0.35 + Math.sin(t * 12) * 0.2];
  if (l.def.recurso === "cinetica" && l.recurso > 4) return [C_CINETICA, (l.recurso / 100) * (1.4 + Math.sin(t * 5) * 0.3)];
  if (e.electrico > 0) return [C_ELECTRICO, 0.25 + Math.max(0, Math.sin(t * 31)) * 0.35];
  if (l.def.estelaFuego && l.hp > 0) return [C_FUEGO, e.combustion > 0 ? 1.6 + Math.sin(t * 14) * 0.3 : 0.75 + Math.sin(t * 9) * 0.15];
  return null;
}
function efectoMaterial(escena, l) {
  const t = performance.now() / 1000;
  const estado = colorEstado(l, t);
  const activo = !!estado;
  if (!activo && !escena.userData.efectoActivo) return;
  escena.userData.efectoActivo = activo;
  const k = activo ? estado[1] : 0;
  escena.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (!m.emissive) continue;
      if (!activo) { if (m.userData.emisivo0) m.emissive.copy(m.userData.emisivo0); m.emissiveIntensity = m.userData.intensidad0; continue; }
      m.emissive.copy(estado[0]);
      m.emissiveIntensity = k;
    }
  });
}

// 0.11 · Dirección artística: sombreado por bandas selectivo (solo en los personajes, mezclado
// al 30 % con el PBR) y luz de borde sutil. Separa a los luchadores del escenario sin
// convertirlos en siluetas brillantes.
function estiloPersonaje(m) {
  if (!m.isMeshStandardMaterial || m.userData.estilo011) return;
  m.userData.estilo011 = true;
  m.envMapIntensity = (m.envMapIntensity ?? 1) * 0.6; // el cielo 0.11 es más brillante: los personajes conservan su tono
  const previo = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    previo?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      {
        float lum = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
        float banda = (floor(lum * 3.5) + 0.5) / 3.5;
        reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, reflectedLight.directDiffuse * (banda / max(lum, 1e-3)), 0.3);
        float borde = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 4.0);
        reflectedLight.indirectDiffuse += borde * (0.12 * diffuseColor.rgb + 0.012);
      }`);
  };
  const clave = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (clave ? clave() : "") + "|personaje-011";
}
