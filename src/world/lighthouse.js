// Det snurrende lyset i toppen av fyret (gjenstander med `beam` i katalogen, lighthouse: havet i Noclip, gen/sea.js): to lyskjegler
// rett ut til hver side som går rundt (beam.turn sekunder per runde), lyse inne ved lykta og borte et stykke ute, og et blink i lykta
// når en av dem peker mot en. Additivt og uten tåke, så de skjærer gjennom disen som et ekte fyrlys.
import * as THREE from 'three';
import { OBJECTS } from '../core/objects.js';
import { poser } from '../core/object-pose.js';

export const BEAM = { LENGTH: 55, RADIUS: 6, COLOR: '#fff1d0', ALPHA: 0.32, GLARE: 5, SHARP: 24 };

const VERT = /* glsl */ `
varying float vAlong;
varying float vFacing;
void main() {
  vAlong = position.x / ${BEAM.LENGTH.toFixed(1)};
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vFacing = abs(dot(n, normalize(cameraPosition - world.xyz)));
  vec4 mvPosition = viewMatrix * world; // world/clip.js: Noclip klipper områdene ved skjøtene
  gl_Position = projectionMatrix * mvPosition;
}`;
const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vAlong;
varying float vFacing;
void main() {
  // Svakere utover og mot kantene av kjeglen. Aldri pow(0, …): det gir NaN på noen skjermkort, og gløden sprer det til svarte felter.
  float a = uAlpha * pow(max(1.0 - clamp(vAlong, 0.0, 1.0), 1e-4), 1.6) * pow(clamp(vFacing, 1e-4, 1.0), 1.5);
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

/** Kjeglen: spissen i lykta, åpen ende LENGTH m ut langs +x. */
function beamGeometry() {
  const g = new THREE.ConeGeometry(BEAM.RADIUS, BEAM.LENGTH, 32, 1, true);
  g.translate(0, -BEAM.LENGTH / 2, 0);
  g.rotateZ(Math.PI / 2);
  return g;
}

function glareSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,244,220,0.85)');
  grad.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: BEAM.COLOR, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
  sprite.renderOrder = 6;
  return sprite;
}

/** Lyset i hvert fyr i rommet: { group, update(time, camera), dispose() }, eller null uten fyr. */
export function createBeams(level) {
  const towers = (level.objects ?? []).filter((o) => OBJECTS[o.id]?.beam);
  if (!towers.length) return null;
  const group = new THREE.Group();
  group.name = 'lighthouseBeams';
  const geometry = beamGeometry();
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(BEAM.COLOR) }, uAlpha: { value: BEAM.ALPHA } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pose = poser(level);
  const lamps = towers.map((o) => {
    const def = OBJECTS[o.id], p = pose(o), [ax, ay, az] = def.beam.at;
    const turn = -(o.rot & 3) * (Math.PI / 2); // som modellen (forsiden mot +z ved rot 0)
    const lamp = new THREE.Group();
    lamp.position.set(p.x + ax * Math.cos(turn) + az * Math.sin(turn), p.y + ay, p.z - ax * Math.sin(turn) + az * Math.cos(turn));
    const spin = new THREE.Group();
    for (const side of [0, Math.PI]) {
      const cone = new THREE.Mesh(geometry, material);
      cone.rotation.y = side;
      cone.renderOrder = 5;
      cone.frustumCulled = false;
      spin.add(cone);
    }
    const glare = glareSprite();
    glare.scale.setScalar(BEAM.GLARE);
    lamp.add(spin, glare);
    group.add(lamp);
    return { lamp, spin, glare, period: def.beam.turn, phase: (o.x * 0.37 + o.z * 0.11) % 1 };
  });
  const at = new THREE.Vector3(), dir = new THREE.Vector3();
  return {
    group,
    update(time, camera) {
      for (const l of lamps) {
        const angle = ((time / l.period + l.phase) % 1) * Math.PI * 2;
        l.spin.rotation.y = angle;
        if (!camera) continue;
        // Blinket: sterkest når en av kjeglene peker rett mot kameraet (sett ovenfra).
        l.lamp.getWorldPosition(at);
        dir.subVectors(camera.position, at).setY(0).normalize();
        const facing = Math.abs(Math.cos(angle) * dir.x - Math.sin(angle) * dir.z); // kjeglen peker langs (cos, −sin) etter rotasjonen
        l.glare.material.opacity = 0.35 + 0.65 * facing ** BEAM.SHARP;
        l.glare.scale.setScalar(BEAM.GLARE * (0.8 + 1.6 * facing ** BEAM.SHARP));
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      for (const l of lamps) {
        l.glare.material.map.dispose();
        l.glare.material.dispose();
      }
    },
  };
}
