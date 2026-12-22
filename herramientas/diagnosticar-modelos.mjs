import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROSTER } from "../src/datos/personajes/roster.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root,"public");

export function leerGLB(archivo) {
  const fd = fs.openSync(archivo, "r");
  try {
    const h = Buffer.alloc(20);
    if (fs.readSync(fd,h,0,20,0) !== 20 || h.toString("ascii",0,4) !== "glTF" || h.readUInt32LE(4) !== 2) throw new Error("No es un GLB 2.0 válido");
    const bytes = fs.fstatSync(fd).size;
    const n = h.readUInt32LE(12);
    if (h.readUInt32LE(8) !== bytes || h.readUInt32LE(16) !== 0x4e4f534a || n > bytes - 20 || n > 64 * 1024 * 1024) throw new Error("Cabecera o bloque JSON incompleto");
    const json = Buffer.alloc(n);
    if (fs.readSync(fd,json,0,n,20) !== n) throw new Error("Bloque JSON incompleto");
    return { bytes, gltf: JSON.parse(json.toString("utf8")) };
  } finally { fs.closeSync(fd); }
}
export function diagnosticar() {
  const filas = [];
  for (const def of Object.values(ROSTER).filter(d=>d.jugable && d.modelo?.url)) {
    const archivo = path.resolve(publicDir,def.modelo.url);
    const fila = { personaje: def.nombre, ruta: path.relative(root,archivo), estado:"OK" };
    try {
      if (!archivo.startsWith(publicDir + path.sep)) throw new Error("Ruta fuera de public");
      const { bytes,gltf }=leerGLB(archivo);
      fila.MB = +(bytes/1e6).toFixed(1);
      fila.animaciones = gltf.animations?.length ?? 0;
      fila.esqueletos = gltf.skins?.length ?? 0;
      fila.mallas = gltf.meshes?.length ?? 0;
      if (!fila.animaciones || !fila.esqueletos || !fila.mallas) throw new Error("Faltan animaciones, mallas o esqueletos");
      const clips=new Set(gltf.animations.map(a=>a.name));
      const refs=new Set();
      const recorrer=(v)=>{
        if(!v)return;
        if(typeof v==="string"){refs.add(v);return;}
        if(Array.isArray(v)){for(const x of v)recorrer(x);return;}
        if(typeof v==="object"){
          if(typeof v.clip==="string"){refs.add(v.clip);return;}
          for(const x of Object.values(v))recorrer(x);
        }
      };
      recorrer(def.modelo.animaciones);
      for(const a of Object.values(def.ataques??{})) recorrer(a.anim);
      const faltantes=[...refs].filter(c=>!clips.has(c));
      fila.clipsFaltantes=faltantes;
      if(faltantes.length){fila.estado="AVISO";fila.motivo="Algunas referencias de animación no están en el GLB";}
    }catch(e){fila.estado="ERROR";fila.motivo=e.message;}
    filas.push(fila);
  }
  return filas;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const filas=diagnosticar();
  console.table(filas.map(({clipsFaltantes,...f})=>({...f,faltanClips:clipsFaltantes?.length??"-"})));
  for(const f of filas) if(f.clipsFaltantes?.length)console.log(f.personaje, f.clipsFaltantes.join(", "));
  const error=filas.filter(f=>f.estado==="ERROR").length;
  console.log(`${filas.length} personajes registrados; ${error} errores de archivo.`);
  if(error)process.exitCode=1;
}
