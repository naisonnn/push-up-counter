/**
 * Datenmodell und Zusammenführen zweier Stände.
 *
 * Jeder Satz Liegestütze ist ein eigener Datensatz mit eigener ID und `updatedAt`.
 * Beim Abgleich gewinnt pro Datensatz die neuere Fassung ("last write wins"), gelöschte
 * Sätze bleiben als Grabstein (`deleted: true`) erhalten. Dadurch ist `merge`
 *   - kommutativ:  merge(a, b) = merge(b, a)
 *   - assoziativ:  die Reihenfolge mehrerer Dateien ist egal
 *   - idempotent:  dieselbe Datei doppelt zu laden ändert nichts
 * und beide Handys landen immer beim selben Ergebnis, ohne dass ein Server schlichtet.
 *
 * Alle Funktionen sind rein: Sie geben einen neuen Stand zurück und verändern nie den alten.
 */

import { isIsoDate } from './dates.js';

/** @typedef {'pushups' | 'pullups'} Exercise */
/** @typedef {'pause' | 'missed'} Mark */
/** @typedef {{ id: string, name: string, order: number, updatedAt: number }} Person */
/** @typedef {{ id: string, personId: string, date: string, exercise: Exercise, reps: number, createdAt: number, updatedAt: number, deleted: boolean }} SetEntry */
/** @typedef {{ id: string, personId: string, date: string, mark: Mark | null, updatedAt: number }} DayMark */
/** @typedef {{ year: number, restWeekday: number | null, pullups: boolean, updatedAt: number }} Settings */
/** @typedef {{ settings: Settings, people: Record<string, Person>, sets: Record<string, SetEntry>, marks: Record<string, DayMark> }} State */

export const MAX_REPS = 999;
export const MAX_PEOPLE = 2;
export const MAX_NAME_LENGTH = 20;
export const SATURDAY = 6;

/** @type {Record<Exercise, string>} */
export const EXERCISES = { pushups: 'Liegestütze', pullups: 'Klimmzüge' };

/**
 * Nächster Zeitstempel für einen Datensatz. Läuft die Uhr des anderen Handys vor, läge
 * `Date.now()` eventuell hinter dem vorhandenen Stand und die Änderung ginge beim Abgleich verloren.
 * @param {{ updatedAt: number } | undefined} previous
 */
const nextStamp = (previous) => Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1);

/**
 * Die ID entsteht aus dem Namen. Richtet ihr beide Handys unabhängig mit denselben Namen ein,
 * passen die Daten trotzdem zusammen.
 * @param {string} name
 */
export const personIdFromName = (name) =>
  name.trim().toLocaleLowerCase('de-DE').normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '') || 'person';

/** @param {string} personId @param {string} date */
export const markId = (personId, date) => `${personId}|${date}`;

/** @param {{ year: number, names: string[], restWeekday: number | null }} options @returns {State} */
export function createState({ year, names, restWeekday }) {
  /** @type {State} */
  const empty = {
    settings: { year, restWeekday, pullups: false, updatedAt: Date.now() },
    people: {},
    sets: {},
    marks: {},
  };
  return names.reduce(addPerson, empty);
}

/** @param {State} state @returns {Person[]} */
export const listPeople = (state) =>
  Object.values(state.people).sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1));

/** @param {State} state @param {string} name @returns {State} */
export function addPerson(state, name) {
  const people = listPeople(state);
  if (people.length >= MAX_PEOPLE) throw new Error('Mehr Personen sind nicht vorgesehen.');
  let id = personIdFromName(name);
  while (state.people[id]) id += '2';
  const person = { id, name: cleanName(name), order: people.length, updatedAt: nextStamp(undefined) };
  return { ...state, people: { ...state.people, [id]: person } };
}

/** @param {State} state @param {string} id @param {string} name @returns {State} */
export function renamePerson(state, id, name) {
  const person = state.people[id];
  const renamed = { ...person, name: cleanName(name), updatedAt: nextStamp(person) };
  return { ...state, people: { ...state.people, [id]: renamed } };
}

/** @param {State} state @param {Partial<Omit<Settings, 'updatedAt'>>} patch @returns {State} */
export const changeSettings = (state, patch) => ({
  ...state,
  settings: { ...state.settings, ...patch, updatedAt: nextStamp(state.settings) },
});

/**
 * @param {State} state
 * @param {{ id?: string, personId: string, date: string, exercise: Exercise, reps: number }} input
 * @returns {State}
 */
export function addSet(state, { id = crypto.randomUUID(), personId, date, exercise, reps }) {
  const now = Date.now();
  const entry = { id, personId, date, exercise, reps, createdAt: now, updatedAt: now, deleted: false };
  return { ...state, sets: { ...state.sets, [id]: entry } };
}

/** @param {State} state @param {string} id @param {Partial<Pick<SetEntry, 'reps' | 'deleted'>>} patch @returns {State} */
export function changeSet(state, id, patch) {
  const entry = state.sets[id];
  if (!entry) return state;
  return { ...state, sets: { ...state.sets, [id]: { ...entry, ...patch, updatedAt: nextStamp(entry) } } };
}

/** @param {State} state @param {string} personId @param {string} date @param {Mark | null} mark @returns {State} */
export function setMark(state, personId, date, mark) {
  const id = markId(personId, date);
  const entry = { id, personId, date, mark, updatedAt: nextStamp(state.marks[id]) };
  return { ...state, marks: { ...state.marks, [id]: entry } };
}

// --- Zusammenführen -------------------------------------------------------------------------

/**
 * Neuere Fassung gewinnt. Bei exakt gleichem Zeitstempel entscheidet der Inhalt, damit beide
 * Handys unabhängig voneinander dieselbe Wahl treffen.
 * @template {{ updatedAt: number }} T
 * @param {T | undefined} a @param {T | undefined} b @returns {T}
 */
function newer(a, b) {
  if (!a || !b) return /** @type {T} */ (a ?? b);
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  return fingerprint(a) >= fingerprint(b) ? a : b;
}

/** @param {object} record */
const fingerprint = (record) => JSON.stringify(record, Object.keys(record).sort());

/**
 * @template {{ updatedAt: number }} T
 * @param {Record<string, T>} a @param {Record<string, T>} b @returns {Record<string, T>}
 */
function mergeRecords(a, b) {
  const merged = { ...a };
  for (const [id, record] of Object.entries(b)) merged[id] = newer(a[id], record);
  return merged;
}

/** @param {State} local @param {State} incoming @returns {State} */
export function merge(local, incoming) {
  const [a, b] = alignPeople(local, incoming);
  return {
    settings: newer(a.settings, b.settings),
    people: mergeRecords(a.people, b.people),
    sets: mergeRecords(a.sets, b.sets),
    marks: mergeRecords(a.marks, b.marks),
  };
}

/**
 * Habt ihr einen Namen verschieden geschrieben ("Anna" und "Anni"), gäbe es nach dem Abgleich drei
 * Personen. Bleibt auf beiden Seiten genau eine Person ohne Gegenstück, ist es dieselbe. Beide
 * Handys wählen dann dieselbe ID (die alphabetisch kleinere).
 * @param {State} a @param {State} b @returns {[State, State]}
 */
function alignPeople(a, b) {
  const onlyInA = Object.keys(a.people).filter((id) => !b.people[id]);
  const onlyInB = Object.keys(b.people).filter((id) => !a.people[id]);
  const total = Object.keys(a.people).length + onlyInB.length;
  if (total <= MAX_PEOPLE) return [a, b];
  if (onlyInA.length !== 1 || onlyInB.length !== 1) throw new PeopleMismatchError(a, b);
  const target = onlyInA[0] < onlyInB[0] ? onlyInA[0] : onlyInB[0];
  return [changePersonId(a, onlyInA[0], target), changePersonId(b, onlyInB[0], target)];
}

/** @param {State} state @param {string} from @param {string} to @returns {State} */
function changePersonId(state, from, to) {
  if (from === to) return state;
  const { [from]: person, ...people } = state.people;
  /** @template {{ personId: string }} T @param {T} entry @returns {T} */
  const move = (entry) => (entry.personId === from ? { ...entry, personId: to } : entry);
  const sets = Object.fromEntries(Object.entries(state.sets).map(([id, entry]) => [id, move(entry)]));
  const marks = Object.fromEntries(
    Object.values(state.marks).map(move).map((entry) => {
      const id = markId(entry.personId, entry.date);
      return [id, { ...entry, id }];
    }),
  );
  return { ...state, people: { ...people, [to]: { ...person, id: to } }, sets, marks };
}

export class PeopleMismatchError extends Error {
  /** @param {State} a @param {State} b */
  constructor(a, b) {
    const names = (/** @type {State} */ s) => listPeople(s).map((p) => p.name).join(' und ');
    super(`Die Datei gehört zu ${names(b)}, auf diesem Handy trainieren ${names(a)}.`);
    this.name = 'PeopleMismatchError';
  }
}

/** Wie viele Check-ins und Markierungen in `b` neu oder anders sind als in `a`. @param {State} a @param {State} b */
export function countChangedEntries(a, b) {
  /** @param {Record<string, object>} before @param {Record<string, object>} after */
  const count = (before, after) =>
    Object.entries(after).filter(([id, record]) => !before[id] || fingerprint(before[id]) !== fingerprint(record)).length;
  return count(a.sets, b.sets) + count(a.marks, b.marks);
}

// --- Prüfen fremder Daten -------------------------------------------------------------------

/** @param {string} name */
const cleanName = (name) => name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH);

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** @param {unknown} value @param {number} min @param {number} max @returns {value is number} */
const isIntBetween = (value, min, max) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** @param {unknown} value @returns {value is number} */
const isStamp = (value) => isIntBetween(value, 0, Number.MAX_SAFE_INTEGER - 1);

/**
 * Baut aus unbekannten Daten (Datei, localStorage) einen gültigen Stand. Übernimmt nur bekannte
 * Felder und lässt fehlerhafte Einträge weg. Gibt `null` zurück, wenn es kein Stand dieser App ist.
 * @param {unknown} raw @returns {State | null}
 */
export function sanitizeState(raw) {
  if (!isObject(raw) || !isObject(raw.settings) || !isObject(raw.people)) return null;
  const { year, restWeekday, pullups, updatedAt } = raw.settings;
  if (!isIntBetween(year, 2000, 2100) || !isStamp(updatedAt)) return null;

  /** @type {State} */
  const state = {
    settings: {
      year,
      restWeekday: isIntBetween(restWeekday, 0, 6) ? restWeekday : null,
      pullups: pullups === true,
      updatedAt,
    },
    people: {},
    sets: {},
    marks: {},
  };

  for (const p of Object.values(raw.people)) {
    if (!isObject(p) || typeof p.id !== 'string' || typeof p.name !== 'string' || !isStamp(p.updatedAt)) continue;
    const name = cleanName(p.name);
    if (!name) continue;
    const order = isIntBetween(p.order, 0, 99) ? p.order : 0;
    state.people[p.id] = { id: p.id, name, order, updatedAt: p.updatedAt };
  }
  const peopleCount = Object.keys(state.people).length;
  if (peopleCount === 0 || peopleCount > MAX_PEOPLE) return null;

  for (const s of Object.values(isObject(raw.sets) ? raw.sets : {})) {
    if (!isObject(s) || typeof s.id !== 'string' || typeof s.personId !== 'string' || !Object.hasOwn(state.people, s.personId)) continue;
    if (!isIsoDate(s.date) || !isIntBetween(s.reps, 1, MAX_REPS) || !isStamp(s.updatedAt)) continue;
    if (s.exercise !== 'pushups' && s.exercise !== 'pullups') continue;
    state.sets[s.id] = {
      id: s.id,
      personId: s.personId,
      date: s.date,
      exercise: s.exercise,
      reps: s.reps,
      createdAt: isStamp(s.createdAt) ? s.createdAt : s.updatedAt,
      updatedAt: s.updatedAt,
      deleted: s.deleted === true,
    };
  }

  for (const m of Object.values(isObject(raw.marks) ? raw.marks : {})) {
    if (!isObject(m) || typeof m.personId !== 'string' || !Object.hasOwn(state.people, m.personId)) continue;
    if (!isIsoDate(m.date) || !isStamp(m.updatedAt)) continue;
    const mark = m.mark === 'pause' || m.mark === 'missed' ? m.mark : null;
    const id = markId(m.personId, m.date);
    state.marks[id] = { id, personId: m.personId, date: m.date, mark, updatedAt: m.updatedAt };
  }
  return state;
}
