/** Erster Start: Jahr und Namen eingeben oder den Stand vom anderen Handy laden. */

import { WEEKDAYS } from '../core/dates.js';
import { MAX_NAME_LENGTH, SATURDAY, createState, listPeople, personIdFromName } from '../core/model.js';
import { pickFile } from '../sync.js';
import { h, icon } from '../ui/dom.js';
import { tally } from '../ui/tally.js';

/** @typedef {import('../context.js').SetupContext} SetupContext */
/** @typedef {import('../context.js').Context} Context */

/** @param {SetupContext} ctx */
export function setupView(ctx) {
  const year = h('input', { id: 'year', type: 'text', inputmode: 'numeric', maxlength: 4, required: true, pattern: '20[0-9]{2}', title: 'Jahr mit vier Ziffern', value: ctx.now.slice(0, 4) });
  const first = nameInput('name-1', true);
  const second = nameInput('name-2', false);
  const rest = restSelect('rest', SATURDAY);

  const start = (/** @type {Event} */ event) => {
    event.preventDefault();
    const names = [first.value, second.value].map((n) => n.trim()).filter(Boolean);
    if (names.length === 2 && personIdFromName(names[0]) === personIdFromName(names[1])) {
      second.setCustomValidity('Bitte zwei verschiedene Namen eingeben.');
      second.reportValidity();
      return;
    }
    const state = createState({ year: Number(year.value), names, restWeekday: parseWeekday(rest.value) });
    ctx.begin(state, listPeople(state)[0].id);
  };
  second.addEventListener('input', () => second.setCustomValidity(''));

  return h('div', { class: 'setup' },
    h('header', { class: 'field slot-0' }, h('h1', {}, 'Liegestütz-Challenge'), tally(Number(ctx.now.slice(2, 4)))),
    h('form', { class: 'stack page', onsubmit: start },
      h('label', { class: 'labelled' }, 'Jahr', year),
      h('label', { class: 'labelled' }, 'Dein Name', first),
      h('label', { class: 'labelled' }, 'Wer macht noch mit?', second),
      h('label', { class: 'labelled' }, 'Ruhetag', rest),
      h('button', { type: 'submit', class: 'button primary' }, 'Challenge starten')),
    h('section', { class: 'page setup-load' },
      h('h2', {}, 'Auf dem anderen Handy schon eingerichtet?'),
      h('p', {}, 'Lass dir dort den Stand schicken und lade die Datei hier. Namen und Einträge sind dann schon da.'),
      h('button', { type: 'button', class: 'button plain', onclick: () => pickFile(ctx) }, icon('load'), 'Datei laden')));
}

/** Nach dem Laden einer Datei: Wem gehört dieses Handy? @param {Context} ctx */
export const ownerView = (ctx) =>
  h('div', { class: 'page stack owner' },
    h('h1', {}, 'Wer benutzt dieses Handy?'),
    h('p', {}, 'Beim Öffnen der App bist du dann gleich ausgewählt.'),
    listPeople(ctx.state).map((person, slot) =>
      h('button', { type: 'button', class: `button owner-choice slot-${slot}`, onclick: () => ctx.setDevice({ ownerId: person.id }) }, person.name)));

/** @param {string} id @param {boolean} required */
const nameInput = (id, required) =>
  h('input', { id, type: 'text', maxlength: MAX_NAME_LENGTH, autocomplete: 'off', autocapitalize: 'words', required, pattern: '.*\\S.*', title: 'Bitte einen Namen eingeben' });

/** @param {string} id @param {number | null} value @param {(value: number | null) => void} [onchange] */
export function restSelect(id, value, onchange) {
  const select = h('select', { id, onchange: () => onchange?.(parseWeekday(select.value)) },
    WEEKDAYS.map((day) => h('option', { value: day.value, selected: day.value === value }, `Jeden ${day.label}`)),
    h('option', { value: '', selected: value === null }, 'Kein fester Ruhetag'));
  return select;
}

/** @param {string} value */
const parseWeekday = (value) => (value === '' ? null : Number(value));

