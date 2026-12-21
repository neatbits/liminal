// Gjenstander fra modellpakkene (CC BY 4.0): sykehus, hotell, kontor, butikk, flyplass, kafé, utendørs og basseng.
// Pakkene er delt i enkeltmodeller i modellsteget (model.json split, se docs/models.md). Mål etter scale og turn,
// med forsiden mot +z. Erstatningene for de bygde formene (nattbord, bokhylle, kopimaskin, veggreol) står der de gamle
// stod (object-catalog-rooms.js, object-catalog-built.js), så lagrede rom får modellene. Ren data.
import { ccBy } from './object-credit.js';

const SPLIT = 'taken out of the pack, scaled and optimized for real-time rendering';
const HOSPITAL = ['VR ready hospital props', 'Grish_Avetisyan', 'https://sketchfab.com/3d-models/vr-ready-hospital-props-e3423f6c753041f0a95da030e674aa28', 'https://sketchfab.com/Grish_Avetisyan', SPLIT];
const HOTEL = ['6 Old Hotel Props', 'ashe181', 'https://sketchfab.com/3d-models/6-old-hotel-props-583563b200e5428397c6c53c1d6c3984', 'https://sketchfab.com/ashe181',
  'taken out of the pack, scaled, simplified and optimized for real-time rendering'];
const OFFICE = ['Office props', 'SyYed Dawood', 'https://sketchfab.com/3d-models/office-props-427376a19b6943aba725d9b82fe0ba81', 'https://sketchfab.com/mrangeryman', SPLIT];
const PINES = ['Snowy Pine Trees Pack | PS1 Low Poly', 'Vova Truestory', 'https://sketchfab.com/3d-models/snowy-pine-trees-pack-ps1-low-poly-6c588ea426904f0b91a9f1f3081014bf',
  'https://sketchfab.com/FlowOff', 'split into three trees, scaled and optimized for real-time rendering'];
const LAMPS = ['Street Lamps', 'Fevzi_Beydili', 'https://sketchfab.com/3d-models/street-lamps-54d53a2459354970b56ce0bc236e52c8', 'https://sketchfab.com/Fevzi_Beydili',
  'taken out of the pack, scaled, simplified and optimized for real-time rendering'];
const RINGS = ['Game Ready | Free Inflatable Rings', 'Saritasa', 'https://sketchfab.com/3d-models/game-ready-free-inflatable-rings-9633089fbcf5436db6ec4442a71f02c0', 'https://sketchfab.com/Saritasa', SPLIT];
const ring = (label, file) => ({ label, file, scale: 0.64, size: [1.1, 0.32, 1.1], floats: true, ...ccBy(...RINGS) });

export const PACK_OBJECTS = {
  airportseats: {
    label: 'Airport seats', file: 'airport_seats', scale: 0.044, turn: -Math.PI / 2, size: [2.308, 0.911, 0.662], // kildefilen er i ukjente enheter (52 lang)
    ...ccBy('Airport Seats', 'Bucks', 'https://sketchfab.com/3d-models/airport-seats-abf141b715274340bef239a1a9930641', 'https://sketchfab.com/Its_Bucks'),
  },
  cafetable: {
    label: 'Café table', file: 'cafe_table', scale: 0.0092, size: [0.761, 0.746, 0.761], surface: 0.746, // centimeter
    ...ccBy('Table de café', 'gilles.schaeck', 'https://sketchfab.com/3d-models/table-de-cafe-2fd6cc4c774f49b9b76d5a8373943508', 'https://sketchfab.com/gilles.schaeck'),
  },
  cafechair: {
    label: 'Café chair', file: 'cafe_chair', scale: 0.4, turn: Math.PI / 2, size: [0.368, 0.904, 0.428], // setet vender mot −x i kildefilen
    ...ccBy('Diner Chair', 'N.mooooo', 'https://sketchfab.com/3d-models/diner-chair-d802ac2b1e844ad2b8ac5d99e2bb08a5', 'https://sketchfab.com/N.mooooo'),
  },
  fax: {
    label: 'Fax machine', file: 'fax_machine', scale: 0.8, size: [0.287, 0.281, 0.471],
    ...ccBy('Semi-Vintage Fax Machine | 3D Model', 'Entflix', 'https://sketchfab.com/3d-models/semi-vintage-fax-machine-3d-model-c0e57e9137504e81a81131f727c45ec9', 'https://sketchfab.com/Entflix'),
  },
  metalshelf: {
    label: 'Metal shelf', file: 'metal_shelf', scale: 0.62, turn: Math.PI / 2, size: [0.963, 1.975, 0.537],
    ...ccBy('Metal Shelf', 'Cabopitus', 'https://sketchfab.com/3d-models/metal-shelf-71680ac1a99d41efb115dbf18b625012', 'https://sketchfab.com/alaincasanovas'),
  },
  gondola: {
    label: 'Grocery shelf', file: 'gondola', scale: 1.1, turn: Math.PI / 2, size: [1.046, 1.51, 0.806], // tosidig: hyllene vender mot ±x i kildefilen
    ...ccBy('Store Shelves', 'Peter_D', 'https://sketchfab.com/3d-models/store-shelves-8406794ee19b4af49e0ccc02d1132915', 'https://sketchfab.com/better_peter',
      'one of three shelves, simplified and optimized for real-time rendering'),
  },
  displaytable: {
    label: 'Display table', file: 'store_three_tier_stand', size: [1.219, 1.057, 1.22],
    ...ccBy('Three Tier Square Table', 'HQ3DMOD', 'https://sketchfab.com/3d-models/three-tier-square-table-51c6d48c491b43c1bf2a84a8d0f1e3cc', 'https://sketchfab.com/AivisAstics'),
  },
  icecream: {
    label: 'Ice cream kiosk', file: 'ice_cream_kiosk', scale: 1.1, size: [3.717, 4.011, 4.06],
    ...ccBy('Summer Ice Cream Kiosk', 'Kirill', 'https://sketchfab.com/3d-models/summer-ice-cream-kiosk-8969cb5f3e4d428a99c93a2fc92b13ff', 'https://sketchfab.com/Kirillwq',
      'ice cream tubs removed, scaled, simplified and optimized for real-time rendering'),
  },
  streetlamp: { label: 'Street lamp', file: 'streetlamp', scale: 1.15, size: [0.404, 3.311, 0.409], ...ccBy(...LAMPS) },
  // Samme lykt, tent (snøfeltet, gen/whiteout.js): lyset sitter i lykthodet (glowAt, core/objects.js glowSources).
  snowlamp: { label: 'Street lamp (lit)', file: 'streetlamp', scale: 1.15, size: [0.404, 3.311, 0.409], glow: 1.1, glowAt: 3.05, glowFrom: 2.45, ...ccBy(...LAMPS) }, // lykthodet lyser (world/object-glow.js)
  streetlampsign: { label: 'Street lamp with sign', file: 'streetlamp_sign', scale: 1.15, size: [0.697, 3.387, 0.429], ...ccBy(...LAMPS) },
  // Snødekte furuer (snøfeltet, gen/whiteout.js): tre fra samme pakke (`split`), skalert ned fra 10–19 m.
  snowpine: { label: 'Snowy pine', file: 'snowy_pine_1', scale: 0.45, size: [3.056, 4.727, 3.101], ...ccBy(...PINES) },
  snowpinetall: { label: 'Tall snowy pine', file: 'snowy_pine_2', scale: 0.45, size: [3.925, 8.558, 3.597], ...ccBy(...PINES) },
  snowpinewide: { label: 'Wide snowy pine', file: 'snowy_pine_3', scale: 0.45, size: [3.704, 5.733, 4.212], ...ccBy(...PINES) },
  ringpink: ring('Pink swim ring', 'ring_pink'),
  ringyellow: ring('Yellow swim ring', 'ring_yellow'),
  ringorange: ring('Orange swim ring', 'ring_orange'),
  ringmelon: ring('Watermelon swim ring', 'ring_melon'),
  ventilator: { label: 'Ventilator', file: 'ventilator', size: [0.63, 1.392, 0.63], ...ccBy(...HOSPITAL) },
  extinguisher: { label: 'Fire extinguisher box', file: 'extinguisher_box', size: [0.55, 0.65, 0.305], mount: 'wall', lift: 0.9, ...ccBy(...HOSPITAL) },
  mopbucket: { label: 'Mop bucket', file: 'mop_bucket', size: [0.792, 1.458, 0.483], ...ccBy(...HOSPITAL) },
  hospitalbench: { label: 'Hospital bench', file: 'hospital_bench', size: [2.026, 0.873, 0.604], ...ccBy(...HOSPITAL) },
  computercart: { label: 'Computer cart', file: 'computer_cart', size: [0.574, 1.492, 0.793], ...ccBy(...HOSPITAL) },
  receptiondesk: { label: 'Reception desk', file: 'reception_desk', turn: Math.PI, size: [2.985, 1.417, 0.949], ...ccBy(...HOSPITAL) },
  deskbell: { label: 'Desk bell', file: 'desk_bell', scale: 0.6, size: [0.107, 0.088, 0.108], ...ccBy(...HOTEL) },
  bellcart: { label: 'Luggage trolley', file: 'bell_cart', scale: 0.8, size: [0.997, 1.892, 1.39], ...ccBy(...HOTEL) },
  suitcase: { label: 'Old suitcase', file: 'old_suitcase', scale: 0.75, size: [0.738, 0.557, 0.269], ...ccBy(...HOTEL) },
  tablelamp: { label: 'Table lamp', file: 'table_lamp', size: [0.364, 0.567, 0.364], ...ccBy(...HOTEL) },
  // Samme lampe, tent (det lille huset på nivå 59 i Noclip, gen/scene-surveyor.js): lyset i rommet sitter inne i skjermen (glowAt), og
  // skjermen lyser selv (glowFrom: alt over 0,28 m i modellen, world/object-glow.js).
  tablelamplit: { label: 'Table lamp (lit)', file: 'table_lamp', size: [0.364, 0.567, 0.364], glow: 0.9, glowAt: 0.42, glowFrom: 0.28, ...ccBy(...HOTEL) },
  sidetable: { label: 'Side table', file: 'side_table', scale: 0.9, turn: Math.PI / 2, size: [1.346, 0.75, 0.882], surface: 0.75, ...ccBy(...HOTEL) },
  tubchair: { label: 'Tub chair', file: 'tub_chair', scale: 0.75, size: [0.971, 0.896, 0.782], ...ccBy(...HOTEL) },
  corkboard: { label: 'Cork board', file: 'corkboard', size: [1.093, 0.872, 0.129], mount: 'wall', lift: 1.05, ...ccBy(...OFFICE) },
  typewriter: { label: 'Typewriter', file: 'typewriter', scale: 0.55, size: [0.433, 0.246, 0.429], ...ccBy(...OFFICE) },
  rolodex: { label: 'Card file', file: 'rolodex', scale: 0.6, size: [0.202, 0.151, 0.193], ...ccBy(...OFFICE) },
  coffeebrewer: { label: 'Coffee brewer', file: 'coffee_brewer', scale: 0.5, size: [0.37, 0.403, 0.37], ...ccBy(...OFFICE) },
  binder: { label: 'Binder', file: 'binder', scale: 0.6, size: [0.095, 0.301, 0.209], ...ccBy(...OFFICE) },
  exitsign: { label: 'Exit sign', file: 'exit_sign', scale: 0.8, size: [0.378, 0.208, 0.157], mount: 'wall', lift: 2.05, ...ccBy(...OFFICE) },
  papers: { label: 'Stack of paper', file: 'paper_stack', scale: 0.7, size: [0.299, 0.095, 0.319], ...ccBy(...OFFICE) },
  smallbookshelf: {
    label: 'Small bookshelf', file: 'book_shelf_2', turn: Math.PI / 2, size: [0.617, 1.15, 0.211],
    ...ccBy('Bookshelf [CC0]', 'Crew Froebel', 'https://sketchfab.com/3d-models/bookshelf-cc0-71af93b1d15f4f48ad836d36110626f7', 'https://sketchfab.com/crufro',
      'simplified and optimized for real-time rendering'),
  },
};
