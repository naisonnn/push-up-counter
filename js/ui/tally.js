/** Strichliste: vier Striche, der fünfte quer. Zeichnet die eingestellte Zahl mit. */

import { s } from './dom.js';

const WIDTH = 340;
const HEIGHT = 76;
const GROUP_WIDTH = 52;
const GROUP_HEIGHT = 46;
const MAX_SCALE = 1.15;
const MAX_STROKES = 300;

/** Kleine, aber immer gleiche Abweichung, damit die Striche wie von Hand gesetzt wirken. @param {number} seed */
const wobble = (seed) => (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1 * 2 - 1;

/** @param {number} groups */
function layout(groups) {
  let best = { columns: groups, scale: 0 };
  for (let rows = 1; rows <= 6; rows += 1) {
    const columns = Math.ceil(groups / rows);
    const scale = Math.min(WIDTH / (columns * GROUP_WIDTH), HEIGHT / (rows * GROUP_HEIGHT), MAX_SCALE);
    if (scale > best.scale) best = { columns, scale };
  }
  return best;
}

/** @param {number} count */
export function tally(count) {
  const strokes = Math.min(count, MAX_STROKES);
  const { columns, scale } = layout(Math.max(1, Math.ceil(strokes / 5)));
  let d = '';
  for (let i = 0; i < strokes; i += 1) {
    const group = Math.floor(i / 5);
    const left = (group % columns) * GROUP_WIDTH + 4;
    const top = Math.floor(group / columns) * GROUP_HEIGHT + 4;
    const w = (/** @type {number} */ n) => wobble(i * 7 + n) * 1.4;
    if (i % 5 === 4) d += `M${left - 2 + w(1)} ${top + 31 + w(2)}L${left + 38 + w(3)} ${top + 7 + w(4)}`;
    else d += `M${left + 3 + (i % 5) * 10 + w(1)} ${top + w(2)}L${left + 3 + (i % 5) * 10 + w(3)} ${top + 37 + w(4)}`;
  }
  return s('svg', { class: 'tally', viewBox: `0 0 ${WIDTH} ${HEIGHT}`, preserveAspectRatio: 'xMinYMid meet', 'aria-hidden': 'true' },
    s('path', { d, transform: `scale(${scale.toFixed(3)})` }));
}
