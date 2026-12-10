# Plan: Computergegner für die Brettspiele

Stand: Plan (10.12.2026), noch kein Code. Lukas möchte allein oder mit weniger Leuten gegen den Computer spielen
können. Anfangen wollen wir mit den Brettspielen **Mühle**, **Backgammon** und **Schach** (auch 3–4 Spieler auf dem
Kreuzbrett). Bisher galt für Mühle und Backgammon „kein Computergegner (vorerst)“, das ändert sich mit diesem Plan.
Alles unten sind Vorschläge, die offenen Fragen stehen am Ende.

## Grundidee in einem Satz

Ein Computergegner ist ein ganz normaler Spieler in der Lobby, nur ohne Handy: Der Server entscheidet für ihn und
schickt seine Züge über denselben Weg wie ein Mensch (`game.action(...)`). Damit gelten für ihn alle Regeln,
Prüfungen, Anzeigen und Ergebnisse automatisch, und kein Spiel muss für Bots umgebaut werden.

## So sieht es für die Spieler aus

- In der Lobby hat der Host bei Spielen mit Computergegner einen Knopf **„🤖 Computer hinzufügen“**. Der Bot
  erscheint in der Spielerliste mit Bild, Namen und Stufe, z. B. „Robo-Rudi · Mittel“. Ein Tipp auf die Stufe
  wechselt Leicht → Mittel → Schwer, ein Tipp auf ✕ wirft ihn raus, wie bei einem Gast.
- Es gibt höchstens so viele Bots, wie Plätze frei sind (Mühle, Backgammon und Schach zu zweit: 1; Schach auf dem
  Kreuzbrett: bis 3). Bots gegeneinander ohne Menschen sind möglich, z. B. zum Zuschauen auf dem Fernseher.
- **Solo am Handy oder Fernseher**: Der Host spielt mit (`hostPlays`), fügt einen Bot hinzu und startet. Ohne zweites
  Gerät, ohne Code-Eingabe. Mit dem Fernseher als Host-Gerät spielt man am Handy gegen den Computer, das Brett läuft
  groß auf dem Fernseher.
- Während der Bot „überlegt“, steht bei ihm „🤖 denkt nach …“ statt der Uhr. Sein Zug erscheint wie der eines
  Menschen, mit der gewohnten Markierung des letzten Zugs.
- Am Ende steht der Bot normal in Ergebnis und Serie. Remis anbieten, Aufgeben und „Zug erzwingen“ des Hosts
  funktionieren weiter. Auf ein Remisangebot antwortet der Bot selbst (siehe unten).

## Gemeinsames Gerüst

### Der Bot als Spieler

- `Lobby.addBot({ level })` legt einen Spieler an mit `isBot: true`, `botLevel: 'leicht' | 'mittel' | 'schwer'`,
  ohne Token und ohne Socket. `connected` ist immer `true` (wie bei Gästen über einen Getter), damit
  `activePlayers()`, die Abwesenheitsregel („eine Minute weg = aufgegeben“) und Spielstarts ohne Änderung laufen.
- Die Aufräumroutine der Lobbys zählt Bots **nicht** als „jemand ist online“, sonst würde eine verlassene Lobby mit
  Bot nie gelöscht.
- `view()` gibt `isBot` und `botLevel` mit, damit die Oberfläche das Roboter-Abzeichen zeigen kann.
- Namen und Bilder: eine kleine Liste lustiger Namen („Robo-Rudi“, „Blechbert“, „Chip“, „Byte-Brigitte“ …) und
  ein eigenes Roboter-Avatar-Set, damit man Bots sofort erkennt. Spiele mit eigenen Bildern (`meta().avatars`)
  bekommen wie bisher eins aus ihrer Liste.
- Beim Spielwechsel bleiben Bots in der Lobby, wenn das neue Spiel Bots kann, sonst werden sie entfernt (wie Gäste
  ohne `sharedDevice`).

### Welche Spiele Bots können

Ein Spiel meldet das in `meta()`:

```js
bots: { levels: ['leicht', 'mittel', 'schwer'], max: 1 }  // Schach: max 3
```

Dazu kommt eine Datei `server/games/<id>/bot.js` mit genau einer Aufgabe:

```js
// Gibt die nächste Aktion zurück, z. B. { type: 'move', from: 3, to: 4 }, oder null, wenn nichts zu tun ist.
decide({ view, state, botId, level, rng }) → action | null
```

### Wer wann zieht: der Bot-Takt

- Nach jedem `lobby.broadcast()` (also nach jeder Änderung) fragt die Lobby das Spiel: `game.botTurn?.()` gibt die
  Bot-IDs zurück, die gerade etwas tun müssen (am Zug, Remisangebot beantworten, Würfeln, Verdoppeln annehmen …).
- Für jeden solchen Bot plant ein kleiner `BotRunner` (neue Datei `server/bots.js`) **einen** Zeitgeber. Ist er
  abgelaufen, holt er sich `decide(...)`, ruft `game.action(bot, action)` auf und danach `lobby.broadcast()`.
- Gibt `action()` einen Fehler zurück (sollte nie passieren), wird das geloggt und stattdessen ein zufälliger
  legaler Zug gespielt, damit das Spiel nie hängen bleibt. Tests sorgen dafür, dass das nicht vorkommt.
- Ändert sich der Zustand, bevor der Zeitgeber abläuft (Host erzwingt Zug, Partie beendet, zurück zur Lobby), wird
  er verworfen. Jeder Plan merkt sich dafür die Zugnummer (`moveSeq`), zu der er gehört.

### Zeit und Gefühl

- **Mindestens 0,8 s, höchstens etwa 3 s pro Zug**, je nach Spiel und Stufe ein wenig zufällig. Sofortige Züge fühlen
  sich falsch an, und man sieht auf dem Fernseher nicht, was passiert ist.
- Folgeschritte innerhalb eines Zugs (Mühle: Stein wegnehmen nach der Mühle; Backgammon: die einzelnen Steine eines
  Wurfs) kommen schneller hintereinander, etwa 0,5 s, damit man sie mitverfolgen kann.
- Die Zugzeit-Einstellung der Spiele gilt für Bots nicht, sie sind immer innerhalb der Zeit.

### Rechnen, ohne den Server zu blockieren

- Der Server läuft auf Render im kostenlosen Paket. Eine Zugsuche von 1–2 s im Hauptprozess würde in der Zeit alle
  anderen Lobbys einfrieren. Darum rechnen Bots in einem **Worker-Thread** (`worker_threads` von Node, keine neue
  Abhängigkeit). Der Hauptprozess schickt die Stellung hin und bekommt die Aktion zurück.
- Jede Suche hat ein festes Zeitbudget (iterative Vertiefung: so tief, wie es in der Zeit geht) und eine Obergrenze
  für die Tiefe je Stufe. Ein Pool von 1–2 Workern reicht, Aufträge stehen sonst kurz in einer Schlange.
- Die Regelkerne (`rules.js`) verändern den Zustand direkt. Für die Suche wird geklont (Mühle, Backgammon: klein)
  oder mit dem vorhandenen `makeRaw()/undo()` gearbeitet (Schach). Die Stellungsgeschichte für Remis
  (`positions`) wird in der Suche nur flach mitgeführt.

### Die Stufen

| Stufe   | Gedacht für                     | So spielt er                                                              |
|---------|---------------------------------|---------------------------------------------------------------------------|
| Leicht  | Kinder, Anfänger                | sehr flache Suche, oft ein zufälliger oder zweitbester Zug, übersieht Fallen |
| Mittel  | Gelegenheitsspieler             | mittlere Tiefe, kleine Zufallsstreuung, macht ab und zu einen Fehler      |
| Schwer  | Leute, die verlieren wollen 😉  | volle Zeit, keine Zufallsstreuung bei klaren Zügen                        |

Die Streuung läuft über „Softmax mit Temperatur“: Bessere Züge sind wahrscheinlicher, aber nicht sicher. So wirkt
der Bot nicht roboterhaft und spielt nicht jedes Mal dieselbe Partie.

### Fairness

Grundregel: **Ein Bot weiß nur, was ein Mensch auf seinem Platz wüsste.** Bei Brettspielen liegt alles offen, da
ist das einfach. Würfel würfelt der Server wie immer, der Bot sieht sie erst nach dem Wurf. Bei Kartenspielen
bekommt `decide()` später nur die Ansicht des Bots (`game.view(bot)`), nie den kompletten Spielstand.

## Mühle

- **Suche**: Alpha-Beta mit iterativer Vertiefung. Das Wegnehmen nach einer Mühle ist im Regelkern schon ein eigener
  Halbzug (`pendingRemove`), das passt direkt in die Suche.
- **Bewertung**: Steinunterschied (stark), geschlossene Mühlen, „offene“ Mühlen (zwei Steine + freies Feld),
  Doppelmühlen/Zwickmühlen, Beweglichkeit (eingesperrt = verloren), in der Setzphase Kreuzungspunkte.
  Springphase: eigene Gewichtung, weil Beweglichkeit dort nichts mehr zählt.
- **Stufen**: Leicht Tiefe 1–2 mit viel Streuung, Mittel Tiefe 4, Schwer bis Tiefe 8+ in etwa 1,5 s. Mühle ist bei
  guter Suche schon sehr stark, „Schwer“ wird für die meisten kaum zu schlagen sein.
- **Remis**: Der Bot meidet die dreifache Wiederholung, wenn er vorne liegt, und sucht sie, wenn er hinten liegt.
  Ein Remisangebot nimmt er an, wenn seine Bewertung klar schlechter ist.
- Aufwand: klein. Mühle ist das beste erste Spiel für das Gerüst.

## Backgammon

- **Kein großer Suchbaum nötig.** Für einen Wurf liefert `legalSequences()` schon alle erlaubten Zugfolgen. Der Bot
  bewertet jede Endstellung und nimmt die beste.
- **Bewertung**: Pip-Abstand, offene Einzelsteine (gewichtet mit der Wahrscheinlichkeit, getroffen zu werden, aus
  den 36 Würfen), gemachte Punkte im Heimfeld, Blockaden (Prime), Anker im gegnerischen Heimfeld, Steine auf der
  Bar, Abtragen. Im reinen Rennen (kein Kontakt mehr) zählt fast nur noch der Pip-Abstand.
- **Stufen**: Leicht nimmt oft eine zufällige legale Folge, Mittel die beste nach der Bewertung, Schwer schaut
  zusätzlich einen Halbzug weiter über die 21 möglichen Würfe des Gegners (Erwartungswert).
- **Verdopplungswürfel** (falls eingeschaltet): Der Bot schätzt seine Gewinnchance (im Rennen über die bekannte
  Pip-Faustregel, sonst über die Bewertung) und verdoppelt ab etwa 70 %, nimmt an ab etwa 25 %.
- Der Bot spielt seine Steine einzeln (`move` … `commit`) wie ein Mensch, damit man jeden Schritt sieht.
- **Nur im Duell.** Im Modus „Team gegen Team“ schlagen Mitspieler Züge vor, ein Bot im Team passt dazu nicht.
  Beim Tipp „Wer gewinnt?“ der Zuschauer machen Bots nicht mit.
- Aufwand: mittel. Die Bewertung braucht etwas Feinarbeit, Testpartien Bot gegen Bot zeigen schnell, ob sie taugt.

## Schach (2 Spieler)

- **Suche**: Negamax mit Alpha-Beta, iterativer Vertiefung, Ruhesuche (Schlagzüge zu Ende rechnen) und einfacher
  Zugsortierung (erst Schlagzüge, wertvolles Opfer mit billigem Angreifer zuerst). Später optional eine
  Transpositionstabelle.
- **Bewertung**: Material (Werte aus `rules.js`), Feldtabellen je Figur (Springer in die Mitte, König in der
  Eröffnung hinter die Bauern), Rochade, Doppel- und Freibauern. Im Endspiel geht der König in die Mitte.
- **Geschwindigkeit**: `legalMoves()` im Regelkern ist für alle Bretter (8×8 und 14×14) gebaut und prüft jeden Zug
  per Ausprobieren auf Schach. Das ist korrekt, aber für eine Suche langsam. Realistisch sind so Tiefe 3–4 in 1–2 s.
  Das reicht locker für Leicht und Mittel. Für ein stärkeres „Schwer“ bauen wir im Bot einen schnelleren
  Zuggenerator nur für 8×8, geprüft gegen die vorhandenen Perft-Tests.
- **Stufen**: Leicht Tiefe 1 mit Streuung (hängt gern Figuren ein), Mittel Tiefe 3, Schwer volle Zeit (Ziel etwa
  Vereinsspieler-Anfänger).
- **Eröffnungen**: ein kleines Eröffnungsbuch mit ein paar Dutzend gängigen Zügen, damit die ersten Züge
  abwechslungsreich und vernünftig sind.
- **Alternative Stockfish**: Es gibt Stockfish als WebAssembly für Node. Der ist um Welten stärker, steht aber unter
  GPL-3, ist mehrere MB groß und kann das Kreuzbrett nicht. Ich empfehle die eigene Engine, sie reicht für einen
  Partyabend und lässt sich ehrlich auf „Leicht“ drehen.

## Schach auf dem Kreuzbrett (3–4 Spieler)

- Bots können freie Plätze füllen, z. B. 2 Menschen + 2 Bots oder 1 Mensch gegen 3 Bots.
- **Suche bei 3–4 Parteien**: „paranoide“ Suche. Der Bot nimmt an, dass alle anderen gegen ihn spielen. Das ist
  einfach, sicher und bei mehreren Gegnern üblich. Im 4er-Teammodus (Partner gegenüber) wird daraus wieder eine
  normale Zwei-Seiten-Suche: Team gegen Team.
- **Bewertung** wie bei 2 Spielern, plus: eigene Königssicherheit stärker gewichtet (mehrere Angreifer), Punkte für
  Figuren eines Gegners, der kurz vorm Ausscheiden steht, und Vorsicht vor dem „lachenden Dritten“ (wer zwei andere
  sich schlagen lässt, gewinnt oft).
- **Tiefe**: Das Brett ist groß und jeder Gegner zieht dazwischen, darum nur Tiefe 2–3 (eine volle Runde). Das wirkt
  trotzdem ordentlich, weil die meisten Fehler in diesen Partien direkte Figurenverluste sind.
- Ausgeschiedene Bots bleiben wie Menschen als graue Figuren stehen, Platzpunkte 3/2/1/0 wie gehabt.
- Aufwand: mittel bis groß. Kommt nach dem 2er-Schach.

## Später: Kartenspiele

Das Gerüst ist absichtlich an `action()` gebunden, nicht an Brettspiele. Ein Kartenspiel braucht nur ein
`bot.js` und `meta().bots`. Der Unterschied: `decide()` bekommt **nur die Ansicht des Bots**.

- **Durak**: Regelbasiert statt Suche. Angreifen mit der niedrigsten Nicht-Trumpf-Karte, Paare nachlegen,
  verteidigen mit der billigsten passenden Karte, Trümpfe sparen, früh lieber aufnehmen als einen hohen Trumpf
  verbrennen. „Schwer“ merkt sich gespielte Karten (zählt mit) und weiß so, was noch im Stapel sein kann.
  Weiterschieben, wenn die Einstellung an ist und es sich lohnt.
- **Sieben auf einen Streich**: Reines Risiko-Spiel. Der Bot rechnet aus den restlichen Karten die Chance aus, beim
  nächsten Ziehen eine doppelte Zahl zu bekommen, und hört auf, wenn das Risiko im Verhältnis zu seinen Punkten zu
  hoch ist. Leicht ist wagemutig, Schwer rechnet genau und richtet sich nach dem Punktestand. Aktionskarten
  (Einfrieren, Drei auf einmal) gehen an den Führenden.
- Danach passen dieselben Muster auf Manege frei, Pokalfieber und Maskottchenrennen. Spiele, die vom Bluffen,
  Zeichnen oder Raten zwischen Menschen leben, bekommen keine Bots.

## Testen

- **Nie ein illegaler Zug**: Tausende Zufallsstellungen pro Spiel, `decide()` muss immer eine Aktion liefern, die
  `action()` ohne Fehler annimmt.
- **Stufen stimmen**: Bot gegen Bot über viele Partien, Schwer muss Mittel und Mittel muss Leicht klar schlagen
  (z. B. mindestens 75 %). Bei Backgammon wegen der Würfel mehr Partien.
- **Zeitbudget**: Kein Zug über 3 s, auch nicht auf dem langsamen Render-Server.
- **Ablauf**: Eine ganze Serie Mensch (simuliert) gegen Bot und Bot gegen Bot bis zum Ergebnis, inklusive
  Remisangebot, Aufgeben, Zug erzwingen, Spielwechsel und zurück zur Lobby.
- Screenshots von Lobby mit Bot, „denkt nach …“ und Ergebnis wie bei den anderen Spielen.

## Schritte zur Umsetzung

1. **Gerüst**: Bot-Spieler in `lobbies.js`, Lobby-Knopf und Abzeichen in `lobby.js`, `server/bots.js` mit Takt,
   Zeitgebern und Worker-Pool, Aufräumen bei Spielwechsel und Lobby-Ende.
2. **Mühle-Bot** als erstes Spiel, um das Gerüst zu prüfen. Eigener PR.
3. **Schach-Bot für 2 Spieler**.
4. **Backgammon-Bot** inklusive Verdopplungswürfel.
5. **Schach-Bot für das Kreuzbrett** (3–4 Spieler, Teams).
6. Danach nach Lust und Laune: Durak, Sieben auf einen Streich, weitere Kartenspiele.

Jeder Schritt ist für sich spielbar. Nach Schritt 2 kann man schon allein Mühle spielen.

## Offene Fragen an Lukas

1. **Drei Stufen** Leicht, Mittel, Schwer, oder lieber noch eine vierte („Profi“) für Schach?
2. **Bot-Namen**: lustige Namen wie „Robo-Rudi“ mit Roboter-Bildern, oder schlicht „Computer (Mittel)“?
3. **Bots unter sich**: Sollen auch Partien nur zwischen Bots gehen (zum Zuschauen am Fernseher), oder muss immer
   mindestens ein Mensch mitspielen? Mein Vorschlag: erlaubt.
4. **Backgammon im Team-Modus**: Bots nur im Duell, wie oben vorgeschlagen?
5. **Bestenliste**: Bisher haben Mühle, Backgammon und Schach keine. Soll es eine kleine geben, z. B. „Siege gegen
   Schwer“? Mein Vorschlag: vorerst nicht.
6. **Stockfish** für Schach (viel stärker, aber GPL und groß) oder die eigene Engine wie empfohlen?
7. **Tipp-Knopf als Nebenprodukt**: Die Engine könnte Menschen auf Wunsch einen Zug vorschlagen („💡 Tipp“).
   Interessant, oder lieber weglassen?
