import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSet, changeSet, changeSettings, countChangedEntries, createState, listPeople, merge, renamePerson, sanitizeState, setMark } from '../js/core/model.js';

const start = (names = ['Anna', 'Ben']) => createState({ year: 2027, names, restWeekday: 6 });
const set = (state, id, personId, reps, date = '2027-01-01') => addSet(state, { id, personId, date, exercise: 'pushups', reps });
const reps = (state) => Object.values(state.sets).filter((s) => !s.deleted).map((s) => s.reps).sort((a, b) => a - b);

test('zwei Handys mit verschiedenen Einträgen landen beim selben Stand', () => {
  const base = start();
  const a = setMark(set(base, 'a1', 'anna', 12), 'anna', '2027-01-03', 'missed');
  const b = set(set(base, 'b1', 'ben', 20), 'b2', 'ben', 15);
  assert.deepEqual(merge(a, b), merge(b, a));
  assert.deepEqual(reps(merge(a, b)), [12, 15, 20]);
});

test('dieselbe Datei zweimal zu laden ändert nichts', () => {
  const a = set(start(), 'a1', 'anna', 12);
  const once = merge(start(), a);
  assert.deepEqual(merge(once, a), once);
  assert.equal(countChangedEntries(once, merge(once, a)), 0);
});

test('die Reihenfolge dreier Stände ist egal', () => {
  const base = start();
  const a = set(base, 'x', 'anna', 10);
  const b = changeSet(a, 'x', { reps: 11 });
  const c = changeSet(b, 'x', { deleted: true });
  assert.deepEqual(merge(merge(a, b), c), merge(a, merge(b, c)));
  assert.deepEqual(reps(merge(c, a)), [], 'gelöscht bleibt gelöscht, auch wenn der alte Stand zurückkommt');
});

test('bei gleichem Zeitstempel wählen beide Seiten dieselbe Fassung', () => {
  const base = set(start(), 'x', 'anna', 10);
  const other = { ...base, sets: { x: { ...base.sets.x, reps: 14 } } };
  assert.deepEqual(merge(base, other), merge(other, base));
});

test('eine Änderung gewinnt auch, wenn die Uhr des anderen Handys vorgeht', () => {
  const base = set(start(), 'x', 'anna', 10);
  const future = { ...base, sets: { x: { ...base.sets.x, updatedAt: Date.now() + 3_600_000 } } };
  const edited = changeSet(future, 'x', { reps: 12 });
  assert.deepEqual(reps(merge(future, edited)), [12]);
});

test('unabhängig eingerichtete Handys mit denselben Namen passen zusammen', () => {
  const a = set(start(['Jürgen', 'Anna']), 'a', 'jurgen', 10);
  const b = set(start(['anna ', 'Jürgen']), 'b', 'anna', 8);
  const merged = merge(a, b);
  assert.equal(listPeople(merged).length, 2);
  assert.deepEqual(merged, merge(b, a));
});

test('ein verschieden geschriebener Name ergibt trotzdem zwei Personen', () => {
  const a = setMark(set(start(['Anna', 'Ben']), 'a', 'anna', 10), 'anna', '2027-01-05', 'pause');
  const b = set(start(['Anni', 'Ben']), 'b', 'anni', 8);
  const ab = merge(a, b);
  const ba = merge(b, a);
  assert.deepEqual(ab, ba);
  assert.equal(listPeople(ab).length, 2);
  assert.ok(Object.values(ab.sets).every((s) => s.personId === 'anna'));
  assert.ok(ab.marks['anna|2027-01-05']);
  assert.deepEqual(merge(b, ab), ab, 'auch das Zurückschicken klappt');
});

test('eine fremde Challenge wird abgelehnt', () => {
  assert.throws(() => merge(start(['Anna', 'Ben']), start(['Cem', 'Dana'])), /gehört zu Cem und Dana/);
});

test('Umbenennen behält die Einträge', () => {
  const state = renamePerson(set(start(), 'a', 'anna', 10), 'anna', ' Anna  Lena ');
  assert.equal(state.people.anna.name, 'Anna Lena');
  assert.equal(state.sets.a.personId, 'anna');
});

test('Funktionen verändern den alten Stand nicht', () => {
  const before = start();
  const copy = structuredClone(before);
  changeSettings(set(before, 'a', 'anna', 5), { pullups: true });
  assert.deepEqual(before, copy);
});

test('fehlerhafte Daten fallen heraus, gültige bleiben', () => {
  const state = set(start(), 'ok', 'anna', 10);
  const raw = JSON.parse(JSON.stringify(state));
  raw.sets.a = { ...raw.sets.ok, id: 'a', reps: -3 };
  raw.sets.b = { ...raw.sets.ok, id: 'b', date: '2027-02-30' };
  raw.sets.c = { ...raw.sets.ok, id: 'c', personId: 'constructor' };
  raw.sets.d = { ...raw.sets.ok, id: 'd', reps: '<img src=x>' };
  raw.sets.e = null;
  assert.deepEqual(sanitizeState(raw), state);
  for (const broken of [null, [], 'x', {}, { settings: {}, people: {} }]) assert.equal(sanitizeState(broken), null);
});
