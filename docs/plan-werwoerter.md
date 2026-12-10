# Plan: Werwörter (nach Werewords)

Stand: umgesetzt (id `werwoerter`, CSS-Präfix `ww-`, 🐺). Eigene Umsetzung der Spielidee mit eigener Wortliste,
eigenen Texten und eigenem Look, ohne Grafiken oder Texte des Originals.

## Spielidee

Ratespiel mit versteckten Rollen für 4 bis 12 Spieler. Jede Runde ist ein anderer Spieler **Bürgermeister**: Er
wählt ein geheimes Wort und beantwortet die Fragen, die die anderen laut stellen, nur mit Marken auf dem Handy.
Das Dorf muss das Wort erraten, bevor die Zeit oder die Ja-Nein-Marken ausgehen. Heimlich spielen **Werwölfe**
mit, die das Wort kennen und das Dorf in die Irre führen, und eine **Seherin**, die das Wort kennt und dem Dorf
hilft, ohne aufzufallen. Der Bürgermeister hat zusätzlich selbst eine geheime Rolle und kann auch ein Werwolf sein.

## Ablauf einer Runde

1. **Wort wählen:** Alle sehen ihre Rolle (auf dem Handy erst nach Antippen). Der Bürgermeister wählt eins von
   drei Wörtern (einstellbar 2–4). Ist er weg, wird gelost.
2. **Nacht:** Werwölfe und Seherin sehen jetzt das Wort, Werwölfe sehen außerdem einander. Alle tippen „Bereit“,
   damit niemand durch langes Draufschauen auffällt.
3. **Tag:** Timer läuft (Standard 4 Minuten). Fragen werden laut gestellt. Der Bürgermeister tippt an, wer gefragt
   hat, und dann die Marke: **Ja**, **Nein** (gemeinsamer Vorrat, Standard 36), **Vielleicht** (10), **Ganz nah
   dran** (1), **Weit daneben** (1) oder **Richtig!**. Die letzte Marke kann er zurücknehmen. Der Fernseher zeigt
   die letzte Antwort groß, alle Marken pro Spieler und den Vorrat.
4. **Wort erraten:** Die Werwölfe zeigen sich und haben eine Minute, die Seherin zu finden. Jeder Werwolf tippt
   einen Verdacht an und legt ihn fest; bei Uneinigkeit zählt die Mehrheit (Gleichstand: Los). Treffen sie die
   Seherin, gewinnen die Werwölfe, sonst das Dorf. Ohne Seherin gewinnt das Dorf sofort.
5. **Wort nicht erraten** (Zeit oder Ja-Nein-Marken aus, oder der Host beendet den Tag): Das Wort wird für alle
   aufgedeckt und alle stimmen eine Minute lang ab, wer ein Werwolf ist. Wer die meisten Stimmen hat, wird
   aufgedeckt (bei Gleichstand alle). Ist ein Werwolf dabei, gewinnt das Dorf, sonst die Werwölfe.
6. **Auflösung:** Alle Rollen, Stimmen und Punkte. Jeder auf der Gewinnerseite bekommt einen Punkt.

## Ende und Wertung

Gespielt wird, bis jeder einmal Bürgermeister war (Standard) oder eine feste Rundenzahl. Am Ende stehen die
Punkte, der Stand Dorf gegen Werwölfe und alle Wörter der Partie.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Runden | Jeder einmal Bürgermeister | 1–10 |
| Schwierigkeit | Mittel | Leicht, Mittel, Schwer, Gemischt |
| Zeit zum Fragen | 4 Minuten | 2–8 Minuten |
| Werwölfe | automatisch (1, ab 7 Spielern 2) | 1–3 |
| Seherin | an | an/aus |
| Ja- und Nein-Marken | 36 | 10–60 |
| Wörter zur Auswahl | 3 | 2–4 |

## Wörter

`server/games/werwoerter/words.json`, gut 400 eigene deutsche Wörter in drei Stufen (leicht: Dinge und Tiere,
mittel: Orte, Berufe, Gegenstände, schwer: Begriffe wie „Heimweh“ oder „Bürokratie“). In derselben Lobby kommt
kein Wort doppelt, solange es neue gibt.

## Technik

- `server/games/werwoerter/index.js`, eingetragen in `server/games/index.js`. `meta().teams === false`,
  `minPlayers: 4`, `maxPlayers: 12`, kein `sharedDevice` (Rollen sind geheim).
- Spielzüge über `game:action`: `choose`, `ready`, `give`, `undo`, `pick` (mit `lock`), `vote`, `next`/`skip` (Host).
- Phasen `word` → `night` → `day` → `hunt` oder `vote` → `result`, am Ende `final`.
- `view()` gibt das Wort nur Bürgermeister, Werwölfen und Seherin, allen erst ab der Abstimmung; Rollen erst in
  der Auflösung, Werwölfe beim Jagen.
- Der Fernseher („Nur Gamemaster“) sieht nie Wort oder Rollen vor der Auflösung.

## Ideen für später

- Weitere Rollen (z. B. ein Lehrling, der den Bürgermeister kennt).
- Eigene Wörter des Hosts.
