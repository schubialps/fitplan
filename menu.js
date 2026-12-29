'use strict';
/* ====== Menü: Start, Rang, Profil und die Aktionsreihe ====== */
(function () {
  var R = window.RankLogic, store = R.store;
  var seg = 'rank', range = 'day', view = 'home', resetArmed = null;

  function name() { return R.loadName(store); }
  function pct(part) { return Math.round(part * 100) + '%'; }
  function bar(part, label) {
    return '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(part * 100) + '" aria-label="' + label + '"><span style="width:' + pct(part) + '"></span></div>';
  }
  function rankCard(s, extra) {
    var r = R.rankFor(s.rating);
    var rest = r.next ? r.need + ' Punkte bis ' + r.next.label : 'Höchster Rang erreicht';
    return '<div class="card hot rankcard">' + R.badge(r, 72) + '<div><b>' + r.label + '</b><span class="gold">' + s.rating + ' Punkte</span></div>' +
      '<div class="rankbar">' + bar(r.part, 'Fortschritt zum nächsten Rang') + '<small>' + rest + '</small></div>' + (extra || '') + '</div>';
  }
  function stat(value, label) { return '<div class="card stat"><b>' + value + '</b><span>' + label + '</span></div>'; }
  function exName(id) { return EXBYID[id] ? EXBYID[id].name : 'Übung'; }

  /* ---------- Start ---------- */
  var ICONS = {
    fight: '<path d="M5 4l12 12M19 4L7 16M4 17l3 3M20 17l-3 3M5 4v4l3-1zM19 4v4l-3-1z"/>',
    boss: '<path d="M4 8l4 3 4-6 4 6 4-3-2 11H6z"/>',
    plan: '<path d="M6 4h12v17H6zM9 3h6v3H9zM9 11h6M9 15h6"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 13V8M9 2h6"/>',
    lib: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>'
  };
  function homeTile(go, title, sub) {
    return '<button type="button" class="hometile' + (go === 'fight' ? ' wide' : '') + '" data-go="' + go + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[go] + '</svg><b>' + title + '</b><small>' + sub + '</small></button>';
  }
  function paintHome() {
    var s = R.load(store), st = R.loadStats(store), now = new Date(), h = now.getHours();
    var hello = h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
    var who = name() === 'Du' ? '' : ', ' + esc(name());
    $('#homeBody').innerHTML = '<h1>' + hello + who + '</h1><p class="slogan">Jede Wiederholung zählt.</p>' +
      rankCard(s) +
      '<div class="stats">' + stat(R.streak(st, now), 'Tage in Folge') + stat(Object.keys(st.days).length, 'Trainingstage') + stat(st.days[R.dayKey(now)] || 0, 'Wdh. heute') + '</div>' +
      '<div class="hometiles">' + homeTile('fight', 'Kampf', 'Duell über 60 Sekunden') + homeTile('boss', 'Boss-Kampf', 'Jede Wiederholung trifft') +
      homeTile('plan', 'Plan', 'Trainingsplan') + homeTile('timer', 'Timer', 'Stoppuhr, Countdown') + homeTile('lib', 'Übungen', EXERCISES.length + ' Anleitungen') + '</div>';
  }

  /* ---------- Rang ---------- */
  var SEGS = [['rank', '⚔️', 'Kampf-Rang'], ['board', '🏆', 'Bestenliste'], ['rec', '⭐', 'Rekorde']];
  function historyRow(h) {
    var word = h.score === 1 ? 'Sieg' : h.score === 0 ? 'Niederlage' : 'Remis';
    var cls = h.score === 1 ? 'win' : h.score === 0 ? 'loss' : '';
    var pts = !h.rated ? 'ohne Wertung' : (h.delta > 0 ? '+' : '') + h.delta;
    return '<li><span class="res ' + cls + '">' + word + '</span><span class="who"><b>' + esc(h.opp) + (h.bot ? ' <span class="botbadge">Bot</span>' : '') + '</b><small>' + esc(exName(h.ex)) + ' · ' + (+h.me || 0) + ' : ' + (+h.them || 0) + '</small></span><span class="val">' + pts + '</span></li>';
  }
  // Alle Ränge als Treppe, der eigene ist hervorgehoben
  function ladder(rating) {
    var mine = R.rankFor(rating).index;
    return '<h2>Alle Ränge</h2><ol class="ladder">' + R.RANKS.map(function (x, i) {
      var r = R.rankFor(x[3]), state = i === mine ? 'me' : i > mine ? 'locked' : '';
      return '<li class="' + state + '"' + (i === mine ? ' aria-current="true"' : '') + '>' + R.badge(r, 48) + '<b>' + r.label + '</b><small>ab ' + r.from + ' Punkten</small>' +
        (i === mine ? '<span class="here">Du bist hier</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }
  function rankPane() {
    var s = R.load(store);
    return rankCard(s) +
      '<div class="stats">' + stat(s.w, 'Siege') + stat(s.l, 'Niederlagen') + stat(s.d, 'Remis') + '</div>' + ladder(s.rating) +
      '<h2>Letzte Kämpfe</h2>' + (s.history.length ? '<ul class="list">' + s.history.map(historyRow).join('') + '</ul>' : '<p class="empty">Noch keine Kämpfe. Such dir unten einen Gegner.</p>');
  }
  var RANGES = [['day', 'Heute'], ['week', 'Woche'], ['all', 'Gesamt'], ['rating', 'Wertung']];
  function boardPane() {
    var s = R.load(store), st = R.loadStats(store), now = new Date();
    var reps = range === 'day' ? st.days[R.dayKey(now)] || 0 : range === 'week' ? R.weekSum(st, now) : st.total;
    var b = R.board(range, { name: name(), rating: s.rating, reps: reps }, now);
    var unit = range === 'rating' ? 'Pkt.' : 'Wdh.';
    var next = b.above ? b.need + ' ' + unit + ' bis Platz ' + b.above.place : 'Du bist auf Platz 1!';
    var pills = '<div class="pills" role="group" aria-label="Zeitraum">' + RANGES.map(function (r) {
      return '<button type="button" class="chip' + (r[0] === range ? ' on' : '') + '" data-range="' + r[0] + '" aria-pressed="' + (r[0] === range) + '">' + r[1] + '</button>';
    }).join('') + '</div>';
    var mine = '<div class="card hot mecard"><div class="metop"><div><b>' + esc(b.me.name) + '</b><span class="gold">' + b.me.value + ' ' + unit + '</span></div>' +
      '<p class="place"><strong>#' + b.me.place + '</strong> / ' + b.rows.length + '</p></div>' + bar(b.part, 'Abstand zum nächsten Platz') + '<small>' + next + '</small></div>';
    var medals = ['🥇', '🥈', '🥉'];
    var rows = '<ol class="list board">' + b.rows.map(function (r) {
      return '<li' + (r.me ? ' class="me" aria-current="true"' : '') + '><span class="place">' + (medals[r.place - 1] || r.place) + '</span>' +
        '<span class="who"><b>' + esc(r.name) + (r.me ? '' : ' <span class="botbadge">Bot</span>') + '</b><small>' + R.rankFor(r.rating).label + (range === 'rating' ? '' : ' · ' + r.rating + ' Pkt.') + '</small></span>' +
        '<span class="val">' + r.value + ' <small>' + unit + '</small></span></li>';
    }).join('') + '</ol>';
    return pills + '<p class="hint center">Du und die Bots. Die Werte der Bots sind erzeugt, das sind keine echten Menschen.</p>' + mine + rows;
  }
  function recPane() {
    var s = R.load(store), st = R.loadStats(store);
    var ids = Object.keys(s.records).filter(function (id) { return EXBYID[id]; }).sort(function (a, b) { return s.records[b] - s.records[a]; });
    return '<div class="stats two">' + stat(st.total, 'Wdh. gesamt') + stat(ids.length, 'Rekorde') + '</div>' +
      '<h2>Beste 60 Sekunden</h2>' + (ids.length ? '<ul class="list">' + ids.map(function (id) {
        return '<li><span class="who"><b>' + esc(exName(id)) + '</b></span><span class="val">' + s.records[id] + ' <small>Wdh.</small></span></li>';
      }).join('') + '</ul>' : '<p class="empty">Noch keine Rekorde. Sie entstehen in Duellen mit Wertung.</p>');
  }
  function paintRank() {
    SEGS.forEach(function (x) {
      var b = $('#seg-' + x[0]), on = x[0] === seg;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    });
    var pane = $('#rankPane');
    pane.setAttribute('aria-labelledby', 'seg-' + seg);
    pane.innerHTML = seg === 'rank' ? rankPane() : seg === 'board' ? boardPane() : recPane();
  }
  function setSeg(k, focus) {
    seg = k; paintRank();
    if (focus) $('#seg-' + k).focus();
  }

  /* ---------- Profil ---------- */
  function paintProfile() {
    var s = R.load(store), st = R.loadStats(store), now = new Date();
    var B = window.BossLogic, lvl = B.level(B.loadXp(store));
    if (document.activeElement !== $('#profName')) $('#profName').value = name() === 'Du' ? '' : name();
    $('#profBody').innerHTML = rankCard(s) +
      '<div class="stats">' + stat(s.games, 'Duelle') + stat(s.w, 'Siege') + stat(st.total, 'Wdh. gesamt') + '</div>' +
      '<div class="stats">' + stat(R.streak(st, now), 'Tage in Folge') + stat(lvl.level, 'Boss-Level') + stat(lvl.xp, 'XP') + '</div>' +
      '<p class="hint center">Bosse besiegt: ' + B.loadBest(store) + ' von ' + B.BOSSES.length + '</p>';
  }
  function disarm() {
    clearTimeout(resetArmed); resetArmed = null;
    var b = $('#profReset');
    b.textContent = 'Spielstand zurücksetzen'; b.classList.remove('armed');
  }
  function onReset() {
    var b = $('#profReset');
    if (!resetArmed) {
      b.textContent = 'Wirklich löschen? Nochmal tippen'; b.classList.add('armed');
      resetArmed = setTimeout(disarm, 5000);
      return;
    }
    disarm();
    R.keys.forEach(function (k) { try { store.removeItem(k); } catch (x) { /* ohne Speicher */ } });
    window.DuelUI.reset();
    paintProfile();
    window.fitToast('Rang und Statistik wurden zurückgesetzt.');
  }

  /* ---------- Aktionsreihe und Navigation ---------- */
  function paint() {
    if (view === 'home') paintHome();
    else if (view === 'rank') paintRank();
    else if (view === 'profile') paintProfile();
  }
  function invite() {
    var url = location.origin + location.pathname.replace(/index\.html$/, '');
    function copy() {
      var fail = function () { window.fitToast('Adresse zum Weitergeben: ' + url); };
      try { navigator.clipboard.writeText(url).then(function () { window.fitToast('Adresse der App kopiert.'); }, fail); } catch (x) { fail(); }
    }
    if (!navigator.share) { copy(); return; }
    navigator.share({ title: 'FitPlan', text: 'Trainier mit mir in FitPlan.', url: url }).catch(function (x) {
      if (!x || x.name !== 'AbortError') copy();
    });
  }
  function boss() {
    window.RepCam.openPicker($('#actStart'));
    var t = $('#pickBoss');
    if (t.getAttribute('aria-pressed') !== 'true') t.click();   // ausdrücklich Boss-Kampf gewählt
  }

  $('#homeBody').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-go]'); if (!b) return;
    if (b.dataset.go === 'boss') boss(); else showView(b.dataset.go);
  });
  $('#actInvite').addEventListener('click', invite);
  $('#actDuel').addEventListener('click', function () { showView('fight'); });
  $('#seg').addEventListener('click', function (ev) {
    var b = ev.target.closest('[role=tab]'); if (b) setSeg(b.dataset.seg);
  });
  $('#seg').addEventListener('keydown', function (ev) {
    var step = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    ev.preventDefault();
    var i = SEGS.map(function (x) { return x[0]; }).indexOf(seg);
    setSeg(SEGS[(i + step + SEGS.length) % SEGS.length][0], true);
  });
  $('#rankPane').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-range]'); if (!b) return;
    range = b.dataset.range; paintRank();
    $('#rankPane [data-range="' + range + '"]').focus({ preventScroll: true });
  });
  $('#profName').addEventListener('input', function (ev) { R.saveName(store, ev.target.value); paintProfile(); });
  $('#profTheme').addEventListener('click', function () { $('#themeBtn').click(); });
  $('#profReset').addEventListener('click', onReset);
  document.addEventListener('fit:view', function (ev) { view = ev.detail.view; disarm(); paint(); });
  document.addEventListener('fit:data', paint);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') paint(); });
  view = document.documentElement.dataset.view || 'home';
  paint();
})();
