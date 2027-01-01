/** Kleine Helfer statt eines Frameworks: Elemente bauen, Dialog, Hinweis. */

/** @typedef {Node | string | number | null | undefined | false} Child */

/**
 * Baut ein HTML-Element. Kinder landen immer als Text oder Knoten im DOM, nie als HTML.
 * Namen aus einer fremden Datei können deshalb kein Markup einschleusen.
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag @param {Record<string, any>} [props] @param {...(Child | Child[])} children
 * @returns {HTMLElementTagNameMap[K]}
 */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  applyProps(element, props);
  element.append(...toNodes(children));
  return element;
}

/** @param {string} tag @param {Record<string, any>} [props] @param {...(Child | Child[])} children */
export function s(tag, props = {}, ...children) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  applyProps(element, props);
  element.append(...toNodes(children));
  return element;
}

/** @param {(Child | Child[])[]} children */
const toNodes = (children) =>
  /** @type {(Node | string)[]} */ (
    children.flat().filter((c) => c !== null && c !== undefined && c !== false).map((c) => (typeof c === 'number' ? String(c) : c))
  );

/** @param {Element} element @param {Record<string, any>} props */
function applyProps(element, props) {
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'value') /** @type {HTMLInputElement} */ (element).value = value;
    else element.setAttribute(key, value === true ? '' : String(value));
  }
}

/** @type {Record<string, string>} */
const ICONS = {
  today: 'M4 12h4M16 12h4M8 7v10M16 7v10M8 12h8',
  table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
  chart: 'M4 19V5M4 19h16M7.5 15l4-4 3 2.5L20 7',
  plan: 'M5 6l1.5 1.5L9 5M5 12l1.5 1.5L9 11M5 18l1.5 1.5L9 17M13 6h7M13 12h7M13 18h7',
  more: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  pause: 'M9 6v12M15 6v12',
  missed: 'M7 7l10 10M17 7L7 17',
  send: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  load: 'M12 4v11M8 11l4 4 4-4M5 13v6h14v-6',
};

/** @param {keyof typeof ICONS} name @param {number} [size] */
export const icon = (name, size = 24) =>
  s('svg', { class: 'icon', viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' }, s('path', { d: ICONS[name] }));

/**
 * Umschalter mit zwei oder mehr Optionen.
 * @template const T
 * @param {{ label: string, value: T, options: { value: T, label: Child | Child[] }[], onchange: (value: T) => void, id: string, class?: string }} props
 */
export const segmented = ({ label, value, options, onchange, id, class: className = '' }) =>
  h('div', { class: `segmented ${className}`, role: 'group', 'aria-label': label },
    options.map((option, i) =>
      h('button', { type: 'button', id: `${id}-${i}`, 'aria-pressed': String(option.value === value), onclick: () => onchange(option.value) }, option.label)));

/** Farbiges Zeichen einer Person: Kreis und Quadrat, damit die Farbe nie allein trägt. @param {number} slot @param {number} [size] */
export const personMarker = (slot, size = 12) =>
  s('svg', { class: `marker slot-${slot}`, viewBox: '0 0 12 12', width: size, height: size, 'aria-hidden': 'true' },
    slot === 0 ? s('circle', { cx: 6, cy: 6, r: 5.5 }) : s('rect', { x: 1, y: 1, width: 10, height: 10, rx: 1.5 }));

/** @type {ReturnType<typeof setTimeout> | undefined} */
let toastTimer;

export function clearToast() {
  clearTimeout(toastTimer);
  document.getElementById('toast')?.replaceChildren();
}

/** Kurzer Hinweis am unteren Rand, optional mit einer Aktion wie "Rückgängig". @param {string} message @param {{ label: string, run: () => void }} [action] */
export function toast(message, action) {
  const region = /** @type {HTMLElement} */ (document.getElementById('toast'));
  clearTimeout(toastTimer);
  region.replaceChildren(
    h('div', { class: 'toast' },
      h('span', {}, message),
      action && h('button', { type: 'button', onclick: () => { clearToast(); action.run(); } }, action.label)));
  toastTimer = setTimeout(clearToast, action ? 7000 : 4000);
}

/**
 * Dialog mit Aktionen. Liefert den Wert der gewählten Aktion oder `null` beim Abbrechen.
 * @template {string} T
 * @param {{ title: string, body?: Child | Child[], actions: { value: T, label: string, kind?: 'primary' | 'danger' | 'plain' }[] }} options
 * @returns {Promise<T | null>}
 */
export function ask({ title, body, actions }) {
  return new Promise((resolve) => {
    /** @type {T | null} */
    let result = null;
    const choose = (/** @type {T} */ value) => { result = value; dialog.close(); };
    const primary = actions.find((a) => a.kind === 'primary');
    const dialog = h('dialog', { 'aria-labelledby': 'dialog-title' },
      h('form', { onsubmit: (/** @type {Event} */ event) => { event.preventDefault(); if (primary) choose(primary.value); } },
        h('h2', { id: 'dialog-title' }, title),
        body,
        h('div', { class: 'dialog-actions' },
          actions.map((a) =>
            a.kind === 'primary'
              ? h('button', { type: 'submit', class: 'button primary' }, a.label)
              : h('button', { type: 'button', class: `button ${a.kind ?? 'plain'}`, onclick: () => choose(a.value) }, a.label)))));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(result); });
    dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());
    document.body.append(dialog);
    dialog.showModal();
  });
}

/** Liest eine Wiederholungszahl aus einem Textfeld. `null`, wenn keine gültige Zahl drinsteht. @param {string} text @param {number} max */
export function parseReps(text, max) {
  const digits = text.replace(/\D/g, '');
  const value = Number(digits);
  return digits && value >= 1 ? Math.min(value, max) : null;
}
