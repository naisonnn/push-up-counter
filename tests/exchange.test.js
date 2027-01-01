import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { addSet, createState } from '../js/core/model.js';
import { ExchangeError, parse, serialize } from '../js/exchange.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('Datei schreiben und lesen ergibt denselben Stand', () => {
  const state = addSet(createState({ year: 2027, names: ['Anna', 'Ben'], restWeekday: null }), { personId: 'ben', date: '2027-01-01', exercise: 'pullups', reps: 5 });
  assert.deepEqual(parse(serialize(state)), state);
});

test('fremde und kaputte Dateien geben eine verständliche Meldung', () => {
  for (const text of ['Hallo', '{}', 'null', '{"format":"liegestuetz-challenge","version":1,"state":{}}', '{"format":"liegestuetz-challenge","version":2}']) {
    assert.throws(() => parse(text), ExchangeError);
  }
});

test('der Service Worker kennt jede Datei der App', () => {
  const listFiles = (dir) => readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(root, path)).isDirectory() ? listFiles(path) : [path];
  });
  const shipped = ['css', 'fonts', 'icons', 'js'].flatMap(listFiles).filter((f) => !f.endsWith('.txt')).map((f) => `./${f}`);
  const listed = [...readFileSync(join(root, 'sw.js'), 'utf8').matchAll(/^ {2}'(\.\/[^']+)',$/gm)].map((m) => m[1]);
  assert.deepEqual(listed.filter((f) => f !== './manifest.webmanifest').sort(), shipped.sort());
});
