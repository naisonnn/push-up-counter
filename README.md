# Liegestütz-Challenge

Täglicher Check-in für zwei Personen: Liegestütze (und auf Wunsch Klimmzüge) eintragen, Verlauf und Prognose ansehen, Handys per Datei abgleichen. Läuft offline als installierte App, ohne Server für eure Daten, ohne Konto, ohne Build-Schritt.

## Auf die Handys bringen

Android installiert eine Web-App nur von einer `https`-Adresse. Dafür genügt ein statischer Ablageort wie GitHub Pages. Dort liegt nur der Code, eure Namen und Zahlen bleiben auf den Handys.

1. Auf GitHub ein öffentliches Repository anlegen, zum Beispiel `liegestuetze`.
2. Den **Inhalt** dieses Ordners hochladen, sodass `index.html` ganz oben liegt. Per Git oder über „Add file → Upload files“.
3. Unter **Settings → Pages** als Branch `main` und `/ (root)` wählen und speichern.
4. Nach kurzer Zeit läuft die App unter `https://DEIN-NAME.github.io/liegestuetze/`.
5. Die Adresse auf beiden Handys in Chrome öffnen und im Menü ⋮ auf „App installieren“ oder „Zum Startbildschirm hinzufügen“ tippen.

## Erster Start

- **Handy 1:** Jahr, Namen und Ruhetag eingeben.
- **Handy 2:** Auf Handy 1 „Stand senden“ tippen, die Datei auf Handy 2 über „Datei laden“ öffnen und auswählen, wem das Handy gehört.

## Abgleich

„Stand senden“ öffnet das Teilen-Menü, zum Beispiel für Quick Share oder WhatsApp. Auf dem anderen Handy gibt es zwei Wege:

- die empfangene Datei über „Teilen“ an die App geben (sie steht nach der Installation im Teilen-Menü), oder
- in der App „Datei laden“ tippen.

Die App führt beide Stände zusammen, statt einen zu überschreiben. Fehlen dem anderen Handy danach noch Einträge, bietet sie an, den Stand zurückzuschicken.

Automatisch im Hintergrund geht das nicht: Zwei Web-Apps können sich ohne Server nicht finden. Aus demselben Grund gibt es keine eingebaute Erinnerung. Ein täglicher Wecker in der Uhr-App erfüllt den Zweck.

## Entwickeln

```sh
npm start          # http://localhost:8080
npm test           # Node 22 oder neuer, keine Abhängigkeiten
npm run typecheck  # braucht TypeScript: npm i -g typescript
```

**Nach jeder Änderung `VERSION` in `sw.js` erhöhen.** Sonst zeigen die Handys weiter die alte Fassung. Neue Dateien gehören in die Liste `FILES`, ein Test prüft das.

### Aufbau

| Datei | Aufgabe |
|---|---|
| `js/core/model.js` | Datenmodell, Änderungen, Zusammenführen, Prüfen fremder Daten |
| `js/core/stats.js` | Tagesstatus, Serie, Vergleich, Prognose |
| `js/core/training.js` | Wochenplan und Tipps nach Bestwert |
| `js/core/dates.js` | Rechnen mit Kalendertagen |
| `js/storage.js`, `js/exchange.js` | Speichern auf dem Gerät, Datei schreiben und lesen |
| `js/sync.js` | Ablauf des Abgleichs mit Dialogen |
| `js/views/`, `js/ui/` | Ansichten und ihre Bausteine |
| `js/app.js` | Zustand, Zeichnen, Browser-Ereignisse |
| `sw.js` | Offline-Betrieb und Empfang aus dem Teilen-Menü |

`js/core/` kennt weder DOM noch Speicher. Alles darin sind reine Funktionen und deshalb ohne Browser testbar.

### Drei Entscheidungen, die den Rest prägen

1. **Jeder Satz ist ein eigener Datensatz** mit ID und Änderungszeit, gelöschte bleiben als Grabstein erhalten. Beim Zusammenführen gewinnt pro Datensatz die neuere Fassung. Das Ergebnis hängt damit nicht davon ab, wer wem zuerst oder wie oft etwas schickt (ein „LWW-Element-Set“, der einfachste CRDT).
2. **Statistiken werden nie gespeichert**, nur berechnet. Eine Korrektur von vorletzter Woche stimmt sofort überall.
3. **Die Prognose dämpft den Zuwachs.** Eine verlängerte Gerade würde nach zwei guten Wochen im Januar absurde Werte für Dezember liefern. Die Formel steht bei `forecast` in `stats.js`, die Testdatei prüft sie an einem simulierten Trainingsjahr.

Schrift: Fira Sans, SIL Open Font License (`fonts/OFL.txt`).
