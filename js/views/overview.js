/** Tabelle für den Monat (ein Tag je Zeile) oder das Jahr (ein Monat je Zeile). */

import { formatDayMonth, formatWeekdayShort, monthName } from '../core/dates.js';
import { listPeople } from '../core/model.js';
import { dayInfo, startedDays, startedMonths, summary } from '../core/stats.js';
import { selectedMonth } from '../context.js';
import { h, icon } from '../ui/dom.js';
import { filters, peopleHead } from './shared.js';

/** @typedef {import('../context.js').Context} Context */

/** @param {Context} ctx */
export const overviewView = (ctx) =>
  h('div', { class: 'page' },
    h('h1', {}, 'Übersicht'),
    filters(ctx),
    ctx.ui.period === 'month' ? monthTable(ctx) : yearTable(ctx));

/** @param {Context} ctx @param {string} prefix */
function summaryRows(ctx, prefix) {
  const people = listPeople(ctx.state);
  const all = people.map((p) => summary(ctx.state, p.id, ctx.ui.exercise, prefix));
  const row = (/** @type {string} */ label, /** @type {'best' | 'total' | 'days'} */ key) =>
    h('tr', {}, h('th', { scope: 'row' }, label), all.map((a) => h('td', {}, h('strong', {}, a[key] || '–'))));
  return h('tbody', { class: 'summary' }, row('Bester Satz', 'best'), row('Insgesamt', 'total'), row('Trainingstage', 'days'));
}

/** @param {Context} ctx */
function monthTable(ctx) {
  const { state, ui, now } = ctx;
  const { month } = selectedMonth(ctx);
  const people = listPeople(state);
  const days = startedDays(month, now);

  const cell = (/** @type {import('../core/model.js').Person} */ person, /** @type {string} */ date) => {
    const info = dayInfo(state, person.id, date, ui.exercise, now);
    const content = {
      done: [h('strong', {}, info.best), info.sets.length > 1 && h('small', {}, `${info.total} ges.`)],
      pause: [icon('pause', 18), h('small', {}, 'Pause')],
      missed: [icon('missed', 18), h('small', {}, 'nicht geschafft')],
      open: [h('small', {}, 'offen')],
      before: [h('small', {}, '–')],
      future: [],
    }[info.status];
    return h('td', {}, h('button', {
      type: 'button', class: `cell ${info.status}`,
      onclick: () => ctx.go('heute', { personId: person.id, date: date === now ? null : date, week: null, draft: null }),
    }, h('span', { class: 'visually-hidden' }, `${person.name}, ${formatDayMonth(date)}: `), content));
  };

  return h('div', {},
    h('table', { class: 'grid-table' },
      peopleHead(ctx, monthName(month)),
      summaryRows(ctx, month),
      h('tbody', { class: 'days' },
        days.map((date) => h('tr', { class: date === now ? 'is-today' : '' },
          h('th', { scope: 'row' }, h('span', { class: 'weekday' }, formatWeekdayShort(date)), ` ${Number(date.slice(8))}.`),
          people.map((p) => cell(p, date)))))),
    h('p', { class: 'hint' }, days.length
      ? 'Große Zahl: bester Satz. Tippe auf ein Feld, um den Tag nachzutragen oder zu ändern.'
      : 'Dieser Monat hat noch nicht begonnen.'));
}

/** @param {Context} ctx */
function yearTable(ctx) {
  const { state, ui, now } = ctx;
  const people = listPeople(state);
  const { year } = state.settings;
  return h('div', {},
    h('table', { class: 'grid-table' },
      peopleHead(ctx, String(year)),
      summaryRows(ctx, String(year)),
      h('tbody', { class: 'days' },
        startedMonths(year, now).map((month) => h('tr', {},
          h('th', { scope: 'row' }, h('button', { type: 'button', class: 'link', onclick: () => ctx.setUi({ period: 'month', month }) }, monthName(month))),
          people.map((p) => {
            const info = summary(state, p.id, ui.exercise, month);
            return h('td', {}, info.days
              ? h('div', { class: 'cell done' }, h('strong', {}, info.best), h('small', {}, `${info.total} ges.`))
              : h('div', { class: 'cell' }, h('small', {}, '–')));
          }))))),
    h('p', { class: 'hint' }, 'Große Zahl: bester Satz des Monats. Tippe auf einen Monat für die einzelnen Tage.'));
}
