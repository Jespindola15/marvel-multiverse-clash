# Capturas del escenario con cámara libre (Power Lab): vista.py salida.png "x,y,z|mx,my,mz" ...
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    vistas = sys.argv[2:]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        errores = []
        pg.on("console", lambda m: errores.append(m.text[:200]) if m.type == "error" else None)
        cal = sys.argv[1].split(":")[1] if ":" in sys.argv[1] else "media"
        await pg.add_init_script(f"localStorage.setItem('mmc.configuracion.v1', JSON.stringify({{version:4, calidad:'{cal}'}}))")
        await pg.goto("http://localhost:4174/index.html?combate&lab&jugador=thor&rival=venom&ktx2=rgba", timeout=600000)
        await pg.wait_for_function("window.__mmc && __mmc.sim && __mmc.sim.fase==='combate'", timeout=600000)
        await pg.wait_for_function("!document.body.innerText.includes('CARGANDO')", timeout=600000)
        await pg.evaluate("__mmc.entrada.bloqueado=true; __mmc.lab.pausado=true; __mmc.lab.camara='libre'; document.querySelectorAll('.hud, .hud-compacto, .panel-lab, [class*=hud], [class*=lab]').forEach(e=>e.style.display='none')")
        base = sys.argv[1].split(":")[0]
        for i, v in enumerate(vistas):
            pos, mira = v.split("|")
            await pg.evaluate(f"__mmc.lab.camPos=[{pos}]; __mmc.lab.camMira=[{mira}]")
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=base.replace(".png", f"_{i}.png"))
        print("errores", errores[:5])
        await b.close()
asyncio.run(main())
