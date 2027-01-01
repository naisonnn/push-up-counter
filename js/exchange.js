/**
 * Abgleich per Datei: Stand als Textdatei teilen, fremde Datei lesen.
 *
 * Die Datei enthält JSON, heißt aber .txt, weil Chrome über das Teilen-Menü keine .json-Dateien
 * verschickt. Empfangen geht auf zwei Wegen: über "Teilen → Liegestütze" (Web Share Target,
 * siehe sw.js und manifest.webmanifest) oder über die Dateiauswahl in der App.
 */

import { today } from './core/dates.js';
import { sanitizeState } from './core/model.js';

/** @typedef {import('./core/model.js').State} State */

const FORMAT = 'liegestuetz-challenge';
const VERSION = 1;
const MAX_FILE_BYTES = 10_000_000;
/** Muss zu sw.js passen. */
const INBOX_CACHE = 'liegestuetze-eingang';
const INBOX_URL = './eingang.txt';

/** Fehler mit einem Text, der so in der Oberfläche stehen kann. */
export class ExchangeError extends Error {}

/** @param {State} state */
export const serialize = (state) => JSON.stringify({ format: FORMAT, version: VERSION, state });

/** @param {string} text @returns {State} */
export function parse(text) {
  /** @type {any} */
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ExchangeError('Das ist keine Datei aus dieser App. Ihr Name beginnt mit „liegestuetze“.');
  }
  if (data?.format !== FORMAT) throw new ExchangeError('Das ist keine Datei aus dieser App. Ihr Name beginnt mit „liegestuetze“.');
  if (data.version !== VERSION) throw new ExchangeError('Die Datei kommt aus einer neueren Version der App. Lade die App auf diesem Handy einmal neu.');
  const state = sanitizeState(data.state);
  if (!state) throw new ExchangeError('Die Datei ist beschädigt. Lass sie dir noch einmal schicken.');
  return state;
}

/** @param {File} file */
export async function readFile(file) {
  if (file.size > MAX_FILE_BYTES) throw new ExchangeError('Die Datei ist zu groß für einen Trainingsstand.');
  return parse(await file.text());
}

/** @param {State} state @param {string} sender */
function createFile(state, sender) {
  const name = sender.toLocaleLowerCase('de-DE').replace(/[^a-zäöüß0-9]+/g, '-').replace(/^-|-$/g, '') || 'stand';
  return new File([serialize(state)], `liegestuetze-${name}-${today()}.txt`, { type: 'text/plain' });
}

/**
 * Öffnet das Teilen-Menü. Kann der Browser keine Dateien teilen, wird sie stattdessen gespeichert.
 * @param {State} state @param {string} sender
 * @returns {Promise<'shared' | 'saved' | 'cancelled'>}
 */
export async function shareState(state, sender) {
  const file = createFile(state, sender);
  if (!navigator.canShare?.({ files: [file] })) {
    download(file);
    return 'saved';
  }
  try {
    await navigator.share({ files: [file], title: 'Liegestütz-Stand' });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    download(file);
    return 'saved';
  }
}

/** @param {State} state @param {string} sender */
export const saveBackup = (state, sender) => download(createFile(state, sender));

/** @param {File} file */
function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Holt eine Datei ab, die der Service Worker über das Teilen-Menü angenommen hat. @returns {Promise<State | null>} */
export async function takeFromInbox() {
  const cache = await caches.open(INBOX_CACHE);
  const response = await cache.match(INBOX_URL);
  if (!response) return null;
  await cache.delete(INBOX_URL);
  return parse(await response.text());
}
