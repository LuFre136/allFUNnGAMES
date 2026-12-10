# Plan: Manege frei (nach Scout)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Name

„Scout“ (Kei Kajino, Oink Games, nominiert zum Spiel des Jahres 2022) ist ein Produktname. Vorschlag:
**„Manege frei“** mit Symbol 🎪 (das Original spielt im Zirkus). Alternativen: „Zirkusreihe“, „Kartenakrobaten“.

Technische Kennung `manege`, CSS-Präfix `mf-` (noch frei).

## Spielidee

Ein Kartenspiel zum Überbieten, ähnlich wie „Arschloch“, aber mit einem Kniff: **die Reihenfolge der Handkarten
darf man nie ändern.** Ausspielen darf man nur nebeneinander liegende Karten. Wer nicht überbieten kann oder will,
holt sich eine Karte aus der ausliegenden Kombo und steckt sie an eine passende Stelle in die Hand.

## Regeln (nach der offiziellen Spielregel)

- **Karten:** 45 Karten, jede mit zwei Zahlen (oben und unten), alle Paare von 1 bis 10 genau einmal. Bei 3 Spielern
  fliegen alle Karten mit einer 10 raus (36 Karten), bei 4 Spielern nur die 9/10 (44), bei 5 alle 45.
- **Austeilen:** Alle Karten gleichmäßig. Vor der Runde darf jeder einmal die **ganze Hand umdrehen** (dann gilt
  überall die andere Zahl), danach nie mehr.
- **Zug, eine von drei Aktionen:**
  - **Zeigen:** benachbarte Handkarten ausspielen, entweder gleiche Zahlen (Satz) oder lückenlos aufsteigende bzw.
    absteigende Zahlen (Reihe). Muss die ausliegende Kombo schlagen: mehr Karten schlägt weniger; bei gleicher Anzahl
    schlägt ein Satz eine Reihe; sonst die höhere Zahl. Die geschlagene Kombo nimmt man verdeckt als Punkte.
  - **Holen:** eine Karte vom linken oder rechten Ende der ausliegenden Kombo nehmen und an beliebiger Stelle in die
    Hand stecken, mit beliebiger Seite nach oben. Der Besitzer der Kombo bekommt einen Holchip (1 Punkt).
  - **Holen und Zeigen:** einmal pro Runde beides direkt nacheinander (eigener Marker).
- **Rundenende:** wenn jemand keine Handkarten mehr hat, oder wenn alle anderen reihum nur geholt haben und der
  Besitzer der Kombo wieder dran ist.
- **Wertung:** +1 je gewonnene Karte, +1 je Holchip, −1 je Handkarte. Wer die Runde beendet hat (leere Hand oder
  Kombo-Besitzer), verliert nichts für die Hand.
- **Partie:** so viele Runden wie Spieler, Geber wechselt. Meiste Punkte gewinnen.
- **Zwei Spieler:** eigene Variante der Regel (je 3 Holen-und-Zeigen-Marker, Holchips anders); als Option.

## Ablauf auf den Bildschirmen

**Fernseher:** In der Mitte die ausliegende Kombo groß (wem sie gehört), drumherum alle Spieler mit Anzahl
Handkarten, Punktestapel, Holchips und ob ihr Holen-und-Zeigen-Marker noch da ist. Ein Lauflicht zeigt, wer dran ist.
Rundenende: Tabelle, Spielende: Podest.

**Handy:**

- **Vor der Runde:** Hand in beiden Ausrichtungen nebeneinander, Knopf „So spielen“ bzw. „Umdrehen“.
- **Am Zug:** Die Hand als Kartenreihe (bei vielen Karten zwei Reihen oder waagerecht scrollbar). Man tippt
  benachbarte Karten an; der Knopf **Zeigen** wird aktiv, wenn die Auswahl gültig ist und schlägt. Oder **Holen**:
  Kartenende der Kombo antippen, dann eine Lücke in der Hand antippen (Lücken werden als Schlitze angezeigt), dann
  „richtig herum“ oder „umgedreht“ wählen. Eine Vorschau zeigt beide Seiten.
- Gültige Kombos werden dezent hervorgehoben (Einstellung, Standard an), damit es auch für Gelegenheitsspieler läuft.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Rundenanzahl | wie Spieler | 1, 3, wie Spieler |
| Hilfen | an | an/aus (mögliche Kombos markieren) |
| Zeit pro Zug | aus | aus, 30 s, 60 s (bei Ablauf: Holen ganz links, richtig herum, ans linke Ende) |

## Technik

- `server/games/manege/index.js`, Regelkern in `rules.js` (Kombo prüfen, vergleichen, Wertung) mit Tests.
- **meta():** `teams: false`, `sharedDevice: false` (geheime Hand), `minPlayers: 2`, `maxPlayers: 5`. Mehr geht mit
  45 Karten nicht sinnvoll; das ist die Schwäche für große Gruppen.
- **Spielzüge:** `{ type: 'orient', flip }`, `{ type: 'show', from, to }`, `{ type: 'scout', end: 'left'|'right',
  at, flip, thenShow }`, Host `force`.
- **Karte:** `{ id, a, b, up: 'a'|'b' }`. Hand als Array, Index = Position.
- **view():** Hände nur an den Besitzer, andere nur die Anzahl.
- **Spieler verlässt:** zählt bei der Kombo-Wertung weiter, sein Zug wird automatisch gespielt (Holen), damit die
  Runde endet. Neue Spieler warten auf die nächste Partie.
- **Oberfläche:** `public/js/manege.js`, `public/css/manege.css`, Karten als CSS (zwei Zahlen, eine auf dem Kopf,
  Farbe pro Zahl). Die Handansicht aus Durak lässt sich als Vorlage nehmen.

## Schritte

1. Regelkern mit Tests (alle Vergleichsfälle, Rundenende durch Holen).
2. Server-Spiel, Einstellungen, Austeilen.
3. Handy (Ausrichtung, Auswahl, Holen mit Einstecken), TV.
4. Playwright-Test mit 3, 4 und 5 Spielern.

## Offene Fragen an Lukas

- Name „Manege frei“?
- Zwei-Spieler-Variante gleich mitbauen oder erst bei Bedarf?
