// Åtte sjeldne spesialrom i betongbyens 3D-vinduer (world/city-rooms-tex.js, world/city-windows-glsl.js):
// Den Høye, Ellis' teltleir med gasslykt, den svarte firkanten (noclipmark) på bakveggen,
// en endeløs gul Level 0-korridor inne i blokka, et rom opp-ned, et rom fullt av ballbinge-baller,
// en glødende rød nødutgangsdør og en skikkelse med kikkert som ser rett tilbake.
import { RARE_TALL_ROOM } from './city-rooms-data-b.js';

const W = [1.0, 0.72, 0.42];
const YEL = [1.0, 0.94, 0.62];

// 1: Ellis' leir i et ellers mørkt betongrom: gult kuppeltelt, grønt liggeunderlag, ryggsekk og blafrende gasslykt (pat 13).
const RARE_ELLIS_CAMP = {
  f: [0.34, 0.33, 0.32], fp: 0, w: [0.46, 0.45, 0.43], wp: 0, c: [0.48, 0.47, 0.45], fl: 0, l: [1.0, 0.68, 0.3], b: [
    [0.14, 0, 0.42, 0.72, 0.32, 0.88, 0.86, 0.66, 0.24, 0, 0, 0], // gult telt (bunn/kropp)
    [0.24, 0.32, 0.48, 0.62, 0.44, 0.84, 0.82, 0.62, 0.22, 0, 0, 0], // telt-kuppel
    [0.28, 0.02, 0.41, 0.54, 0.24, 0.44, 0.98, 0.72, 0.32, 3, 0.7, 0], // varm glød i teltåpningen
    [0.74, 0, 0.56, 0.92, 0.06, 0.92, 0.26, 0.42, 0.28, 0, 0, 0], // liggeunderlag
    [0.76, 0.06, 0.74, 0.9, 0.26, 0.9, 0.44, 0.3, 0.18, 0, 0, 0], // ryggsekk
    [0.54, 0, 0.24, 0.66, 0.16, 0.36, 1.0, 0.74, 0.32, 3, 1.15, 13], // varm blafrende gasslykt
  ],
};

// 2: Den svarte firkanten (noclipmark, wp 8) tegnet på bakveggen i et tomt betongrom.
const RARE_NOCLIP_MARK = {
  f: [0.42, 0.4, 0.38], fp: 3, w: [0.68, 0.65, 0.58], wp: 8, c: [0.74, 0.72, 0.68], fl: 0, l: W, b: [
    [0.72, 0, 0.78, 0.92, 0.14, 0.94, 0.54, 0.44, 0.32, 0, 0, 0], // gjenglemt pappeske ved veggen
    [0.08, 0, 0.66, 0.24, 0.28, 0.82, 0.32, 0.26, 0.22, 0, 0, 0], // enslig stol vendt mot firkanten
  ],
};

// 3: Level 0 inne i blokka (wp 9: gul korridor med rutenett-tak og lysrør som forsvinner innover).
const RARE_LEVEL_ZERO = {
  f: [0.66, 0.6, 0.38], fp: 4, w: [0.84, 0.78, 0.44], wp: 9, c: [0.82, 0.8, 0.68], fl: 1, l: YEL, b: [
    [0.0, 0, 0.32, 0.22, 1.0, 0.48, 0.8, 0.74, 0.42, 0, 0, 0], // gul skillevegg venstre
    [0.76, 0, 0.58, 1.0, 1.0, 0.74, 0.8, 0.74, 0.42, 0, 0, 0], // gul skillevegg høyre
    [0.34, 0.94, 0.2, 0.66, 0.99, 0.4, 1.0, 0.96, 0.76, 3, 1.1, 0], // lysrør 1
    [0.36, 0.94, 0.62, 0.64, 0.99, 0.82, 1.0, 0.96, 0.76, 3, 1.0, 0], // lysrør 2 lenger inn
  ],
};

// 4: Rom opp-ned: sofa, bord, bokhylle og bordlampe festet i taket, mens lyset stråler opp fra gulvet.
const RARE_UPSIDE_DOWN = {
  f: [0.76, 0.75, 0.72], fp: 0, w: [0.64, 0.6, 0.54], wp: 0, c: [0.36, 0.27, 0.2], fl: 0, l: W, b: [
    [0.14, 0.82, 0.66, 0.86, 1.0, 0.94, 0.38, 0.32, 0.28, 0, 0, 0], // sofa i taket
    [0.14, 0.68, 0.86, 0.86, 0.84, 0.94, 0.34, 0.28, 0.24, 0, 0, 0], // sofarygg nedover
    [0.3, 0.84, 0.36, 0.7, 0.98, 0.56, 0.32, 0.22, 0.14, 0, 0, 0], // bord i taket
    [0.74, 0.72, 0.36, 0.88, 0.84, 0.5, 0.92, 0.82, 0.6, 1, 0.9, 0], // lampe opp-ned
    [0.36, 0.0, 0.4, 0.64, 0.06, 0.62, 1.0, 0.88, 0.64, 3, 1.0, 0], // taklampe på gulvet
  ],
};

// 5: Rom stappfullt av fargerike ballbinge-baller (pat 11) som presser mot glasset.
const RARE_BALL_PIT = {
  f: [0.24, 0.42, 0.54], fp: 3, w: [0.88, 0.85, 0.78], wp: 0, c: [0.9, 0.88, 0.84], fl: 1, l: [1.0, 0.96, 0.88], b: [
    [0.01, 0, 0.05, 0.99, 0.78, 0.96, 0.85, 0.3, 0.26, 0, 0, 11], // ballhav helt inntil ruten
    [0.24, 0.86, 0.4, 0.76, 0.96, 0.64, 0.96, 0.94, 0.86, 2, 0.9, 0], // varmt panel over ballene
  ],
};

// 6: Mørk korridor med sterkt glødende rød nødutgangsdør og EXIT-skilt bakerst (pat 12).
const RARE_EXIT_DOOR = {
  f: [0.26, 0.26, 0.28], fp: 3, w: [0.42, 0.42, 0.44], wp: 0, c: [0.44, 0.44, 0.46], fl: 0, l: [1.0, 0.24, 0.16], b: [
    [0.3, 0, 0.92, 0.7, 0.72, 1.0, 0.72, 0.14, 0.12, 0, 0, 12], // rød nødutgangsdør med stang
    [0.34, 0.76, 0.91, 0.66, 0.87, 0.98, 1.0, 0.18, 0.12, 3, 1.25, 0], // glødende rødt EXIT-skilt
    [0.02, 0, 0.18, 0.16, 0.98, 0.92, 0.32, 0.32, 0.34, 0, 0, 0], // venstre korridorvegg
    [0.84, 0, 0.18, 0.98, 0.98, 0.92, 0.32, 0.32, 0.34, 0, 0, 0], // høyre korridorvegg
  ],
};

// 7: Noen som ser tilbake: mørk silhuett helt inntil vinduet med to svake, reflekterende kikkertlinser rett mot deg.
const RARE_WATCHER = {
  f: [0.22, 0.22, 0.24], fp: 0, w: [0.34, 0.34, 0.36], wp: 7, c: [0.36, 0.36, 0.38], fl: 0, l: [0.76, 0.84, 0.96], b: [
    [0.36, 0, 0.16, 0.64, 0.56, 0.26, 0.04, 0.04, 0.05, 0, 0, 0], // skuldre og overkropp nær ruten
    [0.42, 0.56, 0.15, 0.58, 0.74, 0.25, 0.04, 0.04, 0.05, 0, 0, 0], // hode
    [0.42, 0.62, 0.11, 0.48, 0.68, 0.16, 0.64, 0.86, 1.0, 3, 0.82, 0], // venstre kikkertlinse (kaldt gjenskinn)
    [0.52, 0.62, 0.11, 0.58, 0.68, 0.16, 0.64, 0.86, 1.0, 3, 0.82, 0], // høyre kikkertlinse
  ],
};

export const CITY_ROOMS_RARE = [
  RARE_TALL_ROOM,
  RARE_ELLIS_CAMP,
  RARE_NOCLIP_MARK,
  RARE_LEVEL_ZERO,
  RARE_UPSIDE_DOWN,
  RARE_BALL_PIT,
  RARE_EXIT_DOOR,
  RARE_WATCHER,
];
