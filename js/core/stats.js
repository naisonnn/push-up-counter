/**
 * Auswertungen. Alles hier wird aus dem Stand berechnet und nirgends gespeichert,
 * deshalb stimmen die Zahlen auch nach einem Abgleich oder einer späteren Korrektur.
 */

import { addDays, addMonths, daysBetween, daysOfMonth, monthOf, monthsOfYear, weekdayOf } from './dates.js';
import { markId } from './model.js';

/** @typedef {import('./model.js').State} State */
/** @typedef {import('./model.js').SetEntry} SetEntry */
/** @typedef {import('./model.js').Exercise} Exercise */
/** @typedef {'best' | 'total'} Measure */
/** @typedef {'done' | 'pause' | 'missed' | 'open' | 'before' | 'future'} DayStatus */
/** @typedef {{ status: DayStatus, sets: SetEntry[], best: number, total: number }} DayInfo */
/** @typedef {{ date: string, value: number }} Point */

// --- Index ----------------------------------------------------------------------------------

/** @typedef {{ sets: Map<string, SetEntry[]>, firstDate: Map<string, string> }} Index */

/** @type {WeakMap<State, Index>} */
const indexCache = new WeakMap();

/** @param {string} personId @param {string} date @param {Exercise} exercise */
const dayKey = (personId, date, exercise) => `${personId}|${date}|${exercise}`;

/** Sätze nach Person, Tag und Übung. Ein Stand ist unveränderlich, darum reicht ein Index pro Stand. @param {State} state */
function indexOf(state) {
  let index = indexCache.get(state);
  if (index) return index;
  index = { sets: new Map(), firstDate: new Map() };
  const noteFirst = (/** @type {string} */ personId, /** @type {string} */ date) => {
    const first = index.firstDate.get(personId);
    if (!first || date < first) index.firstDate.set(personId, date);
  };
  for (const entry of Object.values(state.sets)) {
    if (entry.deleted) continue;
    const key = dayKey(entry.personId, entry.date, entry.exercise);
    const list = index.sets.get(key);
    if (list) list.push(entry);
    else index.sets.set(key, [entry]);
    noteFirst(entry.personId, entry.date);
  }
  for (const list of index.sets.values()) list.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
  for (const { personId, date, mark } of Object.values(state.marks)) if (mark) noteFirst(personId, date);
  indexCache.set(state, index);
  return index;
}

// --- Ein Tag --------------------------------------------------------------------------------

/**
 * Ein Eintrag schlägt jede Markierung, eine Markierung schlägt den Ruhetag.
 * Tage vor dem allerersten Eintrag zählen nicht als verpasst.
 * @param {State} state @param {string} personId @param {string} date @param {Exercise} exercise @param {string} now
 * @returns {DayInfo}
 */
export function dayInfo(state, personId, date, exercise, now) {
  const index = indexOf(state);
  const sets = index.sets.get(dayKey(personId, date, exercise)) ?? [];
  const reps = sets.map((s) => s.reps);
  const mark = state.marks[markId(personId, date)]?.mark;
  const first = index.firstDate.get(personId) ?? now;

  /** @type {DayStatus} */
  let status = 'open';
  if (sets.length > 0) status = 'done';
  else if (mark) status = mark;
  else if (date > now) status = 'future';
  else if (date < first) status = 'before';
  else if (weekdayOf(date) === state.settings.restWeekday) status = 'pause';

  return { status, sets, best: Math.max(0, ...reps), total: reps.reduce((a, b) => a + b, 0) };
}

/** Alle Trainingstage einer Person, aufsteigend. @param {State} state @param {string} personId @param {Exercise} exercise @returns {{ date: string, best: number, total: number }[]} */
export function trainingDays(state, personId, exercise) {
  const days = [];
  for (const sets of indexOf(state).sets.values()) {
    if (sets[0].personId !== personId || sets[0].exercise !== exercise) continue;
    const reps = sets.map((s) => s.reps);
    days.push({ date: sets[0].date, best: Math.max(...reps), total: reps.reduce((a, b) => a + b, 0) });
  }
  return days.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Trainingstage in Folge. Pausen unterbrechen die Serie nicht, ein noch offener heutiger Tag auch nicht. @param {State} state @param {string} personId @param {Exercise} exercise @param {string} now */
export function streak(state, personId, exercise, now) {
  let count = 0;
  for (let date = now; ; date = addDays(date, -1)) {
    const { status } = dayInfo(state, personId, date, exercise, now);
    const neutral = status === 'pause' || (status === 'open' && date === now);
    if (status === 'done') count += 1;
    else if (!neutral) return count;
  }
}

// --- Zeiträume ------------------------------------------------------------------------------

/** @param {State} state @param {string} personId @param {Exercise} exercise @param {string} prefix "2027" oder "2027-01" */
export function summary(state, personId, exercise, prefix) {
  const days = trainingDays(state, personId, exercise).filter((d) => d.date.startsWith(prefix));
  return {
    best: Math.max(0, ...days.map((d) => d.best)),
    total: days.reduce((sum, d) => sum + d.total, 0),
    days: days.length,
  };
}

/**
 * Verbesserung im Monat: vom ersten Trainingstag zum besten Tag.
 * @param {State} state @param {string} personId @param {Exercise} exercise @param {string} month
 * @returns {{ from: number, to: number, diff: number } | null}
 */
export function progressWithinMonth(state, personId, exercise, month) {
  const days = trainingDays(state, personId, exercise).filter((d) => monthOf(d.date) === month);
  if (days.length < 2) return null;
  const from = days[0].best;
  const to = Math.max(...days.map((d) => d.best));
  return { from, to, diff: to - from };
}

/**
 * Bestwert des Monats gegen den Bestwert des Vormonats.
 * @param {State} state @param {string} personId @param {Exercise} exercise @param {string} month
 * @returns {{ diff: number, percent: number } | null}
 */
export function progressToPreviousMonth(state, personId, exercise, month) {
  const current = summary(state, personId, exercise, month);
  const previous = summary(state, personId, exercise, addMonths(month, -1));
  if (!current.days || !previous.days) return null;
  const diff = current.best - previous.best;
  return { diff, percent: Math.round((diff / previous.best) * 100) };
}

/** Ein Punkt je Trainingstag. @param {State} state @param {string} personId @param {Exercise} exercise @param {string} month @param {Measure} measure @returns {Point[]} */
export function monthPoints(state, personId, exercise, month, measure) {
  return trainingDays(state, personId, exercise)
    .filter((d) => monthOf(d.date) === month)
    .map((d) => ({ date: d.date, value: d[measure] }));
}

/**
 * Ein Punkt je Woche: bester Satz oder Summe. Gezählt wird in 7-Tage-Blöcken rückwärts ab heute statt in
 * Kalenderwochen. Sonst sähe jede angefangene Woche im Diagramm wie ein Einbruch aus.
 * @param {State} state @param {string} personId @param {Exercise} exercise @param {number} year @param {Measure} measure @param {string} now
 * @returns {Point[]}
 */
export function yearPoints(state, personId, exercise, year, measure, now) {
  const end = now < `${year}-12-31` ? now : `${year}-12-31`;
  /** @type {Map<string, number>} */
  const weeks = new Map();
  for (const day of trainingDays(state, personId, exercise)) {
    if (!day.date.startsWith(String(year)) || day.date > end) continue;
    const weekEnd = addDays(end, -7 * Math.floor(daysBetween(day.date, end) / 7));
    const sofar = weeks.get(weekEnd) ?? 0;
    weeks.set(weekEnd, measure === 'best' ? Math.max(sofar, day.best) : sofar + day.total);
  }
  return [...weeks].map(([date, value]) => ({ date, value }));
}

/** Monate, für die eine Zeile in der Jahresübersicht Sinn ergibt. @param {number} year @param {string} now */
export const startedMonths = (year, now) => monthsOfYear(year).filter((month) => month <= monthOf(now));

/** Tage eines Monats bis heute, neueste zuerst. @param {string} month @param {string} now */
export const startedDays = (month, now) => daysOfMonth(month).filter((d) => d <= now).reverse();

// --- Prognose -------------------------------------------------------------------------------

export const FORECAST_MIN_DAYS = 7;
const FORECAST_MIN_SPAN = 10;
const FORECAST_WINDOW = 60;
/** Nach so vielen Tagen ist der tägliche Zuwachs auf gut ein Drittel (1/e) gefallen: vorsichtig, mittel, optimistisch. */
const DAMPING = { low: 45, mid: 90, high: 150 };

/** @typedef {{ kind: 'ready', level: number, low: number, mid: number, high: number, growing: boolean }} ForecastReady */
/** @typedef {{ kind: 'waiting', missingDays: number }} ForecastWaiting */

/**
 * Was am Zieltag am Stück drin sein dürfte.
 *
 * 1. Grundlage ist das beste Ergebnis der jeweils letzten 7 Tage. Ein leichter Trainingstag
 *    zieht die Prognose also nicht nach unten.
 * 2. Durch die letzten 60 Tage legen wir eine Ausgleichsgerade: heutiges Niveau + Zuwachs pro Tag.
 * 3. Kraftzuwachs flacht ab. Statt die Gerade bis Dezember zu verlängern, klingt der Zuwachs
 *    exponentiell ab: Gewinn = Steigung · T · (1 − e^(−Tage/T)).
 *
 * @param {State} state @param {string} personId @param {Exercise} exercise @param {string} now @param {string} target
 * @returns {ForecastReady | ForecastWaiting | null} `null`, wenn der Zieltag vorbei ist
 */
export function forecast(state, personId, exercise, now, target) {
  const daysLeft = daysBetween(now, target);
  if (daysLeft <= 0) return null;

  const days = trainingDays(state, personId, exercise).filter((d) => d.date <= now && daysBetween(d.date, now) <= FORECAST_WINDOW);
  const span = days.length ? daysBetween(days[0].date, days[days.length - 1].date) : 0;
  if (days.length < FORECAST_MIN_DAYS || span < FORECAST_MIN_SPAN) {
    const missingDays = Math.max(FORECAST_MIN_DAYS - days.length, Math.ceil(((FORECAST_MIN_SPAN - span) * 6) / 7), 1);
    return { kind: 'waiting', missingDays };
  }

  const points = days.map((day) => ({
    x: daysBetween(now, day.date),
    y: Math.max(...days.filter((d) => d.date <= day.date && daysBetween(d.date, day.date) < 7).map((d) => d.best)),
  }));
  const meanX = points.reduce((s, p) => s + p.x, 0) / points.length;
  const meanY = points.reduce((s, p) => s + p.y, 0) / points.length;
  const covariance = points.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
  const variance = points.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
  const slope = covariance / variance;

  const level = points[points.length - 1].y;
  const gain = (/** @type {number} */ damping) => Math.max(0, slope) * damping * (1 - Math.exp(-daysLeft / damping));
  const low = Math.round(level + gain(DAMPING.low));
  const mid = Math.round(level + gain(DAMPING.mid));
  const high = Math.round(level + gain(DAMPING.high));
  return { kind: 'ready', level, low, mid, high, growing: mid > level };
}
