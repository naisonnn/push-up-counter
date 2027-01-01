/** Wochenplan und Tipps passend zum Bestwert der gewählten Person. */

import { addDays, weekdayName, weekdayOf } from '../core/dates.js';
import { EXERCISES } from '../core/model.js';
import { trainingDays } from '../core/stats.js';
import { nextGoal, tipsFor, weekPlan } from '../core/training.js';
import { selectedPerson } from '../context.js';
import { h } from '../ui/dom.js';
import { exerciseSwitch, personSwitch } from './shared.js';

/** @typedef {import('../context.js').Context} Context */

/** Der Plan richtet sich nach den letzten 30 Tagen, nicht nach einem alten Rekord. */
const RECENT_DAYS = 30;

/** @param {Context} ctx */
export function trainingView(ctx) {
  const { state, ui, now } = ctx;
  const { person } = selectedPerson(ctx);
  const recent = trainingDays(state, person.id, ui.exercise).filter((d) => d.date >= addDays(now, -RECENT_DAYS));
  const best = Math.max(0, ...recent.map((d) => d.best));

  return h('div', { class: 'page' },
    h('h1', {}, 'Training'),
    h('div', { class: 'filters' }, personSwitch(ctx), exerciseSwitch(ctx)),
    best > 0 ? plan(ctx, best) : h('p', { class: 'empty' }, `Trag einen ersten Satz ${EXERCISES[ui.exercise]} ein. Der Wochenplan richtet sich nach deinem Bestwert.`),
    h('section', {},
      h('h2', {}, 'Tipps'),
      tipsFor(ui.exercise, best).map((tip) => h('div', { class: 'tip' }, h('h3', {}, tip.title), h('p', {}, tip.text))),
      h('p', { class: 'hint' }, 'Bei Schmerzen in Schulter, Ellbogen oder Handgelenk pausieren, nicht durchbeißen. Bleiben sie, frag ärztlich nach.')));
}

/** @param {Context} ctx @param {number} best */
const plan = ({ state, now }, best) =>
  h('section', {},
    h('h2', {}, `Nächstes Ziel: ${nextGoal(best)} am Stück`),
    h('p', {}, `Dieser Wochenplan passt zu deinem Bestwert von ${best} in den letzten 30 Tagen. Er ist ein Vorschlag, eintragen könnt ihr jeden Tag, was ihr wollt.`),
    h('ol', { class: 'plan' },
      weekPlan(best, state.settings.restWeekday).map((day) =>
        h('li', { class: day.weekday === weekdayOf(now) ? 'is-today' : '' },
          h('span', { class: 'plan-day' }, weekdayName(day.weekday)),
          h('div', {}, h('strong', {}, day.title), h('span', {}, day.detail))))));

