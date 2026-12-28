import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CITY_ROOMS, COMMON_ROOM_COUNT, RARE_ROOM_COUNT, ROOM_TEX_W, ROOM_TEX_H, cityRoomTexture } from '../src/world/city-rooms-tex.js';
import { CITY_ROOMS_RARE } from '../src/world/city-rooms-rare.js';
import { createWindowEvent } from '../src/world/city-window-event.js';
import { createCityDiscoveries } from '../src/world/flight-city-discoveries.js';
import { cityLayout, cityIndex } from '../src/world/flight-city.js';

describe('oppdagelser i betongbyens vinduer og tak', () => {
  it('pakker alle 84 vanlige + 8 sjeldne spesialrom rent i uRoomTex', () => {
    expect(COMMON_ROOM_COUNT).toBe(84);
    expect(RARE_ROOM_COUNT).toBe(8);
    expect(CITY_ROOMS_RARE.length).toBe(8);
    expect(CITY_ROOMS.length).toBe(92);
    expect(ROOM_TEX_W).toBe(22);
    expect(ROOM_TEX_H).toBe(92);
    for (const r of CITY_ROOMS) {
      expect(r.b.length).toBeLessThanOrEqual(6);
      for (const box of r.b) {
        expect(box.length).toBe(12);
        for (let k = 0; k < 6; k++) expect(box[k]).toBeGreaterThanOrEqual(0), expect(box[k]).toBeLessThanOrEqual(1);
      }
    }
    const tex = cityRoomTexture();
    expect(tex.image.width).toBe(22);
    expect(tex.image.height).toBe(92);
  });

  it('utløser vindushendelser mot fasader også på lang avstand i kikkerten', () => {
    const city = cityLayout({ ground: 0, roof: 20, seed: 1 }, [40, 40]);
    const pos = new THREE.Vector4(0, -9999, 0, 0);
    const data = new THREE.Vector4(0, 0, 0, 0);
    const ev = createWindowEvent(cityIndex(city), pos, data);
    const cam = new THREE.PerspectiveCamera(6, 1.6, 0.05, 500); // ~12x-15x kikkert
    cam.position.set(20, 28, 20);
    let triggered = false;
    for (let step = 0; step < 60 && !triggered; step++) {
      cam.rotation.y = step * 0.25;
      cam.updateMatrixWorld(true);
      ev.update(25 + step * 0.5, cam);
      if (pos.w > 0 && data.x >= 1 && data.x <= 6) triggered = true;
    }
    expect(triggered).toBe(true);
  });

  it('bygger takspor, umulige metalldører og halvdøde blokkskilt på betongbyen', () => {
    const city = cityLayout({ ground: 0, roof: 20, seed: 1 }, [40, 40]);
    const d = createCityDiscoveries(city, null);
    expect(d.group.children.length).toBeGreaterThanOrEqual(2);
    d.update(3.5);
    d.dispose();
  });
});
