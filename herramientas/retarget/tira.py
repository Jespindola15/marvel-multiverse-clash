# 0.9 · Dibuja tiras de 8 poses (vista lateral y frontal) por segmento de mocap.
# Uso: python3 tira.py entrada.json salida.png
import json, sys
import cairocffi as cairo

d = json.load(open(sys.argv[1]))
H = d["huesos"]; idx = {h: i for i, h in enumerate(H)}
LINEAS = [("pelvis", "spine_01"), ("spine_01", "head"), ("spine_01", "upperarm_l"), ("upperarm_l", "lowerarm_l"), ("lowerarm_l", "hand_l"),
          ("spine_01", "upperarm_r"), ("upperarm_r", "lowerarm_r"), ("lowerarm_r", "hand_r"), ("pelvis", "thigh_l"), ("thigh_l", "calf_l"), ("calf_l", "foot_l"),
          ("pelvis", "thigh_r"), ("thigh_r", "calf_r"), ("calf_r", "foot_r")]
seg = d["segmentos"]; C = 110; F = 150
sup = cairo.ImageSurface(cairo.FORMAT_RGB24, 8 * C + 150, len(seg) * F)
cx = cairo.Context(sup); cx.set_source_rgb(1, 1, 1); cx.paint()
for r, s in enumerate(seg):
    cx.set_source_rgb(0, 0, 0); cx.move_to(4, r * F + 14); cx.set_font_size(11); cx.show_text(s["spec"])
    p0 = s["poses"][0][idx["pelvis"]]
    ys = [p[1] for pose in s["poses"] for p in pose if p]; suelo = min(ys); alto = max(ys) - suelo or 1
    for c, pose in enumerate(s["poses"]):
        ox, oy = 150 + c * C + C / 2, r * F + F - 10
        k = (F - 30) / max(alto, 1.8)
        for a, b in LINEAS:
            pa, pb = pose[idx[a]], pose[idx[b]]
            if not pa or not pb: continue
            izq = a.endswith("_l") or b.endswith("_l")
            cx.set_source_rgb(0.85, 0.2, 0.2) if izq else (cx.set_source_rgb(0.15, 0.35, 0.85) if (a.endswith("_r") or b.endswith("_r")) else cx.set_source_rgb(0.1, 0.1, 0.1))
            # vista lateral: eje z (adelante) horizontal, relativa a la pelvis inicial
            cx.move_to(ox + (pa[2] - p0[2]) * k * 0.9, oy - (pa[1] - suelo) * k)
            cx.line_to(ox + (pb[2] - p0[2]) * k * 0.9, oy - (pb[1] - suelo) * k)
            cx.set_line_width(2.2); cx.stroke()
sup.write_to_png(sys.argv[2])
