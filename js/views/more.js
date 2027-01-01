/** Abgleich, Einstellungen, Sicherung. */

import { MAX_NAME_LENGTH, MAX_PEOPLE, addPerson, changeSettings, listPeople, personIdFromName, renamePerson } from '../core/model.js';
import { saveBackup } from '../exchange.js';
import { partnerOf, pickFile, sendState } from '../sync.js';
import { ask, h, icon, personMarker, segmented, toast } from '../ui/dom.js';
import { restSelect } from './setup.js';
import { formatMoment } from './shared.js';

/** @typedef {import('../context.js').Context} Context */

/** @param {Context} ctx */
export const moreView = (ctx) =>
  h('div', { class: 'page' }, h('h1', {}, 'Mehr'), exchange(ctx), challenge(ctx), backup(ctx));

/** @param {Context} ctx */
function exchange(ctx) {
  const { sentAt, receivedAt } = ctx.device;
  const other = partnerOf(ctx)?.name ?? 'das andere Handy';
  return h('section', {},
    h('h2', {}, 'Handys abgleichen'),
    h('p', {}, `Schick deinen Stand an ${other}, zum Beispiel mit Quick Share oder WhatsApp. Dort die Datei über „Teilen“ an diese App geben oder hier auf „Datei laden“ tippen. Die App führt beide Stände zusammen, es geht nichts verloren.`),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'button primary', onclick: () => sendState(ctx) }, icon('send'), 'Stand senden'),
      h('button', { type: 'button', class: 'button plain', onclick: () => pickFile(ctx) }, icon('load'), 'Datei laden')),
    h('p', { class: 'hint' }, `Zuletzt gesendet: ${sentAt ? formatMoment(sentAt) : 'noch nie'}. Zuletzt geladen: ${receivedAt ? formatMoment(receivedAt) : 'noch nie'}.`));
}

/** @param {Context} ctx */
function challenge(ctx) {
  const { state, device } = ctx;
  const { settings } = state;
  const people = listPeople(state);

  const year = h('input', {
    id: 'year', type: 'text', inputmode: 'numeric', maxlength: 4, value: String(settings.year),
    onchange: () => {
      const value = Number(year.value);
      if (Number.isInteger(value) && value >= 2000 && value <= 2100) ctx.update((s) => changeSettings(s, { year: value }));
      else { year.value = String(settings.year); toast('Bitte ein Jahr mit vier Ziffern eingeben.'); }
    },
  });
  const pullups = h('input', { id: 'pullups', type: 'checkbox', checked: settings.pullups, onchange: () => {
    ctx.ui.exercise = 'pushups';
    ctx.update((s) => changeSettings(s, { pullups: pullups.checked }));
  } });

  return h('section', { class: 'stack' },
    h('h2', {}, 'Challenge'),
    people.map((person, slot) => nameField(ctx, person, slot)),
    people.length < MAX_PEOPLE && addPersonField(ctx),
    people.length > 1 && h('div', { class: 'labelled' }, 'Wer benutzt dieses Handy?',
      segmented({
        id: 'owner', label: 'Wer benutzt dieses Handy?', value: device.ownerId,
        options: people.map((p) => ({ value: /** @type {string | null} */ (p.id), label: p.name })),
        onchange: (ownerId) => ctx.setDevice({ ownerId }),
      })),
    h('label', { class: 'labelled' }, 'Jahr', year),
    h('label', { class: 'labelled' }, 'Ruhetag', restSelect('rest', settings.restWeekday, (restWeekday) => ctx.update((s) => changeSettings(s, { restWeekday })))),
    h('label', { class: 'switch' }, h('span', {}, 'Klimmzüge mitzählen'), pullups),
    ctx.install && h('button', { type: 'button', class: 'button plain', onclick: ctx.install }, 'App installieren'));
}

/** @param {Context} ctx @param {import('../core/model.js').Person} person @param {number} slot */
function nameField(ctx, person, slot) {
  const input = h('input', {
    id: `name-${slot}`, type: 'text', maxlength: MAX_NAME_LENGTH, autocomplete: 'off', value: person.name,
    onchange: () => {
      if (input.value.trim()) ctx.update((s) => renamePerson(s, person.id, input.value));
      else input.value = person.name;
    },
  });
  return h('label', { class: 'labelled' }, h('span', {}, personMarker(slot), ` Name ${slot + 1}`), input);
}

/** @param {Context} ctx */
function addPersonField(ctx) {
  const input = h('input', {
    id: 'name-new', type: 'text', maxlength: MAX_NAME_LENGTH, autocomplete: 'off',
    onchange: () => {
      const name = input.value.trim();
      if (!name) return;
      if (ctx.state.people[personIdFromName(name)]) toast('Diesen Namen gibt es schon.');
      else ctx.update((s) => addPerson(s, name));
    },
  });
  return h('label', { class: 'labelled' }, 'Wer macht noch mit?', input);
}

/** @param {Context} ctx */
const backup = (ctx) =>
  h('section', {},
    h('h2', {}, 'Sicherung'),
    h('p', {}, 'Alle Einträge liegen nur auf diesem Handy. Löschst du die Browserdaten, sind sie weg. Der Stand auf dem anderen Handy oder eine gespeicherte Datei bringt sie zurück.'),
    h('div', { class: 'button-row' },
      h('button', { type: 'button', class: 'button plain', onclick: () => { saveBackup(ctx.state, 'sicherung'); toast('Datei gespeichert. Du findest sie unter Downloads.'); } }, 'Datei speichern'),
      h('button', { type: 'button', class: 'button danger', onclick: () => confirmReset(ctx) }, 'Alles löschen')));

/** @param {Context} ctx */
async function confirmReset(ctx) {
  const answer = await ask({
    title: 'Alle Einträge auf diesem Handy löschen?',
    body: h('p', {}, 'Das lässt sich nur mit einer gespeicherten Datei oder dem Stand vom anderen Handy rückgängig machen.'),
    actions: [{ value: 'delete', label: 'Alles löschen', kind: 'danger' }, { value: 'cancel', label: 'Abbrechen' }],
  });
  if (answer === 'delete') ctx.reset();
}
