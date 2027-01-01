/** Liniendiagramm als SVG: eine Linie je Person, Ablesen per Antippen, optional mit Prognose. */

import { daysBetween } from '../core/dates.js';
import { h, personMarker, s } from './dom.js';

/** @typedef {import('../core/stats.js').Point} Point */
/** @typedef {{ name: string, slot: number, points: Point[], forecast?: Point | null }} Series */
/** @typedef {{ series: Series[], from: string, to: string, ticks: { date: string, label: string }[], label: string, formatDate: (iso: string) => string }} ChartOptions */

const HEIGHT = 250;
const MARGIN = { top: 14, right: 34, bottom: 26, left: 34 };

/** Runde Achsenschritte: 1, 2, 5, 10, 20, 50 … @param {number} max */
function niceScale(max) {
  const rough = Math.max(max, 4) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((f) => f * power).find((f) => f >= rough) ?? rough);
  const top = Math.ceil(max / step) * step || step * 4;
  return { step, top };
}

/** @param {number} slot @param {number} x @param {number} y @param {number} r */
const mark = (slot, x, y, r) =>
  slot === 0
    ? s('circle', { class: 'dot slot-0', cx: x, cy: y, r })
    : s('rect', { class: 'dot slot-1', x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: 1.2 });

/** @param {ChartOptions} options */
export function lineChart(options) {
  const { series, label } = options;
  const canvas = h('div', { class: 'chart-canvas' });
  const draw = () => canvas.clientWidth && canvas.replaceChildren(...render(options, canvas.clientWidth));
  new ResizeObserver(draw).observe(canvas);
  return h('figure', { class: 'chart' },
    h('figcaption', {}, label),
    series.length > 1 && h('div', { class: 'legend' }, series.map((p) => h('span', {}, personMarker(p.slot), p.name))),
    canvas);
}

/** @param {ChartOptions} options @param {number} width */
function render({ series, from, to, ticks, label, formatDate }, width) {
  const plot = { left: MARGIN.left, right: width - MARGIN.right, top: MARGIN.top, bottom: HEIGHT - MARGIN.bottom };
  const values = series.flatMap((p) => [...p.points, ...(p.forecast ? [p.forecast] : [])].map((q) => q.value));
  const { step, top } = niceScale(Math.max(...values));
  const x = (/** @type {string} */ date) => plot.left + (daysBetween(from, date) / daysBetween(from, to)) * (plot.right - plot.left);
  const y = (/** @type {number} */ value) => plot.bottom - (value / top) * (plot.bottom - plot.top);

  const svg = s('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, role: 'img', 'aria-label': `${label}. Alle Werte stehen in der Übersicht.` });

  for (let value = 0; value <= top; value += step) {
    svg.append(
      s('line', { class: 'grid', x1: plot.left, x2: plot.right, y1: y(value), y2: y(value) }),
      s('text', { class: 'axis', x: plot.left - 8, y: y(value) + 4, 'text-anchor': 'end' }, value));
  }
  for (const tick of ticks) svg.append(s('text', { class: 'axis', x: x(tick.date), y: HEIGHT - 6, 'text-anchor': 'middle' }, tick.label));

  const dense = Math.max(...series.map((p) => p.points.length)) > 31;
  /** @type {{ x: number, y: number, text: number }[]} */
  const labels = [];
  for (const { slot, points, forecast } of series) {
    if (!points.length) continue;
    const path = (/** @type {Point[]} */ list) => list.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
    const last = points[points.length - 1];
    if (forecast) {
      svg.append(s('path', { class: `line forecast slot-${slot}`, d: path([last, forecast]) }));
      labels.push({ x: x(forecast.date), y: y(forecast.value), text: forecast.value });
    } else labels.push({ x: x(last.date), y: y(last.value), text: last.value });
    svg.append(s('path', { class: `line slot-${slot}`, d: path(points) }));
    for (const p of dense ? [last] : points) svg.append(mark(slot, x(p.date), y(p.value), 4));
  }

  // Liegen die Endwerte zu dicht beieinander, steht nur der höhere am Rand. Den anderen zeigt das Antippen.
  labels.sort((a, b) => a.y - b.y);
  labels.forEach((l, i) => {
    const previous = labels[i - 1];
    if (previous && Math.abs(previous.x - l.x) < 30 && l.y - previous.y < 15) return;
    svg.append(s('text', { class: 'end-label', x: l.x + 9, y: l.y + 4.5 }, l.text));
  });

  const hair = s('line', { class: 'hair', y1: plot.top, y2: plot.bottom, visibility: 'hidden' });
  const tooltip = h('div', { class: 'tooltip', hidden: true });
  svg.append(hair);

  const dates = [...new Set(series.flatMap((p) => p.points.map((q) => q.date)))].sort();
  const show = (/** @type {PointerEvent} */ event) => {
    const pointer = event.clientX - svg.getBoundingClientRect().left;
    const date = dates.reduce((a, b) => (Math.abs(x(b) - pointer) < Math.abs(x(a) - pointer) ? b : a));
    hair.setAttribute('x1', String(x(date)));
    hair.setAttribute('x2', String(x(date)));
    hair.setAttribute('visibility', 'visible');
    tooltip.replaceChildren(
      h('div', { class: 'tooltip-date' }, formatDate(date)),
      ...series.flatMap((p) => {
        const point = p.points.find((q) => q.date === date);
        return point ? [h('div', {}, personMarker(p.slot, 10), h('strong', {}, point.value), h('span', {}, p.name))] : [];
      }));
    tooltip.hidden = false;
    // Neben der Ablesemarke statt darüber, damit der abgelesene Punkt sichtbar bleibt.
    const gap = 12;
    const fitsRight = x(date) + gap + tooltip.offsetWidth <= width;
    tooltip.style.left = `${fitsRight ? x(date) + gap : Math.max(0, x(date) - gap - tooltip.offsetWidth)}px`;
  };
  const hide = () => { hair.setAttribute('visibility', 'hidden'); tooltip.hidden = true; };
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerleave', hide);
  return [svg, tooltip];
}
