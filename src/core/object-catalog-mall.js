// Imported mall furniture and greenery; dimensions measured from the optimized GLBs.
import { ccBy } from './object-credit.js';

export const MALL_OBJECTS = {
  cosmeticsshelf: {
    label: 'Cosmetics display', file: 'store_empty_cosmetics_shelf', scale: 0.2, turn: Math.PI,
    size: [3.128, 2.272, 0.391],
    ...ccBy('Metaretail: Mueble dermocosmética farmacia', 'vmmaniac', 'https://sketchfab.com/3d-models/metaretail-mueble-dermocosmetica-farmacia-5fd862db38fb447499ece3931954a40f', 'https://sketchfab.com/vmmaniac', 'scaled, optimized and display artwork replaced with original designs'),
  },
  pharmacyshelf: {
    label: 'Pharmacy display', file: 'store_farmacy_shelf', scale: 3.6, turn: Math.PI,
    size: [0.857, 2.208, 0.356],
    ...ccBy('Metaretail: Farmacia -  VM display', 'vmmaniac', 'https://sketchfab.com/3d-models/metaretail-farmacia-vm-display-f474ebb930354ebab3bfe5e6a3e25e67', 'https://sketchfab.com/vmmaniac', 'scaled, optimized; brand geometry removed and packaging/sign replaced with original designs'),
  },
  mallbench: {
    label: 'Mall bench', file: 'mall_bench', scale: 0.72,
    size: [2.161, 0.834, 0.665],
    ...ccBy('Bench', 'YouniqueĪdeaStudio', 'https://sketchfab.com/3d-models/bench-bf1d1033eae0450c828ac9b30a53e96d', 'https://sketchfab.com/sinnervoncrawsz'),
  },
  pottedpalm: {
    label: 'Potted palm', file: 'potted_palm_tree', scale: 0.036,
    size: [2.428, 2.602, 2.369],
    pot: { size: [0.24, 0.15, 0.24], at: [-0.006, 0.083] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Potted Palm Tree', 'zaaranakhwa', 'https://sketchfab.com/3d-models/potted-palm-tree-dadb3ed13e894bbaaff3735d0fc425a0', 'https://sketchfab.com/zaaranakhwa'),
  },
  pottedplant: {
    label: 'Potted plant', file: 'potted_plant_02', scale: 0.065,
    size: [1.233, 0.872, 1.293],
    pot: { size: [0.33, 0.25, 0.32], at: [-0.022, 0.011] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Plant', 'Tansi Zhang', 'https://sketchfab.com/3d-models/plant-f2a62c8d4352430cab9892e8b11de423', 'https://sketchfab.com/gameshiba'),
  },
  pottedtree: {
    label: 'Potted tree', file: 'potted_tree_01', scale: 0.34,
    size: [1.27, 2.693, 1.293],
    pot: { size: [0.54, 0.22, 0.53], at: [0.024, 0.019] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Potted Tree', 'dylanheyes', 'https://sketchfab.com/3d-models/potted-tree-dd6c9d90421b4a99acdfebbddd4ccf75', 'https://sketchfab.com/dylanheyes'),
  },
  yucca: {
    label: 'Yucca', file: 'potted_plant_03', scale: 0.455,
    size: [1.054, 1.701, 1.163],
    pot: { size: [0.36, 0.14, 0.33], at: [0.017, 0.049] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Indoor palm plant', 'ozai', 'https://sketchfab.com/3d-models/indoor-palm-plant-0d51a1519e124f5dbe1e41584c22543e', 'https://sketchfab.com/ozaj'),
  },
  palmplant: {
    label: 'Palm plant', file: 'potted_plant_04', scale: 0.0051,
    size: [0.876, 1.297, 0.955],
    pot: { size: [0.32, 0.2, 0.29], at: [-0.069, -0.051] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Palm Plant', 'SomeKevin', 'https://sketchfab.com/3d-models/palm-plant-fc5680053bb54ff6bacae64be12200ad', 'https://sketchfab.com/SomeKevin'),
  },
  slimplant: {
    label: 'Slim plant', file: 'potted_plant_05', scale: 0.0688,
    size: [0.768, 1.4, 0.878],
    pot: { size: [0.39, 0.2, 0.34], at: [-0.048, -0.118] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Pot Plant', 'Ingenuitee', 'https://sketchfab.com/3d-models/pot-plant-896ed878734d43e39d583d6c75bec2f1', 'https://sketchfab.com/Ingenuitee'),
  },
  leafyplant: {
    label: 'Leafy plant', file: 'potted_plant_06', scale: 0.75,
    size: [0.732, 1.36, 0.749],
    pot: { size: [0.41, 0.28, 0.4], at: [0.037, -0.072] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('Rhyzome Plant', 'Blizzy', 'https://sketchfab.com/3d-models/rhyzome-plant-7191a1b935ac452987866573713e4da5', 'https://sketchfab.com/jeffbas'),
  },
  pothos: {
    label: 'Pothos on a stand', file: 'potted_plant_07',
    size: [0.827, 0.792, 0.974],
    pot: { size: [0.5, 1, 0.45], at: [-0.02, -0.047] }, // only the pot blocks the way (core/object-pot.js)
    ...ccBy('[FREE] Pothos Potted Plant - Money Plant', 'AllQuad', 'https://sketchfab.com/3d-models/free-pothos-potted-plant-money-plant-e9832f38484f4f85b3f9081b51fa3799', 'https://sketchfab.com/AllQuad'),
  },
};
