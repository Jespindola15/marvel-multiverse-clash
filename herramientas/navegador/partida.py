import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    j, r, cal, out = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        err = []
        pg.on("console", lambda m: err.append(m.text[:160]) if m.type == "error" else None)
        pg.on("pageerror", lambda e: err.append(str(e)[:160]))
        await pg.add_init_script(f"localStorage.setItem('mmc.configuracion.v1', JSON.stringify({{version:4, calidad:'{cal}'}}))")
        await pg.goto(f"http://localhost:4174/index.html?combate&jugador={j}&rival={r}&ktx2=rgba&cpu2", timeout=600000)
        await pg.wait_for_function("window.__mmc && __mmc.sim && __mmc.sim.fase==='combate'", timeout=600000)
        await pg.wait_for_function("!document.body.innerText.includes('CARGANDO')", timeout=600000)
        # El jugador lo controla la IA para generar acción real.
        await pg.evaluate("__mmc.entrada && (__mmc.entrada.bloqueado=true); __mmc.iaJugador = __mmc.iaJugador || null")
        for i in range(4):
            await pg.wait_for_timeout(5000)
            await pg.screenshot(path=out.replace(".png", f"_{i}.png"), timeout=180000)
        hp = await pg.evaluate("__mmc.sim.luchadores.map(l=>l.def.id+':'+Math.round(l.hp))")
        print("hp", hp, "errores", err[:6])
        await b.close()
asyncio.run(main())
