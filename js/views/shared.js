/** Bausteine, die mehrere Ansichten benutzen. */

import { monthName } from '../core/dates.js';
import { EXERCISES, listPeople } from '../core/model.js';
import { selectedMonth, selectedPerson } from '../context.js';
import { h, icon, personMarker, segmented } from '../ui/dom.js';

/** @typedef {import('../context.js').Context} Context */

/** Umschalter zwischen den Personen, entfällt bei nur einer. @param {Context} ctx @param {string} [className] */
export function personSwitch(ctx, className) {
  const { people, person } = selectedPerson(ctx);
  return people.length > 1 && segmented({
    id: 'person', label: 'Person', value: person.id, class: className,
    options: people.map((p) => ({ value: p.id, label: p.name })),
    onchange: (personId) => ctx.setUi({ personId, draft: null }),
  });
}

/** Umschalter zwischen den Übungen, entfällt ohne Klimmzüge. @param {Context} ctx @param {string} [className] */
export const exerciseSwitch = (ctx, className) =>
  ctx.state.settings.pullups && segmented({
    id: 'exercise', label: 'Übung', value: ctx.ui.exercise, class: className,
    options: [{ value: 'pushups', label: EXERCISES.pushups }, { value: 'pullups', label: EXERCISES.pullups }],
    onchange: (exercise) => ctx.setUi({ exercise, draft: null }),
  });

/** Zeitraum und Übung für Übersicht und Statistik. @param {Context} ctx */
export function filters(ctx) {
  const { month, previous, next } = selectedMonth(ctx);
  return h('div', { class: 'filters' },
    segmented({
      id: 'period', label: 'Zeitraum', value: ctx.ui.period,
      options: [{ value: 'month', label: 'Monat' }, { value: 'year', label: `Jahr ${ctx.state.settings.year}` }],
      onchange: (period) => ctx.setUi({ period }),
    }),
    exerciseSwitch(ctx),
    ctx.ui.period === 'month' && h('div', { class: 'month-nav' },
      h('button', { type: 'button', id: 'month-back', class: 'icon-button', 'aria-label': 'Voriger Monat', disabled: !previous, onclick: () => ctx.setUi({ month: previous }) }, icon('left')),
      h('h2', {}, `${monthName(month)} ${month.slice(0, 4)}`),
      h('button', { type: 'button', id: 'month-next', class: 'icon-button', 'aria-label': 'Nächster Monat', disabled: !next, onclick: () => ctx.setUi({ month: next }) }, icon('right'))));
}

/** Tabellenkopf mit einer Spalte je Person. @param {Context} ctx @param {string} firstColumn */
export const peopleHead = (ctx, firstColumn) =>
  h('thead', {}, h('tr', {},
    h('th', { scope: 'col' }, firstColumn),
    listPeople(ctx.state).map((p, slot) => h('th', { scope: 'col' }, personMarker(slot), ' ', p.name))));

/** "1.1., 20:14" @param {number} stamp */
export const formatMoment = (stamp) =>
  new Date(stamp).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
