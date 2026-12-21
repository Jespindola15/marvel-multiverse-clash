# Power Lab en navegador: para cada personaje ejecuta sus habilidades contra un rival
# quieto, avanza la simulación frame a frame y captura los frames clave.
import asyncio, json, sys, time
from playwright.async_api import async_playwright
OUT = "/home/claude/shots/v06"
async def personaje(b, pj, rival, habilidades, frames):
    pg = await b.new_page(viewport={"width": 1280, "height": 720})
    pg.set_default_timeout(400000)
    errores = []
    pg.on("console", lambda m: errores.append(m.text[:240]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errores.append(f"[pageerror] {e}"[:300]))
    await pg.add_init_script("localStorage.setItem('mmc.configuracion.v1', JSON.stringify({version:4, calidad:'media'}))")
    await pg.goto(f"http://localhost:4174/index.html?combate&lab&jugador={pj}&rival={rival}&ktx2=rgba")
    await pg.wait_for_function(f"window.__mmc && window.__mmcAnim && __mmcAnim['{pj}'] && __mmcAnim['{rival}'] && __mmc.sim.fase==='combate'", timeout=400000)
    ev = pg.evaluate
    await pg.wait_for_function("!document.body.innerText.includes('CARGANDO')", timeout=400000)
    await ev("__mmc.entrada.bloqueado=true; __mmc.lab.pausado=true; __mmc.lab.sockets=false; __mmc.lab.oculto=true; __mmc.lab.camara='lateral'; document.querySelectorAll('.hud, .hud-compacto').forEach(e=>e.style.opacity=0.35)")
    caps = []
    info = []
    for h in habilidades:
        await ev(f"__mmc.lab.reiniciar(); __mmc.lab.zoom={ZOOM}")
        if PREP: await ev(f"(()=>{{const s=__mmc.sim,l=s.luchador('0:0'),o=s.luchador('1:0');{PREP}}})()")
        # Ejecuta la habilidad desde el panel (misma función) y avanza hasta cada frame pedido.
        ok = await ev(f"""(()=>{{const s=__mmc.sim,l=s.luchador('0:0'),o=s.luchador('1:0');l.energia=100;l.recurso=100;for(const k in l.enfriamiento)l.enfriamiento[k]=0;
          l.yaw=0;l.lockOn=true; if('{h}'==='-') return true; const a=l.def.ataques['{h}']; if(!a) return false; if(a.aereo){{l.pos.y=2.5;l.enSuelo=false;l.estado='caida';}}
          if('{h}'==='-') return true; return window.__labIniciar(l,'{h}',s,o)}})()""")
        if not ok: info.append({"hab": h, "error": "no inicia"}); continue
        hecho = 0
        lista = frames(h)
        if lista == [-1]:
            lista = await ev(f"""(()=>{{const a=__mmc.sim.luchador('0:0').def.ataques['{h}'];const imp=a.golpes.length?a.golpes[0].desde:10;return [imp+1,imp+3,imp+7]}})()""")
        if lista == [0]:
            lista = await ev(f"""(()=>{{const a=__mmc.sim.luchador('0:0').def.ataques['{h}'];const ac=[...(a.acciones||[]).map(x=>x.frame),...(a.proyectiles||[]).map(x=>x.frame)].filter(Boolean);
              const imp=a.golpes.length?a.golpes[0].desde:(ac.length?Math.min(...ac):10);return [Math.max(2,imp-6),imp+1,Math.min(a.duracion-1,imp+12)]}})()""")
        for f in lista:
            n = f - hecho
            if n > 0:
                await ev(f"(()=>{{for(let i=0;i<{n};i++){{__mmc.sim.paso({{'0:0':Object.assign({{mx:0,mz:0,ax:0,ay:0,az:1}},{ENTRADA})}});__mmc.sim.drenarEventos().forEach(e=>__mmc.poderes?.evento(e,__mmc.sim))}};if(__mmc.poderes)__mmc.poderes.dtExterno=(__mmc.poderes.dtExterno||0)+{n}/60}})()")
                hecho = f
            await pg.wait_for_timeout(1400)
            ruta = f"{OUT}/{pj}__{h}__f{f}.png"
            await pg.screenshot(path=ruta); caps.append(ruta)
            xy = await ev("(()=>{const l=__mmc.sim.luchador('0:0'),c=__three.camera;const v=new c.position.constructor(l.pos.x,l.pos.y+l.def.hurtbox.alto*0.5,l.pos.z).project(c);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})()")
            from PIL import Image
            im = Image.open(ruta); x, y = int(xy[0]), int(xy[1]); R = 230
            im.crop((max(0, x - R), max(0, y - R), min(im.width, x + R), min(im.height, y + R))).save(ruta.replace(".png", "_crop.png"))
        est = await ev("(()=>{const s=__mmc.sim;return {rival:Math.round(s.luchador('1:0').hp),ent:s.entidades.map(e=>e.tipo+':'+e.clase+':'+(e.estado||'')),proy:s.proyectiles.length}})()")
        info.append({"hab": h, **est})
    faltan = await ev(f"[...__mmcAnim['{pj}'].faltantes]")
    await pg.close()
    return {"pj": pj, "errores": errores[:6], "faltantes": faltan, "info": info, "capturas": caps}
async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    pj = sys.argv[1]; rival = sys.argv[2]; habs = sys.argv[3].split(","); fr = [int(x) for x in sys.argv[4].split(",")]
    global PREP, ENTRADA, ZOOM
    PREP = sys.argv[5] if len(sys.argv) > 5 else ""; ENTRADA = sys.argv[6] if len(sys.argv) > 6 else "{}"; ZOOM = sys.argv[7] if len(sys.argv) > 7 else "1"
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        r = await personaje(b, pj, rival, habs, lambda h: fr)
        print(json.dumps(r, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
