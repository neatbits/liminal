// Pakker alle romtypene (84 vanlige + 8 sjeldne spesialrom) i én liten 22 × 92 RGBA-DataTexture (uRoomTex),
// så fragmentshaderen (world/city-windows-glsl.js) kompilerer på < 30 ms uten store if/else-grener i ANGLE/FXC.
import * as THREE from 'three';
import { CITY_ROOMS_1 } from './city-rooms-data.js';
import { CITY_ROOMS_2 } from './city-rooms-data-b.js';
import { CITY_ROOMS_3 } from './city-rooms-data-c.js';
import { CITY_ROOMS_4 } from './city-rooms-data-d.js';
import { CITY_ROOMS_RARE } from './city-rooms-rare.js';

export const COMMON_ROOM_COUNT = CITY_ROOMS_1.length + CITY_ROOMS_2.length + CITY_ROOMS_3.length + CITY_ROOMS_4.length;
export const RARE_ROOM_COUNT = CITY_ROOMS_RARE.length;
export const CITY_ROOMS = [...CITY_ROOMS_1, ...CITY_ROOMS_2, ...CITY_ROOMS_3, ...CITY_ROOMS_4, ...CITY_ROOMS_RARE];
export const ROOM_TEX_W = 22; // 4 metadata-teksler + 6 bokser × 3 teksler
export const ROOM_TEX_H = CITY_ROOMS.length;

const u8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

let cached = null;

/** Delt 22 × 45 DataTexture med alle romtypene (NearestFilter, ingen float-krav). */
export function cityRoomTexture() {
  if (cached) return cached;
  const data = new Uint8Array(ROOM_TEX_W * ROOM_TEX_H * 4);
  const put = (x, y, r, g, b, a) => {
    const i = (y * ROOM_TEX_W + x) * 4;
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = a;
  };
  CITY_ROOMS.forEach((r, y) => {
    put(0, y, u8(r.f[0]), u8(r.f[1]), u8(r.f[2]), r.fp);
    put(1, y, u8(r.w[0]), u8(r.w[1]), u8(r.w[2]), r.wp);
    put(2, y, u8(r.c[0]), u8(r.c[1]), u8(r.c[2]), r.fl);
    put(3, y, u8(r.l[0]), u8(r.l[1]), u8(r.l[2]), r.b.length);
    r.b.slice(0, 6).forEach((box, k) => {
      const [x0, y0, z0, x1, y1, z1, cr, cg, cb, emMode, emAmt, pat] = box;
      const base = 4 + k * 3;
      put(base, y, u8(x0), u8(y0), u8(z0), emMode);
      put(base + 1, y, u8(x1), u8(y1), u8(z1), u8(emAmt));
      put(base + 2, y, u8(cr), u8(cg), u8(cb), pat);
    });
  });
  const tex = new THREE.DataTexture(data, ROOM_TEX_W, ROOM_TEX_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cached = tex;
  return tex;
}
