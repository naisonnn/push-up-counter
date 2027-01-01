import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, daysOfMonth, startOfWeek, today, weekdayOf, WEEKDAYS } from '../js/core/dates.js';
import { addSet, createState, setMark } from '../js/core/model.js';
import { dayInfo, forecast, progressToPreviousMonth, progressWithinMonth, streak, summary, yearPoints } from '../js/core/stats.js';
import { nextGoal, weekPlan } from '../js/core/training.js';

const empty = () => createState({ year: 2027, names: ['Anna', 'Ben'], restWeekday: 6 });
const add = (state, date, ...reps) => reps.reduce((s, r) => addSet(s, { personId: 'anna', date, exercise: 'pushups', reps: r }), state);
const info = (state, date, now = '2027-01-10') => dayInfo(state, 'anna', date, 'pushups', now);

test('Datumsrechnung über Monats-, Jahres- und Zeitumstellungsgrenzen', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-27', 2), '2027-03-29');
  assert.equal(daysOfMonth('2028-02').length, 29);
  assert.equal(weekdayOf('2027-01-02'), 6);
  assert.equal(startOfWeek('2027-01-03'), '2026-12-28');
  assert.equal(today(new Date(2027, 0, 1, 23, 59)), '2027-01-01');
  assert.deepEqual(WEEKDAYS.map((d) => d.label), ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']);
});

test('ein Tag: bester Satz und Summe', () => {
  const day = info(add(empty(), '2027-01-01', 12, 20, 9), '2027-01-01');
  assert.deepEqual([day.status, day.best, day.total, day.sets.length], ['done', 20, 41, 3]);
});

test('Status: Ruhetag, Markierung, offen, davor, Zukunft', () => {
  let state = add(empty(), '2027-01-01', 10);
  state = setMark(state, 'anna', '2027-01-04', 'pause');
  state = setMark(state, 'anna', '2027-01-05', 'missed');
  assert.equal(info(state, '2027-01-02').status, 'pause');
  assert.equal(info(state, '2027-01-04').status, 'pause');
  assert.equal(info(state, '2027-01-05').status, 'missed');
  assert.equal(info(state, '2027-01-06').status, 'open');
  assert.equal(info(state, '2026-12-26').status, 'before');
  assert.equal(info(state, '2027-01-11').status, 'future');
  assert.equal(info(add(state, '2027-01-02', 15), '2027-01-02').status, 'done', 'am Ruhetag eintragen geht');
  assert.equal(info(add(state, '2027-01-05', 15), '2027-01-05').status, 'done', 'ein Eintrag schlägt die Markierung');
});

test('Serie: Pausen und der offene heutige Tag unterbrechen nicht', () => {
  let state = empty();
  for (const d of ['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-10', '2027-01-11']) state = add(state, d, 10);
  assert.equal(streak(state, 'anna', 'pushups', '2027-01-12'), 5);
  assert.equal(streak(setMark(state, 'anna', '2027-01-05', 'pause'), 'anna', 'pushups', '2027-01-12'), 6);
  assert.equal(streak(state, 'anna', 'pushups', '2027-01-13'), 0);
  assert.equal(streak(empty(), 'anna', 'pushups', '2027-01-12'), 0);
});

test('Verbesserung im Monat und zum Vormonat', () => {
  let state = add(add(empty(), '2027-01-01', 15), '2027-01-29', 20);
  state = add(add(state, '2027-02-01', 18), '2027-02-20', 25);
  assert.deepEqual(progressWithinMonth(state, 'anna', 'pushups', '2027-02'), { from: 18, to: 25, diff: 7 });
  assert.deepEqual(progressToPreviousMonth(state, 'anna', 'pushups', '2027-02'), { diff: 5, percent: 25 });
  assert.equal(progressToPreviousMonth(state, 'anna', 'pushups', '2027-01'), null);
  assert.deepEqual(summary(state, 'anna', 'pushups', '2027'), { best: 25, total: 78, days: 4 });
});

test('Jahresverlauf: ein Punkt je 7 Tage, rückwärts ab heute', () => {
  const state = add(add(add(empty(), '2027-01-04', 10), '2027-01-06', 14, 3), '2027-01-11', 12);
  const points = (measure) => yearPoints(state, 'anna', 'pushups', 2027, measure, '2027-01-13');
  assert.deepEqual(points('best'), [{ date: '2027-01-06', value: 14 }, { date: '2027-01-13', value: 12 }]);
  assert.deepEqual(points('total').map((p) => p.value), [27, 12]);
});

/** Typischer Verlauf: schneller Anfang, dann flacher. Ein Maximalversuch pro Woche, sonst leichtere Sätze. */
const realistic = (t) => 10 + 50 * (1 - Math.exp(-t / 150));
function simulate(days) {
  let state = empty();
  for (let t = 0; t < days; t += 1) {
    const date = addDays('2027-01-01', t);
    if (weekdayOf(date) === 6) continue;
    const effort = weekdayOf(date) === 0 ? 1 : 0.6;
    state = add(state, date, Math.round(realistic(t) * effort));
  }
  return state;
}

test('Prognose wartet auf genug Daten und sagt, wie viele Trainingstage fehlen', () => {
  // 1., 3. und 4. Januar eingetragen (der 2. ist Ruhetag). Nach 6 weiteren Trainingstagen ist der 11. Januar.
  assert.deepEqual(forecast(simulate(4), 'anna', 'pushups', '2027-01-04', '2027-12-31'), { kind: 'waiting', missingDays: 6 });
  assert.equal(forecast(simulate(10), 'anna', 'pushups', '2027-01-10', '2027-12-31')?.kind, 'waiting');
  assert.equal(forecast(simulate(11), 'anna', 'pushups', '2027-01-11', '2027-12-31')?.kind, 'ready');
  assert.equal(forecast(simulate(11), 'anna', 'pushups', '2027-12-31', '2027-12-31'), null);
});

test('Prognose trifft einen abflachenden Verlauf auf 20 % genau', () => {
  const truth = realistic(364);
  for (const days of [60, 90, 150, 240]) {
    const now = addDays('2027-01-01', days - 1);
    const result = forecast(simulate(days), 'anna', 'pushups', now, '2027-12-31');
    assert.equal(result?.kind, 'ready');
    assert.ok(result.low <= result.mid && result.mid <= result.high);
    assert.ok(Math.abs(result.mid - truth) / truth < 0.2, `Tag ${days}: ${result.mid} statt ${truth.toFixed(0)}`);
  }
});

test('Prognose ohne Fortschritt bleibt beim aktuellen Niveau', () => {
  let state = empty();
  for (let t = 0; t < 30; t += 1) state = add(state, addDays('2027-01-01', t), 20 - Math.floor(t / 10));
  const result = forecast(state, 'anna', 'pushups', '2027-01-30', '2027-12-31');
  assert.equal(result?.kind, 'ready');
  assert.deepEqual([result.level, result.mid, result.growing], [18, 18, false]);
});

test('Wochenplan: Maximalversuch am Tag nach dem Ruhetag', () => {
  const plan = weekPlan(20, 6);
  assert.deepEqual([plan[0].weekday, plan[0].title, plan[6].weekday, plan[6].title], [0, 'Maximalversuch', 6, 'Ruhetag']);
  assert.equal(new Set(plan.map((d) => d.weekday)).size, 7);
  assert.equal(nextGoal(20), 25);
  assert.equal(nextGoal(23), 25);
});
