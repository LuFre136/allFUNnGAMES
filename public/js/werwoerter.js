// Werwörter: Einstellungen und Spielansicht für Fernseher und Handys (nutzt die Helfer aus lobby.js)

(() => {
  const ww = { peek: false, peekKey: null, target: null, huntPick: null };

  const HOW = {
    guessed: 'Das Dorf hat das Wort erraten, und es gab keine Seherin zu jagen.',
    seerFound: 'Das Dorf hat das Wort erraten, aber die Werwölfe haben die Seherin entlarvt.',
    seerHidden: 'Das Dorf hat das Wort erraten, und die Seherin blieb unentdeckt.',
    wolfCaught: 'Das Wort blieb geheim, aber das Dorf hat einen Werwolf entlarvt.',
    wolfEscaped: 'Das Wort blieb geheim, und die Werwölfe sind unerkannt entkommen.',
  };
  const DAY_END = {
    time: 'Die Zeit ist abgelaufen.',
    tokens: 'Die Ja- und Nein-Marken sind aufgebraucht.',
    host: 'Der Host hat den Tag beendet.',
  };

  function act(type, data = {}, done) {
    socket.emit('game:action', { type, ...data }, (res) => {
      if (res?.error) toast(res.error);
      done?.(res || {});
    });
  }

  function setGame(patch) {
    sendHost('settings', { game: patch });
  }

  function pname(id) {
    return esc(playerById(id)?.name || 'Jemand');
  }

  function who(id, cls = 'sm') {
    return `<span class="ww-who">${avatarHtml(playerById(id), cls)} <b>${pname(id)}</b></span>`;
  }

  function names(ids) {
    const list = ids.map(pname);
    return list.length > 1 ? `${list.slice(0, -1).join(', ')} und ${list[list.length - 1]}` : list[0] || '';
  }

  // Fernseher: der Host spielt nicht mit
  function isTv() {
    return S.me.isHost && !S.settings.hostPlays;
  }

  function isMayor(R) {
    return R.mayor === S.me.id;
  }

  // ---------- Einstellungen ----------

  function viewSettings() {
    const s = S.settings;
    const g = s.game;
    const meta = S.game;
    const levelNames = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer', gemischt: 'Gemischt' };
    return `<div class="card stack">
      <h3>Einstellungen</h3>
      <div class="grid-2" style="gap:12px">
        <label class="field"><span>Lobbyname</span><input id="set-lobbyName" type="text" maxlength="40" value="${esc(s.lobbyName)}"></label>
        <label class="field"><span>Dein Spielername</span><input id="set-myName" type="text" maxlength="24" value="${esc(S.me.name)}"></label>
      </div>
      <div><div class="small muted" style="font-weight:700;margin-bottom:6px">Dein Profilbild</div>${avatarPicker(S.me.avatar, 'hostAvatar')}</div>
      <div>
        <div class="small muted" style="font-weight:700;margin-bottom:6px">Deine Rolle</div>
        <div class="segmented">
          <button data-action="hostPlays" data-value="1" class="${s.hostPlays ? 'on' : ''}">🎮 Spielt mit</button>
          <button data-action="hostPlays" data-value="0" class="${!s.hostPlays ? 'on' : ''}">🎩 Nur Gamemaster</button>
        </div>
        <div class="small muted" style="margin-top:6px">Läuft dein Bildschirm auf dem Fernseher, wähle „Nur Gamemaster“ und tritt zum Mitspielen zusätzlich mit dem Handy bei. Sonst sieht jeder deine geheime Rolle.</div>
      </div>
      <div class="grid-2" style="gap:12px">
        <label class="field"><span>Runden</span>
          <select id="ww-rounds">${meta.roundOptions.map((r) => `<option value="${r}" ${r === g.rounds ? 'selected' : ''}>${r ? `${r} ${r === 1 ? 'Runde' : 'Runden'}` : 'Jeder einmal Bürgermeister'}</option>`).join('')}</select>
        </label>
        <label class="field"><span>Schwierigkeit der Wörter</span>
          <select id="ww-level">${meta.levels.map((l) => `<option value="${l}" ${l === g.level ? 'selected' : ''}>${levelNames[l]}</option>`).join('')}</select>
        </label>
        <label class="field"><span>Zeit zum Fragen</span>
          <select id="ww-time">${meta.dayTimes.map((t) => `<option value="${t}" ${t === g.dayTime ? 'selected' : ''}>${t / 60} Minuten</option>`).join('')}</select>
        </label>
        <label class="field"><span>Werwölfe</span>
          <select id="ww-wolves">${meta.wolfOptions.map((n) => `<option value="${n}" ${n === g.wolves ? 'selected' : ''}>${n ? `${n} ${n === 1 ? 'Werwolf' : 'Werwölfe'}` : 'Automatisch (1, ab 7 Spielern 2)'}</option>`).join('')}</select>
        </label>
        <label class="field"><span>Ja- und Nein-Marken</span>
          <input id="ww-janein" type="number" min="10" max="60" value="${g.janein}" inputmode="numeric">
        </label>
        <label class="field"><span>Wörter zur Auswahl</span>
          <select id="ww-choices">${[2, 3, 4].map((n) => `<option value="${n}" ${n === g.choices ? 'selected' : ''}>${n} Wörter</option>`).join('')}</select>
        </label>
      </div>
      <div>
        <div class="small muted" style="font-weight:700;margin-bottom:6px">Seherin</div>
        <div class="segmented">
          <button data-action="wwSeer" data-value="1" class="${g.seer ? 'on' : ''}">🔮 Mit Seherin</button>
          <button data-action="wwSeer" data-value="0" class="${!g.seer ? 'on' : ''}">Ohne</button>
        </div>
      </div>
      <div class="small muted">So geht's: Jede Runde ist ein anderer Spieler Bürgermeister, wählt ein geheimes Wort und beantwortet eure laut gestellten Fragen nur mit Marken auf dem Handy: Ja, Nein, Vielleicht, ganz nah dran oder weit daneben. Erratet das Wort, bevor Zeit oder Ja-Nein-Marken ausgehen! Heimlich kennen auch die Werwölfe das Wort und lenken euch in die falsche Richtung, und die Seherin kennt es und hilft, ohne aufzufallen. Wird das Wort erraten, dürfen die Werwölfe auf die Seherin tippen: Treffen sie, gewinnen sie trotzdem. Bleibt das Wort geheim, stimmen alle ab, wer ein Werwolf ist. Für 4 bis 12 Spieler.</div>
    </div>`;
  }

  // ---------- Bausteine ----------

  function viewHead(R, extra = '') {
    return `<div class="q-head">
      <div class="small muted"><b>Runde ${R.round + 1}/${R.totalRounds}</b> · Bürgermeister ${who(R.mayor)}</div>
      <div class="row">${extra}${R.deadline ? '<span class="timer" id="timer"></span>' : ''}</div>
    </div>`;
  }

  function roleName(R, role) {
    const r = R.roleInfo[role];
    return `${r.icon} ${r.name}`;
  }

  function roleHint(R) {
    const role = R.myRole;
    if (role === 'werwolf') {
      const others = (R.wolves || []).filter((id) => id !== S.me.id);
      return `Du kennst das Wort. Lenke das Dorf unauffällig in die Irre, damit es das Wort nicht errät.${others.length ? ` Dein Rudel: ${names(others)}.` : ' Du jagst allein.'}`;
    }
    if (role === 'seherin') return 'Du kennst das Wort. Hilf dem Dorf, aber vorsichtig: Wird das Wort erraten, suchen die Werwölfe nach dir.';
    return `Du kennst das Wort nicht. Frag dich mit den anderen heran und achte darauf, wer verdächtig wenig hilft.${R.wolfTotal > 1 ? ` Es gibt ${R.wolfTotal} Werwölfe.` : ''}`;
  }

  // Rolle und Wort: auf dem Handy erst nach Antippen, damit der Nachbar nicht mitliest
  function secretCard(R) {
    if (!R.myRole) return '';
    const key = `${R.round}:${R.mayor}`;
    if (ww.peekKey !== key) {
      ww.peekKey = key;
      ww.peek = false;
    }
    if (!ww.peek) {
      return `<button class="ww-secret covered" data-action="wwPeek">🙈 Tippen, um deine geheime Rolle anzusehen${R.word && !isMayor(R) && R.phase !== 'vote' ? ' (und das Wort)' : ''}</button>`;
    }
    const word = R.word && R.phase !== 'vote' && !isMayor(R) ? `<div class="ww-word small-word"><span class="small muted">Das geheime Wort</span><b>${esc(R.word)}</b></div>` : '';
    return `<button class="ww-secret ww-role-${R.myRole}" data-action="wwPeek">
      <span class="ww-role-icon">${R.roleInfo[R.myRole].icon}</span>
      <span class="ww-role-name">Du bist ${R.myRole === 'seherin' ? 'die' : 'ein'} ${R.roleInfo[R.myRole].name}</span>
      <span class="small">${roleHint(R)}</span>
      ${word}
      <span class="small muted">Antippen zum Verdecken</span>
    </button>`;
  }

  function supplyBar(R) {
    if (!R.supply) return '';
    const t = R.tokens;
    return `<div class="ww-supply">
      <span title="Ja- und Nein-Marken übrig">${t.ja.icon}${t.nein.icon} <b>${R.supply.janein}</b></span>
      <span title="Vielleicht übrig">${t.vielleicht.icon} <b>${R.supply.vielleicht}</b></span>
      <span class="${R.supply.nah ? '' : 'used'}" title="${t.nah.label}">${t.nah.icon}</span>
      <span class="${R.supply.weit ? '' : 'used'}" title="${t.weit.label}">${t.weit.icon}</span>
    </div>`;
  }

  // Marken pro Spieler, die letzte Antwort hervorgehoben
  function tokenBoard(R, { selectable = false } = {}) {
    const last = R.log?.[R.log.length - 1];
    const rows = R.players.filter((id) => id !== R.mayor).map((id) => {
      const mine = (R.log || []).filter((e) => e.to === id);
      const chips = mine.map((e) => `<span class="ww-tok ww-tok-${e.token} ${last && e.id === last.id ? 'fresh' : ''}" title="${esc(R.tokens[e.token].label)}">${R.tokens[e.token].icon}</span>`).join('');
      const tag = selectable ? 'button' : 'div';
      return `<${tag} class="ww-player ${selectable ? 'pickable' : ''} ${selectable && ww.target === id ? 'on' : ''}" ${selectable ? `data-action="wwTarget" data-id="${esc(id)}"` : ''}>
        ${avatarHtml(playerById(id), 'sm')}<span class="ww-pname">${pname(id)}</span><span class="ww-toks">${chips || '<span class="muted small">–</span>'}</span>
      </${tag}>`;
    }).join('');
    return `<div class="ww-board ${selectable ? 'compact' : ''}">${rows}</div>`;
  }

  function lastAnswer(R) {
    const last = R.log?.[R.log.length - 1];
    if (!last) return '<div class="ww-last muted">Noch keine Frage beantwortet. Fragt los!</div>';
    const t = R.tokens[last.token];
    return `<div class="ww-last ww-tok-${last.token}"><span class="ww-last-icon">${t.icon}</span><span><b>${esc(t.label)}</b> für ${pname(last.to)}</span></div>`;
  }

  // ---------- Phasen ----------

  function viewWord(R) {
    if (isMayor(R)) {
      return `<div class="stack">
        ${viewHead(R)}
        ${R.notice ? `<div class="notice">${esc(R.notice)}</div>` : ''}
        <div class="ww-banner me">🎩 Du bist Bürgermeister! Wähle das geheime Wort, das die anderen erraten sollen.</div>
        <div class="ww-options">${R.options.map((w, i) => `<button class="ww-option" data-action="wwChoose" data-index="${i}">${esc(w)}</button>`).join('')}</div>
        <div class="small muted center">Du antwortest gleich nur mit Marken. Außerdem hast du eine geheime Rolle wie alle anderen:</div>
        ${secretCard(R)}
      </div>`;
    }
    return `<div class="stack">
      ${viewHead(R)}
      ${R.notice ? `<div class="notice">${esc(R.notice)}</div>` : ''}
      <div class="ww-banner"><span>🌙 ${who(R.mayor)} ist Bürgermeister und wählt ein geheimes Wort …</span></div>
      ${isTv() ? tvRoles(R) : secretCard(R)}
    </div>`;
  }

  function tvRoles(R) {
    return `<div class="card center stack">
      <div class="ww-moon">🌕</div>
      <div>Jeder schaut heimlich auf seinem Handy nach seiner Rolle.</div>
      <div class="small muted">${R.wolfTotal} ${R.wolfTotal === 1 ? 'Werwolf' : 'Werwölfe'}${R.seer ? ', eine Seherin' : ''}, der Rest sind Dorfbewohner.</div>
    </div>`;
  }

  function viewNight(R) {
    const ready = new Set(R.ready);
    const meReady = ready.has(S.me.id);
    const progress = `<div class="ww-progress">${R.players.map((id) => `<span class="ww-dot ${ready.has(id) ? 'done' : ''}">${avatarHtml(playerById(id))}<span>${ready.has(id) ? '✅' : '💤'}</span></span>`).join('')}</div>`;
    let body;
    if (isTv()) body = `${tvRoles(R)}<div class="center">Wer seine Rolle kennt, tippt auf „Bereit“. Dann bricht der Tag an.</div>`;
    else if (isMayor(R)) {
      body = `<div class="ww-word"><span class="small muted">Dein geheimes Wort</span><b>${esc(R.word)}</b></div>
        ${secretCard(R)}
        ${R.myRole ? `<button class="btn primary" data-action="wwReady" ${meReady ? 'disabled' : ''}>${meReady ? '✅ Bereit' : 'Bereit'}</button>` : ''}`;
    } else {
      body = `${secretCard(R)}
        <div class="small muted center">Alle tippen auf „Bereit“, egal welche Rolle. So verrät niemand, wer gerade länger aufs Handy schaut.</div>
        ${R.myRole ? `<button class="btn primary" data-action="wwReady" ${meReady ? 'disabled' : ''}>${meReady ? '✅ Bereit' : 'Rolle gesehen, bereit'}</button>` : ''}`;
    }
    return `<div class="stack">
      ${viewHead(R)}
      <div class="ww-banner">🌙 Nacht im Dorf. Werwölfe und Seherin erfahren das Wort.</div>
      ${body}
      ${progress}
    </div>`;
  }

  function viewDay(R) {
    if (isTv()) {
      return `<div class="stack">
        ${viewHead(R, supplyBar(R))}
        <div class="ww-banner"><span>☀️ Stellt dem Bürgermeister ${who(R.mayor)} Ja-Nein-Fragen und ratet das Wort laut!</span></div>
        ${lastAnswer(R)}
        ${tokenBoard(R)}
      </div>`;
    }
    if (isMayor(R)) {
      const t = R.tokens;
      const disabled = !ww.target || !R.players.includes(ww.target);
      const btn = (key, extra = '') => {
        const pool = t[key].pool;
        const empty = pool && R.supply[pool] <= 0;
        return `<button class="ww-give ww-tok-${key} ${extra}" data-action="wwGive" data-token="${key}" ${disabled || empty ? 'disabled' : ''}><span>${t[key].icon}</span>${esc(t[key].label)}${pool && pool !== 'janein' ? ` <small>${R.supply[pool]}</small>` : ''}</button>`;
      };
      return `<div class="stack">
        ${viewHead(R, supplyBar(R))}
        <div class="ww-word compact"><span class="small muted">Geheimes Wort</span><b>${esc(R.word)}</b></div>
        <div class="small muted center">1. Tippe an, wer gefragt hat. 2. Tippe die Antwort.</div>
        ${tokenBoard(R, { selectable: true })}
        <div class="ww-gives">
          ${btn('ja')}${btn('nein')}${btn('vielleicht')}${btn('nah')}${btn('weit')}${btn('richtig', 'wide')}
        </div>
        <div class="row" style="justify-content:center"><button class="btn small ghost" data-action="wwUndo" ${R.log.length ? '' : 'disabled'}>↩︎ Letzte Marke zurücknehmen</button></div>
        ${secretCard(R)}
      </div>`;
    }
    return `<div class="stack">
      ${viewHead(R, supplyBar(R))}
      <div class="ww-banner"><span>☀️ Frag ${who(R.mayor)} laut Ja-Nein-Fragen. Wer das Wort zu wissen glaubt, ruft es einfach!</span></div>
      ${lastAnswer(R)}
      ${secretCard(R)}
      ${tokenBoard(R)}
    </div>`;
  }

  function viewHunt(R) {
    const wolves = new Set(R.wolves);
    const iAmWolf = R.myRole === 'werwolf';
    const banner = `<div class="ww-banner hunt"><span>🎯 ${who(R.guesser)} hat das Wort <b>„${esc(R.word)}“</b> erraten!</span></div>`;
    let body;
    if (iAmWolf) {
      const picks = R.picks || {};
      const mine = ww.huntPick && !wolves.has(ww.huntPick) ? ww.huntPick : picks[S.me.id] || null;
      const lockedMe = R.locked.includes(S.me.id);
      const otherWolves = R.wolves.filter((id) => id !== S.me.id);
      body = `<div class="ww-banner me">🐺 Wer ist die Seherin? Einigt euch flüsternd und tippt sie an.</div>
        <div class="ww-board">${R.players.filter((id) => !wolves.has(id)).map((id) => `<button class="ww-player pickable ${mine === id ? 'on' : ''}" data-action="wwHuntPick" data-id="${esc(id)}">${avatarHtml(playerById(id), 'sm')}<span class="ww-pname">${pname(id)}</span><span class="ww-toks">${otherWolves.filter((w) => picks[w] === id).map((w) => avatarHtml(playerById(w), 'sm')).join('')}</span></button>`).join('')}</div>
        <button class="btn pink" data-action="wwHuntLock" ${mine ? '' : 'disabled'}>${lockedMe ? '✅ Festgelegt (antippen zum Lösen)' : 'Festlegen'}</button>
        ${otherWolves.length ? `<div class="small muted center">Festgelegt: ${R.locked.length}/${R.wolves.length} Werwölfe. Bei Uneinigkeit zählt die Mehrheit.</div>` : ''}`;
    } else {
      body = `<div class="card center stack">
          <div class="ww-moon">🐺</div>
          <div>Die Werwölfe zeigen sich: <b>${names(R.wolves)}</b>.</div>
          <div>Sie haben eine Minute, um die Seherin zu finden. Finden sie sie, gewinnen die Werwölfe.</div>
          ${R.myRole === 'seherin' ? '<div class="ww-banner me">🔮 Jetzt bloß nicht nervös werden!</div>' : ''}
        </div>`;
    }
    return `<div class="stack">${viewHead(R)}${banner}${body}</div>`;
  }

  function viewVote(R) {
    const voted = new Set(R.voted);
    const reason = DAY_END[R.dayEnd] || '';
    const header = `<div class="ww-banner hunt"><span>${esc(reason)} Das Wort war <b>„${esc(R.word)}“</b>.</span></div>`;
    const progress = `<div class="ww-progress">${R.players.map((id) => `<span class="ww-dot ${voted.has(id) ? 'done' : ''}">${avatarHtml(playerById(id))}<span>${voted.has(id) ? '🗳️' : '🤔'}</span></span>`).join('')}</div>`;
    if (!R.myRole) {
      return `<div class="stack">${viewHead(R)}${header}
        <div class="card center stack"><div class="ww-moon">🗳️</div><div>Wer ist ein Werwolf? Diskutiert und stimmt auf euren Handys ab.</div><div class="small muted">Erwischt das Dorf einen Werwolf, gewinnt es doch noch.</div></div>
        ${progress}</div>`;
    }
    return `<div class="stack">${viewHead(R)}${header}
      <div class="ww-banner me">🗳️ Wer ist ein Werwolf? Tippe deinen Verdacht an. Du kannst ihn noch ändern.</div>
      <div class="ww-board">${R.players.filter((id) => id !== S.me.id).map((id) => `<button class="ww-player pickable ${R.myVote === id ? 'on' : ''}" data-action="wwVote" data-id="${esc(id)}">${avatarHtml(playerById(id), 'sm')}<span class="ww-pname">${pname(id)}</span>${id === R.mayor ? '<span class="small muted">Bürgermeister</span>' : ''}</button>`).join('')}</div>
      ${secretCard(R)}
      ${progress}</div>`;
  }

  function rolesList(R) {
    const res = R.result;
    return `<div class="ww-roles">${R.players.map((id) => {
      const role = R.roles[id];
      const won = res.winners.includes(id);
      const votes = Object.values(res.votes || {}).filter((t) => t === id).length;
      return `<div class="ww-rolecard ww-role-${role} ${won ? 'won' : ''}">
        ${avatarHtml(playerById(id))}
        <div><b>${pname(id)}</b>${id === R.mayor ? ' 🎩' : ''}<div class="small">${roleName(R, role)}</div></div>
        <div class="ww-rolemeta">${votes ? `<span title="Stimmen">🗳️ ${votes}</span>` : ''}${res.target === id ? '<span title="Von den Werwölfen beschuldigt">🎯</span>' : ''}${won ? '<span class="ww-plus">+1</span>' : ''}</div>
      </div>`;
    }).join('')}</div>`;
  }

  function viewResult(R) {
    const res = R.result;
    const wolfWin = res.winner === 'wolf';
    const nextHint = S.me.isHost ? '' : `<div class="small muted center">${R.lastRound ? 'Gleich kommt die Wertung.' : 'Der Host startet die nächste Runde.'}</div>`;
    return `<div class="stack">
      ${viewHead(R)}
      <div class="ww-outcome ${wolfWin ? 'wolf' : 'dorf'}">
        <div class="ww-outcome-icon">${wolfWin ? '🐺' : '🏡'}</div>
        <div class="ww-outcome-title">${wolfWin ? 'Die Werwölfe gewinnen!' : 'Das Dorf gewinnt!'}</div>
        <div>${HOW[res.how] || ''}</div>
        <div class="small">Das Wort war <b>„${esc(R.word)}“</b> · ${R.log.length} ${R.log.length === 1 ? 'Antwort' : 'Antworten'} vom Bürgermeister</div>
      </div>
      ${rolesList(R)}
      ${nextHint}
    </div>`;
  }

  function viewFinal(R) {
    const st = R.standings;
    const best = st[0]?.points ?? 0;
    const rows = st.map((e, i) => `<div class="score-row" style="--team:var(--accent)"><span class="rank">${i + 1}.</span><span class="name">${avatarHtml(playerById(e.id), 'sm')} ${pname(e.id)}${e.points === best && best ? ' 🏆' : ''}</span><span class="pts">${e.points}</span></div>`).join('');
    const hist = (R.history || []).map((h, i) => `<div class="score-row" style="--team:${h.winner === 'wolf' ? 'var(--bad)' : 'var(--good)'}"><span class="rank">${i + 1}.</span><span class="name">${avatarHtml(playerById(h.mayor), 'sm')} „${esc(h.word)}“</span><span class="pts">${h.winner === 'wolf' ? '🐺' : '🏡'}</span></div>`).join('');
    const wolfWins = (R.history || []).filter((h) => h?.winner === 'wolf').length;
    const villageWins = (R.history || []).filter((h) => h?.winner === 'dorf').length;
    return `<div class="stack">
      <div class="center"><div style="font-size:3rem">🌄</div><h1>Das Dorf erwacht</h1>
        <p style="font-weight:800">Dorf ${villageWins} : ${wolfWins} Werwölfe</p></div>
      <div class="small muted" style="font-weight:800">Punkte (ein Punkt pro gewonnener Runde)</div>
      <div class="scoreboard">${rows}</div>
      <div class="small muted" style="font-weight:800">Die Runden</div>
      <div class="scoreboard">${hist}</div>
      ${S.me.isHost ? '' : '<div class="muted center">Der Host kann eine neue Partie starten.</div>'}
    </div>`;
  }

  function view() {
    const R = S.round;
    if (R.phase !== 'day') ww.target = null;
    if (R.phase !== 'hunt') ww.huntPick = null;
    const body = { word: viewWord, night: viewNight, day: viewDay, hunt: viewHunt, vote: viewVote, result: viewResult, final: viewFinal }[R.phase];
    return `<div class="ww ${isTv() ? 'ww-tv' : ''}">${body(R)}</div>`;
  }

  function hostbar() {
    const R = S.round;
    if (R.phase === 'final') return '<button class="btn primary" data-action="toLobby">Neue Partie (zur Lobby)</button>';
    if (R.phase === 'word') return '<button class="btn ghost" data-action="wwSkip">⏭ Anderer Bürgermeister</button><button class="btn pink" data-action="wwNext">🎲 Wort auslosen</button>';
    if (R.phase === 'night') return '<button class="btn ghost" data-action="wwSkip">⏭ Neu verteilen</button><button class="btn pink" data-action="wwNext">☀️ Tag beginnt</button>';
    if (R.phase === 'day') return '<button class="btn pink" data-action="wwNext">⏹ Tag beenden, abstimmen</button>';
    if (R.phase === 'hunt') return '<button class="btn pink" data-action="wwNext">⏭ Jagd beenden</button>';
    if (R.phase === 'vote') return '<button class="btn pink" data-action="wwNext">⏭ Abstimmung auswerten</button>';
    return `<button class="btn primary" data-action="wwNext">${R.lastRound ? '🏆 Zur Wertung' : 'Nächste Runde ▶︎'}</button>`;
  }

  gameViews.werwoerter = { settings: viewSettings, view, hostbar };

  // ---------- Eingaben ----------

  Object.assign(actions, {
    wwSeer: (el) => setGame({ seer: el.dataset.value === '1' }),
    wwPeek: () => { ww.peek = !ww.peek; render(); },
    wwChoose: (el) => act('choose', { index: Number(el.dataset.index) }),
    wwReady: () => act('ready'),
    wwTarget: (el) => { ww.target = el.dataset.id; render(); },
    wwGive: (el) => {
      if (!ww.target) return toast('Tippe zuerst an, wer gefragt hat.');
      act('give', { to: ww.target, token: el.dataset.token });
    },
    wwUndo: () => act('undo'),
    wwHuntPick: (el) => { ww.huntPick = el.dataset.id; act('pick', { id: el.dataset.id, lock: false }); },
    wwHuntLock: () => {
      const R = S.round;
      const mine = ww.huntPick || R.picks?.[S.me.id];
      if (!mine) return toast('Tippe zuerst an, wer die Seherin ist.');
      act('pick', { id: mine, lock: !R.locked.includes(S.me.id) });
    },
    wwVote: (el) => act('vote', { id: S.round.myVote === el.dataset.id ? null : el.dataset.id }),
    wwSkip: () => act('skip'),
    wwNext: () => act('next'),
  });

  app.addEventListener('change', (e) => {
    if (S?.game.id !== 'werwoerter') return;
    if (e.target.id === 'ww-rounds') setGame({ rounds: Number(e.target.value) });
    else if (e.target.id === 'ww-level') setGame({ level: e.target.value });
    else if (e.target.id === 'ww-time') setGame({ dayTime: Number(e.target.value) });
    else if (e.target.id === 'ww-wolves') setGame({ wolves: Number(e.target.value) });
    else if (e.target.id === 'ww-janein') setGame({ janein: Number(e.target.value) });
    else if (e.target.id === 'ww-choices') setGame({ choices: Number(e.target.value) });
  });
})();
