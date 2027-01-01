/** Trainingsplan und Tipps, abgeleitet vom aktuellen Bestwert. */

import { SATURDAY } from './model.js';

/** @typedef {import('./model.js').Exercise} Exercise */
/** @typedef {{ weekday: number, title: string, detail: string }} PlanDay */

/** @param {number} best @param {number} share */
const reps = (best, share) => Math.max(1, Math.round(best * share));

/**
 * Wochenplan. Der Maximalversuch liegt am Tag nach dem Ruhetag, weil man dann am erholtesten ist.
 * @param {number} best @param {number | null} restWeekday @returns {PlanDay[]}
 */
export function weekPlan(best, restWeekday) {
  const rest = restWeekday ?? SATURDAY;
  const easy = { title: 'Leicht', detail: `2 Sätze mit ${reps(best, 0.4)}` };
  const days = [
    { title: 'Maximalversuch', detail: `1 Satz, so viele wie sauber gehen. Später 2 Sätze mit ${reps(best, 0.4)}` },
    easy,
    { title: 'Volumen', detail: `4 Sätze mit ${reps(best, 0.6)}, über den Tag verteilt` },
    { title: 'Langsam', detail: `3 Sätze mit ${reps(best, 0.4)}, je 3 Sekunden absenken` },
    { title: 'Volumen', detail: `5 Sätze mit ${reps(best, 0.55)}, über den Tag verteilt` },
    easy,
    restWeekday === null ? easy : { title: 'Ruhetag', detail: 'Muskeln erholen sich und wachsen' },
  ];
  return days.map((day, i) => ({ ...day, weekday: (rest + 1 + i) % 7 }));
}

/** Nächste runde Marke über dem Bestwert. @param {number} best */
export const nextGoal = (best) => (Math.floor(best / 5) + 1) * 5;

/** @typedef {{ title: string, text: string }} Tip */

/** @type {Record<Exercise, { below: number, title: string, text: string }[]>} */
const LEVEL_TIPS = {
  pushups: [
    { below: 8, title: 'Mach sie dir leichter', text: 'Stütz die Hände auf eine Treppenstufe, das Sofa oder einen Tisch. Je höher die Hände, desto leichter. Geh tiefer, sobald 12 saubere am Stück klappen. Dazu hilft: oben starten und 5 Sekunden lang absenken.' },
    { below: 20, title: 'Lieber oft als hart', text: 'Mehrere Sätze über den Tag verteilt bringen dich jetzt schneller voran als ein Satz bis zum Umfallen. Lass in jedem Satz 2 bis 3 Wiederholungen übrig, außer beim Maximalversuch.' },
    { below: 40, title: 'Bring Abwechslung rein', text: 'Enge Handstellung trainiert den Trizeps, erhöhte Füße die obere Brust und Schultern. Eine Variante pro Woche statt eines normalen Satzes reicht.' },
    { below: Infinity, title: 'Trainiere die Ausdauer', text: 'Ab hier bremst meist das Brennen, nicht die Kraft. Mach Sätze mit 60 Prozent deines Bestwerts und verkürze die Pause dazwischen Woche für Woche, von 90 auf 45 Sekunden.' },
  ],
  pullups: [
    { below: 3, title: 'Starte mit dem Absenken', text: 'Steig mit einem Hocker in die obere Position und lass dich 5 Sekunden lang ab. 3 bis 5 Wiederholungen, dreimal pro Woche. Ein Widerstandsband unter den Füßen hilft für die ersten ganzen Klimmzüge.' },
    { below: 8, title: 'Viele kleine Sätze', text: 'Mach lieber 5 Sätze mit 2 sauberen Klimmzügen als einen Satz bis zum Abrutschen. Immer wenn du an der Stange vorbeikommst, sind 1 bis 2 drin.' },
    { below: Infinity, title: 'Halte oben kurz an', text: 'Eine Sekunde mit dem Kinn über der Stange macht jede Wiederholung wertvoller. Wechsle zwischen Ober- und Untergriff.' },
  ],
};

/** @type {Record<Exercise, Tip[]>} */
const BASIC_TIPS = {
  pushups: [
    { title: 'Saubere Form zählt', text: 'Hände etwas breiter als die Schultern, Ellbogen schräg nach hinten statt zur Seite, Körper von Kopf bis Ferse gerade. Runter, bis die Brust fast den Boden berührt. Einigt euch darauf, was als ganze Liegestütze zählt, dann bleiben die Zahlen vergleichbar.' },
    { title: 'Nicht jeden Tag ans Limit', text: 'Ein Maximalversuch pro Woche genügt. An den anderen Tagen zählt, dass du übst. Die Prognose rechnet mit deinem besten Ergebnis der letzten 7 Tage, leichte Tage schaden ihr also nicht.' },
    { title: 'Der Bauch macht mit', text: 'Hängt die Hüfte durch, endet der Satz zu früh. Zweimal pro Woche 3 mal 30 Sekunden Unterarmstütz helfen direkt.' },
  ],
  pullups: [
    { title: 'Saubere Form zählt', text: 'Aus dem langen Hang starten, zuerst die Schulterblätter nach unten ziehen, dann die Arme beugen. Oben ist das Kinn über der Stange. Ohne Schwung.' },
    { title: 'Gib den Ellbogen Zeit', text: 'Sehnen passen sich langsamer an als Muskeln. Zwei bis vier Klimmzug-Tage pro Woche sind am Anfang genug.' },
  ],
};

/** @param {Exercise} exercise @param {number} best @returns {Tip[]} */
export function tipsFor(exercise, best) {
  const level = LEVEL_TIPS[exercise].find((tip) => best < tip.below);
  return [...(level ? [level] : []), ...BASIC_TIPS[exercise]].map(({ title, text }) => ({ title, text }));
}
