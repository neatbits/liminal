// Egne, fiktive skilt uten eksterne bilder, logoer eller skrifter. Fire skilt i ett atlas.
import { makeCanvas } from './paint.js';

function signs(color, accent, labels) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  labels.forEach(([title, subtitle], row) => {
    const y = row * 128;
    ctx.fillStyle = '#323a3a';
    ctx.fillRect(0, y, S, 128);
    ctx.fillStyle = color;
    ctx.fillRect(4, y + 4, S - 8, 120);
    ctx.fillStyle = accent;
    ctx.fillRect(18, y + 20, 6, 88);
    ctx.fillStyle = '#f2ebda';
    ctx.font = '600 32px sans-serif';
    ctx.fillText(title, 42, y + 54, 440);
    ctx.fillStyle = accent;
    ctx.font = '19px sans-serif';
    ctx.fillText(subtitle, 42, y + 91, 440);
  });
  return canvas;
}

/** 1985 mall directional signs: deep seafoam-teal, brass bezel and diagonal pastel pink/mint stripes. */
export function mallSigns() {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const labels = [
    ['GALLERIA  ·  LEVEL 1 & 2', 'SHOPS · FOUNTAINS · ESCALATORS'],
    ['FOOD COURT & CAFÉ', 'REFRESHMENTS · PALM COURT'],
    ['ORBIT ARCADE · VIDEO', 'GAMES · RECORDS · ELECTRONICS'],
    ['TELEPHONES & RESTROOMS', 'OPEN DAILY  10:00 – 21:00'],
  ];
  labels.forEach(([title, subtitle], row) => {
    const y = row * 128;
    ctx.fillStyle = '#c8aa6c'; // brass outer bezel
    ctx.fillRect(0, y, S, 128);
    ctx.fillStyle = '#29585c'; // deep 80s seafoam-teal body
    ctx.fillRect(5, y + 5, S - 10, 118);
    // Diagonal 80s pastel ribbons on the left
    ctx.save();
    ctx.beginPath();
    ctx.rect(5, y + 5, 42, 118);
    ctx.clip();
    ctx.fillStyle = '#eb95be';
    ctx.beginPath();
    ctx.moveTo(5, y + 5); ctx.lineTo(34, y + 5); ctx.lineTo(18, y + 123); ctx.lineTo(5, y + 123);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6adcd4';
    ctx.beginPath();
    ctx.moveTo(36, y + 5); ctx.lineTo(47, y + 5); ctx.lineTo(31, y + 123); ctx.lineTo(20, y + 123);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Hairline inner brass rule
    ctx.strokeStyle = 'rgba(232, 206, 150, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, y + 10, S - 20, 108);
    ctx.fillStyle = '#fff5ea';
    ctx.font = '700 28px "Trebuchet MS", sans-serif';
    ctx.fillText(title, 58, y + 56, 434);
    ctx.fillStyle = '#a8ebe4';
    ctx.font = '600 17px "Trebuchet MS", sans-serif';
    ctx.fillText(subtitle, 58, y + 92, 434);
  });
  return canvas;
}
export const playSigns = () => signs('#446e96', '#ebca80', [
  ['SOFT PLAY', 'SOCKS ONLY'], ['PLAY SAFE', 'TAKE TURNS'],
  ['QUIET CORNER', 'TIME FOR A LITTLE REST'], ['WELCOME BACK', 'LET YOUR IMAGINATION PLAY'],
]);
export const schoolSigns = () => signs('#355d56', '#c7bb91', [
  ['CLASSROOMS', 'PLEASE WALK QUIETLY'], ['SCIENCE WING', 'LEAVE THE LIGHTS ON'],
  ['AFTER SCHOOL', 'COLLECTION AT 16:00'], ['NOTICE BOARD', 'TERM ENDS ON FRIDAY'],
]);
