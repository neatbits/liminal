// Utsikten fra butikken i Noclip (bakketype 7, `store` i core/window-views.js): fortau, parkeringsplass med oppmerkede
// plasser i tre rader og lyktestolper langs kjørefeltet, en grønn stripe, veien med stiplet midtlinje og en boliggate på
// andre siden (husene er landskapets vanlige bygg med saltak; her får de farge, kledning og takstein). Stolpene er
// analytiske bokser; bilene er ekte modeller utenfor veggen (world/parked-cars.js, plassene i world/parking.js), og glasset
// skriver dybden til treffet, så de dekkes riktig (landscape-shader.js). z = meter ut fra glasset, x langs veggen.
// Tas med før landscape-surfaces.js (groundColor bruker den).
export const LANDSCAPE_STORE = /* glsl */ `
#if GROUND_STYLE == 7
const float STALL = 2.6; // plassbredden (PARKING.STALL i world/parking.js)
const float POLE_GAP = 26.0;
const float POLE_Z = 12.75; // midt i kjørefeltet

vec3 storeGround(vec3 p, float broad, float grain) {
  vec3 grass = uGround * (0.85 + broad * 0.25 + grain * 0.08);
  vec3 walk = uStone * (0.86 + grain * 0.05 + broad * 0.05);
  walk *= 1.0 - 0.18 * max(lineAt(abs(fract(p.x * 0.5) - 0.5), 0.012), lineAt(abs(fract(p.z * 0.5) - 0.5), 0.012)); // heller
  vec3 tarmac = uLight * vec3(0.27, 0.275, 0.28) * (0.88 + broad * 0.18 + grain * 0.07);
  vec3 col = walk;
  if (p.z > 4.3) col = tarmac;
  if (p.z > 26.0) col = grass;
  if (p.z > 28.5) col = walk;
  if (p.z > 30.5) col = tarmac * 0.85;
  if (p.z > 37.5) col = walk;
  if (p.z > 39.5) {
    // Hagene, med en innkjørsel opp til hvert hus i første rekke (samme plassering som husene i landscape-shader.js).
    float id = floor(p.x / uLayout.z), h = hash(vec2(id, 7.0));
    float house = (id + 0.375 + h * (10.0 / 48.0)) * uLayout.z - (uBuildSize.x + h * uBuildVary.x) * 0.5;
    float front = uLayout.x - uBuildSize.z - h * uBuildVary.z;
    col = mix(grass, uStone * (0.7 + grain * 0.08), lineAt(abs(p.x - house), 1.4) * step(p.z, front));
  }
  // Plassene: streker mellom plassene og langs bakkanten der to rader møtes.
  float rows = step(4.5, p.z) * step(p.z, 9.5) + step(16.0, p.z) * step(p.z, 26.0);
  float marks = lineAt(abs(mod(p.x + STALL * 0.5, STALL) - STALL * 0.5), 0.06) * rows;
  marks = max(marks, lineAt(abs(p.z - 21.0), 0.06));
  // Veien: stiplet midtlinje (3 m strek, 9 m mellomrom) og heltrukne kantlinjer.
  marks = max(marks, lineAt(abs(p.z - 34.0), 0.07) * step(mod(p.x, 12.0), 3.0));
  marks = max(marks, max(lineAt(abs(p.z - 30.85), 0.06), lineAt(abs(p.z - 37.15), 0.06)));
  col = mix(col, uLight * vec3(0.85, 0.85, 0.82), marks * 0.85);
  float curb = max(max(lineAt(abs(p.z - 4.3), 0.1), lineAt(abs(p.z - 26.0), 0.1)), max(lineAt(abs(p.z - 30.5), 0.1), lineAt(abs(p.z - 37.5), 0.1)));
  col = mix(col, uStone, curb * 0.6);
  // Lyset fra stolpene om natta.
  vec2 lamp = vec2(mod(p.x, POLE_GAP) - POLE_GAP * 0.5, p.z - POLE_Z);
  return col + vec3(1.0, 0.82, 0.55) * uNight * 0.35 * exp(-dot(lamp, lamp) / 45.0);
}

// Husfargene: hvitt, lys gul, falurødt, gråblått og oker – en vanlig boliggate.
vec3 housePaint(float id, float row) {
  float h = hash(vec2(id, row + 3.0));
  vec3 c = h < 0.3 ? vec3(0.9, 0.88, 0.84) : h < 0.5 ? vec3(0.88, 0.8, 0.58) : h < 0.68 ? vec3(0.52, 0.2, 0.15)
    : h < 0.86 ? vec3(0.66, 0.72, 0.75) : vec3(0.8, 0.66, 0.46);
  return uLight * c;
}

void poleBox(vec3 ro, vec3 rd, vec3 centre, vec3 size, float id, inout float hitDistance, inout int surface,
    inout vec3 sp, inout vec3 sn, inout float sid) {
  float t = boxHit(ro, rd, centre, size);
  if (t >= hitDistance) return;
  vec3 p = ro + rd * t - centre;
  sp = p; sn = boxNormal(p / size); sid = id; hitDistance = t; surface = 8;
}

/** Lyktestolpene langs kjørefeltet nær strålen: stang og et hode på toppen. */
void poleHits(vec3 ro, vec3 rd, inout float hitDistance, inout int surface, inout vec3 sp, inout vec3 sn, inout float sid) {
  float rz = max(rd.z, 0.0001), g = uLayout.w;
  float px = ro.x + rd.x * (POLE_Z - ro.z) / rz;
  for (int column = -1; column <= 1; column++) {
    float x = (floor(px / POLE_GAP) + float(column) + 0.5) * POLE_GAP;
    poleBox(ro, rd, vec3(x, g + 3.6, POLE_Z), vec3(0.07, 3.6, 0.07), 0.0, hitDistance, surface, sp, sn, sid);
    poleBox(ro, rd, vec3(x, g + 7.15, POLE_Z), vec3(0.32, 0.08, 0.16), 1.0, hitDistance, surface, sp, sn, sid);
  }
}

/** Stolpen: grå metall; lampen under hodet lyser om natta. */
vec3 poleColor(vec3 normal, float id) {
  vec3 metal = uLight * vec3(0.42, 0.43, 0.44) * (0.6 + 0.4 * max(0.0, dot(normal, uSun)));
  return id > 0.5 && normal.y < -0.5 ? mix(metal, vec3(1.0, 0.85, 0.6) * 2.4, uNight) : metal;
}
#endif
`;
