/** Ablauf des Abgleichs: senden, laden, zusammenführen, Ergebnis zeigen. */

import { PeopleMismatchError, countChangedEntries, listPeople, merge } from './core/model.js';
import { ExchangeError, readFile, shareState } from './exchange.js';
import { plural } from './context.js';
import { ask, h, toast } from './ui/dom.js';

/** @typedef {import('./context.js').Context} Context */
/** @typedef {import('./context.js').SetupContext} SetupContext */
/** @typedef {import('./core/model.js').State} State */

/** Die andere Person, falls ihr zu zweit seid. @param {Context} ctx */
export const partnerOf = (ctx) => listPeople(ctx.state).find((p) => p.id !== ctx.device.ownerId);

/** @param {Context} ctx */
export async function sendState(ctx) {
  const sender = ctx.state.people[ctx.device.ownerId ?? '']?.name ?? 'stand';
  const result = await shareState(ctx.state, sender);
  if (result === 'cancelled') return;
  ctx.setDevice({ sentAt: Date.now() });
  toast(result === 'shared' ? 'Stand geteilt' : 'Datei gespeichert. Du findest sie unter Downloads.');
}

/** @param {Context | SetupContext} ctx */
export function pickFile(ctx) {
  const input = h('input', {
    type: 'file',
    accept: '.txt,.json,text/plain,application/json',
    onchange: () => {
      const file = input.files?.[0];
      if (file) void receive(ctx, () => readFile(file));
    },
  });
  input.click();
}

/**
 * @param {Context | SetupContext} ctx
 * @param {() => Promise<State | null>} load
 */
export async function receive(ctx, load) {
  try {
    const incoming = await load();
    if (!incoming) throw new ExchangeError('Die geteilte Datei ist nicht angekommen. Teile sie noch einmal.');
    if (!ctx.state) /** @type {SetupContext} */ (ctx).begin(incoming, null);
    else await mergeIncoming(/** @type {Context} */ (ctx), incoming);
  } catch (error) {
    if (!(error instanceof ExchangeError || error instanceof PeopleMismatchError)) throw error;
    await ask({
      title: 'Datei nicht übernommen',
      body: h('p', {}, error.message),
      actions: [{ value: 'ok', label: 'Schließen', kind: 'primary' }],
    });
  }
}

/** @param {Context} ctx @param {State} incoming */
async function mergeIncoming(ctx, incoming) {
  const before = ctx.state;
  const merged = merge(before, incoming);
  const received = countChangedEntries(before, merged);
  const missing = countChangedEntries(incoming, merged);

  // Nach dem Angleichen verschieden geschriebener Namen kann sich die eigene ID geändert haben.
  const owner = before.people[ctx.device.ownerId ?? ''];
  const ownerId = owner && !merged.people[owner.id]
    ? Object.keys(merged.people).find((id) => !before.people[id]) ?? null
    : ctx.device.ownerId;

  ctx.update(() => merged);
  ctx.setDevice({ receivedAt: Date.now(), ownerId });

  const answer = await ask({
    title: received ? `${plural(received, 'Eintrag', 'Einträge')} übernommen` : 'Alles schon da',
    body: h('p', {}, missing
      ? `Auf dem anderen Handy ${missing === 1 ? 'fehlt' : 'fehlen'} noch ${plural(missing, 'Eintrag', 'Einträge')} von hier.`
      : 'Beide Handys sind jetzt auf demselben Stand.'),
    actions: missing
      ? [{ value: 'send', label: 'Stand zurückschicken', kind: 'primary' }, { value: 'later', label: 'Später' }]
      : [{ value: 'ok', label: 'Fertig', kind: 'primary' }],
  });
  if (answer === 'send') await sendState(ctx);
}
