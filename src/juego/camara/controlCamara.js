// Convenciones únicas de cámara (fuente de verdad para cámara, movimiento y mira):
//  - yaw = 0 mira hacia +Z; adelante = (sin yaw, cos yaw); derecha de pantalla = (-cos yaw, sin yaw).
//  - Girar a la DERECHA de la pantalla = yaw DECRECIENTE (rotación horaria vista desde arriba).
//  - pitch > 0 = cámara por encima mirando hacia abajo.
// `dx`/`dy` llegan en "unidades de pantalla": dx > 0 = ratón/stick a la derecha,
// dy > 0 = ratón/stick hacia abajo. Las inversiones de eje se aplican en Entrada.
export const PITCH_MIN = -0.55;
export const PITCH_MAX = 1.15;

export function girarYaw(yaw, dx) { return yaw - dx; }
export function girarPitch(pitch, dy) { return Math.min(PITCH_MAX, Math.max(PITCH_MIN, pitch + dy)); }

export const adelanteCamara = (yaw, pitch = 0) => ({ x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
export const derechaCamara = (yaw) => ({ x: -Math.cos(yaw), y: 0, z: Math.sin(yaw) });
