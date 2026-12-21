// model.json `rotate: [x, y, z]` (grader): dreier hele modellen før resten av behandlingen, for kilder som ligger feil vei
// på en måte katalogens `turn` (bare om y) ikke kan rette – nøkkelen står på høykant i kilden, men skal ligge flatt.
// Rekkefølgen er x, så y, så z (Euler XYZ, som three.js).
/** Legger en ny rotnode med dreiningen over alle rotnodene i scenene. */
export function rotateModel(doc, [x = 0, y = 0, z = 0]) {
  const rad = (d) => (d * Math.PI) / 180;
  const q = eulerXYZ(rad(x), rad(y), rad(z));
  for (const scene of doc.getRoot().listScenes()) {
    const pivot = doc.createNode('rotate').setRotation(q);
    for (const child of scene.listChildren()) {
      scene.removeChild(child);
      pivot.addChild(child);
    }
    scene.addChild(pivot);
  }
}

/** Kvaternion [x, y, z, w] for Euler-vinkler i rekkefølgen XYZ. */
export function eulerXYZ(x, y, z) {
  const [c1, c2, c3] = [Math.cos(x / 2), Math.cos(y / 2), Math.cos(z / 2)];
  const [s1, s2, s3] = [Math.sin(x / 2), Math.sin(y / 2), Math.sin(z / 2)];
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3,
  ];
}
