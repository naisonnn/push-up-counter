/** Einstieg: hält den Zustand, zeichnet die Ansichten und verdrahtet Browser-Ereignisse. */

import { today } from './core/dates.js';
import { initialUi } from './context.js';
import { takeFromInbox } from './exchange.js';
import { clearAll, loadDevice, loadState, onExternalChange, requestPersistence, saveDevice, saveState } from './storage.js';
import { receive } from './sync.js';
import { clearToast, h, icon, toast } from './ui/dom.js';
import { moreView } from './views/more.js';
import { overviewView } from './views/overview.js';
import { ownerView, setupView } from './views/setup.js';
import { statisticsView } from './views/statistics.js';
import { todayView } from './views/today.js';
import { trainingView } from './views/training.js';

/** @typedef {import('./context.js').Context} Context */
/** @typedef {import('./context.js').SetupContext} SetupContext */
/** @typedef {import('./context.js').ViewName} ViewName */

/** @type {Record<ViewName, { label: string, icon: string, view: (ctx: Context) => HTMLElement }>} */
const VIEWS = {
  heute: { label: 'Heute', icon: 'today', view: todayView },
  uebersicht: { label: 'Übersicht', icon: 'table', view: overviewView },
  statistik: { label: 'Statistik', icon: 'chart', view: statisticsView },
  training: { label: 'Training', icon: 'plan', view: trainingView },
  mehr: { label: 'Mehr', icon: 'more', view: moreView },
};

const main = /** @type {HTMLElement} */ (document.getElementById('app'));
const nav = /** @type {HTMLElement} */ (document.getElementById('nav'));

/** @type {SetupContext} */
const ctx = {
  state: loadState(),
  device: loadDevice(),
  ui: initialUi(),
  now: today(),
  install: null,

  begin(state, ownerId) {
    ctx.state = state;
    ctx.device = { ...ctx.device, ownerId };
    persist();
    void requestPersistence();
    render();
  },
  update(change) {
    if (!ctx.state) return;
    ctx.state = change(ctx.state);
    persist();
    render();
  },
  setUi(patch) {
    Object.assign(ctx.ui, patch);
    render();
  },
  setDevice(patch) {
    ctx.device = { ...ctx.device, ...patch };
    saveDevice(ctx.device);
    render();
  },
  go(view, patch = {}) {
    Object.assign(ctx.ui, patch);
    if (currentView() === view) render();
    else location.hash = view;
  },
  reset() {
    clearAll();
    ctx.state = null;
    ctx.device = loadDevice();
    ctx.ui = initialUi();
    history.replaceState(null, '', './');
    render();
  },
};

function persist() {
  const saved = ctx.state && saveState(ctx.state) && saveDevice(ctx.device);
  if (!saved) toast('Speichern hat nicht geklappt. Gib dem Browser mehr Speicherplatz oder sichere die Datei unter „Mehr“.');
}

/** @returns {ViewName} */
function currentView() {
  const name = location.hash.slice(1);
  return name in VIEWS ? /** @type {ViewName} */ (name) : 'heute';
}

function render() {
  const focusedId = document.activeElement?.id;
  const { scrollY } = window;
  const ready = ctx.state !== null && ctx.device.ownerId !== null && ctx.device.ownerId in ctx.state.people;
  const active = currentView();

  if (!ctx.state) main.replaceChildren(setupView(ctx));
  else if (!ready) main.replaceChildren(ownerView(/** @type {Context} */ (ctx)));
  else main.replaceChildren(VIEWS[active].view(/** @type {Context} */ (ctx)));

  nav.hidden = !ready;
  nav.replaceChildren(
    ...Object.entries(VIEWS).map(([name, view]) =>
      h('a', { href: `#${name}`, id: `nav-${name}`, 'aria-current': name === active ? 'page' : null }, icon(view.icon), h('span', {}, view.label))));

  const field = main.querySelector('.field');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(field ?? document.body).backgroundColor);
  if (focusedId && focusedId !== 'reps') document.getElementById(focusedId)?.focus({ preventScroll: true });
  window.scrollTo(0, scrollY);
}

// --- Browser-Ereignisse ---------------------------------------------------------------------

addEventListener('hashchange', () => {
  clearToast();
  render();
  window.scrollTo(0, 0);
});

// Die App bleibt auf dem Handy oft über Mitternacht offen.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || ctx.now === today()) return;
  ctx.now = today();
  Object.assign(ctx.ui, { date: null, week: null, month: null, draft: null });
  render();
});

onExternalChange(() => {
  ctx.state = loadState();
  ctx.device = loadDevice();
  render();
});

addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  ctx.install = () => {
    ctx.install = null;
    /** @type {any} */ (event).prompt();
    render();
  };
  render();
});
addEventListener('appinstalled', () => {
  ctx.install = null;
  render();
});

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) location.reload();
  });
  const offerUpdate = (/** @type {ServiceWorker} */ worker) =>
    toast('Neue Version verfügbar', { label: 'Neu laden', run: () => { reloading = true; worker.postMessage('aktivieren'); } });
  if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
    });
  });
}

render();
registerServiceWorker().catch((error) => console.warn('Ohne Service Worker, also nicht offline nutzbar:', error));

if (new URLSearchParams(location.search).has('empfangen')) {
  history.replaceState(null, '', `./${location.hash}`);
  void receive(ctx, takeFromInbox);
}
