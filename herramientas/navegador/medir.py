# Mide draw calls, triángulos, texturas/geometrías en GPU y tiempo de CPU por frame
# (render forzado N veces) en una vista fija de combate. Uso: medir.py puerto jugador rival calidad
import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    port, j, r, cal = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 1280, "height": 720})
        await pg.add_init_script(f"localStorage.setItem('mmc.configuracion.v1', JSON.stringify({{version:4, calidad:'{cal}'}}))")
        await pg.goto(f"http://localhost:{port}/index.html?combate&jugador={j}&rival={r}&ktx2=rgba", timeout=600000)
        await pg.wait_for_function("window.__mmc && __mmc.sim && __mmc.sim.fase==='combate'", timeout=600000)
        await pg.wait_for_function("!document.body.innerText.includes('CARGANDO')", timeout=600000)
        await pg.wait_for_timeout(4000)
        res = await pg.evaluate("""(()=>{const {gl,scene,camera}=__three; const i=gl.info; i.autoReset=false; i.reset();
          const t0=performance.now(); const N=10; for(let k=0;k<N;k++){ if(__mmc.poderes&&__mmc.poderes.vfx){} gl.render(scene,camera);} const dt=(performance.now()-t0)/N;
          const r={calls:i.render.calls/N, triangulos:Math.round(i.render.triangles/N), texturas:i.memory.textures, geometrias:i.memory.geometries, programas:i.programs.length, msPorRender_swiftshader:+dt.toFixed(1)};
          i.autoReset=true; let mallas=0; scene.traverse(o=>{if(o.isMesh)mallas++}); r.mallas=mallas; r.heapMB=performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null; return r})()""")
        print(json.dumps(res))
        await b.close()
asyncio.run(main())
