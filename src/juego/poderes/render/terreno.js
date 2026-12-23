import * as THREE from "three";

// Terreno de poder (0.7): dibuja las estructuras que crean los poderes (losas alzadas por
// Hulk, muros de chatarra de Magneto) con la altura, el radio y la vida que tiene la
// simulación; los escombros que dejan al romperse y las grietas/cráteres de los impactos.
// Escombros y grietas persisten durante toda la ronda (se limpian al cambiar de ronda o al
// reiniciar el Power Lab), con presupuestos fijos: 260 cascotes instanciados y 40 grietas.

const MAX_EST = 14, MAX_CASCOTES = 260, MAX_GRIETAS = 40;

// Prisma irregular de hormigón (base y = 0, alto 1, radio ~1): bordes partidos y tope inclinado.
function geoLosa() {
  const g = new THREE.CylinderGeometry(0.78, 1.1, 1, 7, 3).translate(0, 0.5, 0).toNonIndexed();
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const hormigon = new THREE.Color("#6c6862"), tela = new THREE.Color("#2a2826"), interior = new THREE.Color("#8b857b");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.sin(x * 7.3 + z * 4.1 + y * 3.3) * 0.5 + Math.sin(x * 2.9 - z * 9.7) * 0.5;
    p.setX(i, x * (1 + k * 0.16)); p.setZ(i, z * (1 + k * 0.16));
    const tope = y > 0.99;
    if (tope) p.setY(i, y + x * 0.3 + k * 0.14);            // tope partido e inclinado
    // Tope: membrana asfáltica del techo; caras: hormigón con vetas más claras (rotura fresca).
    const c = tope ? tela : (k > 0.25 ? interior : hormigon);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Muro de chatarra: placas y perfiles apilados dentro de un cilindro de radio 1 y alto 1.
function geoChatarra() {
  // Placas finas, perfiles y tubos apilados con colores distintos (óxido, acero, pintura).
  const colores = ["#7a4a32", "#8e959a", "#6b3b2a", "#b08a2e", "#5d6266", "#8a5a3c"].map((c) => new THREE.Color(c));
  const pos = [], nor = [], col = [];
  const agregar = (g, c) => {
    g = g.toNonIndexed();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < 12; i++) {
    const y = (i / 12) * 0.95;
    const tipo = i % 4;
    let g;
    if (tipo === 3) g = new THREE.CylinderGeometry(0.09, 0.09, 1.9, 8).rotateZ(Math.PI / 2);        // tubo
    else if (tipo === 2) g = new THREE.BoxGeometry(2.0, 0.14, 0.18);                                 // perfil
    else g = new THREE.BoxGeometry(1.7 - (i % 3) * 0.25, 0.05, 0.9 + (i % 2) * 0.5);                // placa
    g.rotateY(i * 1.37 + 0.4); g.rotateZ(Math.sin(i * 2.1) * 0.22); g.rotateX(Math.cos(i * 1.7) * 0.18);
    g.translate(Math.sin(i * 3.7) * 0.12, y + 0.06, Math.cos(i * 2.3) * 0.12);
    agregar(g, colores[i % colores.length]);
  }
  for (const x of [-0.55, 0.55]) agregar(new THREE.BoxGeometry(0.12, 1.05, 0.12).translate(x, 0.52, 0), colores[4]);
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  r.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  r.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return r;
}

function texturaGrieta() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d");
  const cx = 128, cy = 128;
  // Mancha de impacto (polvo y hormigón desconchado).
  const grad = x.createRadialGradient(cx, cy, 4, cx, cy, 120);
  grad.addColorStop(0, "rgba(20,18,16,0.75)"); grad.addColorStop(0.35, "rgba(40,36,32,0.35)"); grad.addColorStop(1, "rgba(40,36,32,0)");
  x.fillStyle = grad; x.fillRect(0, 0, 256, 256);
  // Grietas radiales ramificadas (deterministas).
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.strokeStyle = "rgba(8,7,6,0.95)"; x.lineCap = "round";
  const rama = (px, py, ang, largo, grosor) => {
    if (largo < 6 || grosor < 0.4) return;
    x.lineWidth = grosor; x.beginPath(); x.moveTo(px, py);
    let qx = px, qy = py;
    for (let k = 0; k < 4; k++) { ang += (rnd() - 0.5) * 0.7; qx += Math.cos(ang) * largo / 4; qy += Math.sin(ang) * largo / 4; x.lineTo(qx, qy); }
    x.stroke();
    if (rnd() < 0.7) rama(qx, qy, ang + (rnd() - 0.5) * 1.4, largo * 0.55, grosor * 0.6);
    rama(qx, qy, ang, largo * 0.6, grosor * 0.7);
  };
  for (let i = 0; i < 9; i++) rama(cx, cy, (i / 9) * Math.PI * 2 + rnd() * 0.4, 46 + rnd() * 30, 3.2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class TerrenoPoder {
  constructor(padre) {
    this.raiz = new THREE.Group(); padre.add(this.raiz);
    const matLosa = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true });
    const matChatarra = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.42, metalness: 0.8, flatShading: true, emissive: "#5a1a50", emissiveIntensity: 0 });
    this.geo = { losaAlzada: geoLosa(), chatarra: geoChatarra() };
    this.mat = { losaAlzada: matLosa, chatarra: matChatarra };
    this.est = Array.from({ length: MAX_EST }, () => {
      const m = new THREE.Mesh(this.geo.losaAlzada, matLosa.clone());
      m.castShadow = m.receiveShadow = true; m.visible = false; this.raiz.add(m);
      return { m, id: null, temblor: 0, clase: null };
    });
    // Cascotes persistentes (instanciados): vuelan, rebotan una vez y quedan en el suelo.
    this.cascoteGeo = new THREE.DodecahedronGeometry(1, 0);
    this.cascotes = new THREE.InstancedMesh(this.cascoteGeo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), MAX_CASCOTES);
    this.cascotes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.cascotes.castShadow = true; this.cascotes.receiveShadow = true; this.cascotes.frustumCulled = false;
    this.cascotes.count = 0;
    this.raiz.add(this.cascotes);
    this.lista = []; this.sigCascote = 0;
    // Grietas y cráteres (planos en el suelo).
    const texG = texturaGrieta();
    this.grietas = Array.from({ length: MAX_GRIETAS }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: texG, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 1; m.receiveShadow = true; this.raiz.add(m);
      return m;
    });
    this.sigGrieta = 0;
    this.ronda = null; this.ultimoFrame = 0;
    this.tmp = new THREE.Object3D(); this.col = new THREE.Color();
  }

  limpiar() {
    this.lista = []; this.cascotes.count = 0; this.sigCascote = 0;
    for (const g of this.grietas) g.visible = false;
  }

  grieta(p, radio, crater = false) {
    const m = this.grietas[this.sigGrieta++ % MAX_GRIETAS];
    m.position.set(p.x, (p.y ?? 0) + 0.035 + (this.sigGrieta % 7) * 0.002, p.z);
    m.rotation.z = (this.sigGrieta * 2.39) % 6.28;
    m.scale.setScalar(radio * 2 * (crater ? 1.1 : 1));
    m.material.color.set(crater ? "#5a5550" : "#8a857e");
    m.visible = true;
  }

  // Cascotes que salen de un punto y quedan en el suelo hasta el fin de la ronda.
  romper(p, n, tam, color, fuerza = 5) {
    for (let i = 0; i < n; i++) {
      const k = this.sigCascote++ % MAX_CASCOTES;
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.8;
      const c = { p: new THREE.Vector3(p.x + Math.cos(a) * 0.2, p.y, p.z + Math.sin(a) * 0.2), v: new THREE.Vector3(Math.cos(a) * fuerza * (0.4 + Math.random() * 0.8), 2 + Math.random() * fuerza, Math.sin(a) * fuerza * (0.4 + Math.random() * 0.8)),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), s: tam * (0.45 + Math.random() * 0.8), quieto: false, rebotes: 0, color: new THREE.Color(color).multiplyScalar(0.75 + Math.random() * 0.45) };
      this.lista[k] = c;
    }
    this.cascotes.count = Math.min(MAX_CASCOTES, Math.max(this.cascotes.count, this.sigCascote));
  }

  evento(ev, sim) {
    if (ev.tipo === "grieta") this.grieta(ev.punto, ev.radio ?? 1.5, ev.crater);
    else if (ev.tipo === "estructuraGolpe") { const s = this.est.find((x) => x.id === ev.entidad); if (s) s.temblor = 0.16; }
    else if (ev.tipo === "estructuraRota") {
      const metal = ev.clase === "chatarra";
      this.romper(ev.punto, metal ? 7 : 12, ev.r * (metal ? 0.42 : 0.36), metal ? "#6f5f52" : "#8c877e", 4);
      this.grieta({ x: ev.punto.x, z: ev.punto.z }, ev.r * 1.4);
    } else if (ev.tipo === "objetoDestruido" && (ev.clase === "losa" || ev.clase === "barrera")) {
      this.romper(ev.punto ?? { x: 0, y: 0.5, z: 0 }, 9, 0.22, "#8f8a82", 4);
    }
  }

  actualizar(sim, dt) {
    // Ronda nueva o reinicio del laboratorio: el terreno vuelve a estar intacto.
    if (this.ronda !== sim.ronda || sim.frame < this.ultimoFrame - 5) this.limpiar();
    this.ronda = sim.ronda; this.ultimoFrame = sim.frame;

    let i = 0;
    for (const e of sim.entidades) {
      if (e.tipo !== "estructura") continue;
      const s = this.est[i++]; if (!s) break;
      if (s.clase !== e.clase) { s.m.geometry = this.geo[e.clase] ?? this.geo.losaAlzada; s.m.material = (this.mat[e.clase] ?? this.mat.losaAlzada).clone(); s.clase = e.clase; }
      s.id = e.id;
      const h = Math.max(0.02, e.h);
      const sac = s.temblor > 0 ? Math.sin(s.temblor * 140) * 0.05 : 0;
      s.temblor = Math.max(0, s.temblor - dt);
      s.m.position.set(e.pos.x + sac, e.pos.y ?? 0, e.pos.z);
      s.m.scale.set(e.r, h, e.r);
      s.m.rotation.set(e.inclina ?? 0, e.rotY ?? 0, (e.inclina ?? 0) * 0.6);
      // Daño visible: se oscurece y (chatarra) brilla el magnetismo al estar intacta.
      const k = Math.max(0, e.hp / e.hpMax);
      s.m.material.color.copy(this.mat[e.clase]?.color ?? this.mat.losaAlzada.color).multiplyScalar(0.55 + 0.45 * k);
      if (e.clase === "chatarra") s.m.material.emissiveIntensity = 0; // 0.8: metal real, sin brillo violeta
      s.m.visible = true;
    }
    for (; i < this.est.length; i++) { this.est[i].m.visible = false; this.est[i].id = null; }

    // Cascotes: balística simple hasta asentarse.
    const t = this.tmp;
    for (let k = 0; k < this.cascotes.count; k++) {
      const c = this.lista[k]; if (!c) continue;
      if (!c.quieto) {
        c.v.y -= 22 * dt;
        c.p.addScaledVector(c.v, dt);
        c.r.x += c.v.x * dt * 2; c.r.z += c.v.z * dt * 2;
        if (c.p.y <= c.s * 0.6) {
          c.p.y = c.s * 0.6;
          if (c.rebotes++ < 1 && c.v.y < -3) { c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; }
          else c.quieto = true;
        }
      }
      t.position.copy(c.p); t.rotation.copy(c.r); t.scale.set(c.s, c.s * 0.7, c.s * 0.9); t.updateMatrix();
      this.cascotes.setMatrixAt(k, t.matrix);
      this.cascotes.setColorAt(k, c.color);
    }
    this.cascotes.instanceMatrix.needsUpdate = true;
    if (this.cascotes.instanceColor) this.cascotes.instanceColor.needsUpdate = true;
  }
}
