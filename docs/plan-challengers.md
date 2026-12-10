# Plan: Pokalfieber (nach Challengers!)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Name

„Challengers!“ (Johannes Krenner und Markus Slawitscheck, 1 More Time Games / Z-Man, Kennerspiel des Jahres 2023)
ist ein Produktname. Vorschlag: **„Pokalfieber“** mit Symbol 🏆. Alternativen: „Turnierfieber“, „Fahnenjagd“.

Technische Kennung `pokalfieber`, CSS-Präfix `pf-` (noch frei).

## Spielidee

Ein Turnier für viele Leute. Jeder baut sich über sieben Runden ein kleines Kartendeck aus Figuren. In jeder Runde
spielt man ein Duell gegen einen anderen Spieler. Das Duell selbst läuft ohne Entscheidungen ab: die Decks werden
gemischt und Karte für Karte aufgedeckt, die Spannung liegt im Zuschauen. Die Entscheidungen fallen vorher beim
Auswählen und Aussortieren der Karten. Nach sieben Runden spielen die zwei Besten das Finale.

Für die Plattform ideal: Auswahl geheim und gleichzeitig am Handy, Duelle als Show auf dem Fernseher, bis 8 Spieler.

## Regeln (nach der offiziellen Spielregel)

- **Startdeck:** 6 schwache Karten pro Spieler.
- **Sieben Runden**, jede mit Deckphase und Duellphase.
- **Deckphase (gleichzeitig):** Man zieht 5 Karten aus dem Stapel der aktuellen Stufe (A in den ersten Runden, dann
  B, dann C; höhere Stufen sind stärker) und nimmt je nach Runde 1 oder 2 davon ins Deck. Einmal pro Runde darf man
  die 5 Karten neu ziehen. Danach darf man beliebig Karten aus dem Deck werfen.
- **Duell:** Beide mischen ihr Deck. Der Startspieler deckt eine Karte auf, sie bekommt die Fahne. Der andere greift
  an: er deckt so lange Karten auf und addiert ihre Stärke, bis er die Stärke der Fahnenkarte erreicht oder übertrifft.
  Seine letzte Karte nimmt die Fahne, die Karten des Verteidigers gehen auf dessen **Bank**. Dann greift der andere an.
- **Bank:** 6 Plätze, gleiche Karten teilen sich einen Platz. Wer eine siebte verschiedene Karte auf die Bank legen
  muss, verliert. Wer beim Angriff keine Karten mehr hat, verliert auch.
- **Sieg im Duell:** Pokal der Runde mit verdeckten Fans (spätere Runden mehr Fans).
- **Finale:** Nach Runde 7 spielen die zwei mit den meisten Fans ein letztes Duell. Der Sieger gewinnt das Turnier.
- **Ungerade Spielerzahl:** Ein Roboter mit festem Deck füllt die Lücke.

## Eigenes Kartenset

Die Karten des Originals (Namen, Bilder, genaue Effekte) übernehmen wir nicht. Wir bauen **vier eigene Themen** mit je
etwa 15 Figuren auf drei Stufen, z. B. „Bauernhof“, „Weltraum“, „Piraten“, „Geisterbahn“, als Emoji-Karten. Pro
Partie werden zufällig drei Themen gemischt, so spielt sich jede Partie anders.

Effektarten (Mechanik, nicht geschützt): sofortiger Stärkebonus, Bonus beim Angriff, Bonus von der Bank aus,
Effekt solange die Karte die Fahne hält, Effekt beim Verlust der Fahne, Karte zurück ins Deck, Karte aussortieren,
Fan dazu. Jede Figur hat höchstens einen kurzen Effekttext.

## Paarungen

Eigene Auslosung statt der Turnierpläne: In jeder Runde werden die Spieler so gepaart, dass sich möglichst niemand
wiederholt und in Runde 5–7 Spieler mit ähnlich vielen Fans aufeinandertreffen. Bei ungerader Zahl spielt einer
gegen den Roboter (jeder höchstens einmal, solange es geht).

## Ablauf auf den Bildschirmen

**Fernseher:**

- Deckphase: Rundennummer, Stufe, Häkchen, wer fertig ist, Tabelle mit der Zahl
  der Pokale. Die Fans bleiben wie im Original geheim und werden erst vor dem Finale gezeigt.
- Duellphase: alle Duelle gleichzeitig als Kacheln (bis 4). Die Karten fliegen im Takt (ca. 1 Sekunde) auf,
  Stärkezahlen zählen hoch, die Fahne springt, die Bank füllt sich. Ein Duell kann der Host groß schalten.
  Am Ende Jubel und Pokal.
- Finale bildschirmfüllend mit langsamerem Takt.

**Handy:**

- Deckphase: die 5 gezogenen Karten groß, antippen zum Auswählen, Knopf „Neu ziehen“ (einmal). Danach das eigene Deck
  als Liste mit „Rauswerfen“. Knopf **Fertig**.
- Duellphase: das eigene Duell klein mitverfolgen (gleiche Animation wie am TV). Kein Eingreifen nötig.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Runden | 7 | 5, 7 |
| Duell-Tempo | normal | schnell, normal, langsam |
| Zeit für die Deckphase | 60 s | aus, 45 s, 60 s, 90 s (bei Ablauf: zufällige Auswahl, nichts rausgeworfen) |
| Themen | zufällig 3 | Auswahl der Themen |

## Technik

- `server/games/pokalfieber/index.js`, Karten in `cards.json` (`{ id, theme, level, name, emoji, power, effect }`),
  Duell-Engine in `duel.js` als reine Funktion: aus zwei Decks und einem Zufallsstartwert wird eine Liste von
  Ereignissen (`reveal`, `flag`, `bench`, `effect`, `win`). Die Geräte spielen die Liste nur ab, so ist alles
  synchron und testbar.
- **meta():** `teams: false`, `sharedDevice: false` (geheime Auswahl), `minPlayers: 2`, `maxPlayers: 8`. Zu zweit
  wie im Original ohne Finale.
- **Spielzüge:** `{ type: 'pick', cardIds }`, `{ type: 'reroll' }`, `{ type: 'remove', cardIds }`, `{ type: 'ready' }`.
- **view():** Fremde Decks nur als Anzahl, gezogene Karten nur an den Ziehenden.
- **Spieler verlässt:** Sein Deck spielt weiter (der Server wählt in der Deckphase zufällig), so bleiben die Paarungen
  heil.
- **Abstimmung:** Ein Skript spielt tausende Zufallsduelle und zeigt, welche Karten zu stark sind. Das ist bei einem
  eigenen Kartenset die meiste Arbeit.

## Schritte

1. Duell-Engine und ein erstes Thema mit Tests.
2. Restliche Themen, Abstimmung per Simulation.
3. Deckphase am Handy, Duell-Animation am TV.
4. Paarungen, Roboter, Finale, Endwertung.
5. Playwright-Test mit 3 und 8 Spielern.

## Offene Fragen an Lukas

- Name „Pokalfieber“?
- Fans geheim bis vor dem Finale (wie im Original) oder immer offen?
