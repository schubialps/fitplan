'use strict';
/* ====== Rang, Statistik, Bots und Bestenliste (Logik ohne DOM, unten nur das Mitzählen) ======
   Wertung nach Elo. Alle Daten liegen in localStorage (Prefix fit_); kaputter oder gesperrter
   Speicher ergibt leere Werte und wirft nie. */
(function () {
  var START = 1000, KEY = 'fit_rank', STATS_KEY = 'fit_stats', NAME_KEY = 'fit_name', HISTORY = 10, KEEP_DAYS = 400;

  /* ---------- Elo und Ränge ---------- */
  function expected(a, b) { return 1 / (1 + Math.pow(10, (b - a) / 400)); }
  function kFor(games) { return games < 10 ? 48 : 32; }
  // score: 1 Sieg, 0.5 Unentschieden, 0 Niederlage
  function rate(rating, opp, score, games) {
    var next = Math.max(0, rating + Math.round(kFor(games) * (score - expected(rating, opp))));
    return { rating: next, delta: next - rating };
  }
  var RANKS = [
    ['bronze', 'Bronze', 'III', 0], ['bronze', 'Bronze', 'II', 850], ['bronze', 'Bronze', 'I', 950],
    ['silber', 'Silber', 'III', 1050], ['silber', 'Silber', 'II', 1125], ['silber', 'Silber', 'I', 1200],
    ['gold', 'Gold', 'III', 1275], ['gold', 'Gold', 'II', 1350], ['gold', 'Gold', 'I', 1425],
    ['platin', 'Platin', 'III', 1500], ['platin', 'Platin', 'II', 1575], ['platin', 'Platin', 'I', 1650],
    ['diamant', 'Diamant', 'III', 1725], ['diamant', 'Diamant', 'II', 1800], ['diamant', 'Diamant', 'I', 1875],
    ['meister', 'Meister', '', 1950], ['legende', 'Legende', '', 2100]
  ];
  function label(r) { return r[1] + (r[2] ? ' ' + r[2] : ''); }
  function rankFor(rating) {
    var i = 0;
    while (i + 1 < RANKS.length && rating >= RANKS[i + 1][3]) i++;
    var r = RANKS[i], n = RANKS[i + 1];
    return {
      index: i, key: r[0], name: r[1], tier: r[2], label: label(r), from: r[3],
      next: n ? { label: label(n), from: n[3] } : null,
      need: n ? n[3] - rating : 0,
      part: n ? Math.max(0, Math.min(1, (rating - r[3]) / (n[3] - r[3]))) : 1
    };
  }
  // Eigenes Abzeichen: Schild, je Rang andere Farbe und Zeichen, Sterne für die Stufe
  var BADGE = {
    bronze: ['#e59a5c', '#8a4a1f'], silber: ['#e8edf2', '#7d8894'], gold: ['#ffd75e', '#b07a06'], platin: ['#8ff0e0', '#1f7f78'],
    diamant: ['#9fd0ff', '#2b5fc4'], meister: ['#d3a6ff', '#6a2fb0'], legende: ['#ff8a7a', '#b0141f']
  };
  function badge(info, size) {
    var c = BADGE[info.key], stars = info.tier === 'I' ? 3 : info.tier === 'II' ? 2 : info.tier === 'III' ? 1 : 0, mark = '', i;
    if (info.key === 'meister') mark = '<path d="M19 40l-3-17 9 8 7-13 7 13 9-8-3 17z" fill="#fff"/>';
    else if (info.key === 'legende') mark = '<path d="M32 15l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffe08a"/>';
    else if (info.key === 'diamant') mark = '<path d="M23 22h18l6 8-15 17-15-17z" fill="#fff"/><path d="M17 30h30M27 22l5 25 5-25" fill="none" stroke="' + c[1] + '" stroke-width="1.5"/>';
    else mark = '<path d="M20 30l12-9 12 9v7l-12-9-12 9zM20 42l12-9 12 9v5l-12-9-12 9z" fill="#fff"/>';
    for (i = 0; i < stars; i++) mark += '<circle cx="' + (32 + (i - (stars - 1) / 2) * 9) + '" cy="14" r="2.8" fill="#fff"/>';
    return '<svg class="badge" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" role="img" aria-label="Abzeichen ' + info.label + '">' +
      '<path d="M32 2l27 9v18c0 17-11 28-27 33C16 57 5 46 5 29V11z" fill="' + c[1] + '"/>' +
      '<path d="M32 7l22 7.500V29c0 14-8.500 23-22 28C18.500 52 10 43 10 29V14.500z" fill="' + c[0] + '" opacity=".55"/>' + mark + '</svg>';
  }

  /* ---------- Speicher ---------- */
  function num(v, d) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.round(v) : d; }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function read(store, key) {
    try { return obj(JSON.parse(store.getItem(key))); } catch (x) { return {}; }
  }
  function write(store, key, v) { try { store.setItem(key, JSON.stringify(v)); } catch (x) { /* ohne Speicher weiter */ } }
  function counts(v) {
    var out = {};
    Object.keys(obj(v)).forEach(function (k) { if (num(v[k], 0) > 0) out[k] = num(v[k], 0); });
    return out;
  }
  function fresh() { return { rating: START, games: 0, w: 0, l: 0, d: 0, history: [], records: {}, lastBot: '' }; }
  function load(store) {
    var s = read(store, KEY);
    return {
      rating: num(s.rating, START), games: num(s.games, 0), w: num(s.w, 0), l: num(s.l, 0), d: num(s.d, 0),
      history: (Array.isArray(s.history) ? s.history : []).filter(function (h) { return h && typeof h === 'object'; }).slice(0, HISTORY),
      records: counts(s.records), lastBot: typeof s.lastBot === 'string' ? s.lastBot : ''
    };
  }
  function save(store, s) { write(store, KEY, s); }
  /* Ein Duell verbuchen. o: { score, oppRating, rated, record, ex, me, them, opp, bot, botId, at }
     Ohne Wertung: kein Punktewechsel, kein Sieg/Niederlage, kein Rekord. */
  function applyResult(s, o) {
    var n = JSON.parse(JSON.stringify(s)), before = rankFor(s.rating), delta = 0, record = false;
    if (o.rated) {
      var r = rate(s.rating, o.oppRating, o.score, s.games);
      n.rating = r.rating; delta = r.delta; n.games++;
      if (o.score === 1) n.w++; else if (o.score === 0) n.l++; else n.d++;
      if (o.record !== false && o.me > (n.records[o.ex] || 0)) { n.records[o.ex] = o.me; record = true; }
    }
    if (o.botId) n.lastBot = o.botId;
    n.history.unshift({ ex: o.ex, me: o.me, them: o.them, opp: o.opp, bot: !!o.bot, score: o.score, delta: delta, rated: !!o.rated, at: o.at || 0 });
    n.history = n.history.slice(0, HISTORY);
    var after = rankFor(n.rating);
    return { state: n, delta: delta, before: before, after: after, promoted: after.index > before.index, demoted: after.index < before.index, record: record };
  }

  /* ---------- Tagesstatistik ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); }
  function loadStats(store) {
    var s = read(store, STATS_KEY);
    return { total: num(s.total, 0), days: counts(s.days), ex: counts(s.ex) };
  }
  function saveStats(store, s) {
    var keys = Object.keys(s.days).sort();
    while (keys.length > KEEP_DAYS) delete s.days[keys.shift()];
    write(store, STATS_KEY, s);
  }
  // −1 zieht nur ab, was heute auch gezählt wurde
  function addReps(s, day, ex, delta) {
    var have = s.days[day] || 0, d = Math.max(-have, delta);
    s.days[day] = have + d;
    if (!s.days[day]) delete s.days[day];
    s.total = Math.max(0, s.total + d);
    if (ex) { s.ex[ex] = Math.max(0, (s.ex[ex] || 0) + d); if (!s.ex[ex]) delete s.ex[ex]; }
    return s;
  }
  // Tage in Folge bis heute; ein noch leerer heutiger Tag unterbricht die Serie nicht
  function streak(s, now) {
    var n = 0, i = s.days[dayKey(now)] ? 0 : 1;
    while (s.days[dayKey(addDays(now, -i))]) { n++; i++; }
    return n;
  }
  function weekSum(s, now) {
    var sum = 0, back = (now.getDay() + 6) % 7, i;
    for (i = 0; i <= back; i++) sum += s.days[dayKey(addDays(now, -i))] || 0;
    return sum;
  }

  /* ---------- Name ---------- */
  function cleanName(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 16); }
  function loadName(store) { try { return cleanName(store.getItem(NAME_KEY)) || 'Du'; } catch (x) { return 'Du'; } }
  function saveName(store, v) { try { store.setItem(NAME_KEY, cleanName(v)); } catch (x) { /* ohne Speicher weiter */ } }

  /* ---------- Die 24 Bots ---------- */
  // [Name, Wertung, Stil] – e: gleichmäßig, s: Sprinter, f: Endspurt, w: wechselhaft
  var BOTS = [
    ['Sofa-Sepp', 620, 'e'], ['Pixel-Paula', 680, 's'], ['Kekse-Kai', 735, 'w'], ['Morgen-Mira', 800, 'f'],
    ['Wackel-Willi', 860, 'w'], ['Tante Trude', 915, 'e'], ['Flitze-Finn', 975, 's'], ['Büro-Ben', 1030, 'e'],
    ['Yoga-Yvi', 1085, 'f'], ['Nudel-Nico', 1140, 'w'], ['Jogging-Jule', 1200, 'e'], ['Kraft-Kalle', 1255, 's'],
    ['Zumba-Zoe', 1310, 'f'], ['Stille Sina', 1370, 'e'], ['Turbo-Tarek', 1430, 's'], ['Frühsport-Franz', 1500, 'e'],
    ['Zähe Zuzana', 1570, 'f'], ['Hantel-Hanno', 1640, 'w'], ['Rakete Rosa', 1720, 's'], ['Dauerlauf-Dora', 1800, 'e'],
    ['Granit-Gregor', 1885, 'f'], ['Blitz-Bahar', 1970, 's'], ['Uhrwerk-Udo', 2070, 'e'], ['Orkan-Olga', 2180, 'f']
  ].map(function (b, i) { return { id: 'bot' + i, name: b[0], rating: b[1], style: b[2] }; });

  /* ---------- Bestenliste ---------- */
  // Fester Zufall 0..1 aus einem Text: gleicher Tag und Bot ergeben immer dasselbe
  function hash(text) {
    var h = 2166136261, i;
    for (i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
  function skill(rating) { return Math.max(0, Math.min(1, (rating - 600) / 1600)); }
  function fullDay(bot, key) {
    var r = hash(bot.id + key);
    if (r < 0.08) return 0;                                    // Ruhetag
    return Math.round((20 + 260 * skill(bot.rating)) * (0.6 + 0.8 * hash(key + bot.id + 'n')));
  }
  // Der heutige Wert wächst über den Tag: je Bot ein eigenes Zeitfenster
  function today(bot, now) {
    var key = dayKey(now), start = 5 + 10 * hash(bot.id + key + 's'), len = 3 + 6 * hash(bot.id + key + 'l');
    var hour = now.getHours() + now.getMinutes() / 60;
    return Math.round(fullDay(bot, key) * Math.max(0, Math.min(1, (hour - start) / len)));
  }
  function botReps(bot, range, now) {
    var sum = today(bot, now), back, i;
    if (range === 'day') return sum;
    if (range === 'week') {
      back = (now.getDay() + 6) % 7;
      for (i = 1; i <= back; i++) sum += fullDay(bot, dayKey(addDays(now, -i)));
      return sum;
    }
    // Gesamt: fester Vorsprung plus Durchschnitt je Tag seit 2026
    var days = Math.max(0, Math.floor((addDays(now, 0) - new Date(2026, 0, 1, 12)) / 86400000));
    return sum + Math.round((20 + 260 * skill(bot.rating)) * (days * 0.9 + 10));
  }
  // range: day, week, all (nach Wiederholungen) oder rating. me: { name, rating, reps }
  function board(range, me, now) {
    var rows = BOTS.map(function (b) { return { name: b.name, rating: b.rating, value: range === 'rating' ? b.rating : botReps(b, range, now), me: false }; });
    rows.push({ name: me.name, rating: me.rating, value: range === 'rating' ? me.rating : me.reps, me: true });
    // Bei Gleichstand steht man selbst vorn
    rows.sort(function (a, b) { return b.value - a.value || (b.me - a.me); });
    var pos = 0, i;
    for (i = 0; i < rows.length; i++) { rows[i].place = i + 1; if (rows[i].me) pos = i; }
    var above = pos ? rows[pos - 1] : null;
    return { rows: rows, me: rows[pos], above: above, need: above ? above.value - rows[pos].value + 1 : 0, part: above ? Math.min(1, rows[pos].value / (above.value + 1)) : 1 };
  }

  window.RankLogic = {
    START: START, RANKS: RANKS, BOTS: BOTS, expected: expected, kFor: kFor, rate: rate, rankFor: rankFor, badge: badge,
    fresh: fresh, load: load, save: save, applyResult: applyResult,
    dayKey: dayKey, addDays: addDays, loadStats: loadStats, saveStats: saveStats, addReps: addReps, streak: streak, weekSum: weekSum,
    cleanName: cleanName, loadName: loadName, saveName: saveName,
    hash: hash, botReps: botReps, board: board, keys: [KEY, STATS_KEY]
  };

  /* ---------- Jede Kamera-Wiederholung in die Tagesstatistik ---------- */
  var store = null, exId = '';
  try { store = window.localStorage; } catch (x) { /* ohne Speicher */ }
  window.RankLogic.store = store;
  document.addEventListener('repcam:open', function (ev) { exId = ev.detail.exId; });
  document.addEventListener('repcam:rep', function (ev) {
    var s = loadStats(store);
    saveStats(store, addReps(s, dayKey(new Date()), exId, ev.detail.delta));
    document.dispatchEvent(new CustomEvent('fit:data'));
  });
})();
