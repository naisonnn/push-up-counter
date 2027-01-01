/**
 * Speichern auf dem Gerät.
 *
 * Ein Jahr zu zweit ergibt etwa 200 KB JSON, localStorage fasst rund 5 MB und schreibt synchron.
 * Wer später IndexedDB möchte, tauscht nur diese Datei aus.
 */

import { sanitizeState } from './core/model.js';

/** @typedef {import('./core/model.js').State} State */
/** Nur für dieses Handy, wandert nicht mit dem Abgleich. */
/** @typedef {{ ownerId: string | null, sentAt: number | null, receivedAt: number | null }} Device */

const STATE_KEY = 'liegestuetze:stand';
const DEVICE_KEY = 'liegestuetze:geraet';
const BROKEN_KEY = 'liegestuetze:unlesbar';

/** @returns {State | null} */
export function loadState() {
  const raw = read(STATE_KEY);
  if (!raw) return null;
  try {
    const state = sanitizeState(JSON.parse(raw));
    if (state) return state;
  } catch {
    // fällt durch zur Sicherungskopie
  }
  // Nie stillschweigend überschreiben: Der unlesbare Stand bleibt zur Rettung liegen.
  write(BROKEN_KEY, raw);
  return null;
}

/** @param {State} state @returns {boolean} ob das Speichern geklappt hat */
export const saveState = (state) => write(STATE_KEY, JSON.stringify(state));

/** @returns {Device} */
export function loadDevice() {
  const empty = { ownerId: null, sentAt: null, receivedAt: null };
  try {
    return { ...empty, ...JSON.parse(read(DEVICE_KEY) ?? '{}') };
  } catch {
    return empty;
  }
}

/** @param {Device} device */
export const saveDevice = (device) => write(DEVICE_KEY, JSON.stringify(device));

export function clearAll() {
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(DEVICE_KEY);
  } catch {
    // ohne Speicher gibt es nichts zu löschen
  }
}

/** Ist die App zusätzlich in einem zweiten Tab offen, sollen beide denselben Stand zeigen. @param {() => void} callback */
export const onExternalChange = (callback) =>
  addEventListener('storage', (event) => event.key === STATE_KEY && callback());

/** Bittet den Browser, die Daten bei knappem Speicher nicht zu löschen. */
export const requestPersistence = () => navigator.storage?.persist?.().catch(() => false);

/** @param {string} key */
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** @param {string} key @param {string} value */
function write(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
