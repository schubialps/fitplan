'use strict';
/* ====== Duell: 60 Sekunden, mehr Wiederholungen gewinnt ======
   Gegner ist ein echter Spieler, falls ein Anbieter registriert ist, sonst ein Bot (immer als Bot
   gekennzeichnet). Noch gibt es keinen Anbieter und keinen Server.

   Vertrag für einen Anbieter (window.FitNet, vor oder nach dem Laden gesetzt):
     FitNet.available()                          -> true, wenn gerade gesucht werden kann
     FitNet.find({ex, rating, name}, timeoutMs)  -> Promise auf match oder null (dann Bot)
   match:
     opponent {name, rating}
     ready()        -> Promise; löst auf, wenn beide bereit sind (dann startet der Countdown)
     sendCount(n)   eigener Zwischenstand        onCount(cb)   Stand des Gegners, cb(n)
     finish(n)      eigener Endstand             onFinish(cb)  Endstand des Gegners, cb(n)
     leave()        Kampf verlassen              onLeave(cb)   Gegner ist weg (du gewinnst) */
(function () {
  var DURATION = 60000, FIND_MS = 12000, WAIT_END_MS = 5000;

  /* ---------- Logik ohne DOM ---------- */
  // Wie viele Wiederholungen je Übung im Vergleich zu Liegestützen üblich sind
  var FACTORS = {
    liegestuetze: 1, knie_liegestuetze: 1.15, diamant: 0.7, liegestuetze_erhoeht: 1.1, liegestuetze_fuesse_hoch: 0.8,
    pike: 0.6, sphinx: 0.7, boden_dips: 0.9, dips_erhoeht: 0.85, klimmzug_hochbett: 0.25, klimmzug_hochbett_untergriff: 0.28,
    klimmzug_beinhilfe: 0.45, schraeg_rudern_bett: 0.55, kniebeuge_kg: 1.1, sprungkniebeuge: 0.8, ausfallschritt: 0.9,
    bulgarisch: 0.7, glutebridge: 1.1, hipthrust_erhoeht: 0.9, fersenbruecke: 0.9, bruecke_einbeinig: 0.8, donkeykick: 1,
    birddog: 0.55, deadbug: 0.65, goodmorning: 0.75, kreuzheben_einbein: 0.6, beinheben_liegend: 0.6, knieheben_hang: 0.5, crunch: 1.1
  };
  function skill(rating) { return Math.max(0, Math.min(1, (rating - 600) / 1600)); }
  // Tempo-Verlauf über die Minute je Stil (x = 0..1)
  function pace(style, x, chunks) {
    if (style === 's') return 1.9 - 1.6 * x;                       // Sprinter: schnell los, stark nachlassend
    if (style === 'f') return x < 0.75 ? 0.85 : 1.55;              // Endspurt
    if (style === 'w') return chunks[Math.min(9, Math.floor(x * 10))];
    return 1;
  }
  // Zeitpunkte (ms ab Start) aller Wiederholungen eines Bots, vor dem Kampf erzeugt
  function schedule(bot, ex, rnd) {
    rnd = rnd || Math.random;
    var s = skill(bot.rating);
    var form = 0.9 + 0.2 * rnd();
    var n = Math.max(1, Math.round((9 + 47 * s) * (FACTORS[ex] || 0.8) * form));
    var tired = 0.35 * (1 - s), chunks = [], sum = [0], i, steps = 120;
    for (i = 0; i < 10; i++) chunks.push(0.35 + 1.3 * rnd());
    for (i = 0; i < steps; i++) {
      var x = (i + 0.5) / steps;
      sum.push(sum[i] + pace(bot.style, x, chunks) * (1 - tired * x));
    }
    var times = [], last = 0, j = 0;
    for (i = 0; i < n; i++) {
      var goal = sum[steps] * (i + 0.6 + 0.3 * (rnd() - 0.5)) / (n + 0.2);
      while (j < steps - 1 && sum[j + 1] < goal) j++;
      var t = (j + (goal - sum[j]) / (sum[j + 1] - sum[j])) / steps * DURATION;
      t = Math.round(Math.max(t, last + 600, 900));
      if (t >= DURATION) break;
      times.push(t); last = t;
    }
    return times;
  }
  function countAt(times, ms) {
    var n = 0;
    while (n < times.length && times[n] <= ms) n++;
    return n;
  }
  // Einer der fünf Bots, deren Wertung der eigenen am nächsten liegt; nie zweimal derselbe hintereinander
  function pickOpponent(rating, lastId, rnd) {
    var list = window.RankLogic.BOTS.filter(function (b) { return b.id !== lastId; });
    list.sort(function (a, b) { return Math.abs(a.rating - rating) - Math.abs(b.rating - rating); });
    return list[Math.min(4, Math.floor((rnd || Math.random)() * 5))];
  }
  function outcome(me, them) { return me > them ? 1 : me < them ? 0 : 0.5; }
  window.DuelLogic = { DURATION: DURATION, FIND_MS: FIND_MS, FACTORS: FACTORS, schedule: schedule, countAt: countAt, pickOpponent: pickOpponent, outcome: outcome };

  /* ---------- Ablauf und Anzeige ---------- */
  var R = window.RankLogic, store = R.store, EX_KEY = 'fit_duelex';
  // lobby | search | intro | ready | count | fight | wait | result
  var d = { phase: 'lobby', ex: 'liegestuetze' };
  var tick = null, searchNo = 0, lastRes = null;

  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function say(msg) { setText('#duelLive', msg); }
  function beep(f, len) { if (window.fitAudio && window.RepCam.soundOn()) window.fitAudio.tone(f, len || 0.15); }
  function exercises() { return EXERCISES.filter(function (e) { return window.RepCam.configs[e.id] && !e.timed; }); }
  function net() {
    try { return window.FitNet && window.FitNet.available() ? window.FitNet : null; } catch (x) { return null; }
  }
  function me() { return { name: R.loadName(store), rating: R.load(store).rating }; }
  function botTag(isBot) { return isBot ? ' <span class="botbadge">Bot</span>' : ''; }
  function player(name, rating, isBot) {
    var rank = R.rankFor(rating);
    return '<div class="vsplayer">' + R.badge(rank, 72) + '<b>' + esc(name) + '</b>' + botTag(isBot) + '<span>' + rank.label + '</span><span class="gold">' + rating + ' Punkte</span></div>';
  }
  function safe(fn) { try { fn(); } catch (x) { console.warn('Duell-Anbieter:', x); } }
  function leave() { if (d.match) { var m = d.match; d.match = null; safe(function () { m.leave(); }); } }
  function stopTick() { clearInterval(tick); tick = null; }

  function lobbyHtml() {
    var rank = R.rankFor(R.load(store).rating);
    var opts = exercises().map(function (e) { return '<option value="' + e.id + '"' + (e.id === d.ex ? ' selected' : '') + '>' + esc(e.name) + '</option>'; }).join('');
    return '<div class="card hero">' + R.badge(rank, 64) + '<div><b>' + rank.label + '</b><span>' + R.load(store).rating + ' Punkte</span></div></div>' +
      (d.note ? '<p class="card notice" role="status">' + esc(d.note) + '</p>' : '') +
      '<div class="card stack"><label>Übung<select id="duelEx">' + opts + '</select></label>' +
      '<p class="hint">60 Sekunden. Wer mehr Wiederholungen schafft, gewinnt. Die Kamera zählt mit.</p>' +
      '<p class="hint">' + (net() ? 'Zuerst wird ein echter Spieler gesucht. Findet sich keiner, spielst du gegen einen Bot.' : 'Online-Gegner sind noch nicht eingerichtet, du spielst gegen Bots.') + '</p>' +
      '<button type="button" class="btn primary big" id="duelSearch">Gegner suchen</button></div>';
  }
  function searchHtml() {
    return '<div class="card stack center"><span class="spinner" aria-hidden="true"></span><h2>Suche Spieler …</h2>' +
      '<p class="hint">Bis zu 12 Sekunden. Findet sich niemand, kommt ein Bot.</p>' +
      '<button type="button" class="btn big" id="duelCancel">Abbrechen</button></div>';
  }
  function introHtml() {
    var m = me();
    return '<div class="card hot stack center"><h2 tabindex="-1" id="duelHead">' + esc(EXBYID[d.ex].name) + ' · 60 s</h2>' +
      '<div class="versus">' + player(m.name, m.rating, false) + '<strong>VS</strong>' + player(d.opp.name, d.opp.rating, !d.match) + '</div>' +
      (d.match ? '' : '<p class="hint">Dein Gegner ist ein Bot, kein Mensch.</p>') +
      '<button type="button" class="btn primary big" id="duelGo">Kamera öffnen</button>' +
      '<button type="button" class="btn big" id="duelBack">Zurück</button></div>';
  }
  function resultHtml() {
    var r = lastRes;
    var title = r.score === 1 ? 'Sieg!' : r.score === 0 ? 'Niederlage' : 'Unentschieden';
    var pts = !r.rated ? 'Ohne Wertung' : (r.delta > 0 ? '+' : '') + r.delta + ' Punkte';
    var note = r.left ? 'Dein Gegner hat den Kampf verlassen.' : r.aborted ? 'Du hast den Kampf abgebrochen.' : '';
    return '<div class="card hot stack center result ' + (r.score === 1 ? 'win' : r.score === 0 ? 'loss' : '') + '">' +
      '<h2 tabindex="-1" id="duelHead">' + title + '</h2>' + (note ? '<p class="hint">' + note + '</p>' : '') +
      '<div class="scores"><div><span>' + esc(me().name) + '</span><b>' + r.me + '</b></div><div><span>' + esc(r.opp) + botTag(r.bot) + '</span><b>' + r.them + '</b></div></div>' +
      '<p class="points">' + pts + '</p>' +
      (r.form == null ? '' : '<p>Ausführung im Schnitt: <b>' + r.form + ' %</b></p>') +
      (r.rated ? '' : '<p class="hint">Du hast von Hand gezählt. Keine Punkte, kein Rekord.</p>') +
      (r.promoted ? '<p class="promo">Aufstieg! Du bist jetzt ' + r.after.label + '.</p>' : r.demoted ? '<p class="hint">Abgestiegen auf ' + r.after.label + '.</p>' : '') +
      (r.record ? '<p class="promo">Neuer Rekord: ' + r.me + ' Wiederholungen!</p>' : '') +
      '<div class="hero">' + R.badge(r.after, 56) + '<div><b>' + r.after.label + '</b><span>' + r.rating + ' Punkte</span></div></div>' +
      '<button type="button" class="btn primary big" id="duelAgain">Nochmal</button>' +
      '<button type="button" class="btn big" id="duelDone">Fertig</button></div>';
  }
  function render(focus) {
    var box = $('#duelBody');
    var p = d.phase;
    box.innerHTML = p === 'search' ? searchHtml() : p === 'intro' ? introHtml() : p === 'result' ? resultHtml() : lobbyHtml();
    if (focus) {
      var el = $('#duelHead', box) || $('#duelCancel', box);
      if (el) el.focus({ preventScroll: true });
    }
  }
  function toLobby(note) {
    stopTick(); leave(); searchNo++;
    d = { phase: 'lobby', ex: d.ex, note: note || '' };
    render();
  }

  /* ---------- Suche ---------- */
  function botIntro() {
    d.match = null;
    d.opp = pickOpponent(R.load(store).rating, R.load(store).lastBot);
    d.phase = 'intro'; render(true);
  }
  function search() {
    d.note = '';
    var provider = net();
    if (!provider) { botIntro(); return; }
    var no = ++searchNo, done = false, m = me();
    d.phase = 'search'; render(true);
    function end(match) {
      if (no !== searchNo || done) { if (match) safe(function () { match.leave(); }); return; }   // abgebrochen oder zu spät
      done = true; clearTimeout(timer);
      if (!match || !match.opponent) { botIntro(); return; }
      d.match = match;
      d.opp = { name: R.cleanName(match.opponent.name) || 'Gegner', rating: Math.max(0, Math.round(+match.opponent.rating) || R.START) };
      d.them = 0; d.theirEnd = null;
      safe(function () {
        match.onCount(function (n) { if (d.match === match) { d.them = Math.max(0, Math.round(+n) || 0); paintHud(); } });
        match.onFinish(function (n) { if (d.match === match) { d.theirEnd = Math.max(0, Math.round(+n) || 0); if (d.phase === 'wait') finish({}); } });
        match.onLeave(function () { if (d.match === match) opponentLeft(); });
      });
      d.phase = 'intro'; render(true);
    }
    var timer = setTimeout(function () { end(null); }, FIND_MS);
    try {
      provider.find({ ex: d.ex, rating: m.rating, name: m.name }, FIND_MS).then(end, function () { end(null); });
    } catch (x) { end(null); }
  }
  function opponentLeft() {
    d.match = null;
    if (d.phase === 'fight' || d.phase === 'wait') finish({ left: true });
    else {
      if (window.RepCam.info().open) { d.phase = 'lobby'; window.RepCam.close(); }
      toLobby('Dein Gegner ist gegangen. Der Kampf zählt nicht.');
    }
  }

  /* ---------- Kamera, Countdown, Kampf ---------- */
  function openCamera() {
    d.phase = 'ready';
    d.times = d.match ? null : schedule(d.opp, d.ex);
    d.mine = 0; d.manual = false; d.them = 0; d.theirEnd = null; d.go = false; d.lastSec = null;
    window.RepCam.open(d.ex, null, $('#duelGo'), { mode: 'duel' });
    $('#duelHud').hidden = false; $('#duelCard').hidden = false;
    $('#duelOpp').innerHTML = esc(d.opp.name) + botTag(!d.match);
    $('#duelMe').textContent = me().name;
    $('#duelLos').hidden = false;
    setText('#duelCount', '');
    setText('#duelInfo', 'Stell dich auf. Es geht los, sobald die Kamera bereit ist.');
    setText('#duelWarn', 'Schließen vor dem Start zählt nicht.');
    paintHud();
    stopTick(); tick = setInterval(step, 100);
  }
  // Bereit: mit echtem Gegner erst auf ihn warten, dann läuft der Countdown
  function ready(seconds) {
    if (d.phase !== 'ready' || d.go) return;
    d.go = true;
    $('#duelLos').hidden = true;
    var start = function () {
      d.phase = 'count'; d.countEnd = Date.now() + seconds * 1000;
      setText('#duelInfo', 'Gleich geht’s los');
      step();
    };
    var match = d.match;
    if (!match) { start(); return; }
    setText('#duelInfo', 'Warte auf deinen Gegner …');
    var next = function () { if (d.match === match && d.phase === 'ready') start(); };
    try { Promise.resolve(match.ready()).then(next, function () { if (d.match === match) opponentLeft(); }); } catch (x) { next(); }
  }
  function startFight() {
    d.phase = 'fight'; d.start = Date.now(); d.mine = 0; d.manual = false;
    window.RepCam.resetCount();
    $('#duelCard').hidden = true;
    setText('#duelWarn', 'Schließen = Niederlage');
    say('Los!'); beep(1175, 0.4);
    paintHud();
  }
  function step() {
    var now = Date.now();
    if (d.phase === 'ready' && !d.go) {
      var info = window.RepCam.info();
      if (info.live && info.model) ready(8);
    } else if (d.phase === 'count') {
      var sec = Math.ceil((d.countEnd - now) / 1000);
      if (sec <= 0) { startFight(); return; }
      if (sec !== d.lastSec) { d.lastSec = sec; setText('#duelCount', String(sec)); if (sec <= 3) { beep(880); say(String(sec)); } }
    } else if (d.phase === 'fight') {
      if (now - d.start >= DURATION) { timeUp(); return; }
      paintHud();
    } else if (d.phase === 'wait' && now >= d.waitEnd) finish({});
  }
  function elapsed() { return d.phase === 'fight' ? Math.min(DURATION, Date.now() - d.start) : d.phase === 'ready' || d.phase === 'count' ? 0 : DURATION; }
  function theirCount() {
    if (d.times) return countAt(d.times, elapsed());
    return d.theirEnd != null ? d.theirEnd : d.them;
  }
  function paintHud() {
    if ($('#duelHud').hidden) return;
    var mine = d.mine, them = theirCount(), left = Math.ceil((DURATION - elapsed()) / 1000);
    setText('#duelMine', String(mine));
    setText('#duelTheirs', String(them));
    setText('#duelTime', Math.floor(left / 60) + ':' + (left % 60 < 10 ? '0' : '') + left % 60);
    $('#duelTime').classList.toggle('low', d.phase === 'fight' && left <= 10);
    var share = mine + them ? mine / (mine + them) : 0.5;
    $('#duelFill').style.width = Math.round(share * 100) + '%';
    setText('#duelLead', mine > them ? 'Du führst' : mine < them ? d.opp.name + ' führt' : 'Gleichstand');
    $('#duelUnrated').hidden = !d.manual;
    if (d.phase === 'fight' && left === 10 && !d.said10) { d.said10 = true; say('Noch 10 Sekunden'); }
  }
  function timeUp(closing) {
    d.phase = 'wait';

    var match = d.match;
    say('Zeit um!'); beep(523, 0.5);
    if (match) safe(function () { match.finish(d.mine); });
    if (!match || d.theirEnd != null || closing) { finish({ closing: closing }); return; }

    d.waitEnd = Date.now() + WAIT_END_MS;
    d.card = true;
    $('#duelCard').hidden = false; $('#duelLos').hidden = true;
    setText('#duelCount', ''); setText('#duelInfo', 'Zeit um! Warte auf den Endstand …');
  }
  // o: { left: Gegner weg, aborted: selbst abgebrochen, closing: die Kamera schließt gerade schon }

  function finish(o) {
    if (d.phase !== 'fight' && d.phase !== 'wait') return;
    var them = theirCount(), mine = d.mine;
    var score = o.left ? 1 : o.aborted ? 0 : outcome(mine, them);
    var res = R.applyResult(R.load(store), {
      score: score, oppRating: d.opp.rating, rated: !d.manual, record: !o.aborted,
      ex: d.ex, me: mine, them: them, opp: d.opp.name, bot: !!d.times, botId: d.times ? d.opp.id : '', at: Date.now()
    });
    R.save(store, res.state);
    lastRes = {
      score: score, me: mine, them: them, opp: d.opp.name, bot: !!d.times, rated: !d.manual, delta: res.delta, rating: res.state.rating,
      after: res.after, promoted: res.promoted, demoted: res.demoted, record: res.record, left: o.left, aborted: o.aborted, form: window.RepCam.formAvg()
    };
    stopTick();
    if (o.aborted) leave(); else d.match = null;
    d.phase = 'result';
    var show = function () {
      showView('fight');
      render(true);
      document.dispatchEvent(new CustomEvent('fit:data'));
    };
    // Während des Schließens ist die Seite noch gesperrt (inert): erst danach zeigen und fokussieren
    if (o.closing) { setTimeout(show, 0); return; }
    if (window.RepCam.info().open) window.RepCam.close();
    show();

  }

  document.addEventListener('repcam:rep', function (ev) {
    if (d.phase !== 'fight') return;
    if (Date.now() - d.start >= DURATION) return;
    if (ev.detail.manual) d.manual = true;
    d.mine = ev.detail.count;
    if (d.match) safe(function () { d.match.sendCount(d.mine); });
    paintHud();
  });
  // Schließen der Kamera: im Kampf eine Niederlage, davor zählt nichts
  document.addEventListener('repcam:close', function () {
    var p = d.phase;
    $('#duelHud').hidden = true; $('#duelCard').hidden = true;
    if (p === 'fight') { if (Date.now() - d.start >= DURATION) timeUp(true); else finish({ aborted: true, closing: true }); }
    else if (p === 'wait') finish({ closing: true });

    else if (p === 'ready' || p === 'count') toLobby('Vor dem Start abgebrochen. Das zählt nicht.');
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      // Der Countdown darf nicht unbemerkt ablaufen
      if (d.phase === 'count') {
        d.phase = 'ready'; d.go = false; d.lastSec = null;
        $('#duelLos').hidden = false; setText('#duelCount', ''); setText('#duelInfo', 'Countdown angehalten.');
      }
    } else if (tick) step();
  });
  $('#duelLos').addEventListener('click', function () {
    if (window.fitAudio) window.fitAudio.unlock();
    ready(5);
    $('#camMore').focus({ preventScroll: true });
  });
  $('#duelBody').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'duelSearch') search();
    else if (b.id === 'duelCancel' || b.id === 'duelBack' || b.id === 'duelDone') toLobby();
    else if (b.id === 'duelGo') openCamera();
    else if (b.id === 'duelAgain') { d = { phase: 'lobby', ex: d.ex, note: '' }; search(); }
  });
  $('#duelBody').addEventListener('change', function (ev) {
    if (ev.target.id !== 'duelEx') return;
    d.ex = ev.target.value;
    try { store.setItem(EX_KEY, d.ex); } catch (x) { /* ohne Speicher */ }
  });
  document.addEventListener('fit:view', function (ev) {
    if (ev.detail.view === 'fight') { if (d.phase === 'lobby') render(); }
    else if (d.phase === 'search' || d.phase === 'intro' || d.phase === 'result') toLobby();
  });
  document.addEventListener('DOMContentLoaded', function () {
    try { var id = store.getItem(EX_KEY); if (exercises().some(function (e) { return e.id === id; })) d.ex = id; } catch (x) { /* Standard */ }
    render();
  });
  window.DuelUI = {
    reset: function () { if (d.phase === 'lobby' || d.phase === 'result') toLobby(); },
    state: function () { return { phase: d.phase, ex: d.ex, mine: d.mine, theirs: d.opp ? theirCount() : 0, manual: !!d.manual, bot: !!d.times, opp: d.opp ? d.opp.name : '' }; }
  };
})();
