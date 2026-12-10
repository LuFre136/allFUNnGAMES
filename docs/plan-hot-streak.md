# Plan: Maskottchenrennen (nach Hot Streak)

Stand: Plan (10.12.2026), noch nicht umgesetzt.

## Einschätzung

„Hot Streak“ (Jon Perry, CMYK, deutsch bei Strohmann Games) steht in keiner Spiel-des-Jahres-Liste, passt aber
sehr gut auf die Plattform, vermutlich besser als die meisten nominierten Spiele: Das Rennen ist reine Show für den
Fernseher, Wetten und die eine geheime Karte pro Rennen sind kurze Entscheidungen am Handy, und es geht mit vielen
Leuten (Original 2–9, mit Variante mehr). Einordnung in der Liste: zwischen Platz 1 und 2.

## Name

„Hot Streak“ ist ein Produktname. Vorschlag: **„Maskottchenrennen“** mit Symbol 🏁. Alternativen: „Glückslauf“,
„Wettlauf der Maskottchen“. Die Maskottchen des Originals (Bär, Königin, Fisch, Würstchen) ersetzen wir durch
eigene, z. B. 🦔 Igel, 🥨 Brezel, 🦄 Einhorn, 🍍 Ananas.

Technische Kennung `maskottchen`, CSS-Präfix `mr-` (noch frei).

## Spielidee

Vier Maskottchen laufen ein chaotisches Rennen, das ein offen gemischter Kartenstapel steuert. Vor jedem Rennen
schließen die Spieler Wetten ab und mischen jeder eine eigene Karte geheim in den Stapel. Dann wird Karte für Karte
aufgedeckt: Maskottchen rennen, stolpern, rempeln sich um, laufen falsch herum oder fliegen von der Bahn. Nach drei
Rennen gewinnt, wer am meisten Geld hat.

## Regeln (nach der offiziellen Spielregel, mit eigenen Zahlen)

- **Start:** jeder 10 Taler und 3 Rennkarten auf der Hand.
- **Rennstapel:** offen sichtbar für alle vor dem Wetten: je Maskottchen eine „Aufstehen, dann 2“-Karte plus
  zufällige Rennkarten nach Spielerzahl.
- **Wetten (Schlangenreihenfolge):** Reihum nimmt jeder einen Wettschein, dann rückwärts einen zweiten.
  - **Siegwette** auf ein Maskottchen, mit sicherer Seite (z. B. 1. Platz 6, 2. Platz 3, 3. Platz 1 Taler) oder
    riskanter Seite (1. Platz 12, 2. Platz 2, sonst 0).
  - **Nebenwette** auf eine Frage des Rennens („Fliegt jemand von der Bahn?“, „Wird der Igel Letzter?“), sicher
    (+3 bei richtig) oder riskant (+7 bei richtig, −5 bei falsch).
- **Karte einmischen:** Jeder legt geheim eine Handkarte in den Stapel, dann wird gemischt und die obersten 3 Karten
  werden ungesehen beiseitegelegt.
- **Rennen:** Karte für Karte: vorwärts/rückwärts laufen, Spur wechseln, hinfallen, umdrehen, zum nächsten Stern
  springen, aufstehen, alle laufen gleichzeitig. Wer auf ein besetztes Feld läuft, wirft das andere Maskottchen um;
  liegt es schon, ist es disqualifiziert. Wer seitlich oder hinten von der Bahn läuft, ist raus.
- **Stapel leer:** alles neu mischen, die Bahn wird bis zur nächsten Markierung verkürzt (wer dort steht, ist raus).
- **Ziel:** Die ersten drei über der Ziellinie belegen das Podest, der Rest ist Letzter.
- **Auszahlung**, dann nächstes Rennen; jeder zieht eine Karte nach. Im dritten Rennen darf jeder eine Wette doppelt
  zählen lassen.
- **Ende** nach drei Rennen, am meisten Geld gewinnt. Dazu ein lustiger „Lebensweg“-Satz je nach Geld (eigene Texte).
- **Große Gruppen (ab 9):** Wetten gleichzeitig statt in Schlangenreihenfolge, jeder wählt ein Maskottchen und Ja/Nein
  zur Nebenwette; die Töpfe werden geteilt.

Kartenwerte, Auszahlungen und Nebenwetten bauen wir selbst und stimmen sie per Simulation ab, statt sie aus dem
Original abzuschreiben.

## Ablauf auf den Bildschirmen

**Fernseher:** Eine Rennbahn mit 4 Spuren und Sternfeldern von der Seite, die Maskottchen als große animierte Figuren.
Vor dem Rennen der offene Stapel als Kartenfächer und die Wettscheine, wer was gewettet hat. Im Rennen fliegt jede
Karte groß ein, dann bewegt sich das Maskottchen (mit Stolpern, Umfallen, Absturz-Animation). Ein Kommentator-Text
oben („Die Brezel rempelt das Einhorn um!“). Danach Podest und Auszahlung mit fliegenden Münzen.

**Handy:**

- Wetten: verfügbare Scheine als Karten, jeweils mit sicherer und riskanter Seite zum Umschalten. Nicht am Zug: was
  die anderen genommen haben.
- Karte einmischen: die eigenen 3 Handkarten, eine antippen, **Einmischen**.
- Rennen: eigene Wetten und was sie gerade wert wären (live), damit man mitfiebert.

## Einstellungen des Hosts

| Einstellung | Standard | Auswahl |
| --- | --- | --- |
| Rennen | 3 | 1, 3, 5 |
| Wettmodus | automatisch (bis 8 Schlange, ab 9 gleichzeitig) | Schlange, gleichzeitig |
| Renntempo | normal | schnell, normal, langsam |
| Zeit pro Entscheidung | 30 s | aus, 15 s, 30 s, 60 s |

## Technik

- `server/games/maskottchen/index.js`, Rennlogik in `race.js` als reine Funktion (Stapel + Bahn → Ereignisliste,
  wie die Duelle in Pokalfieber), Karten und Wetten in `cards.json`.
- **meta():** `teams: false`, `sharedDevice: true` (Wetten sind offen; nur die eingemischte Karte ist geheim, das
  lösen wir wie bei Mäxchen mit einem Weitergabe-Bildschirm), `minPlayers: 2`, `maxPlayers: 16`.
- **Spielzüge:** `{ type: 'bet', ticket, side }`, `{ type: 'addCard', cardId }`, `{ type: 'double', betId }`.
- **view():** Handkarten nur an den Besitzer, welche Karte jemand eingemischt hat, bleibt geheim, auch nach dem Rennen.
- **Spieler verlässt:** Seine Wetten bleiben, beim Einmischen wird zufällig gewählt.

## Schritte

1. Rennlogik mit Tests (Rempeln, Disqualifikation, Bahn verkürzen, Podest) und Simulation für die Auszahlungen.
2. Wetten und Einmischen.
3. TV-Rennbahn mit Animationen und Kommentar.
4. Playwright-Test mit 3 und 10 Spielern.

## Offene Fragen an Lukas

- Name „Maskottchenrennen“ und eigene Maskottchen?
- Sollen Spieler zwischen den Rennen auch rufen und anfeuern können (Emoji-Reaktionen am TV)?
