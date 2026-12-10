# Plan: Kabelsalat (nach Bomb Busters)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Name

„Bomb Busters“ (Hisashi Hayashi, Cocktail Games / Pegasus, Spiel des Jahres 2025) ist ein Produktname. Vorschlag:
**„Kabelsalat“** mit Symbol ✂️. Alternativen: „Rotes Kabel“, „Entschärft!“.

Technische Kennung `kabelsalat`, CSS-Präfix `kb-` (noch frei).

## Spielidee

Ein kooperatives Deduktionsspiel. Jeder hat eine Reihe verdeckter, aufsteigend sortierter Kabel mit Zahlen. Gemeinsam
müssen alle Kabel durchtrennt werden. Dazu zeigt man auf ein Kabel eines Mitspielers und sagt, welche Zahl es hat,
und zwar nur eine Zahl, die man selbst hat. Liegt man daneben, tickt der Zünder weiter. Erwischt man ein rotes Kabel,
explodiert die Bombe. Reden über die eigenen Zahlen ist verboten, man muss aus den Hinweisen und der Sortierung
schließen.

Genau dafür ist die Plattform gebaut: jeder sieht nur seine eigenen Kabel, der TV zeigt den Tisch von hinten.

## Regeln (nach der offiziellen Spielregel)

- **Kabel:** 48 blaue (1–12, je 4×), dazu je Mission einige gelbe (Wert „gelb“, liegen zwischen den Zahlen, etwa
  bei 3,1) und rote (Wert „rot“, etwa bei 7,5).
- **Aufbau:** Alle Kabel verdeckt mischen und gleichmäßig verteilen; jeder sortiert aufsteigend. Reihum legt jeder
  einen Hinweis: auf ein eigenes blaues Kabel kommt offen dessen Zahl.
- **Zug, eine Aktion:**
  - **Paarschnitt:** Man zeigt auf ein Kabel eines Mitspielers und nennt eine Zahl, die man selbst besitzt. Richtig:
    beide Kabel werden offen hingelegt. Falsch: der Zünder rückt eins vor und das Kabel bekommt einen Hinweis mit der
    echten Zahl. War es rot: Explosion.
  - **Soloschnitt:** Hat man alle noch verbleibenden Exemplare einer Zahl selbst, schneidet man sie (2 oder 4).
  - **Rote aufdecken:** Hat man nur noch rote Kabel, deckt man sie auf.
  - Gelbe werden wie blaue geschnitten, man nennt „gelb“.
- **Ausrüstung:** Sobald zwei Kabel einer bestimmten Zahl geschnitten sind, wird eine Ausrüstungskarte frei, die
  einmal benutzt werden darf (z. B. zwei Kabel gleichzeitig prüfen, ein Kabel durchleuchten). Dazu hat jede Figur
  eine eigene einmalige Fähigkeit.
- **Sieg:** alle Kabel geschnitten. **Niederlage:** rotes Kabel geschnitten oder Zünder am Totenkopf.
- **Spielerzahl:** 2–5. Zu zweit hat jeder zwei Reihen, zu dritt der Kapitän zwei. Der Zünder startet je nach Zahl
  an einer anderen Stelle (mehr Spieler, mehr Fehler erlaubt).

## Missionen statt Kampagne

Das Original hat 66 Missionen mit Überraschungsboxen. Die übernehmen wir nicht, sondern bauen eigene
**Schwierigkeitsstufen**, die der Host wählt:

| Stufe | Kabel | Rot | Gelb | Ausrüstung |
| --- | --- | --- | --- | --- |
| Übung | 1–6 (24 Kabel) | 0 | 0 | aus |
| Leicht | 1–12 | 1 | 0 | an |
| Mittel | 1–12 | 1 | 2 | an |
| Schwer | 1–12 | 2 | 2 | an |
| Experte | 1–12 | 1 von 3 möglichen (man weiß nur die Positionen „vielleicht rot“) | 2 | an |

Eine Erfolgsserie (wie viele Stufen in Folge geschafft) erscheint als kleiner Zähler.

## Ablauf auf den Bildschirmen

**Fernseher:** Alle Spieler als Kabelreihen von hinten (verdeckt), Hinweise und geschnittene Kabel offen davor. In der
Mitte der Zünder als Lunte, die bei jedem Fehler kürzer wird, und eine Übersicht „Zahl 1–12: so viele geschnitten“.
Beim Schnitt eine kurze Schere-Animation; bei Rot geht die Bombe hoch (Wackeln, Blitz, Ton).

**Handy:**

- Die eigene Reihe offen, groß und sortiert, darunter die Reihen der anderen verdeckt mit ihren Hinweisen.
- Am Zug: erst eine eigene Zahl antippen, dann ein Kabel eines Mitspielers, dann **Schneiden**. Knöpfe für
  Soloschnitt erscheinen nur, wenn er möglich ist. Ausrüstung als Karten am Rand, nutzbar auch außerhalb des Zuges,
  wo die Regel es erlaubt.
- Notizfunktion: Man kann auf fremde Kabel eigene Vermutungen tippen (nur für einen selbst sichtbar). Das ersetzt
  das „im Kopf behalten“ und macht es am Handy angenehmer.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Stufe | Leicht | siehe Tabelle |
| Figurenfähigkeiten | an | an/aus |
| Zeit pro Zug | aus | aus, 60 s, 120 s |

## Technik

- `server/games/kabelsalat/index.js`, Regelkern `rules.js`, Ausrüstung in `equipment.js`. Ausrüstung und Fähigkeiten
  bekommen eigene Namen und eigene Abstimmung, nicht 1:1 aus dem Original.
- **meta():** `teams: false`, `sharedDevice: false`, `minPlayers: 2`, `maxPlayers: 5`. Zu zweit und dritt mit
  doppelten Reihen wie in der Regel.
- **Spielzüge:** `{ type: 'cut', mine, target: { playerId, index }, value }`, `{ type: 'solo', value }`,
  `{ type: 'revealRed' }`, `{ type: 'equip', card, args }`, `{ type: 'note', ... }` (nur lokal gespeichert, nicht
  über den Server).
- **view():** Jeder bekommt nur seine eigenen Werte; fremde Kabel nur als Position, Hinweis und geschnitten ja/nein.
- **Spieler verlässt:** Ein kooperatives Spiel hängt an jedem. Der Host kann die Reihe einem anderen Spieler geben
  (dieser spielt dann zwei Reihen) oder die Mission abbrechen.
- **Oberfläche:** `public/js/kabelsalat.js`, `public/css/kabelsalat.css`, Kabel als CSS-Kacheln in Blau/Gelb/Rot.

## Schritte

1. Regelkern mit Tests (Paarschnitt, Fehler, Soloschnitt nur bei allen Restexemplaren, Rot, Gelb).
2. Stufen, Ausrüstung, Fähigkeiten.
3. Handy und TV, Explosion und Sieg.
4. Playwright-Test mit 2, 3 und 5 Spielern.

## Offene Fragen an Lukas

- Name „Kabelsalat“?
- Reichen Schwierigkeitsstufen, oder soll es eine kleine eigene Missionsreihe mit Sonderregeln geben?
