---
name: Liegestütz-Challenge
description: Täglicher Check-in zu zweit, gezählt mit Strichliste auf Hallenfarben
colors:
  rot: "#cf3a1c"
  blau: "#1c5ccf"
  rot-flaeche-dunkel: "#b93116"
  blau-flaeche-dunkel: "#1a51b6"
  rot-zeichen-dunkel: "#f0694a"
  blau-zeichen-dunkel: "#5b93f5"
  grund: "#ffffff"
  grund-dunkel: "#17181b"
  abgesetzt: "#f1f1f2"
  abgesetzt-dunkel: "#24262a"
  tinte: "#17181b"
  tinte-dunkel: "#f3f3f4"
  gedaempft: "#5c5f66"
  gedaempft-dunkel: "#a7aab1"
  linie: "#d9dadd"
  linie-dunkel: "#3a3c42"
  gefahr: "#a81c12"
  gefahr-dunkel: "#ff8d7d"
  auf-farbe: "#ffffff"
typography:
  count:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "124px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-.02em"
  headline:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.1
  title:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  hint:
    fontFamily: "'Fira Sans', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  inner: "8px"
  base: "10px"
  dialog: "16px"
  field: "18px"
  full: "50%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.tinte}"
    textColor: "{colors.grund}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    padding: "8px 16px"
    height: "48px"
  button-plain:
    textColor: "{colors.tinte}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    padding: "8px 16px"
    height: "48px"
  button-danger:
    textColor: "{colors.gefahr}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    padding: "8px 16px"
    height: "48px"
  button-check-in:
    backgroundColor: "{colors.auf-farbe}"
    textColor: "{colors.rot}"
    rounded: "{rounded.base}"
    padding: "8px 16px"
    height: "56px"
  check-in-field:
    backgroundColor: "{colors.rot}"
    textColor: "{colors.auf-farbe}"
    padding: "12px 16px 24px"
  check-in-field-partner:
    backgroundColor: "{colors.blau}"
    textColor: "{colors.auf-farbe}"
    padding: "12px 16px 24px"
  segmented:
    backgroundColor: "{colors.abgesetzt}"
    textColor: "{colors.gedaempft}"
    rounded: "{rounded.base}"
    padding: "3px"
  segmented-selected:
    backgroundColor: "{colors.grund}"
    textColor: "{colors.tinte}"
    rounded: "{rounded.inner}"
    height: "44px"
  input:
    backgroundColor: "{colors.grund}"
    textColor: "{colors.tinte}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "8px 12px"
    height: "48px"
  chip:
    textColor: "{colors.tinte}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    height: "44px"
    width: "56px"
  toast:
    backgroundColor: "{colors.tinte}"
    textColor: "{colors.grund}"
    rounded: "{rounded.base}"
    padding: "6px 8px 6px 16px"
    height: "56px"
---

# Design System: Liegestütz-Challenge

## Overview

**Creative North Star: "Strichliste in der Halle"**

Zwei Farben wie die Linien auf einem Hallenboden, darauf weiße Striche, von Hand gezählt. Der Check-in ist eine einzige kräftige Fläche in der Farbe der Person, mit einer riesigen Zahl und der Strichliste dazu. Man erkennt außer Atem und aus Armlänge, für wen und wie viel gerade eingetragen wird.

Alles andere tritt zurück. Übersicht, Statistik, Training und Einstellungen stehen schwarz auf weiß, gegliedert durch Linien, Abstand und Schriftstärke. Dort zeigt Farbe nur noch, welche Werte zu wem gehören.

Die App ist keine Neon-Fitness-App, kein Karten-Dashboard und kein Siegertreppchen.

**Key Characteristics:**

- Eine Farbfläche pro Bildschirm, nur beim Eintragen und bei der Einrichtung.
- Zahlen sind das größte Element, Text bleibt klein und knapp.
- Flach: keine Schatten für Tiefe, keine Verläufe als Schmuck.
- Die Strichliste ist das einzige illustrative Element, und sie zählt wirklich mit.
- Einspaltig für ein Handy, bedienbar mit dem Daumen, hell und dunkel gleichwertig.

## Colors

Zwei kräftige Personenfarben auf neutralem Grund. Im Dunkelmodus hat jede Farbe zwei Werte, weil weiße Schrift einen dunkleren und der dunkle Grund einen helleren Ton braucht.

### Primary

- **Rot** (#cf3a1c): die erste Person. Trägt als Fläche weiße Schrift (`--field-0`) und kennzeichnet auf hellem Grund Linien, Punkte und Namen (`--mark-0`). Im Dunkelmodus Fläche #b93116, Zeichen #f0694a. Die Einrichtung und die App-Symbole nutzen ebenfalls Rot, weil dort noch keine Person gewählt ist.

### Secondary

- **Blau** (#1c5ccf): die zweite Person, in denselben Rollen (`--field-1`, `--mark-1`). Im Dunkelmodus Fläche #1a51b6, Zeichen #5b93f5. Gleichrangig mit Rot, keine Akzentfarbe.

### Neutral

- **Grund** (#ffffff, dunkel #17181b): Hintergrund aller Ansichten, Eingabefelder und Dialoge.
- **Abgesetzt** (#f1f1f2, dunkel #24262a): Mulde der Umschalter, Zeile des heutigen Tages, leere Zustände.
- **Tinte** (#17181b, dunkel #f3f3f4): Text, Hauptknopf, aktive Navigation, Hinweisleiste, starke Tabellenlinien.
- **Gedämpft** (#5c5f66, dunkel #a7aab1): Erklärungen, Achsen, Wochentage, nicht gewählte Optionen.
- **Linie** (#d9dadd, dunkel #3a3c42): Trennlinien und Ränder von Knöpfen und Feldern.
- **Gefahr** (#a81c12, dunkel #ff8d7d): nur Löschen. Immer als Text und Rand, nie als Fläche, damit es nicht mit dem Rot der Person verwechselt wird.

### Named Rules

**The Farbe-heißt-Person Rule.** Rot und Blau stehen ausschließlich für die beiden Personen. Erfolg, Warnung, Links und Hauptknöpfe kommen ohne sie aus.

**The Nie-nur-Farbe Rule.** In Tabellen und Diagrammen gehört zu Rot ein Kreis und zu Blau ein Quadrat. Die Personen bleiben auch ohne Farbsehen unterscheidbar.

**The Zwei-Töne Rule.** `--field` trägt weiße Schrift, `--mark` steht auf dem Grund. Die beiden werden nie vertauscht, sonst bricht im Dunkelmodus der Kontrast.

## Typography

**Display Font:** Fira Sans (mit system-ui, sans-serif)
**Body Font:** Fira Sans (mit system-ui, sans-serif)

Eine Familie in drei mitgelieferten Schnitten: 400, 600 und 800. Der Kontrast entsteht aus Größe und Stärke, nicht aus einer zweiten Schrift. ExtraBold gehört Zahlen und Seitentiteln.

### Hierarchy

- **Count** (800, 124px, 1, -.02em): die eingestellte Zahl beim Check-in. Auf niedrigen Bildschirmen (bis 700px Höhe) 96px.
- **Headline** (800, 32px, 1.1): Seitentitel, Kennzahlen des Tages, Prognosewert.
- **Title** (600, 20px, 1.25): Abschnitte, Datum, Monat, Dialogtitel.
- **Body** (400, 16px, 1.5): Fließtext, Tabellen, Eingaben.
- **Label** (600, 16px, 1.5): Knöpfe, Feldbeschriftungen, Zwischentitel. Der Eintragen-Knopf nutzt 18px.
- **Hint** (400, 14px, 1.4): Erklärungen in Gedämpft. Die Navigation und die Achsen nutzen 13px, kleiner wird nichts.

### Named Rules

**The Zahl-zuerst Rule.** Die Zahl ist immer größer oder kräftiger als ihre Beschriftung, und die Beschriftung steht darunter oder dahinter.

**The Ruhige-Spalten Rule.** Zahlen in Tabellen und Achsen laufen mit gleich breiten Ziffern (`tabular-nums`).

## Layout

Eine Spalte, höchstens 560px breit und zentriert, mit 16px Rand. Abschnitte trennen 32px, Elemente darin 12px, Formularfelder 16px. Die Farbfläche des Check-ins reicht bis an den Bildschirmrand, der übrige Inhalt nicht.

Die Navigation mit fünf Zielen liegt fest am unteren Rand (64px plus Sicherheitsabstand des Geräts). Tabellen haben eine Spalte je Person neben einer Beschriftungsspalte von 34 %, auch wenn nur eine Person mitmacht.

Es gibt nur zwei Anpassungen: Ab 561px Breite bekommt die Farbfläche unten runde Ecken, bis 700px Höhe schrumpfen Zahl und Strichliste. So passt der Check-in samt Knopf auf einen Bildschirm.

### Named Rules

**The Daumen Rule.** Bedienelemente sind mindestens 44px hoch, Knöpfe und Felder 48px, der Eintragen-Knopf sowie Plus und Minus 56px.

## Elevation & Depth

Flach. Kein Element wirft einen Schatten, auch Dialog und Hinweisleiste nicht. Ebenen entstehen durch Flächenwechsel: Die Umschalter liegen in einer Mulde (Abgesetzt), die Hinweisleiste kehrt Tinte und Grund um, der Dialog steht vor einem abgedunkelten Hintergrund (`rgb(0 0 0 / .55)`).

`box-shadow` dient nur als Linie: als 3px breiter Ring um den Reglerknopf und als 3px breiter Strich über dem aktiven Navigationsziel.

### Named Rules

**The Hallenboden Rule.** Alles liegt auf derselben Ebene. Was hervortreten soll, bekommt Farbe, Größe oder eine Linie, keinen Schatten.

## Shapes

Leicht gerundete Rechtecke (10px) für alles Bedienbare und für leere Zustände. Was innerhalb einer Mulde liegt, ist enger gerundet (8px), der Dialog weiter (16px). Voll rund sind nur Plus, Minus, Reglerknopf, Schalter und der Kreis der ersten Person.

Ränder sind 1.5px stark, Trennlinien 1px. Eine 2px starke Linie in Tinte schließt Tabellenkopf und Zusammenfassung ab.

Symbole sind einfache Linien auf einem 24er-Raster mit 2px Strichstärke und runden Enden, in der Textfarbe. Sie passen damit zu den Strichen der Strichliste.

## Components

### Buttons

Ruhig und eindeutig: ein gefüllter Hauptknopf, alles andere nur umrandet.

- **Shape:** leicht gerundet (10px), mindestens 48px hoch, Innenabstand 8px 16px, Schrift 600.
- **Primary:** Tinte mit Schrift in Grund. Höchstens einer je Gruppe.
- **Plain:** Rand in Linie, keine Füllung. Für Nebenaktionen wie „Datei laden“.
- **Danger:** Schrift und Rand in Gefahr, keine Füllung.
- **Toggle:** wie Plain, gewählt wie Primary. Für „Pause“ und „Nicht geschafft“.
- **Active / Focus / Disabled:** Beim Drücken 1px nach unten, Fokus als 3px Umriss in Tinte mit 2px Abstand (auf der Farbfläche weiß), deaktiviert mit 55 % Deckkraft. Es gibt keinen eigenen Hover-Zustand, weil die App für Touch gebaut ist.

### Segmented Control

Umschalter für Person, Übung, Zeitraum und Kennzahl. Eine Mulde (Abgesetzt, 3px Innenabstand) mit gleich breiten Optionen von 44px Höhe. Die gewählte Option liegt auf Grund mit Schrift 600, im Dunkelmodus auf #3d4047. Auf der Farbfläche ist die Mulde `rgb(0 0 0 / .2)` und die gewählte Option weiß mit Schrift in der Farbe der Person.

### Check-in Field

Die Signatur der App. Fläche in der Farbe der gewählten Person, alles darauf weiß. Von oben nach unten: Umschalter, Wochenleiste, Datum, Zahl mit Minus und Plus, Strichliste, Regler, Eintragen-Knopf. Der Knopf ist weiß mit Schrift in der Personenfarbe, 56px hoch, und nennt die Zahl: „29 am Stück eintragen“.

- **Zahl:** direkt antippbar und überschreibbar.
- **Regler:** 8px hohe Spur, 32px großer Knopf mit weißem Ring. Der Bereich richtet sich nach dem Bestwert.
- **Wochenleiste:** sieben Tage mit Wert oder Symbol, der gewählte Tag mit 2px weißem Rand.

### Tally

Strichliste in Fünfergruppen, der fünfte Strich quer. Weiße Linien mit runden Enden und einer kleinen, immer gleichen Abweichung, damit sie wie von Hand gesetzt wirken. Sie zeigt die eingestellte Zahl und verkleinert sich bei vielen Strichen. Bei der Einrichtung zeigt sie das Jahr.

### Chips

Die Sätze eines Tages, jeder antippbar zum Ändern. Umrandet (1.5px, Linie), 10px gerundet, mindestens 56px breit und 44px hoch.

### Inputs

Beschriftung (600) über dem Feld, 6px Abstand. Feld auf Grund mit 1.5px Rand in Linie, 48px hoch. Der Schalter (52px × 30px) ist aus in Gedämpft, an in Tinte, mit 0.15s Übergang.

### Tables

Keine Kästen und keine Zebrastreifen, nur waagerechte Linien. Der beste Satz steht kräftig (18px), die Tagessumme klein und gedämpft daneben. Der heutige Tag liegt auf Abgesetzt. Die Tagesfelder führen zum Nachtragen, die Monatsnamen zu den einzelnen Tagen.

### Chart

Eine 2px starke Linie je Person mit Kreis oder Quadrat je Wert, waagerechte Hilfslinien, der letzte Wert direkt am Ende beschriftet. Die Prognose ist gepunktet. Antippen zeigt die Werte in einer umgekehrten Sprechblase neben der Ablesemarke.

### Navigation

Fünf Ziele mit Symbol und Text (13px). Aktiv ist Tinte, Schrift 600 und ein 3px starker Strich an der Oberkante, sonst Gedämpft.

### Toast and Dialog

Die Hinweisleiste steht über der Navigation und kehrt Tinte und Grund um. Nach dem Eintragen oder Löschen trägt sie „Rückgängig“. Der Dialog (höchstens 400px) stellt die Aktionen untereinander, die empfohlene gefüllt.

## Do's and Don'ts

### Do:

- **Do** die Farbe einer Person nur über `.slot-0` und `.slot-1` setzen, damit Fläche, Zeichen und Dunkelmodus zusammenpassen.
- **Do** Kreis und Quadrat überall zeigen, wo Werte beider Personen nebeneinander stehen.
- **Do** beide Personen gleich groß, gleich kräftig und in fester Reihenfolge zeigen.
- **Do** für neue Flächen und Linien die vorhandenen Variablen nutzen und hell wie dunkel prüfen.
- **Do** Schriften, Symbole und Bilder mit der App ausliefern, damit alles offline funktioniert.
- **Do** Bewegung auf kurze Rückmeldungen beschränken (0.15s) und `prefers-reduced-motion` beachten.

### Don't:

- **Don't** Rot oder Blau für Knöpfe, Links, Erfolg oder Schmuck verwenden.
- **Don't** wie eine Neon-Fitness-App aussehen: kein Schwarz mit Leuchtfarben, keine Verläufe, keine Muskelbilder.
- **Don't** Inhalte in Karten mit Schatten oder Kennzahlen in ein Kachelraster packen.
- **Don't** einen Sieger zeigen: keine Rangliste, keine Krone, kein Hervorheben des höheren Werts.
- **Don't** eine zweite Schriftfamilie oder weitere Schnitte einführen.
- **Don't** Text kleiner als 13px setzen.
