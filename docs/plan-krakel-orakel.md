# Plan: Kritzelkram (nach Krakel Orakel)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Name

„Krakel Orakel“ (7 Bazis, Topp, nominiert zum Spiel des Jahres 2025) ist ein Produktname. Vorschlag:
**„Kritzelkram“** mit Symbol 〰️. Alternativen: „Linienkunst“, „Strichfänger“.

Technische Kennung `kritzelkram`, CSS-Präfix `kk-` (noch frei).

## Spielidee

Ein kooperatives Zeichenspiel für Leute, die nicht zeichnen können. Jeder bekommt ein Bild voller wirrer Linien und
einen geheimen Begriff. Zeichnen darf man nur, indem man **vorhandene Linien nachzieht**. Danach liegen alle Bilder
offen, dazu die Begriffe plus genauso viele falsche. Die Gruppe streicht reihum Begriffe, die keiner gemalt hat. Am
Ende sollen genau die gemalten Begriffe übrig sein.

Anders als Montagsmaler: alle malen gleichzeitig, niemand ist raus, und es wird gemeinsam gewonnen.

## Regeln (nach der Spielregel)

- **Vier Runden.** Pro Runde bekommt jeder einen Begriff und ein Kritzelbild.
- **Malen:** Man zieht vorhandene Linien nach. Das Bild darf man drehen, und man markiert, wo unten ist. Zeitlimit
  2 Minuten.
- **Aufdecken:** Alle Bilder werden gleichzeitig gezeigt.
- **Raten:** Zu den gemalten Begriffen kommen so viele falsche, wie Spieler mitspielen. Reihum streicht jeder einen
  Begriff, von dem er glaubt, dass ihn niemand gemalt hat. Dabei darf geredet werden.
- **Fehler:** Jeder übrig gebliebene Begriff, der nicht gemalt wurde (bzw. jeder gemalte, der gestrichen wurde)
  ist ein Fehler.
- **Sieg:** Nach vier Runden weniger Fehler als Spieler.
- **Zwei Schwierigkeiten** bei den Begriffen (konkret / abstrakter).

## Kritzelbilder

- Der Server erzeugt pro Spieler und Runde ein Kritzelbild aus einem Zufallsstartwert: 12–18 weiche Kurven (Bezier
  und Kreisbögen) über die ganze Fläche, dazu ein paar Kreise und Zickzacks. Nur der Startwert wird verschickt, das
  Bild entsteht im Browser gleich auf allen Geräten.
- **Nachziehen am Handy:** Der Stift malt frei, aber die Striche werden auf einen breiten Streifen um die
  Kritzellinien **beschnitten** (Canvas-Clip auf die dick gezeichneten Kurven). Man kann also nur Linien
  einfärben, keine neuen ziehen. Das fühlt sich an wie im Brettspiel und braucht keine Erkennung von Kurven.
- Werkzeuge: Stift, Radierer, Rückgängig, Bild drehen (90°), Seite wechseln (ein zweites Kritzelbild als „Rückseite“).
- Die Zeichenübertragung nutzt dieselbe Technik wie Montagsmaler (`game:draw`), aber Bilder werden erst beim Aufdecken
  an alle gesendet.

## Ablauf auf den Bildschirmen

**Fernseher:** Beim Malen eine Uhr und Häkchen, wer fertig ist (keine Bilder). Beim Aufdecken alle Bilder als Galerie,
nur die eingefärbten Linien kräftig, die restlichen Kritzel blass. Darunter die Begriffskarten. Gestrichene Begriffe
werden durchgestrichen, am Ende der Runde löst sich auf, welches Bild was war, mit Fehlerzähler.

**Handy:** Beim Malen der eigene Begriff und die Zeichenfläche. Beim Raten tippt der Spieler am Zug einen Begriff an
und bestätigt, die anderen sehen dieselbe Liste. Es gibt bewusst keinen Knopf wie „Den hab ich gemalt“: wie im
Original darf man reden, aber nicht verraten, was man gemalt hat.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Runden | 4 | 2, 3, 4, 6 |
| Zeit zum Malen | 2 min | 1, 2, 3 min |
| Begriffe | gemischt | einfach, schwer, gemischt |
| Kritzeldichte | normal | wenig, normal, viel |
| Bilder speichern | an | Galerie wie bei Montagsmaler, solange die Lobby lebt |

## Technik

- `server/games/kritzelkram/index.js`, Begriffe in `words.json` (eigene Liste, zwei Stufen, ca. 400 Begriffe;
  die Liste aus Montagsmaler kann als Grundstock dienen).
- **meta():** `teams: false`, `sharedDevice: false`, `minPlayers: 2`, `maxPlayers: 10` (Original 2–8; die Zahl der
  Begriffe wächst mit, bis 10 bleibt die Liste lesbar).
- **Zustand:** pro Runde `seed` und `word` je Spieler, Striche je Spieler, `candidates` (gemalte + falsche gemischt),
  `struck`, `turn`, `mistakes`.
- **view():** Den eigenen Begriff nur an den Maler. Welche Begriffe echt sind, steht nie im Zustand vor der Auflösung.
- **Spieler verlässt beim Malen:** Sein Begriff bleibt als „gemalt“ im Spiel, sein (leeres) Bild wird gezeigt. Beim
  Raten wird er übersprungen.
- **Oberfläche:** `public/js/kritzelkram.js` mit Kritzel-Generator (deterministisch aus Startwert) und Zeichenfläche.

## Schritte

1. Kritzel-Generator und beschnittener Stift als Prototyp im Browser (das ist der wichtigste Test: macht es Spaß?).
2. Spiellogik, Begriffsliste.
3. TV-Galerie, Raten, Auflösung.
4. Playwright-Test mit 3 Browsern.

## Offene Fragen an Lukas

- Name „Kritzelkram“?
- Kooperativ wie im Original, oder zusätzlich ein Modus mit Punkten für den, dessen Bild am längsten unberührt blieb?
