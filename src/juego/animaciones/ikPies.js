import * as THREE from "three";

// 0.10 · IK de pies en tiempo real (dos huesos: muslo → pantorrilla → pie).
//
// Después del mixer y de las capas procedurales, cada pie:
//  1. No atraviesa el suelo: si el clip (o la mezcla) lo deja por debajo del piso del
//     luchador, se sube hasta apoyarlo.
//  2. Se «planta» mientras está apoyado: cuando el pie toca el suelo se fija su posición
//     en el mundo y la pierna se resuelve hacia ese punto, así el cuerpo puede desplazarse
//     unos centímetros (root motion mezclado con el avance del ataque, giros, empujes) sin
//     que el pie patine. El anclaje se suelta al levantar el pie o si la distancia supera
//     el alcance natural de la pierna.
// La rotación del pie en el mundo se conserva (queda apoyado, no se dobla con la rodilla).

const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const tA = V(), tB = V(), tC = V(), tT = V(), tX = V(), tY = V();
const qP = Q(), qW = Q(), qD = Q(), qPie = Q();

const RE = { thigh_l: /^thigh_l(_\d+)?$/i, calf_l: /^calf_l(_\d+)?$/i, foot_l: /^foot_l(_\d+)?$/i, thigh_r: /^thigh_r(_\d+)?$/i, calf_r: /^calf_r(_\d+)?$/i, foot_r: /^foot_r(_\d+)?$/i };

export class IKPies {
  constructor(raiz) {
    const h = {};
    raiz.traverse((o) => { if (!o.isBone) return; for (const [k, re] of Object.entries(RE)) if (!h[k] && re.test(o.name)) h[k] = o; });
    this.piernas = ["l", "r"].map((s) => (h[`thigh_${s}`] && h[`calf_${s}`] && h[`foot_${s}`] ? { muslo: h[`thigh_${s}`], rodilla: h[`calf_${s}`], pie: h[`foot_${s}`], ancla: null, peso: 0, alturaRef: null } : null)).filter(Boolean);
    this.activo = this.piernas.length === 2;
    this.estadisticas = { plantados: 0, corregidos: 0 };
  }

  // `suelo`: altura del piso bajo el luchador (m, mundo). `apoyar`: estados con pies en el suelo.
  aplicar(raiz, suelo, apoyar, dt, escala = 1) {
    if (!this.activo) return;
    raiz.updateMatrixWorld(true);
    for (const p of this.piernas) {
      p.pie.getWorldPosition(tC);
      p.muslo.getWorldPosition(tA); p.rodilla.getWorldPosition(tB);
      const largo = tA.distanceTo(tB) + tB.distanceTo(tC);
      // Altura del tobillo en reposo (el pie apoyado no tiene el tobillo a 0).
      const alto = tC.y - suelo;
      // Mínimo observado con el pie apoyado (acotado), recupera despacio si el clip cambia.
      if (p.alturaRef == null) p.alturaRef = 0.06 * escala;
      if (apoyar && alto > 0.01) p.alturaRef = THREE.MathUtils.clamp(Math.min(p.alturaRef + dt * 0.02, alto), 0.02 * escala, 0.12 * escala);
      const apoyado = apoyar && alto < p.alturaRef + 0.05 * escala;
      let objetivo = null;
      if (apoyado) {
        if (!p.ancla) p.ancla = tC.clone();
        // Suelta si la pierna no llega o si el clip quiere mover el pie lejos (paso real).
        if (p.ancla.distanceTo(tA) > largo * 0.98 || Math.hypot(p.ancla.x - tC.x, p.ancla.z - tC.z) > 0.22 * escala) p.ancla = tC.clone();
        p.peso = Math.min(1, p.peso + dt * 12);
        objetivo = tT.set(p.ancla.x, Math.max(p.ancla.y, suelo + p.alturaRef), p.ancla.z);
        this.estadisticas.plantados++;
      } else {
        p.ancla = null;
        p.peso = Math.max(0, p.peso - dt * 8);
        if (alto < p.alturaRef - 0.005) objetivo = tT.set(tC.x, suelo + p.alturaRef, tC.z);   // atravesaba el suelo
      }
      if (!objetivo || (p.peso <= 0 && alto >= p.alturaRef - 0.005)) continue;
      const w = apoyado ? p.peso : 1;
      objetivo.lerpVectors(tC, objetivo, w);
      if (objetivo.distanceToSquared(tC) < 1e-6) continue;
      this.resolver(p, objetivo);
      this.estadisticas.corregidos++;
    }
  }

  resolver(p, T) {
    const { muslo, rodilla, pie } = p;
    pie.getWorldQuaternion(qPie);                 // orientación del pie a conservar
    muslo.getWorldPosition(tA); rodilla.getWorldPosition(tB); pie.getWorldPosition(tC);
    const a = tA.distanceTo(tB), b = tB.distanceTo(tC);
    const AT = tX.subVectors(T, tA);
    const c = THREE.MathUtils.clamp(AT.length(), Math.abs(a - b) + 1e-4, a + b - 1e-4);
    AT.normalize();
    // Plano de la pierna: definido por la dirección de la rodilla actual (polo).
    const polo = tY.subVectors(tB, tA).sub(AT.clone().multiplyScalar(tY.subVectors(tB, tA).dot(AT)));
    if (polo.lengthSq() < 1e-8) polo.set(0, 0, 1);
    polo.normalize();
    const cosA = THREE.MathUtils.clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const B2 = V().copy(tA).addScaledVector(AT, a * cosA).addScaledVector(polo, a * sinA);
    // Muslo: lleva la rodilla de B a B2.
    girarHueso(muslo, V().subVectors(tB, tA).normalize(), V().subVectors(B2, tA).normalize());
    muslo.updateMatrixWorld(true);
    // Pantorrilla: lleva el pie hacia el objetivo.
    rodilla.getWorldPosition(tB); pie.getWorldPosition(tC);
    girarHueso(rodilla, V().subVectors(tC, tB).normalize(), V().subVectors(T, tB).normalize());
    rodilla.updateMatrixWorld(true);
    // Pie: recupera su orientación de mundo.
    rodilla.getWorldQuaternion(qP);
    pie.quaternion.copy(qP.invert().multiply(qPie));
    pie.updateMatrixWorld(true);
  }
}

// Rota un hueso (en mundo) para que la dirección `desde` pase a `hacia`.
function girarHueso(hueso, desde, hacia) {
  qD.setFromUnitVectors(desde, hacia);
  hueso.getWorldQuaternion(qW);
  const padre = hueso.parent;
  padre.getWorldQuaternion(qP);
  // local' = P⁻¹ · D · W
  hueso.quaternion.copy(qP.invert().multiply(qD).multiply(qW));
}
