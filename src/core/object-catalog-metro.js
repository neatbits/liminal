// T-banevogna på nivå 3 i Noclip (gen/city-metro.js): R62A-vogna (models/subway_movable_train.glb: samme kilde som subwaycar, men
// uten plakatbåndet i taket – et foto av ekte plakater – og med hvite lysrør; 3dmodels/subway_movable_train/model.json) skalert opp
// så takhøyden inne er ~2,5 m og døråpningene er ~1,95 m høye. Dørbladene mot perrongen (nord, -z) skilles ut ved bygging
// (scripts/model-doors.mjs) og glir til siden (world/object-slides.js, view3d/metro-ride.js). shell: man støter ikke i den –
// gjerdet i world/metro-route.js holder en i midtgangen og døråpningene. metrosleeve: mørket rundt vogna mens den står i tunnelen
// (world/props-metro.js). Målene inne (gulvet 1,325 m over hjulene, setene, dørene) står i METRO i gen/city-metro.js. Ren data.
import { ccBy } from './object-credit.js';

export const METRO_OBJECTS = {
  metrocar: {
    label: 'Metro carriage',
    file: 'subway_movable_train',
    scale: 0.003867,
    size: [17.517, 4.005, 3.043],
    shell: true,
    // Dørbladene i modellen (i meter etter skala; selve dørbladene skilles ut per materiale i scripts/model-doors.mjs).
    slideDoors: { at: [-5.207, 0, 5.207], half: 0.78, from: 1.32, to: 3.28, side: -1, depth: 1.365, depthMax: 1.43 },
    ...ccBy('Subway Car (R62A)', 'Subin', 'https://sketchfab.com/3d-models/subway-car-r62a-eeccd33aab144e76937c1ebdbc1faa74', 'https://sketchfab.com/subink', 'glass and ceiling posters removed, scaled and optimized for real-time rendering'),
  },
  metrosleeve: { label: 'Tunnel darkness', build: 'metrosleeve', size: [18.2, 4.6, 3.96], shell: true },
};
