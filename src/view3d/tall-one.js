// Den høye i Noclip der brevene nevner ham (gen/story.js placeTall, o.vanish): står ubevegelig, og er borte når man har sett ham og
// så ser bort – «It doesn't walk while you're watching it. It only arrives.» (brev 22). Aldri mens man ser på ham. Bare i området man
// er i; den ved døren på nivå 100 har ikke vanish og står der. Han tegnes ikke samlet med de faste gjenstandene (world/objects.js).
import * as THREE from 'three';
import { lineOfSight } from '../world/sightline.js';
import { cellHeights } from '../world/lighting.js';
import { floorAt } from '../core/heights.js';
import { noteAchievements } from './achievements.js';

const SEE = 45; // m: lenger unna regnes han ikke som sett
const TOO_CLOSE = 7.5; // m på samme gulvnivå: man kan aldri gå helt bort til ham (unntatt nivå 100 uten vanish)
const EYE = 1.5;
const frustum = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const head = new THREE.Vector3();

function hide(item) {
  item.visible = false;
  if (item.userData.shadow) item.userData.shadow.visible = false;
}

/** Hver ramme i Noclip: ser man ham (i synsfeltet, fri sikt, ikke for langt unna)? Har man sett ham og ser bort, er han borte. */
export function updateTallOne(viewer, zone) {
  const items = zone?.world?.objects.items;
  if (!items) return;
  const w = viewer.walk.walker;
  let ready = false;
  for (const item of items) {
    const o = item?.userData.object;
    if (!o?.vanish) continue;
    if (o.gone) {
      if (item.visible) hide(item); // området er bygget på nytt (man gikk tilbake): fortsatt borte
      continue;
    }
    if (!ready) {
      viewer.camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(viewer.camera.projectionMatrix, viewer.camera.matrixWorldInverse));
      zone.heights ??= cellHeights(zone.level);
      ready = true;
    }
    const [x, z] = [o.x + 0.5, o.z + 0.5];
    const dist = Math.hypot(x - w.x, z - w.z);
    const fy = floorAt(zone.level, o.x, o.z);
    // På samme gulvnivå forsvinner han alltid før spilleren når bort (på mezzanin/utilgjengelig høyde blir han stående til du ser bort).
    if (dist < TOO_CLOSE && Math.abs(fy - w.floorY) < 1.2) {
      o.gone = true;
      hide(item);
      if (o.seen) noteAchievements(viewer, { vanished: 1 });
      continue;
    }
    item.getWorldPosition(head);
    head.y += 1.2;
    // I øyehøyde over gulvet man står på og over gulvet der han står (fra mezzaninen ser man ned på ham, gen/mezzanine.js).
    const eyes = [w.floorY + EYE, fy + EYE];
    const seen = dist < SEE && frustum.containsPoint(head) && lineOfSight(zone.level, w.x, w.z, x, z, zone.heights, ...eyes);
    if (seen) o.seen = true;
    else if (o.seen) {
      o.gone = true;
      hide(item);
      noteAchievements(viewer, { vanished: 1 }); // It only arrives (core/achievements.js)
    }
  }
}
