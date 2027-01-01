/** Verlauf als Diagramm, Verbesserung und Prognose. */

import { addMonths, daysOfMonth, formatDayMonth, formatWeekdayShort, monthName, monthOf, monthsOfYear } from '../core/dates.js';
import { EXERCISES, listPeople } from '../core/model.js';
import { forecast, monthPoints, progressToPreviousMonth, progressWithinMonth, streak, summary, yearPoints } from '../core/stats.js';
import { plural, selectedMonth } from '../context.js';
import { lineChart } from '../ui/chart.js';
import { h, segmented } from '../ui/dom.js';
import { filters, peopleHead } from './shared.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../core/model.js').Person} Person */

/** @param {Context} ctx */
export const statisticsView = (ctx) =>
  h('div', { class: 'page' },
    h('h1', {}, 'Statistik'),
    filters(ctx),
    segmented({
      id: 'measure', label: 'Kennzahl', value: ctx.ui.measure,
      options: [{ value: 'best', label: 'Am Stück' }, { value: 'total', label: 'Insgesamt' }],
      onchange: (measure) => ctx.setUi({ measure }),
    }),
    chart(ctx),
    progressTable(ctx));

/** @param {Context} ctx */
function chart(ctx) {
  const { state, ui, now } = ctx;
  const { month } = selectedMonth(ctx);
  const { year } = state.settings;
  const isYear = ui.period === 'year';
  const end = `${year}-12-31`;

  const series = listPeople(state).map((person, slot) => {
    const points = isYear
      ? yearPoints(state, person.id, ui.exercise, year, ui.measure, now)
      : monthPoints(state, person.id, ui.exercise, month, ui.measure);
    const outlook = isYear && ui.measure === 'best' ? forecast(state, person.id, ui.exercise, now, end) : null;
    return { name: person.name, slot, points, forecast: outlook?.kind === 'ready' ? { date: end, value: outlook.mid } : null };
  });
  if (!series.some((p) => p.points.length)) {
    return h('p', { class: 'empty' }, `${EXERCISES[ui.exercise]}: In diesem Zeitraum gibt es noch keine Einträge. Trag unter „Heute“ den ersten Satz ein, dann erscheint hier der Verlauf.`);
  }

  const days = daysOfMonth(month);
  const unit = isYear ? 'Woche' : 'Tag';
  const label = (ui.measure === 'best' ? `Bester Satz je ${unit}` : `${EXERCISES[ui.exercise]} je ${unit}`)
    + (series.some((p) => p.forecast) ? ', gestrichelt die Prognose' : '');
  return lineChart({
    series,
    label,
    from: isYear ? `${year}-01-01` : days[0],
    to: isYear ? end : days[days.length - 1],
    ticks: isYear
      ? monthsOfYear(year).map((m) => ({ date: `${m}-15`, label: monthName(m)[0] }))
      : days.filter((_, i) => i % 7 === 0).map((date) => ({ date, label: `${Number(date.slice(8))}.` })),
    formatDate: (iso) => (isYear ? `7 Tage bis ${formatDayMonth(iso)}` : `${formatWeekdayShort(iso)}, ${formatDayMonth(iso)}`),
  });
}

/** @param {number} value */
const signed = (value) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '±0');

/** @param {Context} ctx */
function progressTable(ctx) {
  const { state, ui, now } = ctx;
  const people = listPeople(state);
  const { month } = selectedMonth(ctx);
  const { year } = state.settings;
  const ex = ui.exercise;
  const isCurrent = month === monthOf(now);

  /** @param {string} label @param {(person: Person) => { value: string | number, note?: string }} compute */
  const row = (label, compute) =>
    h('tr', {}, h('th', { scope: 'row' }, label), people.map((p) => {
      const { value, note } = compute(p);
      return h('td', {}, h('strong', {}, value), note && h('small', {}, note));
    }));

  const outlooks = people.map((p) => forecast(state, p.id, ex, now, `${year}-12-31`));

  return h('section', {},
    h('h2', {}, 'Fortschritt am Stück'),
    h('table', { class: 'grid-table progress' },
      peopleHead(ctx, monthName(month)),
      h('tbody', {},
        row('Bestwert', (p) => ({ value: summary(state, p.id, ex, month).best || '–' })),
        row('Seit Monatsbeginn', (p) => {
          const progress = progressWithinMonth(state, p.id, ex, month);
          return progress ? { value: signed(progress.diff), note: `${progress.from} auf ${progress.to}` } : { value: '–', note: 'ab 2 Trainingstagen' };
        }),
        row(`Gegenüber ${monthName(addMonths(month, -1))}`, (p) => {
          const progress = progressToPreviousMonth(state, p.id, ex, month);
          return progress ? { value: signed(progress.diff), note: `${signed(progress.percent)} %` } : { value: '–', note: 'kein Vergleichswert' };
        }),
        isCurrent && row('Serie', (p) => ({ value: plural(streak(state, p.id, ex, now), 'Tag', 'Tage') })),
        outlooks.some(Boolean) && h('tr', { class: 'forecast-row' },
          h('th', { scope: 'row' }, 'Prognose 31.\u00a0Dezember'),
          outlooks.map((o) => h('td', {},
            o?.kind === 'ready'
              ? [h('strong', {}, `≈\u00a0${o.mid}`), h('small', {}, o.growing ? `${o.low} bis ${o.high}` : 'zurzeit kein Zuwachs')]
              : [h('strong', {}, '–'), h('small', {}, o ? `noch ${plural(o.missingDays, 'Trainingstag', 'Trainingstage')}` : '')]))))),
    outlooks.some(Boolean) && h('p', { class: 'hint' },
      'Die Prognose nimmt euren Zuwachs der letzten 60 Tage und rechnet ein, dass er mit der Zeit kleiner wird. In den ersten Wochen ist sie nur eine grobe Schätzung.'));
}
