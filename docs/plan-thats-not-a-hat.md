# Plan: Wichtelbluff (nach That's Not a Hat)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Name

„That's Not a Hat“ (Ludovic Maublanc, Ravensburger, Empfehlungsliste Spiel des Jahres 2023) ist ein Produktname.
Vorschlag: **„Wichtelbluff“** mit Symbol 🎁. Alternativen: „Danke, sehr schön!“, „Geschenkt!“, „Das ist doch kein …“.

Technische Kennung `wichtelbluff`, CSS-Präfix `wb-` (noch frei).

## Spielidee

Ein schnelles Merk- und Bluffspiel. Jeder hat verdeckte „Geschenke“ vor sich liegen, die alle einmal kurz offen
gesehen haben. Geschenke werden reihum weitergereicht, und man muss sagen, was es ist: „Ich hab hier einen schönen
Kaktus für dich.“ Der Empfänger glaubt es oder sagt „Das ist doch kein Kaktus!“. Wer sich irrt, bekommt einen
Strafpunkt. Mit der Zeit weiß niemand mehr genau, was wo liegt, und man blufft sich durch.

## Regeln (nach der offiziellen Spielregel)

- **Karten:** Jede Karte zeigt vorne einen Gegenstand, hinten einen Pfeil nach links oder rechts (zwei
  Rückseitenfarben). Wir bauen ein eigenes Deck aus etwa 110 Gegenständen als Emoji (🎩 🧦 🌵 🍌 🎸 …), keine
  Bilder aus dem Original.
- **Aufbau:** Jeder bekommt eine Karte offen vor sich, alle sehen sie. Der Nachziehstapel liegt offen (oberste Karte
  sichtbar). Startspieler ist zufällig (im Original: wer zuletzt ein Geschenk bekommen hat).
- **Zug:** Der Spieler am Zug nimmt die oberste Karte, alle sehen sie, dann wird sie verdeckt. Dann reicht er sie in
  Pfeilrichtung weiter und sagt, was es ist.
- **Annehmen:** Der Empfänger legt das Geschenk zu sich und muss nun **sein ältestes Geschenk** in dessen
  Pfeilrichtung weitergeben, wieder mit Ansage. Ein noch offenes Startgeschenk wird dabei umgedreht.
- **Ablehnen:** „Das ist doch kein …!“ Die Karte wird aufgedeckt. Stimmt die Ansage, bekommt der Ablehnende die Karte
  als Strafpunkt. Stimmt sie nicht, bekommt sie der Geber.
- **Nach einer Strafe:** Wer die Strafe bekommen hat, zieht eine neue Karte, zeigt sie allen und gibt sie verdeckt
  weiter wie zu Beginn eines Zuges.
- **Ende:** Sobald jemand den dritten Strafpunkt hat. Wenigste Strafpunkte gewinnen. Optional so viele Runden wie
  Spieler, die Strafpunkte werden addiert.
- **Zwei Spieler:** Jeder hat zwei Karten vor sich, man gibt immer das älteste von dreien weiter.

## Ansage am Handy

Im Brettspiel sagt man den Gegenstand laut. Am Handy wählt der Geber aus **sechs Gegenständen** aus: der echte (falls
er ihn noch weiß, der Server kennt ihn natürlich, verrät ihn aber nicht), dazu fünf, die schon im Spiel gesehen
wurden. Die Auswahl ist für jede Ansage gleich gebaut: alle Gegenstände, die gerade verdeckt am Tisch liegen, plus
zufällige bereits abgelegte, gemischt. So hilft die Auswahl nicht beim Erinnern. Einstellung „Freie Ansage“: statt
Auswahl ein Textfeld mit Autovervollständigung über alle Gegenstandsnamen.

Laut sagen dürfen die Leute natürlich trotzdem, das gehört zum Spaß.

## Ablauf auf den Bildschirmen

**Fernseher:** Alle Spieler im Kreis um einen Tisch, vor jedem seine verdeckten Karten (Pfeil sichtbar, Reihenfolge
alt → neu), sein Strafstapel. Neue Karten werden 3 Sekunden groß gezeigt, dann umgedreht. Das gerade weitergereichte
Geschenk wandert sichtbar zum Empfänger, darüber die Sprechblase „Ein schöner Kaktus für Ben!“. Beim Ablehnen dreht
sich die Karte groß um, mit Jubel oder „Erwischt!“.

**Handy des Gebers:** Auswahl der Ansage (6 Knöpfe mit Emoji und Name). **Handy des Empfängers:** „Anna schenkt dir
einen Kaktus“ mit den Knöpfen **Danke!** und **Das ist doch kein Kaktus!**. **Alle anderen:** wer gerade wem was
schenkt, die eigenen Karten verdeckt mit Pfeil (man darf nicht nachschauen).

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Spielende | eine Runde | eine Runde, so viele Runden wie Spieler |
| Ansage | Auswahl aus 6 | Auswahl aus 6, freie Ansage |
| Zeit pro Entscheidung | 20 s | aus, 10 s, 20 s, 30 s (bei Ablauf: Annehmen bzw. zufällige Ansage) |
| Schwer | aus | an: nur eine Pfeilfarbe (alle Karten gehen in dieselbe Richtung) |

## Technik

- `server/games/wichtelbluff/index.js` mit der üblichen Schnittstelle, Gegenstände in `items.json`
  (`{ id, emoji, name, arrow: 'left'|'right' }`; jeder Gegenstand einmal).
- **meta():** `teams: false`, `sharedDevice: false` (die Karten sind geheim, auch für einen selbst), `minPlayers: 2`,
  `maxPlayers: 10`, `players: '2–10 Spieler'`. Mehr als 10 werden am TV unübersichtlich und das Merken unmöglich.
- **Spielzüge** über `game:action`: `{ type: 'claim', itemId }`, `{ type: 'accept' }`, `{ type: 'refuse' }`,
  Host `{ type: 'force' }`.
- **Zustand:** pro Spieler `hand` (Queue von Karten, älteste zuerst), `penalties`; `inTransit` mit Karte, Geber,
  Empfänger und Ansage; `phase: 'show'|'claim'|'decide'|'reveal'|'end'`.
- **view():** Verdeckte Karten werden nie mit Gegenstand geschickt, nur `id` und `arrow`. Nur in `show` und `reveal`
  steht der Gegenstand im Zustand. Das ist der wichtigste Punkt beim Testen.
- **Spieler verlässt:** Seine Karten bleiben liegen; Geschenke an ihn werden vom Server angenommen und sofort
  weitergereicht, als Ansage wird gelost. Neue Spieler steigen in der nächsten Runde ein.
- **Oberfläche:** `public/js/wichtelbluff.js`, `public/css/wichtelbluff.css` über `gameViews`.

## Schritte

1. Gegenstandsliste (110 Emoji mit deutschen Namen, Pfeile ausgeglichen).
2. Spiellogik mit Zufallstest (Karten gehen nie verloren, Ende kommt immer).
3. TV-Tisch mit Animationen, Handy-Ansichten, Einstellungen.
4. Playwright-Test mit 4 Browsern (Annehmen, Ablehnen richtig/falsch, Startkarte umdrehen, 2-Spieler-Variante).

## Offene Fragen an Lukas

- Name „Wichtelbluff“ oder eine Alternative?
- Ansage als Auswahl aus 6 (Vorschlag) oder frei eintippen?
