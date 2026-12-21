// Campinglyktas farge i blinkekanalene: lyset i kanalene bakes uten farge (aFlick, world/lighting.js) og ganges med lampens farge (uFlickColor)
// i shaderne. En leir i Noclip (gen/camp-site.js) bakes med lykta i én kanal (level.camp.fire); uWarm sier hvilke kanaler som har lyktas
// farge (uFireColor) i stedet. Standard er ingen, så alt annet er som før. Delt av flatene (world/materials.js), gjenstandene
// (world/object-shader.js) og vannet (world/water/shader.js).

export const FLICK_PARS = /* glsl */ `
uniform vec4 uFlick;
uniform vec3 uFlickColor;
uniform vec4 uWarm;
uniform vec3 uFireColor;`;

/** GLSL-uttrykket for lyset fra blinkekanalene f (vec4): lampens farge, eller lyktas i kanalene i uWarm. */
export const flickLight = (f) => `(uFlickColor * dot(${f}, uFlick * (1.0 - uWarm)) + uFireColor * dot(${f}, uFlick * uWarm))`;

/** Lyktas lys (lineært): varmt hvitt som et glødenett på gass, litt sterkere enn en lampe. */
export const FIRE_COLOR = [1.2, 0.88, 0.56];
