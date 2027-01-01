/**
 * Was jede Ansicht bekommt. Ansichten sind Funktionen `(ctx) => HTMLElement`: Sie lesen den Stand und
 * melden Änderungen über `update`, `setUi` und `setDevice`. Gezeichnet wird zentral in app.js.
 */

import { addMonths, monthOf } from './core/dates.js';
import { listPeople } from './core/model.js';

/** @typedef {import('./core/model.js').State} State */
/** @typedef {import('./core/model.js').Person} Person */
/** @typedef {import('./core/model.js').Exercise} Exercise */
/** @typedef {import('./storage.js').Device} Device */
/** @typedef {'heute' | 'uebersicht' | 'statistik' | 'training' | 'mehr'} ViewName */

/**
 * Zustand der Oberfläche, wird nicht gespeichert. `null` heißt jeweils "Standard":
 * heutiger Tag, aktuelle Woche, aktueller Monat, Besitzer des Handys, letzter Wert.
 * @typedef {{
 *   date: string | null, week: string | null, month: string | null, personId: string | null,
 *   exercise: Exercise, draft: number | null, period: 'month' | 'year', measure: 'best' | 'total',
 * }} Ui
 */

/**
 * @typedef {{
 *   state: State, device: Device, ui: Ui, now: string, install: (() => void) | null,
 *   update: (change: (state: State) => State) => void,
 *   setUi: (patch: Partial<Ui>) => void,
 *   setDevice: (patch: Partial<Device>) => void,
 *   go: (view: ViewName, patch?: Partial<Ui>) => void,
 *   reset: () => void,
 * }} Context
 */

/** Für die Einrichtung, solange es noch keinen Stand gibt. @typedef {Omit<Context, 'state'> & { state: State | null, begin: (state: State, ownerId: string | null) => void }} SetupContext */

/** @returns {Ui} */
export const initialUi = () => ({
  date: null, week: null, month: null, personId: null,
  exercise: 'pushups', draft: null, period: 'month', measure: 'best',
});

/** Ausgewählte Person samt Farbplatz (0 oder 1). @param {Context} ctx */
export function selectedPerson(ctx) {
  const people = listPeople(ctx.state);
  const wanted = ctx.ui.personId ?? ctx.device.ownerId;
  const slot = Math.max(0, people.findIndex((p) => p.id === wanted));
  return { people, person: people[slot], slot };
}

/** Gewählter Monat, begrenzt auf das Jahr der Challenge. @param {Context} ctx */
export function selectedMonth({ state, ui, now }) {
  const { year } = state.settings;
  const first = `${year}-01`;
  const last = monthOf(now) < `${year}-12` ? monthOf(now) : `${year}-12`;
  const latest = last < first ? first : last;
  const wanted = ui.month ?? latest;
  const month = wanted < first ? first : wanted > latest ? latest : wanted;
  return {
    month,
    previous: month > first ? addMonths(month, -1) : null,
    next: month < latest ? addMonths(month, 1) : null,
  };
}

/** @param {number} count @param {string} one @param {string} many */
export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
