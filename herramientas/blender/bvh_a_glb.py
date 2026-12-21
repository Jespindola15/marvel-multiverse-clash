# Convierte archivos BVH (mocap) a GLB con Blender, conservando la jerarquía y la animación.
# Uso: python (con el módulo bpy) bvh_a_glb.py -- <salida_dir> <archivo.bvh> [...]
# El GLB resultante es la "fuente" que consume el retargeting (herramientas/retarget).
import bpy, sys, os
args = sys.argv[sys.argv.index("--") + 1:]
salida, archivos = args[0], args[1:]
os.makedirs(salida, exist_ok=True)
for f in archivos:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # CMU (conversión cgspeed): unidades ≈ pulgadas/0,45 → escala a metros aproximada.
    bpy.ops.import_anim.bvh(filepath=f, global_scale=0.056444, rotate_mode="NATIVE", axis_forward="-Z", axis_up="Y", update_scene_fps=True, update_scene_duration=True)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    accion = arm.animation_data.action
    nombre = os.path.splitext(os.path.basename(f))[0]
    accion.name = f"CMU_{nombre}"
    fin = int(accion.frame_range[1])
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = fin
    destino = os.path.join(salida, f"cmu_{nombre}.glb")
    bpy.ops.export_scene.gltf(filepath=destino, export_format="GLB", export_animations=True, export_frame_range=False,
                              export_force_sampling=True, export_optimize_animation_size=False, export_skins=True,
                              export_animation_mode="ACTIONS", export_yup=True)
    print("OK", destino, "frames", fin, "fps", bpy.context.scene.render.fps)
