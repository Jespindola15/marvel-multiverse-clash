# Importa la biblioteca de VFX (texturas CC0 del Brackeys VFX Bundle: Kenney Particle Pack,
# RPicster, flipbooks de Thomas Iché y hojas de CodeManu) al formato del juego:
# WebP con alfa, potencias de 2, tamaño acotado. Las hojas animadas se reempaquetan en
# rejillas de 2^n celdas. Los originales quedan en assets-fuente/vfx.
import os, json
from PIL import Image
F = "assets-fuente/vfx/brackeys_vfx_bundle"; D = "public/vfx"
os.makedirs(D, exist_ok=True)
SPRITES = {  # nombre de juego: archivo de origen
  "chispa": "particles/alpha/spark_01_a.png", "chispa2": "particles/alpha/spark_04_a.png", "chispa3": "particles/alpha/spark_06_a.png",
  "llama": "particles/alpha/flame_03_a.png", "llama2": "particles/alpha/flame_05_a.png", "fuego": "particles/alpha/fire_01_a.png",
  "humo": "particles/alpha/smoke_05_a.png", "humo2": "particles/alpha/smoke_07_a.png", "polvo": "particles/alpha/dirt_03_a.png",
  "magia": "particles/alpha/magic_03_a.png", "magia2": "particles/alpha/magic_05_a.png", "estrella": "particles/alpha/star_06_a.png",
  "luz": "particles/alpha/light_01_a.png", "destello": "particles/alpha/flare_01_a.png", "circulo": "particles/alpha/circle_03_a.png",
  "fogonazo": "particles/alpha/muzzle_03_a.png", "corte": "particles/alpha/slash_03_a.png", "corte2": "particles/alpha/slash_01_a.png",
  "quemadura": "particles/alpha/scorch_02_a.png", "rastro": "particles/alpha/trace_04_a.png", "remolino": "particles/alpha/twirl_02_a.png",
  "simbolo": "particles/alpha/symbol_02_a.png",
}
HOJAS = {  # nombre: (archivo, columnas, filas)
  "fuegoAnim": ("flipbooks/fire_01_8x8.tga", 8, 8), "explosionAnim": ("flipbooks/explosion_01_8x8.tga", 8, 8),
  "humoExplosionAnim": ("flipbooks/explosion_smoke_01_8x8.tga", 8, 8), "humoAnim": ("flipbooks/wispy_smoke_01_8x8.tga", 8, 8),
  "anilloElectrico": ("predrawn/electric_ring_6x5.png", 6, 5), "vortice": ("predrawn/vortex_6x5.png", 6, 5),
  "golpeGrande": ("predrawn/big_hit_6x5.png", 6, 5), "impactoBlanco": ("predrawn/impact_white_6x4.png", 6, 4),
  "carga": ("predrawn/charge_7x6.png", 7, 6), "estallidoEstrella": ("predrawn/star_explosion_6x5.png", 6, 5),
  "anilloFuego": ("predrawn/fire_ring_6x5.png", 6, 5), "ondaPurpura": ("predrawn/wavy_purple_6x5.png", 6, 5),
}
meta = {"sprites": {}, "hojas": {}, "licencia": "CC0 1.0 (Brackeys VFX Bundle v1: Kenney, RPicster, Thomas Iché, CodeManu)"}
for n, f in SPRITES.items():
  im = Image.open(f"{F}/{f}").convert("RGBA").resize((256, 256), Image.LANCZOS)
  im.save(f"{D}/{n}.webp", "WEBP", quality=88); meta["sprites"][n] = f"vfx/{n}.webp"
for n, (f, c, r) in HOJAS.items():
  im = Image.open(f"{F}/{f}")
  if im.mode == "RGB":  # flipbooks sin alfa: alfa = luminancia
    a = im.convert("L"); im = im.convert("RGBA"); im.putalpha(a)
  im = im.convert("RGBA")
  cw, ch = im.width // c, im.height // r
  celdas = [im.crop(((i % c) * cw, (i // c) * ch, (i % c + 1) * cw, (i // c + 1) * ch)) for i in range(c * r)]
  # Solo cuadros con contenido (varias hojas traen celdas vacías al principio o al final).
  celdas = [x for x in celdas if x.getchannel("A").getextrema()[1] > 12]
  # Recorte común: caja que contiene el contenido de todos los cuadros, cuadrada y centrada.
  cajas = [x.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for x in celdas]
  cajas = [b for b in cajas if b]
  x0 = min(b[0] for b in cajas); y0 = min(b[1] for b in cajas); x1 = max(b[2] for b in cajas); y1 = max(b[3] for b in cajas)
  cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; lado = max(x1 - x0, y1 - y0) * 1.04
  caja = (int(cx - lado / 2), int(cy - lado / 2), int(cx + lado / 2), int(cy + lado / 2))
  N = 4 if len(celdas) <= 16 else 8
  out = Image.new("RGBA", (N * 128, N * 128))
  for i, x in enumerate(celdas[: N * N]):
    out.paste(x.crop(caja).resize((128, 128), Image.LANCZOS), ((i % N) * 128, (i // N) * 128))
  out.save(f"{D}/{n}.webp", "WEBP", quality=86)
  meta["hojas"][n] = {"url": f"vfx/{n}.webp", "columnas": N, "filas": N, "cuadros": min(len(celdas), N * N)}
json.dump(meta, open(f"{D}/biblioteca.json", "w"), indent=1, ensure_ascii=False)
open("src/juego/vfx/hojas.js", "w").write("// Generado por herramientas/importar-vfx.py: cuadros reales de cada hoja animada.\nexport default " + json.dumps(meta["hojas"], indent=1, ensure_ascii=False) + ";\n")
print("sprites", len(SPRITES), "hojas", len(HOJAS), "KB", sum(os.path.getsize(f"{D}/{x}") for x in os.listdir(D)) // 1024)
