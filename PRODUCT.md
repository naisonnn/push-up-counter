# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Ein Paar, das ein Jahr lang gemeinsam Liegestütze trainiert, jeder mit eigenem Android-Handy (Samsung, Chrome). Es gibt keine weitere Zielgruppe.

Eingetragen wird in zwei Situationen, die gleich wichtig sind:

- **Direkt nach dem Satz:** außer Atem, das Handy am Boden oder in einer Hand. Es muss in Sekunden gehen.
- **Abends gesammelt:** in Ruhe, oft mehrere Sätze hintereinander, auch für vergangene Tage.

## Product Purpose

Täglicher Check-in für die gemeinsame Challenge: Sätze eintragen, den Verlauf beider sehen, eine Prognose und einen passenden Trainingsvorschlag bekommen.

Die App hat sich gelohnt, wenn am Jahresende beides stimmt: Beide haben regelmäßig trainiert, und beide schaffen am Stück deutlich mehr als im Januar.

## Positioning

Zwei Handys führen ihre Stände ohne Server und ohne Konto zusammen. Keine Seite überschreibt die andere, und die Einträge liegen nur auf den beiden Geräten.

## Operating Context

- Als PWA vom Startbildschirm geöffnet, auch ohne Netz.
- Abgleich von Hand: „Stand senden“ öffnet das Teilen-Menü (Quick Share, WhatsApp), das andere Handy empfängt über „Teilen → Liegestütze“ oder „Datei laden“.
- Keine Erinnerung durch die App. Dafür ist ein Wecker in der Uhr-App gedacht.
- Code auf GitHub, Auslieferung über GitHub Pages. Jeder Push auf `main` geht live.

## Capabilities and Constraints

**Funktionen**

- Mehrere Sätze pro Tag. Nachtragen, Ändern und Löschen gehen immer.
- Tage lassen sich als Pause oder als nicht geschafft markieren.
- Ein fester Ruhetag ist optional (Standard Samstag), Eintragen geht trotzdem.
- Klimmzüge sind zuschaltbar.
- Monats- und Jahresübersicht, Verlauf, Serie, Prognose zum 31. Dezember, Wochenplan und Tipps nach Bestwert.
- Höchstens zwei Personen. Die App funktioniert auch mit einer.

**Feste Grenzen**

- Kein Server, kein Konto, kein Framework, kein Build-Schritt, keine Laufzeit-Abhängigkeiten.
- Keine Schriften, Skripte oder Bilder von fremden Servern. Alles muss offline verfügbar sein.
- Abgleich nur über eine Textdatei mit der Endung `.txt`, weil Chrome keine `.json` teilt.
- Vorhandene Einträge müssen nach jeder Änderung noch laden.
- Exportierte Stände enthalten Namen und Zahlen und dürfen nie ins öffentliche Repo.

**Begriffe**

- **Am Stück:** Wiederholungen in einem Satz ohne Unterbrechung. Das Maximum am Stück ist der Kernwert.
- **Insgesamt:** Summe aller Sätze eines Zeitraums.
- **Satz:** ein einzelner Eintrag.
- **Stand:** alle Daten eines Handys, wie sie beim Abgleich verschickt werden.
- **Serie:** Trainingstage in Folge. Pausen unterbrechen sie nicht.

## Brand Commitments

- Name: „Liegestütz-Challenge“, auf dem Startbildschirm „Liegestütze“.
- Sprache: Deutsch, knapp, per Du, bei beiden gemeinsam „ihr“.
- Rot und Blau kennzeichnen die beiden Personen. Sie sind Information, keine Dekoration.

## Evidence on Hand

- Die Tests in `tests/` prüfen Datenmodell, Zusammenführen, Statistik, Prognose und Dateiformat, die Prognose an einem simulierten Trainingsjahr.
- Installation, Teilen-Menü und Empfang aus dem Teilen-Menü sind noch nicht auf einem echten Samsung geprüft (Stand 1. Januar 2027).
- Es gibt keine echten Trainingsdaten im Repo. Beispielwerte sind immer als Beispiel zu behandeln.

## Product Principles

1. **Gemeinsam dranbleiben, kein Wettkampf.** Jeder misst sich an sich selbst, der Stand des anderen motiviert. Die App kürt keinen Sieger.
2. **Regelmäßigkeit und Maximum zählen gleich viel.** Ein leichter Tag ist ein guter Tag und darf nicht wie ein Rückschritt aussehen.
3. **Schnell eintragen, jederzeit korrigieren.** Der Check-in direkt nach dem Satz und das Nachtragen am Abend sind gleichrangig.
4. **Die App schlägt vor, sie schreibt nichts vor.** Plan, Ruhetag und Prognose sind Hilfen. Unsichere Werte werden als Schätzung benannt.
5. **Keine Einträge verlieren.** Zusammenführen statt überschreiben, Löschen lässt sich rückgängig machen, Risiken werden vorher genannt.
