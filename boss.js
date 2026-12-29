'use strict';
/* ====== Boss-Kampf im Kamera-Zähler ======
   1 gezählte Wiederholung = 1 Schaden. Ziel: alle Lebenspunkte abziehen, bevor die Zeit abläuft
   (abschaltbar). Die Uhr startet erst mit der ersten Wiederholung.
   Hängt an den Ereignissen von camera.js (repcam:open, rep, reset, hold, close, picker). */
(function () {
  /* ---------- Spiellogik (ohne DOM) ----------
     Stand: { i: Nummer des aktuellen Bosses, dmg: angerechnete Wiederholungen, used: verbrauchte Kampfzeit in ms }.
     dmg darf über die Lebenspunkte hinausgehen: So nimmt „−1“ zuerst das Überzählen zurück
     und erst danach den Sieg. Der nächste Boss beginnt immer bei 0 Schaden. */
  var STORE = 'fit_boss', XP_STORE = 'fit_xp', BEST_STORE = 'fit_boss_best';
  var COMBO_MS = 4000;
  var BOSSES = [
    { id: 'tom', name: 'Trainee Tom', hp: 5 },
    { id: 'mia', name: 'Sprint-Mia', hp: 8 },
    { id: 'kemal', name: 'Coach Kemal', hp: 12 },
    { id: 'bruno', name: 'Bruno Beton', hp: 16 },
    { id: 'lena', name: 'Lena Blitz', hp: 20 },
    { id: 'viktor', name: 'Viktor Stahl', hp: 25 },
    { id: 'nora', name: 'Kommandantin Nora', hp: 30 },
    { id: 'titan', name: 'Der Champion', hp: 40 }
  ];
  function int(n) { return typeof n === 'number' && n >= 0 && n % 1 === 0; }
  function state(i, dmg, used) { return { i: i, dmg: dmg, used: used }; }
  function fresh() { return state(0, 0, 0); }
  function hpLeft(s) { return Math.max(0, BOSSES[s.i].hp - s.dmg); }
  function won(s) { return hpLeft(s) === 0; }
  function allDone(s) { return s.i === BOSSES.length - 1 && won(s); }
  function beaten(s) { return s.i + (won(s) ? 1 : 0); }
  // Ohne Schaden gibt es keinen laufenden Kampf, also auch keine verbrauchte Zeit
  function damage(s, delta) { var d = Math.max(0, s.dmg + delta); return state(s.i, d, d ? s.used || 0 : 0); }
  function resetCurrent(s) { return state(s.i, 0, 0); }
  // Nach einem Sieg zum nächsten Boss, nach dem letzten von vorn
  function next(s) {
    if (!won(s)) return s;
    return allDone(s) ? fresh() : state(s.i + 1, 0, 0);
  }
  function limit(i) { return (BOSSES[i].hp * 5 + 15) * 1000; }
  function timeLeft(s) { return Math.max(0, limit(s.i) - (s.used || 0)); }
  // Läuft die Uhr? Erst nach der ersten Wiederholung und nur bis zum Sieg
  function ticking(s) { return s.dmg > 0 && !won(s); }
  // Zeit verbrauchen. Abgelaufen: Der Boss steht wieder voll, over = true
  function tick(s, ms) {
    if (!ticking(s) || !(ms > 0)) return { state: s, over: false };
    var used = (s.used || 0) + ms;
    if (used >= limit(s.i)) return { state: resetCurrent(s), over: true };
    return { state: state(s.i, s.dmg, used), over: false };
  }
  // Kombo: Wiederholungen ohne längere Pause, nur zur Anzeige
  function combo(c, now) { return { n: c && now - c.at < COMBO_MS ? c.n + 1 : 1, at: now }; }
  function xpFor(i) { return BOSSES[i].hp * 10; }
  // Level n beginnt bei 50·(n−1)² XP
  function level(xp) {
    var n = Math.floor(Math.sqrt(xp / 50)) + 1, from = 50 * (n - 1) * (n - 1), to = 50 * n * n;
    return { level: n, xp: xp, need: to - xp, part: (xp - from) / (to - from) };
  }
  // Fehlender, gesperrter oder kaputter Speicher ergibt einen neuen Spielstand.
  // Alte Stände ohne „used“ bleiben gültig.
  function load(store) {
    try {
      var s = JSON.parse(store.getItem(STORE));
      if (s && int(s.i) && s.i < BOSSES.length && int(s.dmg)) {
        var used = typeof s.used === 'number' && s.used > 0 && s.used < limit(s.i) && s.dmg > 0 ? s.used : 0;
        return state(s.i, s.dmg, used);
      }
    } catch (x) { /* neu beginnen */ }
    return fresh();
  }
  function save(store, s) {
    try { store.setItem(STORE, JSON.stringify(state(s.i, s.dmg, Math.round(s.used || 0)))); } catch (x) { /* ohne Speicher weiter */ }
  }
  function loadXp(store) {
    try { var n = Number(store.getItem(XP_STORE)); return int(n) ? n : 0; } catch (x) { return 0; }
  }
  // Bosse 0 bis best−1 wurden schon einmal besiegt; bleibt auch nach „Neu starten“ erhalten
  function loadBest(store) {
    var n = 0;
    try { n = Number(store.getItem(BEST_STORE)); } catch (x) { /* ohne Speicher */ }
    return Math.max(int(n) && n <= BOSSES.length ? n : 0, beaten(load(store)));
  }
  function saveBest(store, n) { try { store.setItem(BEST_STORE, String(n)); } catch (x) { /* ohne Speicher weiter */ } }
  function saveXp(store, n) { try { store.setItem(XP_STORE, String(n)); } catch (x) { /* ohne Speicher weiter */ } }
  window.BossLogic = { BOSSES: BOSSES, COMBO_MS: COMBO_MS, fresh: fresh, hpLeft: hpLeft, won: won, allDone: allDone, beaten: beaten, damage: damage, resetCurrent: resetCurrent, next: next, limit: limit, timeLeft: timeLeft, ticking: ticking, tick: tick, combo: combo, xpFor: xpFor, level: level, load: load, save: save, loadXp: loadXp, saveXp: saveXp, loadBest: loadBest };

  /* ---------- Anzeige ---------- */
  var ON_KEY = 'fit_boss_on', TIME_KEY = 'fit_boss_time';
  var store = null, on = true, timeOn = true;
  try {
    store = window.localStorage;
    on = store.getItem(ON_KEY) !== 'off';        // Standard: an; ein ausdrückliches „aus“ bleibt
    timeOn = store.getItem(TIME_KEY) !== 'off';
  } catch (x) { /* ohne Speicher */ }
  var st = load(store), xp = loadXp(store), best = loadBest(store), bestBefore = best;
  // Revanche: Kampf gegen einen schon besiegten Boss. st ist dann nur der laufende Kampf,
  // der gespeicherte Stand (aktueller Gegner) bleibt unberührt; halbe XP.
  var replay = false, chosen = null;   // chosen: in der Auswahl angetippter Boss
  function persist() { if (!replay) save(store, st); }
  function gain(i) { return replay ? xpFor(i) / 2 : xpFor(i); }
  function rematch(i) { replay = true; st = state(i, 0, 0); }
  var open = false, held = false, over = false, clock = null, last = 0, chain = null;
  var duel = false;               // im Duell ruht der Boss-Kampf vollständig

  var wordT = null, wordN = 0, confettiT = null, preloaded = {};
  var pickLast = null, pickReps = null;

  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function announce(msg) { setText('#bossLive', msg); }
  function mmss(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }
  function sheet(b) { return 'assets/boss/' + b.id + '.webp'; }
  function face(b) { return 'assets/boss/' + b.id + '-face.webp'; }
  function preload(i) {
    var b = BOSSES[i];
    [sheet(b), face(b)].forEach(function (src) {
      if (preloaded[src]) return;
      var img = preloaded[src] = new Image();
      img.onerror = function () { delete preloaded[src]; };
      img.src = src;
    });
  }
  // Ersatz, falls ein Bild fehlt: neutrale Silhouette
  var SIL = '<svg class="sil" viewBox="0 0 40 50" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="20" cy="13" r="9"/><path d="M3 50c0-17 7-25 17-25s17 8 17 25z"/></svg>';
  function portrait(b) { return '<span class="face">' + SIL + '<img src="' + face(b) + '" alt="" width="160" height="160" onerror="this.remove()"></span>'; }
  function figure(b) {
    var el = $('#bossFig');
    el.innerHTML = '<div class="sprite"><img src="' + sheet(b) + '" alt="" draggable="false"></div>' + SIL + '<span class="silname">' + b.name + '</span>';
    el.classList.remove('noimg');
    el.querySelector('img').onerror = function () { el.classList.add('noimg'); };
  }
  function winText() {
    return allDone(st) && !replay ? 'Alle besiegt! Du hast alle ' + BOSSES.length + ' Bosse geschafft.' : 'Sieg! ' + BOSSES[st.i].name + ' ist besiegt.';
  }
  function paintToggles() {
    $$('.bosstoggle').forEach(function (t) {
      t.textContent = 'Boss-Kampf: ' + (on ? 'an' : 'aus');
      t.setAttribute('aria-pressed', on);
    });
    var t = $('#timeToggle');
    t.textContent = 'Zeitlimit: ' + (timeOn ? 'an' : 'aus');
    t.setAttribute('aria-pressed', timeOn);
  }
  function paintTime() {
    var el = $('#bossTime'), show = on && timeOn && !won(st);
    el.hidden = !show;
    if (!show) return;
    var left = over ? 0 : timeLeft(st);
    setText('#bossTime', mmss(left));
    el.classList.toggle('low', left <= 10000);
    el.classList.toggle('idle', !ticking(st) && !over);
  }
  function render() {
    paintToggles();
    $('#cam').classList.toggle('noboss', !on);
    $('#boss').hidden = !on;
    $('#bossStage').hidden = !on;
    $('#bossWin').hidden = !on || !won(st);
    $('#bossFail').hidden = !on || !over;
    if (!on) return;
    var b = BOSSES[st.i], hp = hpLeft(st);
    if ($('#bossFig').dataset.i !== String(st.i)) { figure(b); $('#bossFig').dataset.i = st.i; }
    setText('#bossName', b.name);
    setText('#bossHp', hp + ' / ' + b.hp);
    $('#bossFill').style.transform = 'scaleX(' + hp / b.hp + ')';
    var bar = $('#bossBar');
    bar.setAttribute('aria-valuemax', b.hp);
    bar.setAttribute('aria-valuenow', hp);
    bar.setAttribute('aria-valuetext', b.name + ': ' + hp + ' von ' + b.hp);
    $('#bossStage').classList.toggle('dead', hp === 0);
    if (hp === 0) {
      var l = level(xp);
      setText('#bossWinText', winText());
      setText('#bossWinXp', '+' + gain(st.i) + ' XP · Level ' + l.level);
      setText('#bossNext', allDone(replay ? load(store) : st) ? 'Neu starten' : 'Nächster Boss');
    }
    paintTime();
  }
  function sound(fn) { if (window.fitAudio && window.RepCam.soundOn()) fn(window.fitAudio); }
  function hit() {
    var el = $('#bossStage');
    el.classList.remove('hit');
    void el.offsetWidth;          // Animation neu starten
    el.classList.add('hit');
  }
  // Kurze große Einblendung: Trefferwort und/oder Kombo
  function word(text, n) {
    var el = $('#hitWord');
    clearTimeout(wordT);
    setText('#hitText', text);
    setText('#hitCombo', n > 1 ? 'KOMBO x' + n : '');
    el.classList.toggle('perfect', text === 'PERFEKT!');
    el.hidden = !text && n < 2;
    el.classList.remove('go');
    void el.offsetWidth;
    el.classList.add('go');
    wordT = setTimeout(function () { el.hidden = true; }, 900);
  }
  function hideWord() { clearTimeout(wordT); $('#hitWord').hidden = true; }
  function clearConfetti() { clearTimeout(confettiT); $('#confetti').innerHTML = ''; }
  function confetti() {
    var colors = ['#fbb50b', '#ffd75e', '#ffffff', '#22d3ee', '#fbb50b'], html = '';
    clearConfetti();
    for (var i = 0; i < 60; i++) {
      html += '<i style="left:' + Math.random() * 100 + '%;background:' + colors[i % colors.length] + ';animation-delay:' + Math.random() * 0.5 + 's;--dx:' + (Math.random() * 160 - 80) + 'px;--r:' + (Math.random() * 900 - 450) + 'deg"></i>';
    }
    $('#confetti').innerHTML = html;
    confettiT = setTimeout(clearConfetti, 3200);
  }

  /* ---------- Kampfuhr ---------- */
  // Verbucht die Zeit seit dem letzten Aufruf, außer die Uhr stand (Menü, Hintergrund, Kamerawechsel)
  function sync() {
    var now = performance.now(), ms = now - last;
    last = now;
    if (!open || held || !on || !timeOn || over) return;
    var r = tick(st, ms);
    st = r.state;
    if (r.over) {
      over = true; chain = null; hideWord();
      persist(); render();
      announce('Zeit um! ' + BOSSES[st.i].name + ' steht wieder voll.');
      sound(function (a) { a.tone(220, 0.25, 0, 'triangle'); a.tone(165, 0.4, 0.25, 'triangle'); });
    } else paintTime();
  }
  // Vorher gesperrte oder gewonnene Stände: weiter beim nächsten Gegner
  function advance() {
    if (!won(st)) return;
    st = next(st); save(store, st);
  }

  function onRep(ev) {
    if (duel) { if (ev.detail.praise && $('#duelCard').hidden) word(ev.detail.praise, 0); return; }
    var delta = ev.detail.delta, now = performance.now();
    sync();
    if (delta < 0) { chain = null; hideWord(); }
    else chain = combo(chain, now);
    var n = chain ? chain.n : 0;
    if (!on || over) { if (delta > 0) word(ev.detail.praise || '', n); return; }
    var before = st;
    st = damage(st, delta);
    var gained = won(st) && !won(before), lost = won(before) && !won(st);
    if (gained) { xp += gain(st.i); bestBefore = best; best = Math.max(best, st.i + 1); }
    if (lost) { xp = Math.max(0, xp - gain(st.i)); best = bestBefore; }
    if (gained || lost) { saveXp(store, xp); saveBest(store, best); }
    persist();
    render();
    if (hpLeft(st) < hpLeft(before)) {
      hit();
      word(gained ? 'K.O.!' : ev.detail.praise || ['TREFFER!', 'STARK!', 'WUCHT!', 'BÄM!'][wordN++ % 4], n);
      sound(function (a) { a.tone(190, 0.16, 0.05, 'triangle'); });
      if (gained) {
        announce(winText());
        confetti();
        sound(function (a) { [523, 659, 784, 1047].forEach(function (f, i) { a.tone(f, 0.22, 0.2 + i * 0.14); }); });
        if (st.i < BOSSES.length - 1) preload(st.i + 1);
      }
    } else {
      if (delta > 0) word('', n);
      if (lost) { announce(''); clearConfetti(); }
    }
  }
  // Neuer Versuch gegen denselben Boss
  function retry() {
    over = false; chain = null; announce(''); render();
    $('#camMore').focus({ preventScroll: true });
  }

  /* ---------- Kampfkarte im Auswahlblatt ---------- */
  function paintPicker() {
    var box = $('#pickFight');
    if (!box) return;
    box.hidden = !on;
    var cont = $('#pickList .pickcont');
    if (cont) cont.hidden = on;
    if (!on) { box.innerHTML = ''; return; }
    // Gewonnener Boss: Karte zeigt schon den nächsten (nach dem letzten: alle besiegt)
    var done = allDone(st), view = won(st) && !done ? next(st) : st;
    var again = chosen !== null, b = BOSSES[again ? chosen : view.i], l = level(xp);
    var ex = pickLast || 'liegestuetze';
    preload(again ? chosen : view.i);
    var row = BOSSES.map(function (o, i) {
      var now = !done && i === view.i, can = i < best, cls = now ? 'now' : can ? 'won' : 'locked';
      if (again ? i === chosen : now) cls += ' sel';
      var label = o.name + ': ' + (now ? 'aktueller Gegner' : can ? 'besiegt, nochmal kämpfen' : 'gesperrt');
      return '<li class="' + cls + '" title="' + label + '">' + (now || can
        ? '<button type="button" data-boss="' + i + '" aria-label="' + label + '" aria-pressed="' + (again ? i === chosen : now) + '">' + portrait(o) + '</button>'
        : portrait(o) + '<span class="sronly">' + label + '</span>') + '</li>';

    }).join('');
    box.innerHTML = '<div class="fightcard">' + portrait(b) +
      '<div class="fightinfo"><small>' + (again ? 'Revanche · halbe XP' : 'Boss ' + (view.i + 1) + ' von ' + BOSSES.length) + '</small><b>' + b.name + '</b>' +
      '<span>' + b.hp + ' Leben' + (timeOn ? ' · ' + mmss(limit(again ? chosen : view.i)) + ' min' : ' · ohne Zeitlimit') + '</span></div>' +
      '<button type="button" class="gamebtn pickgo" data-ex="' + ex + '"' + (pickReps ? ' data-reps="' + esc(pickReps) + '"' : '') + '>Kämpfen<small>' + esc(EXBYID[ex].name) + '</small></button></div>' +
      '<div class="xpline"><b>Level ' + l.level + '</b><span>' + l.xp + ' XP · noch ' + l.need + ' bis Level ' + (l.level + 1) + '</span></div>' +
      '<div class="xpbar" aria-hidden="true"><span style="transform:scaleX(' + l.part + ')"></span></div>' +
      (best ? '<p class="hint center">' + (done ? 'Alle besiegt! ' : '') + 'Tippe auf einen besiegten Boss, um nochmal gegen ihn zu kämpfen.</p>' : '') +
      '<ol class="bossrow" aria-label="Alle Bosse">' + row + '</ol>';
  }

  document.addEventListener('repcam:picker', function (ev) {
    replay = false; st = load(store); xp = loadXp(store); best = loadBest(store);
    chosen = allDone(st) ? st.i : null;      // alle besiegt: Revanche gegen den letzten vorschlagen
    pickLast = ev.detail.exId; pickReps = ev.detail.reps;
    paintPicker();
  });
  $('#pickFight').addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-boss]');
    if (!t) return;
    var i = Number(t.dataset.boss);
    chosen = !allDone(st) && i === (won(st) ? next(st) : st).i ? null : i;
    paintPicker();
    $('#pickFight [data-boss="' + i + '"]').focus({ preventScroll: true });
  });
  document.addEventListener('repcam:rep', onRep);
  document.addEventListener('repcam:reset', function () {
    if (duel) return;
    chain = null; hideWord();

    if (!on) return;
    over = false; st = resetCurrent(st); persist(); announce(''); clearConfetti(); render();
  });
  document.addEventListener('repcam:open', function (ev) {
    duel = ev.detail.mode === 'duel';
    if (duel) {
      ['#boss', '#bossStage', '#bossWin', '#bossFail'].forEach(function (s) { $(s).hidden = true; });
      clearConfetti(); hideWord();
      return;
    }
    replay = false; st = load(store); xp = loadXp(store); best = bestBefore = loadBest(store);
    if (on && chosen !== null) rematch(chosen); else advance();
    chosen = null;
    open = true; held = false; over = false; chain = null;
    last = performance.now();
    clearInterval(clock); clock = setInterval(sync, 200);
    $('#bossStage').classList.remove('hit'); $('#bossFig').dataset.i = '';
    announce(''); hideWord(); render(); preload(st.i);
  });
  document.addEventListener('repcam:hold', function (ev) {
    sync();                       // bis hierher mit dem alten Zustand abrechnen
    held = ev.detail.on;
    if (held && open) persist();
  });
  document.addEventListener('repcam:close', function () {
    sync();
    if (open) persist();
    open = false; replay = false; over = false;
    clearInterval(clock); clock = null;
    clearConfetti(); hideWord();
  });
  $$('.bosstoggle').forEach(function (t) {
    t.addEventListener('click', function () {
      sync();
      on = !on; over = false;
      try { store.setItem(ON_KEY, on ? 'on' : 'off'); } catch (x) { /* ohne Speicher */ }
      render(); paintPicker();
    });
  });
  $('#timeToggle').addEventListener('click', function () {
    sync();
    timeOn = !timeOn; over = false;
    st = state(st.i, st.dmg, 0); persist();
    try { store.setItem(TIME_KEY, timeOn ? 'on' : 'off'); } catch (x) { /* ohne Speicher */ }
    render();
  });
  paintToggles();
  $('#bossNext').addEventListener('click', function () {
    // Nach einer Revanche geht es beim aktuellen Gegner weiter
    if (replay) { replay = false; st = load(store); advance(); } else { st = next(st); persist(); }
    begin('Neuer Gegner: ');
  });
  $('#bossAgain').addEventListener('click', function () { rematch(st.i); begin('Revanche: '); });
  function begin(text) {
    over = false; chain = null; bestBefore = best;
    clearConfetti(); hideWord(); render(); preload(st.i);
    announce(text + BOSSES[st.i].name + ', ' + hpLeft(st) + ' Lebenspunkte.');
    $('#camMore').focus({ preventScroll: true });
  }
  $('#bossRetry').addEventListener('click', retry);
})();
