import * as THREE from 'three';
import { getTheme } from '../core/themes.js';
import { PLAY_BALL_RADIUS } from '../core/play-balls.js';

let glossyPlasticArm = null;
function plasticArm() {
  if (!glossyPlasticArm) {
    glossyPlasticArm = new THREE.DataTexture(new Uint8Array([255, 148, 0, 255]), 1, 1, THREE.RGBAFormat); // matt sateng-plast (~0.58)
    glossyPlasticArm.needsUpdate = true;
  }
  return glossyPlasticArm;
}

export function playball(key) {
  const colors = getTheme('playroom').pitColors;
  const variant = Number(key.split(':')[1]) || 0;
  return [{ geometry: new THREE.IcosahedronGeometry(PLAY_BALL_RADIUS, 2).translate(0, PLAY_BALL_RADIUS, 0),
    color: new THREE.Color(colors[variant % colors.length]), map: null, arm: plasticArm(), alphaTest: 0, side: THREE.FrontSide }];
}
