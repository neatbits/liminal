// Biblioteket (gen/library.js, gen/furnish-library.js): modellene til salene og lesesalene. Hyllereolene midt i salene er fortsatt
// en plassholder bygget av enkle former (librarystack, object-catalog-rooms.js). Mål etter scale/turn, forsiden mot +z. Ren data.
import { ccBy } from './object-credit.js';

export const LIBRARY_OBJECTS = {
  // Den åpne boka på gulvet i bokgangen (gen/book-stacks.js), bygget av enkle former (world/props-library.js).
  openbook: { label: 'Open book', build: 'openbook', size: [0.42, 0.05, 0.3], flat: true },
  libraryarmchair: {
    label: 'Library armchair', file: 'library_arm_chair', size: [0.681, 1.169, 0.873],
    ...ccBy('Armchair from a gothic library', 'Virtual Museums of Małopolska', 'https://sketchfab.com/3d-models/armchair-from-a-gothic-library-513ca62a3c30489b8872f05390546bc3', 'https://sketchfab.com/WirtualneMuzeaMalopolski'),
  },
  // Bokskapet med stigen: står mot veggen (dreid, bøkene mot +z), 2,7 m høyt.
  librarybookcase: {
    label: 'Library bookcase', file: 'library_book_shelf', scale: 0.9, turn: Math.PI / 2, size: [2.242, 2.698, 0.779],
    ...ccBy('Bibliothèque antique | Antique library', 'Audrey Langlois', 'https://sketchfab.com/3d-models/bibliotheque-antique-antique-library-742fbdd5bf314a488494a4afdba92b25', 'https://sketchfab.com/AudreyLanglois', 'scaled and optimized'),
  },
  librarycabinet: {
    label: 'Library cabinet', file: 'library_cabinet', scale: 0.01, size: [5, 2.1, 0.539],
    ...ccBy('Kitchen Cabinet Library_11_MB', 'Mehdi Shahsavan', 'https://sketchfab.com/3d-models/kitchen-cabinet-library-11-mb-d02a064357e748f88851d609647c278e', 'https://sketchfab.com/ahmagh2e', 'scaled from centimetres'),
  },
  librarychair: {
    label: 'Library chair', file: 'library_chair', size: [0.41, 0.895, 0.513],
    ...ccBy('Chair - Library Wooden', 'Ian Valeta', 'https://sketchfab.com/3d-models/chair-library-wooden-965448ec05d74a90a218f9e0e5c1630d', 'https://sketchfab.com/ian.valeta'),
  },
  bankerslamp: {
    label: "Banker's lamp", file: 'library_desk_lamp', scale: 0.01, size: [0.262, 0.5, 0.314],
    ...ccBy('Library Desk Lamp', 'chaschinkaa', 'https://sketchfab.com/3d-models/library-desk-lamp-fe755dad093b4c27b508574b607dce8d', 'https://sketchfab.com/chaschinkaa', 'scaled from centimetres'),
  },
  librarytable: {
    label: 'Library table', file: 'library_table', scale: 0.0067, size: [2.343, 0.783, 1.061], surface: 0.78,
    ...ccBy('Game Ready - Antique Library Table', 'Allan-Jay Branscombe', 'https://sketchfab.com/3d-models/game-ready-antique-library-table-b5e0af79cf204f3c8eec38645964afeb', 'https://sketchfab.com/AllanJayBranscombe', 'scaled to 0.78 m'),
  },
};
