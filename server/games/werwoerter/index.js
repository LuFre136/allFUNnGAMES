// Werwörter (nach Werewords): Ein Bürgermeister kennt ein geheimes Wort und beantwortet laut gestellte Fragen
// nur mit Marken (Ja, Nein, Vielleicht …). Das Dorf muss das Wort erraten, bevor Zeit oder Marken ausgehen.
// Heimlich kennen auch die Werwölfe und die Seherin das Wort. Erraten die Dorfbewohner es, dürfen die Werwölfe
// die Seherin enttarnen; sonst stimmen alle ab, wer ein Werwolf ist.

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { shuffle } = require('../../util');

const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'words.json'), 'utf8'));
const LEVELS = ['leicht', 'mittel', 'schwer'];
const DAY_TIMES = [120, 180, 240, 300, 360, 480];
const ROUND_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 8, 10]; // 0 = jeder einmal Bürgermeister
const WOLF_OPTIONS = [0, 1, 2, 3]; // 0 = automatisch nach Spielerzahl
const MIN_PLAYERS = 4;
const MAX_PLAYERS = 12;
const HUNT_TIME = 60;
const VOTE_TIME = 60;

// Marken, die der Bürgermeister verteilen kann. Ja und Nein teilen sich einen Vorrat.
const TOKENS = {
  ja: { label: 'Ja', icon: '✅', pool: 'janein' },
  nein: { label: 'Nein', icon: '❌', pool: 'janein' },
  vielleicht: { label: 'Vielleicht', icon: '🤷', pool: 'vielleicht' },
  nah: { label: 'Ganz nah dran', icon: '🔥', pool: 'nah' },
  weit: { label: 'Weit daneben', icon: '🧊', pool: 'weit' },
  richtig: { label: 'Richtig!', icon: '🎯', pool: null },
};

const ROLES = {
  dorf: { name: 'Dorfbewohner', icon: '🧑‍🌾', side: 'dorf' },
  seherin: { name: 'Seherin', icon: '🔮', side: 'dorf' },
  werwolf: { name: 'Werwolf', icon: '🐺', side: 'wolf' },
};

function wordsFor(level) {
  if (level === 'gemischt') return LEVELS.flatMap((l) => DATA[l]);
  return DATA[level] || DATA.mittel;
}

function autoWolves(n) {
  return n >= 7 ? 2 : 1;
}

class Werwoerter {
  constructor(lobby) {
    this.lobby = lobby;
    this.phase = 'word';
    this.round = 0;
    this.totalRounds = 0;
    this.rotation = [];
    this.rotationIndex = 0;
    this.mayor = null;
    this.roles = new Map(); // Spieler-ID -> dorf | seherin | werwolf
    this.options = [];
    this.word = null;
    this.ready = new Set();
    this.log = []; // { id, to, token }
    this.supply = {};
    this.deadline = null;
    this.timer = null;
    this.picks = new Map(); // Werwolf -> vermutete Seherin
    this.locked = new Set();
    this.votes = new Map(); // Spieler -> Verdächtiger
    this.result = null;
    this.points = new Map();
    this.history = [];
    this.notice = null;
    this.nextLogId = 1;
  }

  static meta() {
    return {
      id: 'werwoerter',
      name: 'Werwörter',
      icon: '🐺',
      description: 'Errate das geheime Wort mit Ja-Nein-Fragen, doch Werwölfe im Dorf führen euch in die Irre.',
      players: '4–12 Spieler, Dorf gegen Werwölfe',
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      available: true,
      teams: false,
      levels: [...LEVELS, 'gemischt'],
      dayTimes: DAY_TIMES,
      roundOptions: ROUND_OPTIONS,
      wolfOptions: WOLF_OPTIONS,
      tokens: TOKENS,
      totalQuestions: LEVELS.reduce((n, l) => n + DATA[l].length, 0),
    };
  }

  static defaultSettings() {
    return { rounds: 0, level: 'mittel', dayTime: 240, wolves: 0, seer: true, janein: 36, choices: 3 };
  }

  static sanitizeSettings(current, patch) {
    const next = { ...current };
    if (patch.rounds !== undefined && ROUND_OPTIONS.includes(Number(patch.rounds))) next.rounds = Number(patch.rounds);
    if (patch.level !== undefined && [...LEVELS, 'gemischt'].includes(patch.level)) next.level = patch.level;
    if (patch.dayTime !== undefined && DAY_TIMES.includes(Number(patch.dayTime))) next.dayTime = Number(patch.dayTime);
    if (patch.wolves !== undefined && WOLF_OPTIONS.includes(Number(patch.wolves))) next.wolves = Number(patch.wolves);
    if (patch.seer !== undefined) next.seer = Boolean(patch.seer);
    if (patch.choices !== undefined && [2, 3, 4].includes(Number(patch.choices))) next.choices = Number(patch.choices);
    if (patch.janein !== undefined) {
      const n = Math.round(Number(patch.janein));
      if (Number.isFinite(n)) next.janein = Math.min(Math.max(n, 10), 60);
    }
    return next;
  }

  static availableCount(settings) {
    return wordsFor(settings.level).length;
  }

  get settings() {
    return this.lobby.settings.game;
  }

  players() {
    return this.lobby.activePlayers();
  }

  isPlaying(player) {
    return Boolean(player) && this.roles.has(player.id);
  }

  connected(id) {
    const p = this.lobby.players.get(id);
    return Boolean(p?.connected) && this.players().includes(p);
  }

  name(id) {
    return this.lobby.players.get(id)?.name || 'Jemand';
  }

  start() {
    const players = this.players();
    if (players.length < MIN_PLAYERS) throw new Error(`Werwörter braucht mindestens ${MIN_PLAYERS} Mitspieler.`);
    if (players.length > MAX_PLAYERS) throw new Error(`Werwörter geht mit höchstens ${MAX_PLAYERS} Spielern.`);
    if (!this.lobby.werwoerterPlayed) this.lobby.werwoerterPlayed = new Set();
    this.rotation = shuffle(players.map((p) => p.id));
    this.rotationIndex = 0;
    this.totalRounds = this.settings.rounds || players.length;
    this.points = new Map(players.map((p) => [p.id, 0]));
    this.history = [];
    this.round = 0;
    this.startRound();
  }

  clearTimer() {
    clearTimeout(this.timer);
    this.timer = null;
  }

  setTimer(seconds, fn) {
    this.clearTimer();
    this.deadline = Date.now() + seconds * 1000;
    this.timer = setTimeout(() => {
      this.timer = null;
      fn();
      this.lobby.broadcast();
    }, seconds * 1000);
  }

  nextMayor() {
    const active = this.players();
    for (const p of active) if (!this.rotation.includes(p.id)) this.rotation.push(p.id);
    for (let i = 0; i < this.rotation.length; i++) {
      const id = this.rotation[(this.rotationIndex + i) % this.rotation.length];
      if (active.some((p) => p.id === id)) {
        this.rotationIndex = (this.rotationIndex + i + 1) % this.rotation.length;
        return id;
      }
    }
    return active[0]?.id || null;
  }

  wolfCount(n) {
    const wanted = this.settings.wolves || autoWolves(n);
    // Es muss mindestens zwei Spieler auf der Dorfseite geben
    return Math.max(1, Math.min(wanted, n - 2 - (this.settings.seer ? 1 : 0)));
  }

  drawOptions() {
    const played = this.lobby.werwoerterPlayed;
    const pool = wordsFor(this.settings.level);
    const fresh = shuffle(pool.filter((w) => !played.has(w)));
    const old = shuffle(pool.filter((w) => played.has(w)));
    return [...fresh, ...old].slice(0, this.settings.choices || 3);
  }

  startRound() {
    this.clearTimer();
    const players = shuffle(this.players().map((p) => p.id));
    const wolves = this.wolfCount(players.length);
    this.roles = new Map();
    players.forEach((id, i) => {
      if (i < wolves) this.roles.set(id, 'werwolf');
      else if (i === wolves && this.settings.seer) this.roles.set(id, 'seherin');
      else this.roles.set(id, 'dorf');
    });
    for (const p of this.players()) if (!this.points.has(p.id)) this.points.set(p.id, 0);
    this.mayor = this.nextMayor();
    this.options = this.drawOptions();
    this.word = null;
    this.ready = new Set();
    this.log = [];
    this.supply = { janein: this.settings.janein, vielleicht: 10, nah: 1, weit: 1 };
    this.picks = new Map();
    this.locked = new Set();
    this.votes = new Map();
    this.result = null;
    this.deadline = null;
    this.phase = 'word';
    if (!this.connected(this.mayor)) this.chooseWord(crypto.randomInt(this.options.length));
  }

  knowsWord(id) {
    return id === this.mayor || ['werwolf', 'seherin'].includes(this.roles.get(id));
  }

  // ---------- Wort wählen und Nacht ----------

  chooseWord(index) {
    if (this.phase !== 'word') return { error: 'Das Wort steht schon fest.' };
    const word = this.options[Number(index)];
    if (!word) return { error: 'Ungültiges Wort.' };
    this.word = word;
    this.lobby.werwoerterPlayed.add(word);
    this.phase = 'night';
    this.ready = new Set();
    this.checkReady();
    return { ok: true };
  }

  setReady(player) {
    if (this.phase !== 'night') return { error: 'Gerade ist keine Nacht.' };
    if (!this.isPlaying(player)) return { error: 'Du spielst diese Runde nicht mit.' };
    this.ready.add(player.id);
    this.checkReady();
    return { ok: true };
  }

  checkReady() {
    if (this.phase !== 'night') return;
    const waiting = [...this.roles.keys()].filter((id) => this.connected(id) && !this.ready.has(id));
    if (!waiting.length) this.startDay();
  }

  startDay() {
    if (this.phase !== 'night') return;
    this.phase = 'day';
    this.setTimer(this.settings.dayTime, () => this.endDay('time'));
  }

  // ---------- Tag: Marken verteilen ----------

  give(player, to, token) {
    if (this.phase !== 'day') return { error: 'Gerade wird nicht gefragt.' };
    if (player.id !== this.mayor) return { error: 'Nur der Bürgermeister verteilt Marken.' };
    const t = TOKENS[token];
    if (!t) return { error: 'Unbekannte Marke.' };
    if (!this.roles.has(to) || to === this.mayor) return { error: 'Wähle zuerst, wer gefragt hat.' };
    if (t.pool && this.supply[t.pool] <= 0) return { error: `Keine Marken „${t.label}“ mehr übrig.` };
    if (t.pool) this.supply[t.pool]--;
    this.log.push({ id: this.nextLogId++, to, token });
    if (token === 'richtig') this.guessed(to);
    else if (this.supply.janein <= 0) this.endDay('tokens');
    return { ok: true };
  }

  undo(player) {
    if (this.phase !== 'day') return { error: 'Gerade wird nicht gefragt.' };
    if (player.id !== this.mayor) return { error: 'Nur der Bürgermeister kann Marken zurücknehmen.' };
    const last = this.log.pop();
    if (!last) return { error: 'Es gibt nichts zurückzunehmen.' };
    const pool = TOKENS[last.token].pool;
    if (pool) this.supply[pool]++;
    return { ok: true };
  }

  guessed(by) {
    this.clearTimer();
    this.deadline = null;
    this.guesser = by;
    const wolves = this.wolvesAlive();
    const seer = [...this.roles].find(([, r]) => r === 'seherin');
    if (!seer || !wolves.length) {
      this.finish('dorf', 'guessed');
      return;
    }
    this.phase = 'hunt';
    this.picks = new Map();
    this.locked = new Set();
    this.setTimer(HUNT_TIME, () => this.resolveHunt(true));
  }

  endDay(reason) {
    if (this.phase !== 'day') return;
    this.clearTimer();
    this.dayEnd = reason;
    this.phase = 'vote';
    this.votes = new Map();
    this.setTimer(VOTE_TIME, () => this.resolveVote());
  }

  // ---------- Werwölfe suchen die Seherin ----------

  wolvesAlive() {
    return [...this.roles].filter(([id, r]) => r === 'werwolf' && this.connected(id)).map(([id]) => id);
  }

  pick(player, target, lock) {
    if (this.phase !== 'hunt') return { error: 'Gerade wird die Seherin nicht gesucht.' };
    if (this.roles.get(player.id) !== 'werwolf') return { error: 'Nur Werwölfe suchen die Seherin.' };
    if (!this.roles.has(target) || this.roles.get(target) === 'werwolf') return { error: 'Wähle einen Spieler, der kein Werwolf ist.' };
    this.picks.set(player.id, target);
    if (lock) this.locked.add(player.id);
    else this.locked.delete(player.id);
    this.resolveHunt(false);
    return { ok: true };
  }

  resolveHunt(force) {
    if (this.phase !== 'hunt') return;
    const wolves = this.wolvesAlive();
    if (!force && !wolves.every((id) => this.locked.has(id))) return;
    const counts = new Map();
    for (const id of wolves) {
      if (!this.picks.has(id) || (!force && !this.locked.has(id))) continue;
      const t = this.picks.get(id);
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    if (!counts.size) {
      this.finish('dorf', 'seerHidden', null);
      return;
    }
    const best = Math.max(...counts.values());
    const top = [...counts].filter(([, n]) => n === best).map(([id]) => id);
    const target = top[crypto.randomInt(top.length)];
    if (this.roles.get(target) === 'seherin') this.finish('wolf', 'seerFound', target);
    else this.finish('dorf', 'seerHidden', target);
  }

  // ---------- Abstimmung ----------

  castVote(player, target) {
    if (this.phase !== 'vote') return { error: 'Gerade wird nicht abgestimmt.' };
    if (!this.isPlaying(player)) return { error: 'Du spielst diese Runde nicht mit.' };
    if (target === null || target === undefined) {
      this.votes.delete(player.id);
      return { ok: true };
    }
    if (!this.roles.has(target) || target === player.id) return { error: 'Für dich selbst kannst du nicht stimmen.' };
    this.votes.set(player.id, target);
    this.checkVotes();
    return { ok: true };
  }

  checkVotes() {
    if (this.phase !== 'vote') return;
    const waiting = [...this.roles.keys()].filter((id) => this.connected(id) && !this.votes.has(id));
    if (!waiting.length) this.resolveVote();
  }

  voteCounts() {
    const counts = {};
    for (const t of this.votes.values()) counts[t] = (counts[t] || 0) + 1;
    return counts;
  }

  // Die meisten Stimmen werden aufgedeckt (bei Gleichstand alle). Ist ein Werwolf dabei, gewinnt das Dorf.
  resolveVote() {
    if (this.phase !== 'vote') return;
    const counts = this.voteCounts();
    const values = Object.values(counts);
    const best = values.length ? Math.max(...values) : 0;
    const accused = best ? Object.keys(counts).filter((id) => counts[id] === best) : [];
    const caught = accused.filter((id) => this.roles.get(id) === 'werwolf');
    this.finish(caught.length ? 'dorf' : 'wolf', caught.length ? 'wolfCaught' : 'wolfEscaped', null, accused);
  }

  // ---------- Rundenende ----------

  finish(winner, how, target = null, accused = []) {
    this.clearTimer();
    this.deadline = null;
    const winners = [...this.roles].filter(([, r]) => ROLES[r].side === winner).map(([id]) => id);
    for (const id of winners) this.points.set(id, (this.points.get(id) || 0) + 1);
    this.result = {
      winner,
      how,
      target,
      accused,
      guesser: this.guesser || null,
      dayEnd: this.dayEnd || null,
      votes: Object.fromEntries(this.votes),
      picks: Object.fromEntries(this.picks),
      winners,
    };
    this.history[this.round] = { mayor: this.mayor, word: this.word, winner, how, questions: this.log.length };
    this.guesser = null;
    this.dayEnd = null;
    this.phase = 'result';
  }

  next() {
    if (this.phase === 'word') this.chooseWord(crypto.randomInt(this.options.length));
    else if (this.phase === 'night') this.startDay();
    else if (this.phase === 'day') this.endDay('host');
    else if (this.phase === 'hunt') this.resolveHunt(true);
    else if (this.phase === 'vote') this.resolveVote();
    else if (this.phase === 'result') {
      if (this.round + 1 >= this.totalRounds) {
        this.phase = 'final';
        return;
      }
      this.round++;
      this.startRound();
    }
  }

  // Host: Bürgermeister ist weg oder will nicht, Runde neu mit dem Nächsten
  skip() {
    if (!['word', 'night'].includes(this.phase)) return;
    this.notice = `${this.name(this.mayor)} hat ausgesetzt, neue Rollen für alle.`;
    this.startRound();
  }

  action(player, { type, ...data }) {
    if (['next', 'skip'].includes(type) && !player.isHost) return { error: 'Nur der Host darf das.' };
    if (type !== 'next' && type !== 'skip') this.notice = null;
    switch (type) {
      case 'choose':
        if (player.id !== this.mayor) return { error: 'Nur der Bürgermeister wählt das Wort.' };
        return this.chooseWord(data.index);
      case 'ready': return this.setReady(player);
      case 'give': return this.give(player, data.to, data.token);
      case 'undo': return this.undo(player);
      case 'pick': return this.pick(player, data.id, Boolean(data.lock));
      case 'vote': return this.castVote(player, data.id ?? null);
      case 'skip': this.skip(); return { ok: true };
      case 'next': this.next(); return { ok: true };
      default: return { error: 'Unbekannte Aktion.' };
    }
  }

  playersChanged() {
    if (this.phase === 'word' && !this.connected(this.mayor)) this.chooseWord(crypto.randomInt(this.options.length));
    this.checkReady();
    if (this.phase === 'hunt') {
      if (!this.wolvesAlive().length) this.resolveHunt(true);
      else this.resolveHunt(false);
    }
    this.checkVotes();
  }

  // ---------- Ansicht ----------

  standings() {
    return [...this.points].map(([id, points]) => ({ id, points })).sort((a, b) => b.points - a.points);
  }

  view(viewer) {
    const role = this.roles.get(viewer.id) || null;
    const revealAll = ['result', 'final'].includes(this.phase);
    const view = {
      phase: this.phase,
      round: this.round,
      totalRounds: this.totalRounds,
      mayor: this.mayor,
      players: [...this.roles.keys()],
      myRole: role,
      roleInfo: ROLES,
      tokens: TOKENS,
      notice: this.notice,
      deadline: this.deadline,
      paused: false,
      serverNow: Date.now(),
      standings: this.standings(),
      wolfTotal: [...this.roles.values()].filter((r) => r === 'werwolf').length,
      seer: this.settings.seer,
    };
    // Wort: Bürgermeister, Werwölfe und Seherin sehen es ab der Nacht, alle anderen erst bei der Abstimmung
    if (this.word && (this.knowsWord(viewer.id) || ['vote', 'result', 'final'].includes(this.phase))) view.word = this.word;
    if (this.phase === 'word' && viewer.id === this.mayor) view.options = this.options;
    if (role === 'werwolf' || revealAll) {
      view.wolves = [...this.roles].filter(([, r]) => r === 'werwolf').map(([id]) => id);
    }
    if (this.phase === 'hunt') view.wolves = [...this.roles].filter(([, r]) => r === 'werwolf').map(([id]) => id);
    if (this.phase === 'night') view.ready = [...this.ready];
    if (['day', 'hunt', 'vote', 'result'].includes(this.phase)) {
      view.log = this.log;
      view.supply = this.supply;
    }
    if (this.phase === 'hunt') {
      view.guesser = this.guesser;
      view.locked = [...this.locked];
      if (role === 'werwolf') view.picks = Object.fromEntries(this.picks);
    }
    if (this.phase === 'vote') {
      view.voted = [...this.votes.keys()];
      view.myVote = this.votes.get(viewer.id) ?? null;
      view.dayEnd = this.dayEnd;
    }
    if (revealAll) {
      view.roles = Object.fromEntries(this.roles);
      view.result = this.result;
      view.lastRound = this.round + 1 >= this.totalRounds;
    }
    if (this.phase === 'final') view.history = this.history;
    return view;
  }

  dispose() {
    this.clearTimer();
  }
}

module.exports = Werwoerter;
