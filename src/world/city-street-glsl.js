// Utseendet til det som står i gatene i betongbyen (world/city-street-mesh.js): betongen i stolpene, lyktehodene og plantekassene
// er den samme som i byggene (cityStone), lampeglasset under hodet er slukket, og trærne er støvete, dempet grønne. Lyset (cityLight)
// og disen er byens. Legges etter CITY_SURFACES (world/basement-city-surfaces.js).
import { PROP } from './city-street-mesh.js';

export const CITY_STREET = /* glsl */ `
vec3 cityProp(vec3 p, vec3 size, vec3 normal, float id, float part) {
  vec3 light = cityLight(normal);
  vec3 outCol = vec3(0.0);
  if (part > ${PROP.CROWN}.0 - 0.5) { // kronen: p fra foten av kronen, size (r, høyde, r)
    float leaf = noise(p.xz * 2.3 + p.y * 1.7 + id * 3.1) * 0.6 + noise(p.xz * 0.7 + id) * 0.4;
    vec3 green = mix(vec3(0.21, 0.25, 0.15), vec3(0.33, 0.34, 0.2), hash(vec2(id, 41.0)));
    float up = clamp(p.y / size.y, 0.0, 1.0);
    outCol = green * (0.62 + 0.55 * leaf) * (0.55 + 0.45 * up) * light;
  } else if (part > ${PROP.TRUNK}.0 - 0.5) {
    outCol = vec3(0.25, 0.22, 0.19) * light;
  } else {
    vec2 uv = vec2(abs(normal.x) > 0.5 ? p.z : p.x, p.y);
    vec3 stone = cityStone(uv * 1.7, id + 500.0, part) * light;
    if (part > ${PROP.PLANTER}.0 - 0.5) { // kassen: jord oppi, en skitten kant nederst
      outCol = normal.y > 0.5
        ? (max(abs(p.x), abs(p.z)) < size.x - 0.12 ? vec3(0.17, 0.14, 0.12) * light : stone * 0.95)
        : stone * (0.78 + 0.22 * smoothstep(0.0, 0.3, p.y + size.y));
    } else if (part > ${PROP.HEAD}.0 - 0.5 && normal.y < -0.5) {
      outCol = mix(stone * 0.5, vec3(0.42, 0.42, 0.4) * light, step(abs(p.x), size.x - 0.1) * step(abs(p.z), size.z - 0.1));
    } else {
      outCol = stone * (normal.y > 0.5 ? 0.85 : 1.0) * (0.8 + 0.2 * smoothstep(0.0, 1.2, p.y + size.y)); // stolpen: mørkere nederst
    }
  }
  return outCol;
}
`;
