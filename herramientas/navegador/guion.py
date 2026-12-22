# Guion de captura en el Power Lab: ejecuta pasos (iniciar habilidades, avanzar frames,
# fotos, grabar video con IA o entradas fijas) con el reloj del juego detenido.
# Uso: guion.py salida_base jugador rival guion.json [calidad] [ancho alto]
import asyncio, json, sys, os, subprocess
from playwright.async_api import async_playwright

async def main():
    base, pj, rival, guion = sys.argv[1], sys.argv[2], sys.argv[3], json.load(open(sys.argv[4]))
    cal = sys.argv[5] if len(sys.argv) > 5 else "media"
    W, H = (int(sys.argv[6]), int(sys.argv[7])) if len(sys.argv) > 7 else (1280, 720)
    os.makedirs(os.path.dirname(base), exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": W, "height": H})
        pg.set_default_timeout(600000)
        err = []
        pg.on("console", lambda m: err.append(m.text[:200]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: err.append(f"[pageerror] {e} {getattr(e,'stack','')}"[:900]))
        await pg.add_init_script(f"localStorage.setItem('mmc.configuracion.v1', JSON.stringify({{version:4, calidad:'{cal}'}}))")
        await pg.goto(f"http://localhost:{os.environ.get("PUERTO","4174")}/index.html?combate&lab&cpu2&jugador={pj}&rival={rival}&ktx2=rgba")
        await pg.wait_for_function(f"window.__mmc && window.__mmcAnim && __mmcAnim['{pj}'] && __mmcAnim['{rival}'] && __mmc.sim.fase==='combate'")
        await pg.wait_for_function("!document.body.innerText.includes('CARGANDO')")
        ev = pg.evaluate
        await pg.wait_for_timeout(5000)  # sombras, entorno y shaders listos antes de la primera foto
        await ev("__mmc.entrada.bloqueado=true; __mmc.lab.pausado=true; __mmc.lab.sockets=false; __mmc.lab.trayectorias=false; __mmc.lab.hitboxes=false; __mmc.lab.camara='lateral'; document.querySelectorAll('.power-lab').forEach(e=>e.style.display='none')")
        # Avance común: entradas = IA de ambos (modo 'ia') o fijas; eventos al render; VFX al mismo reloj.
        await ev("""window.__avanzar=(n,modo,entrada)=>{const J=__mmc,s=J.sim;for(let i=0;i<n;i++){
            const a=s.luchadores.find(l=>l.equipo===0&&!l.esAsistencia), c=s.luchadores.find(l=>l.equipo===1&&!l.esAsistencia);
            if(J.iaJugador) J.iaJugador.id=a.id; J.ia.id=c.id;
            const e={}; if(modo==='ia'){e[a.id]=J.iaJugador.decidir(s); e[c.id]=J.ia.decidir(s);} else if(entrada){e[a.id]=Object.assign({mx:0,mz:0,ax:0,ay:0,az:1},entrada);}
            s.paso(e); s.drenarEventos().forEach(x=>{J.poderes?.evento(x,s); J.eventoExterno?.(x)});
            if(J.camJuego){ a.lockOn=true; }}
          if(J.poderes) J.poderes.dtExterno=(J.poderes.dtExterno||0)+n/60;}""")
        n_foto = 0
        for paso in guion:
            if "js" in paso: await ev(f"(()=>{{const s=__mmc.sim,l=s.luchador('0:0'),o=s.luchador('1:0'),J=__mmc;{paso['js']}}})()")
            if "iniciar" in paso:
                ok = await ev(f"(()=>{{const s=__mmc.sim,l=s.luchador('0:0'),o=s.luchador('1:0');l.energia=100;l.recurso=Math.max(l.recurso,60);for(const k in l.enfriamiento)l.enfriamiento[k]=0;return window.__labIniciar(l,'{paso['iniciar']}',s,o)}})()")
                if not ok: print("no inicia", paso["iniciar"])
            if "pasos" in paso: await ev(f"__avanzar({paso['pasos']},'{paso.get('modo','')}',{json.dumps(paso.get('entrada'))})")
            if "cam" in paso:
                c = paso["cam"]
                if c == "lateral" or c == "jugador": await ev(f"__mmc.lab.camara='{c}'")
                else: await ev(f"__mmc.lab.camara='libre'; __mmc.lab.camPos={c[0]}; __mmc.lab.camMira={c[1]}")
            if "zoom" in paso: await ev(f"__mmc.lab.zoom={paso['zoom']}")
            if "foto" in paso:
                await pg.wait_for_timeout(900)
                await pg.screenshot(path=f"{base}_{paso['foto']}.png")
            if "grabar" in paso:
                await ev("__three.setFrameloop('demand')")
                if paso["grabar"].get("camaraJuego"): await ev("__mmc.camJuego=true; __mmc.lab.camara=null; __mmc.sim.luchadores.forEach(l=>{if(l.equipo===0)l.lockOn=true})")
                g = paso["grabar"]; cada = g.get("cada", 2); total = g["frames"]; dirv = f"{base}_{g['nombre']}_cuadros"
                os.makedirs(dirv, exist_ok=True)
                for k in range(0, total, cada):
                    await ev(f"__avanzar({cada},'{g.get('modo','ia')}',{json.dumps(g.get('entrada'))})")
                    if g.get("seguir"): await ev("""(()=>{const s=__mmc.sim,a=s.luchadores.find(l=>l.equipo===0&&!l.esAsistencia),c=s.luchadores.find(l=>l.equipo===1&&!l.esAsistencia);
                      const mx=(a.pos.x+c.pos.x)/2,mz=(a.pos.z+c.pos.z)/2,dx=c.pos.x-a.pos.x,dz=c.pos.z-a.pos.z,d=Math.hypot(dx,dz)||1;
                      let px=-dz/d,pz=dx/d; if(px*-mx+pz*-mz<0){px=-px;pz=-pz;}
                      const R=Math.max(9,d*0.85+7), my=Math.max(a.pos.y,c.pos.y);
                      const ob=[mx+px*R*0.8-mx*0.12,my*0.6+5.5+R*0.5,mz+pz*R*0.8-mz*0.12], L=__mmc.lab;
                      L.camSuave=L.camSuave?L.camSuave.map((v,k)=>v+(ob[k]-v)*0.08):ob; L.miraSuave=L.miraSuave?[L.miraSuave[0]+(mx-L.miraSuave[0])*0.15,L.miraSuave[1]+(my*0.5+1.1-L.miraSuave[1])*0.15,L.miraSuave[2]+(mz-L.miraSuave[2])*0.15]:[mx,my*0.5+1.1,mz];
                      L.camara='libre'; L.camPos=L.camSuave; L.camMira=L.miraSuave;})()""")
                    # Render a demanda: un solo cuadro por foto (el bucle de dibujo queda detenido).
                    await ev("new Promise(r=>{__three.invalidate(); requestAnimationFrame(()=>requestAnimationFrame(r))})")
                    await pg.screenshot(path=f"{dirv}/{k // cada:05d}.jpg", type="jpeg", quality=82)
                fps = 60 // cada
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps), "-i", f"{dirv}/%05d.jpg", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", f"{base}_{g['nombre']}.mp4"], check=True)
        est = await ev("(()=>{const s=__mmc.sim;return {hp:s.luchadores.map(l=>l.def.id+':'+Math.round(l.hp)+':'+l.estado), ent:s.entidades.map(e=>e.tipo+':'+e.clase), objetos:s.objetos.filter(o=>o.estado!=='reposo').map(o=>o.tipo+':'+o.estado), frame:s.frame}})()")
        print(json.dumps({"estado": est, "errores": err[:6]}, ensure_ascii=False))
        await b.close()
asyncio.run(main())
