/** Check-in: Zahl einstellen, eintragen, Tag als Pause oder nicht geschafft markieren. */

import { addDays, formatDayMonth, formatWeekdayShort, relativeDay, startOfWeek, weekdayName, weekdayOf } from '../core/dates.js';
import { EXERCISES, MAX_REPS, addSet, changeSet, setMark } from '../core/model.js';
import { dayInfo, trainingDays } from '../core/stats.js';
import { plural, selectedPerson } from '../context.js';
import { partnerOf, sendState } from '../sync.js';
import { ask, h, icon, parseReps, toast } from '../ui/dom.js';
import { tally } from '../ui/tally.js';
import { exerciseSwitch, formatMoment, personSwitch } from './shared.js';

/** @typedef {import('../context.js').Context} Context */
/** @typedef {import('../core/model.js').SetEntry} SetEntry */

const DEFAULT_REPS = 10;

/** @param {Context} ctx */
export function todayView(ctx) {
  const { person, slot } = selectedPerson(ctx);
  return h('div', {},
    h('header', { class: `field slot-${slot}` },
      h('div', { class: 'field-switches' },
        personSwitch(ctx, 'on-field') || h('h1', { class: 'solo-name' }, person.name),
        exerciseSwitch(ctx, 'on-field')),
      weekStrip(ctx),
      checkInForm(ctx)),
    h('div', { class: 'page' },
      dayDetails(ctx),
      partnerLine(ctx),
      ctx.install && h('section', { class: 'install' },
        h('p', {}, 'Leg die App auf den Startbildschirm, dann öffnet sie sich wie jede andere.'),
        h('button', { type: 'button', class: 'button plain', onclick: ctx.install }, 'App installieren'))));
}

/** @type {Record<import('../core/stats.js').DayStatus, string>} */
const STATUS_TEXT = { done: '', pause: 'Pause', missed: 'nicht geschafft', open: 'noch offen', before: 'kein Eintrag', future: 'liegt in der Zukunft' };

/** @param {Context} ctx */
function weekStrip(ctx) {
  const { state, ui, now } = ctx;
  const { person } = selectedPerson(ctx);
  const selected = ui.date ?? now;
  const week = ui.week ?? startOfWeek(selected);
  const isCurrent = week === startOfWeek(now);

  const day = (/** @type {string} */ date) => {
    const info = dayInfo(state, person.id, date, ui.exercise, now);
    const content = info.status === 'done' ? String(info.best)
      : info.status === 'pause' || info.status === 'missed' ? icon(info.status, 18)
      : h('span', { class: 'open-dot' });
    const spoken = info.status === 'done' ? `${info.best} am Stück` : STATUS_TEXT[info.status];
    return h('button', {
      type: 'button', id: `day-${date}`, class: 'day', disabled: date > now,
      'aria-pressed': String(date === selected), 'aria-label': `${relativeDay(date, now)}, ${formatDayMonth(date)}, ${spoken}`,
      onclick: () => ctx.setUi({ date: date === now ? null : date, week, draft: null }),
    }, h('span', { class: 'day-name' }, formatWeekdayShort(date)), h('span', { class: 'day-value' }, content));
  };

  return h('div', { class: 'week' },
    h('button', { type: 'button', id: 'week-back', class: 'icon-button', 'aria-label': 'Vorige Woche', onclick: () => ctx.setUi({ week: addDays(week, -7) }) }, icon('left', 20)),
    Array.from({ length: 7 }, (_, i) => day(addDays(week, i))),
    h('button', { type: 'button', id: 'week-next', class: 'icon-button', 'aria-label': 'Nächste Woche', disabled: isCurrent, onclick: () => ctx.setUi({ week: addDays(week, 7) }) }, icon('right', 20)));
}

/** @param {Context} ctx */
function checkInForm(ctx) {
  const { state, ui, now } = ctx;
  const { person } = selectedPerson(ctx);
  const date = ui.date ?? now;
  const history = trainingDays(state, person.id, ui.exercise);
  const best = Math.max(0, ...history.map((d) => d.best));
  const start = ui.draft ?? history[history.length - 1]?.best ?? DEFAULT_REPS;
  const sliderMax = Math.max(30, Math.ceil((Math.max(best, start) * 1.4) / 10) * 10);

  const number = h('input', {
    id: 'reps', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 3,
    'aria-label': `${EXERCISES[ui.exercise]} am Stück`, value: String(start),
    onfocus: () => number.select(),
    oninput: () => show(parseReps(number.value, MAX_REPS), number),
    onblur: () => show(ctx.ui.draft ?? start),
  });
  const slider = h('input', {
    id: 'slider', type: 'range', min: 1, max: sliderMax, value: String(start), 'aria-label': 'Anzahl einstellen',
    oninput: () => show(Number(slider.value)),
  });
  const marks = h('div', { class: 'tally-box' });
  const submit = h('button', { type: 'submit', class: 'button on-field-primary' });

  /** Aktualisiert nur die Zahl, ohne neu zu zeichnen: So bleibt der Regler beim Ziehen unter dem Finger. @param {number | null} reps @param {HTMLElement} [source] */
  function show(reps, source) {
    if (reps !== null) ctx.ui.draft = reps;
    if (source !== number) number.value = String(reps);
    if (reps !== null) slider.value = String(reps);
    slider.style.setProperty('--fill', `${((Number(slider.value) - 1) / (sliderMax - 1)) * 100}%`);
    marks.replaceChildren(tally(reps ?? 0));
    submit.textContent = reps === null ? 'Zahl eingeben' : `${reps} am Stück eintragen`;
    submit.disabled = reps === null;
  }
  const step = (/** @type {number} */ by) => show(Math.min(MAX_REPS, Math.max(1, (ctx.ui.draft ?? start) + by)));

  const save = (/** @type {Event} */ event) => {
    event.preventDefault();
    const reps = parseReps(number.value, MAX_REPS);
    if (reps === null) return;
    const id = crypto.randomUUID();
    ctx.ui.draft = reps;
    navigator.vibrate?.(15);
    ctx.update((s) => addSet(s, { id, personId: person.id, date, exercise: ui.exercise, reps }));
    toast(best > 0 && reps > best ? `Neuer Bestwert für ${person.name}: ${reps}` : `${reps} eingetragen`, {
      label: 'Rückgängig',
      run: () => ctx.update((s) => changeSet(s, id, { deleted: true })),
    });
  };

  show(start);
  return h('form', { class: 'check-in', onsubmit: save },
    h('h2', {}, `${relativeDay(date, now)}, ${formatDayMonth(date)}`),
    h('div', { class: 'number-row' },
      h('button', { type: 'button', id: 'minus', class: 'step', 'aria-label': 'Eine weniger', onclick: () => step(-1) }, '−'),
      number,
      h('button', { type: 'button', id: 'plus', class: 'step', 'aria-label': 'Eine mehr', onclick: () => step(1) }, '+')),
    marks,
    slider,
    submit);
}

/** @param {Context} ctx */
function dayDetails(ctx) {
  const { state, ui, now } = ctx;
  const { person } = selectedPerson(ctx);
  const date = ui.date ?? now;
  const info = dayInfo(state, person.id, date, ui.exercise, now);

  if (info.sets.length) {
    return h('section', { class: 'day-details' },
      h('div', { class: 'figures' },
        figure(info.best, 'am Stück'),
        figure(info.total, 'insgesamt'),
        figure(info.sets.length, info.sets.length === 1 ? 'Satz' : 'Sätze')),
      h('div', { class: 'chips' },
        info.sets.map((set, i) =>
          h('button', { type: 'button', class: 'chip', 'aria-label': `Satz ${i + 1} mit ${set.reps} bearbeiten`, onclick: () => editSet(ctx, set) }, set.reps))),
      h('p', { class: 'hint' }, 'Tippe auf einen Satz, um ihn zu ändern oder zu löschen.'));
  }

  const { restWeekday } = state.settings;
  const isRestDay = weekdayOf(date) === restWeekday;
  const mark = state.marks[`${person.id}|${date}`]?.mark ?? null;
  const markButton = (/** @type {'pause' | 'missed'} */ value, /** @type {string} */ label) =>
    h('button', {
      type: 'button', id: `mark-${value}`, class: 'button toggle', 'aria-pressed': String(mark === value),
      onclick: () => ctx.update((s) => setMark(s, person.id, date, mark === value ? null : value)),
    }, icon(value), label);

  return h('section', { class: 'day-details' },
    isRestDay && !mark && h('p', {}, `${weekdayName(weekdayOf(date))} ist Ruhetag. Wenn du trotzdem trainierst, trag es oben ein.`),
    h('div', { class: 'button-row' }, markButton('pause', 'Pause'), markButton('missed', 'Nicht geschafft')));
}

/** @param {number} value @param {string} label */
const figure = (value, label) => h('div', { class: 'figure' }, h('strong', {}, value), h('span', {}, label));

/** @param {Context} ctx @param {SetEntry} set */
async function editSet(ctx, set) {
  const input = h('input', { type: 'text', inputmode: 'numeric', maxlength: 3, autofocus: true, 'aria-label': 'Wiederholungen', value: String(set.reps), class: 'big-input', onfocus: () => input.select() });
  const answer = await ask({
    title: 'Satz ändern',
    body: input,
    actions: [
      { value: 'save', label: 'Speichern', kind: 'primary' },
      { value: 'delete', label: 'Löschen', kind: 'danger' },
      { value: 'cancel', label: 'Abbrechen' },
    ],
  });
  if (answer === 'delete') {
    ctx.update((s) => changeSet(s, set.id, { deleted: true }));
    toast(`Satz mit ${set.reps} gelöscht`, { label: 'Rückgängig', run: () => ctx.update((s) => changeSet(s, set.id, { deleted: false })) });
  } else if (answer === 'save') {
    const reps = parseReps(input.value, MAX_REPS);
    if (reps === null) toast('Nicht geändert: Bitte eine Zahl ab 1 eingeben.');
    else if (reps !== set.reps) ctx.update((s) => changeSet(s, set.id, { reps }));
  }
}

/** Was die andere Person an diesem Tag geschafft hat, und der Weg zum Abgleich. @param {Context} ctx */
function partnerLine(ctx) {
  const { state, ui, now, device } = ctx;
  const partner = partnerOf(ctx);
  if (!partner) return null;
  const date = ui.date ?? now;
  const info = dayInfo(state, partner.id, date, ui.exercise, now);
  const text = info.status === 'done'
    ? `${info.best} am Stück${info.sets.length > 1 ? `, ${info.total} in ${plural(info.sets.length, 'Satz', 'Sätzen')}` : ''}`
    : STATUS_TEXT[info.status];
  return h('section', { class: 'partner' },
    h('div', {},
      h('h3', {}, partner.name),
      h('p', {}, text),
      h('p', { class: 'hint' }, device.receivedAt ? `Stand ${formatMoment(device.receivedAt)}` : `Noch kein Stand von ${partner.name} geladen`)),
    h('button', { type: 'button', class: 'button plain', onclick: () => sendState(ctx) }, icon('send'), 'Stand senden'));
}
