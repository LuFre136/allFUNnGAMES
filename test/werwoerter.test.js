// Regeltests für Werwörter: node --test

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const Werwoerter = require('../server/games/werwoerter');

function fakeLobby(n, game = {}) {
  const players = new Map();
  for (let i = 1; i <= n; i++) players.set(`p${i}`, { id: `p${i}`, name: `Spieler ${i}`, connected: true, isHost: i === 1 });
  return {
    players,
    settings: { hostPlays: true, game: { ...Werwoerter.defaultSettings(), ...game } },
    activePlayers: () => [...players.values()].filter((p) => p.connected),
    broadcast() {},
  };
}

function setup(n = 5, game = {}) {
  const lobby = fakeLobby(n, game);
  const g = new Werwoerter(lobby);
  g.start();
  const p = (id) => lobby.players.get(id);
  const withRole = (role) => [...g.roles].filter(([, r]) => r === role).map(([id]) => p(id));
  return { lobby, game: g, p, withRole };
}

// Wort wählen und alle bereit machen
function toDay(g, lobby) {
  g.action(lobby.players.get(g.mayor), { type: 'choose', index: 0 });
  for (const id of g.roles.keys()) g.action(lobby.players.get(id), { type: 'ready' });
}

function asker(g) {
  return [...g.roles.keys()].find((id) => id !== g.mayor);
}

test('braucht 4 bis 12 Spieler', () => {
  assert.throws(() => new Werwoerter(fakeLobby(3)).start(), /mindestens 4/);
  assert.throws(() => new Werwoerter(fakeLobby(13)).start(), /höchstens 12/);
  const g = new Werwoerter(fakeLobby(12));
  assert.doesNotThrow(() => g.start());
  g.dispose();
});

test('Wortliste: drei Stufen, keine Dopplungen', () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../server/games/werwoerter/words.json'), 'utf8'));
  const all = [...data.leicht, ...data.mittel, ...data.schwer];
  assert.ok(data.leicht.length >= 100 && data.mittel.length >= 100 && data.schwer.length >= 100);
  assert.strictEqual(new Set(all).size, all.length);
});

test('Rollen: Werwölfe nach Spielerzahl, genau eine Seherin', () => {
  for (const [n, wolves] of [[4, 1], [6, 1], [7, 2], [12, 2]]) {
    const { game, withRole } = setup(n);
    assert.strictEqual(withRole('werwolf').length, wolves, `${n} Spieler`);
    assert.strictEqual(withRole('seherin').length, 1);
    assert.strictEqual(game.roles.size, n);
    game.dispose();
  }
  const { game, withRole } = setup(5, { seer: false, wolves: 3 });
  assert.strictEqual(withRole('seherin').length, 0);
  assert.strictEqual(withRole('werwolf').length, 3);
  game.dispose();
});

test('nur Bürgermeister, Werwölfe und Seherin sehen das Wort vor der Abstimmung', () => {
  const { game, lobby, withRole } = setup(6);
  const mayor = lobby.players.get(game.mayor);
  assert.ok(game.view(mayor).options.length === 3);
  const other = [...lobby.players.values()].find((p) => p.id !== game.mayor);
  assert.strictEqual(game.view(other).options, undefined);
  assert.ok(game.action(other, { type: 'choose', index: 0 }).error);
  toDay(game, lobby);
  assert.strictEqual(game.phase, 'day');
  for (const p of lobby.players.values()) {
    const knows = p.id === game.mayor || ['werwolf', 'seherin'].includes(game.roles.get(p.id));
    assert.strictEqual(game.view(p).word !== undefined, knows, p.id);
  }
  // Werwölfe kennen sich, die Seherin kennt die Werwölfe nicht
  assert.deepStrictEqual(game.view(withRole('werwolf')[0]).wolves.length, 1);
  assert.strictEqual(game.view(withRole('seherin')[0]).wolves, undefined);
  game.dispose();
});

test('Marken: Ja/Nein teilen sich einen Vorrat, Einzelmarken nur einmal, Rückgängig gibt zurück', () => {
  const { game, lobby } = setup(5, { janein: 10 });
  toDay(game, lobby);
  const mayor = lobby.players.get(game.mayor);
  const to = asker(game);
  assert.ok(game.action(lobby.players.get(to), { type: 'give', to, token: 'ja' }).error);
  assert.ok(game.action(mayor, { type: 'give', to: game.mayor, token: 'ja' }).error);
  assert.ok(game.action(mayor, { type: 'give', to, token: 'ja' }).ok);
  assert.ok(game.action(mayor, { type: 'give', to, token: 'nein' }).ok);
  assert.strictEqual(game.supply.janein, 8);
  assert.ok(game.action(mayor, { type: 'give', to, token: 'nah' }).ok);
  assert.ok(game.action(mayor, { type: 'give', to, token: 'nah' }).error);
  assert.ok(game.action(mayor, { type: 'undo' }).ok);
  assert.strictEqual(game.supply.nah, 1);
  assert.strictEqual(game.log.length, 2);
  game.dispose();
});

test('gehen Ja/Nein aus, wird abgestimmt; das Wort ist dann für alle sichtbar', () => {
  const { game, lobby } = setup(5, { janein: 10 });
  toDay(game, lobby);
  const mayor = lobby.players.get(game.mayor);
  for (let i = 0; i < 10; i++) game.action(mayor, { type: 'give', to: asker(game), token: 'nein' });
  assert.strictEqual(game.phase, 'vote');
  for (const p of lobby.players.values()) assert.ok(game.view(p).word);
  game.dispose();
});

test('Abstimmung: wer einen Werwolf erwischt, gewinnt fürs Dorf', () => {
  const { game, lobby, withRole } = setup(5);
  toDay(game, lobby);
  game.action(lobby.players.get('p1'), { type: 'next' }); // Host beendet den Tag
  assert.strictEqual(game.phase, 'vote');
  const wolf = withRole('werwolf')[0];
  for (const p of lobby.players.values()) {
    const target = p.id === wolf.id ? [...game.roles.keys()].find((id) => id !== wolf.id) : wolf.id;
    assert.ok(game.action(p, { type: 'vote', id: target }).ok);
  }
  assert.strictEqual(game.phase, 'result');
  assert.strictEqual(game.result.winner, 'dorf');
  assert.strictEqual(game.result.how, 'wolfCaught');
  assert.strictEqual(game.points.get(wolf.id), 0);
  game.dispose();
});

test('Abstimmung: trifft es keinen Werwolf, gewinnen die Werwölfe', () => {
  const { game, lobby, withRole } = setup(5);
  toDay(game, lobby);
  game.endDay('time');
  const innocent = withRole('dorf')[0];
  for (const p of lobby.players.values()) {
    const target = p.id === innocent.id ? withRole('seherin')[0].id : innocent.id;
    game.action(p, { type: 'vote', id: target });
  }
  assert.strictEqual(game.result.winner, 'wolf');
  assert.strictEqual(game.points.get(withRole('werwolf')[0].id), 1);
  game.dispose();
});

test('Wort erraten: Werwölfe finden die Seherin oder nicht', () => {
  for (const findSeer of [true, false]) {
    const { game, lobby, withRole } = setup(7);
    toDay(game, lobby);
    const mayor = lobby.players.get(game.mayor);
    game.action(mayor, { type: 'give', to: asker(game), token: 'richtig' });
    assert.strictEqual(game.phase, 'hunt');
    // Jetzt sind die Werwölfe für alle aufgedeckt
    assert.strictEqual(game.view(withRole('dorf')[0]).wolves.length, 2);
    const target = findSeer ? withRole('seherin')[0].id : withRole('dorf')[0].id;
    const [w1, w2] = withRole('werwolf');
    assert.ok(game.action(withRole('dorf')[0], { type: 'pick', id: target }).error);
    assert.ok(game.action(w1, { type: 'pick', id: w2.id }).error);
    game.action(w1, { type: 'pick', id: target, lock: true });
    assert.strictEqual(game.phase, 'hunt');
    game.action(w2, { type: 'pick', id: target, lock: true });
    assert.strictEqual(game.phase, 'result');
    assert.strictEqual(game.result.winner, findSeer ? 'wolf' : 'dorf');
    game.dispose();
  }
});

test('ohne Seherin gewinnt das Dorf sofort beim richtigen Wort', () => {
  const { game, lobby } = setup(5, { seer: false });
  toDay(game, lobby);
  game.action(lobby.players.get(game.mayor), { type: 'give', to: asker(game), token: 'richtig' });
  assert.strictEqual(game.phase, 'result');
  assert.strictEqual(game.result.winner, 'dorf');
  game.dispose();
});

test('Bürgermeister wechselt, am Ende kommt die Wertung', () => {
  const { game, lobby } = setup(4, { rounds: 2 });
  const first = game.mayor;
  toDay(game, lobby);
  game.next(); game.next(); // Tag beenden, Abstimmung auflösen
  assert.strictEqual(game.phase, 'result');
  game.next();
  assert.strictEqual(game.phase, 'word');
  assert.notStrictEqual(game.mayor, first);
  game.next(); game.next(); game.next(); game.next();
  assert.strictEqual(game.phase, 'result');
  game.next();
  assert.strictEqual(game.phase, 'final');
  assert.strictEqual(game.view(lobby.players.get('p2')).history.length, 2);
  game.dispose();
});

test('fehlt der Bürgermeister bei der Wortwahl, wird gelost', () => {
  const { game, lobby } = setup(5);
  lobby.players.get(game.mayor).connected = false;
  game.playersChanged();
  assert.strictEqual(game.phase, 'night');
  assert.ok(game.word);
  game.dispose();
});
