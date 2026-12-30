'use strict';
/* ====== Hilfsfunktionen ====== */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var MLABEL = {};
MUSCLES.forEach(function (m) { MLABEL[m.key] = m.label; });
var EXBYID = {};
EXERCISES.forEach(function (e) { EXBYID[e.id] = e; });
function mlist(arr) { return arr.map(function (k) { return MLABEL[k]; }).join(', '); }

/* ====== SVG-Strichmännchen ====== */
var L_ARM = 10, L_LEG = 15, L_TORSO = 20;
function dir(a) { var r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; }
function ik(S, T, l1, l2, s) {
  var dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  if (d < 0.5) d = 0.5;
  var max = l1 + l2 - 0.05;
  if (d > max) { T = [S[0] + dx / d * max, S[1] + dy / d * max]; d = max; }
  var ux = dx / d, uy = dy / d;
  var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { mid: [S[0] + ux * a - uy * h * s, S[1] + uy * a + ux * h * s], end: T };
}
function pt(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }
// Kraftpfeil für Halteübungen: zeigt, wohin gedrückt oder gezogen wird
function forceArrow(x1, y1, x2, y2) {
  var s = x2 > x1 ? -2.5 : 2.5;
  return '<path class="force" d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' m' + s + ' -2.5 L' + x2 + ' ' + y2 + ' l' + s + ' 2.5"/>';
}
// Ansicht von vorn: beide Arme und Beine sichtbar (ft = rechts im Bild, ft2 = links im Bild)
function frontSVG(p) {
  var H = p.h, N = [H[0], H[1] - L_TORSO], y = N[1] + 2;
  var line = function (a) { return '<polyline class="limb" points="' + a.map(pt).join(' ') + '"/>'; };
  var out = '<line class="floor" x1="2" y1="62.5" x2="98" y2="62.5"/>';
  [[1, p.ft, p.hd], [-1, p.ft2, p.hd2 || p.hd]].forEach(function (q) {
    var s = q[0], hip = [H[0] + 3 * s, H[1]], sh = [N[0] + 6 * s, y];
    out += leg(hip, q[1], -s, [q[1][0] + 4 * s, q[1][1] + 0.5], 'limb');
    var arm = ik(sh, q[2], L_ARM, L_ARM, -s);
    out += line([N, sh, arm.mid, arm.end]) + line([H, hip]);
  });
  out += line([H, N]) + '<circle class="head" cx="' + N[0].toFixed(1) + '" cy="' + (N[1] - 6.5).toFixed(1) + '" r="4.8"/>';
  (p.force || []).forEach(function (f) { out += forceArrow(f[0], f[1], f[2], f[3]); });
  return out;
}
function leg(H, ft, ks, toe, cls) {
  var l = ik(H, ft, L_LEG, L_LEG, ks), A = l.end;
  var tp = toe || [A[0] + 5, Math.min(62, A[1] + 2)];
  return '<polyline class="' + cls + '" points="' + pt(H) + ' ' + pt(l.mid) + ' ' + pt(A) + ' ' + pt(tp) + '"/>';
}
function poseSVG(p) {
  if (p.front) return frontSVG(p);
  var H = p.h, d = dir(p.t);
  var N = [H[0] + d[0] * L_TORSO, H[1] + d[1] * L_TORSO];
  var nd = p.nk == null ? d : dir(p.nk);
  var hc = [N[0] + nd[0] * 6.5, N[1] + nd[1] * 6.5];
  var hand = p.hd || [N[0], N[1] + 19];
  var arm = ik(N, hand, L_ARM, L_ARM, p.eb == null ? 1 : p.eb);
  var ft = p.ft || [H[0], H[1] + 29];
  var out = '<line class="floor" x1="2" y1="62.5" x2="98" y2="62.5"/>';
  (p.props || []).forEach(function (pr) {
    if (pr === 'bb') out += '<circle class="gear" cx="' + arm.end[0].toFixed(1) + '" cy="' + arm.end[1].toFixed(1) + '" r="4.6"/><circle class="gear2" cx="' + arm.end[0].toFixed(1) + '" cy="' + arm.end[1].toFixed(1) + '" r="1.4"/>';
    else if (pr === 'db') out += '<circle class="gear" cx="' + arm.end[0].toFixed(1) + '" cy="' + arm.end[1].toFixed(1) + '" r="3.2"/>';
    else if (pr[0] === 'bench') out += '<rect class="bench" x="' + pr[1] + '" y="' + pr[2] + '" width="' + pr[3] + '" height="' + pr[4] + '" rx="1.5"/>';
    else if (pr[0] === 'line') out += '<line class="rack" x1="' + pr[1] + '" y1="' + pr[2] + '" x2="' + pr[3] + '" y2="' + pr[4] + '"/>';
    else if (pr[0] === 'cable') out += '<line class="cable" x1="' + pr[1] + '" y1="' + pr[2] + '" x2="' + arm.end[0].toFixed(1) + '" y2="' + arm.end[1].toFixed(1) + '"/>';
  });
  if (p.ft2) out += leg(H, p.ft2, p.kb2 == null ? -1 : p.kb2, null, 'limb far');
  out += leg(H, ft, p.kb == null ? -1 : p.kb, p.toe, 'limb');
  out += '<polyline class="limb" points="' + pt(H) + ' ' + pt(N) + '"/>';
  out += '<polyline class="limb" points="' + pt(N) + ' ' + pt(arm.mid) + ' ' + pt(arm.end) + '"/>';
  out += '<circle class="head" cx="' + hc[0].toFixed(1) + '" cy="' + hc[1].toFixed(1) + '" r="4.8"/>';
  return out;
}
function figureSVG(ex) {
  var n = ex.poses.length, s = '';
  var labels = n === 2 ? ['Start', 'Ende'] : ['Position'];
  ex.poses.forEach(function (p, i) {
    s += '<g transform="translate(' + (i * 100) + ',0)">' + poseSVG(p) + '<text x="50" y="76" text-anchor="middle" class="lbl">' + labels[i] + '</text></g>';
  });
  if (n === 2) s += '<path class="arrow" d="M96 24 l8 0 m-3 -3 l3 3 l-3 3"/>';
  return '<svg class="fig" viewBox="0 -12 ' + (n * 100) + ' 92" role="img" aria-label="Darstellung: ' + esc(ex.name) + '">' + s + '</svg>';
}

/* ====== Theme ====== */
// Speichern, ohne dass gesperrter oder voller Speicher die Seite anhält
function lsGet(k) { try { return localStorage.getItem(k); } catch (x) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (x) { /* ohne Speicher weiter */ } }
(function () {
  // Standard ist der dunkle Gold-Stil; eine ausdrücklich gespeicherte Wahl bleibt
  function apply(t) {
    document.documentElement.setAttribute('data-theme', t);
    $('meta[name=theme-color]').setAttribute('content', t === 'light' ? '#f6f4ef' : '#0b0b0b');
  }
  apply(lsGet('fit_theme') === 'light' ? 'light' : 'dark');
  $('#themeBtn').addEventListener('click', function () {
    var nx = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    apply(nx);
    lsSet('fit_theme', nx);
  });
})();


/* ====== Tabs ====== */
function showView(v) {
  $$('.view').forEach(function (el) { el.hidden = el.id !== 'view-' + v; });
  $$('.tab').forEach(function (b) {
    var on = b.dataset.view === v;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  document.documentElement.dataset.view = v;
  window.scrollTo(0, 0);
  document.dispatchEvent(new CustomEvent('fit:view', { detail: { view: v } }));
}

$$('.tab').forEach(function (b) { b.addEventListener('click', function () { showView(b.dataset.view); }); });

/* ====== Übungsbibliothek ====== */
var filt = { muscles: [], q: "", level: "", equip: "" };
function equipOf(e) { return e.equip || 'Körpergewicht'; }

function buildChips() {
  $('#chips').innerHTML = MUSCLES.map(function (m) {
    return '<button type="button" class="chip" data-m="' + m.key + '" aria-pressed="false">' + m.label + '</button>';
  }).join('');
}
function toggleMuscle(k) {
  var i = filt.muscles.indexOf(k);
  if (i < 0) filt.muscles.push(k); else filt.muscles.splice(i, 1);
  syncFilters();
}
function syncFilters() {
  $$('#chips .chip').forEach(function (c) {
    var on = filt.muscles.indexOf(c.dataset.m) >= 0;
    c.classList.toggle('on', on); c.setAttribute('aria-pressed', on);
  });
  $$('#bodymap [data-m]').forEach(function (s) { s.classList.toggle('on', filt.muscles.indexOf(s.dataset.m) >= 0); });
  renderLibrary();
}
function matches(e) {
  if (filt.muscles.length && !filt.muscles.some(function (m) { return e.primary.indexOf(m) >= 0 || e.secondary.indexOf(m) >= 0; })) return false;
  if (filt.level && e.level !== filt.level) return false;
  if (filt.equip && equipOf(e) !== filt.equip) return false;
  if (filt.q) {
    var hay = (e.name + ' ' + mlist(e.primary) + ' ' + mlist(e.secondary) + ' ' + equipOf(e)).toLowerCase();
    if (hay.indexOf(filt.q.toLowerCase()) < 0) return false;
  }
  return true;
}
function monthText(e) { return '<b>Nach etwa einem Monat:</b> ' + esc(e.month); }
function exCard(e) {
  return '<article class="card ex" id="ex-' + e.id + '"><div class="exfig">' + figureSVG(e) + '</div><div class="exbody">' +
    '<h3>' + esc(e.name) + '</h3>' +
    '<div class="tags"><span class="tag lvl' + (e.level === 'Anfänger' ? ' easy' : ' hard') + '">' + e.level + '</span>' + (equipOf(e) !== 'Körpergewicht' ? '<span class="tag equip">' + esc(equipOf(e)) + '</span>' : '') + '</div>' +
    '<p class="mus"><b>Primär:</b> ' + mlist(e.primary) + (e.secondary.length ? '<br><b>Sekundär:</b> ' + mlist(e.secondary) : '') + '</p>' +
    '<ol class="steps">' + e.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
    (e.month ? '<p class="month">' + monthText(e) + '</p>' : '') +
    '<button type="button" class="btn stopbtn no-print" data-ex="' + e.id + '">Zeit stoppen</button></div></article>';
}
function renderLibrary() {
  var list = EXERCISES.filter(matches);
  $('#count').textContent = list.length + ' von ' + EXERCISES.length + ' Übungen';
  $('#exlist').innerHTML = list.length ? list.map(exCard).join('') : '<p class="empty">Keine Übungen gefunden. Passe die Filter an.</p>';
}
function buildBodyMap() {
  var f = '<g class="bm" transform="translate(0,0)"><circle class="deco" cx="60" cy="14" r="10"/>' +
    '<rect class="deco" x="54" y="22" width="12" height="8"/>' +
    '<ellipse data-m="schultern" cx="39" cy="35" rx="9" ry="7"><title>Schultern</title></ellipse><ellipse data-m="schultern" cx="81" cy="35" rx="9" ry="7"><title>Schultern</title></ellipse>' +
    '<ellipse data-m="brust" cx="51" cy="44" rx="10" ry="8"><title>Brust</title></ellipse><ellipse data-m="brust" cx="69" cy="44" rx="10" ry="8"><title>Brust</title></ellipse>' +
    '<rect data-m="bauch" x="49" y="54" width="22" height="30" rx="8"><title>Bauch</title></rect>' +
    '<ellipse data-m="bizeps" cx="32" cy="53" rx="5.5" ry="10"><title>Bizeps</title></ellipse><ellipse data-m="bizeps" cx="88" cy="53" rx="5.5" ry="10"><title>Bizeps</title></ellipse>' +
    '<rect class="deco" x="26" y="64" width="9" height="22" rx="4"/><rect class="deco" x="85" y="64" width="9" height="22" rx="4"/>' +
    '<ellipse data-m="quadrizeps" cx="51" cy="106" rx="9" ry="19"><title>Quadrizeps</title></ellipse><ellipse data-m="quadrizeps" cx="69" cy="106" rx="9" ry="19"><title>Quadrizeps</title></ellipse>' +
    '<ellipse data-m="waden" cx="50" cy="146" rx="6.5" ry="14"><title>Waden</title></ellipse><ellipse data-m="waden" cx="70" cy="146" rx="6.5" ry="14"><title>Waden</title></ellipse></g>';
  var b = '<g class="bm" transform="translate(130,0)"><circle class="deco" cx="60" cy="14" r="10"/>' +
    '<rect class="deco" x="54" y="22" width="12" height="8"/>' +
    '<ellipse data-m="schultern" cx="39" cy="35" rx="9" ry="7"><title>Schultern</title></ellipse><ellipse data-m="schultern" cx="81" cy="35" rx="9" ry="7"><title>Schultern</title></ellipse>' +
    '<path data-m="ruecken" d="M48 31 H72 L77 50 L70 82 H50 L43 50 Z"><title>Rücken</title></path>' +
    '<ellipse data-m="trizeps" cx="32" cy="53" rx="5.5" ry="10"><title>Trizeps</title></ellipse><ellipse data-m="trizeps" cx="88" cy="53" rx="5.5" ry="10"><title>Trizeps</title></ellipse>' +
    '<rect class="deco" x="26" y="64" width="9" height="22" rx="4"/><rect class="deco" x="85" y="64" width="9" height="22" rx="4"/>' +
    '<ellipse data-m="gesaess" cx="52" cy="92" rx="10" ry="10"><title>Gesäß</title></ellipse><ellipse data-m="gesaess" cx="68" cy="92" rx="10" ry="10"><title>Gesäß</title></ellipse>' +
    '<ellipse data-m="beinbizeps" cx="51" cy="119" rx="8.5" ry="15"><title>Beinbizeps</title></ellipse><ellipse data-m="beinbizeps" cx="69" cy="119" rx="8.5" ry="15"><title>Beinbizeps</title></ellipse>' +
    '<ellipse data-m="waden" cx="50" cy="150" rx="6.5" ry="12"><title>Waden</title></ellipse><ellipse data-m="waden" cx="70" cy="150" rx="6.5" ry="12"><title>Waden</title></ellipse></g>';
  $('#bodymap').innerHTML = '<svg viewBox="0 0 250 172" role="group" aria-label="Körperkarte: Muskel anklicken">' + f + b +
    '<text x="60" y="169" text-anchor="middle" class="lbl">Vorne</text><text x="190" y="169" text-anchor="middle" class="lbl">Hinten</text></svg>';
  $('#bodymap').addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-m]');
    if (el) toggleMuscle(el.dataset.m);
  });
}
function initLibrary() {
  buildChips(); buildBodyMap();
  $('#chips').addEventListener('click', function (ev) {
    var c = ev.target.closest('.chip'); if (c) toggleMuscle(c.dataset.m);
  });
  $('#clearMuscles').addEventListener('click', function () { filt.muscles = []; syncFilters(); });
  $('#q').addEventListener('input', function (e) { filt.q = e.target.value.trim(); renderLibrary(); });
  $('#fLevel').addEventListener('change', function (e) { filt.level = e.target.value; renderLibrary(); });
  $('#fEquip').addEventListener('change', function (e) { filt.equip = e.target.value; renderLibrary(); });
  renderLibrary();
}

/* ====== Trainingsplan ====== */
var LS_KEY = 'fitness_plans_v1';
var EQ_KEY = 'fit_equip';
var ORDER = ['brust', 'trizeps', 'schultern', 'ruecken', 'bizeps', 'bauch', 'quadrizeps', 'beinbizeps', 'gesaess', 'waden'];
var cur = null;
var plans = [];
try { plans = JSON.parse(lsGet(LS_KEY)) || []; } catch (x) { plans = []; }

plans = (Array.isArray(plans) ? plans : []).filter(function (p) { return p && Array.isArray(p.days); });
plans.forEach(function (p) { p.days.forEach(function (d) { d.items = (Array.isArray(d.items) ? d.items : []).filter(function (it) { return it && EXBYID[it.exId]; }); }); });
function persist() { lsSet(LS_KEY, JSON.stringify(plans)); }

function uid() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

function buildPlanForm() {
  $('#pMuscles').innerHTML = ORDER.map(function (k) {
    return '<label class="chk"><input type="checkbox" name="pm" value="' + k + '"><span>' + MLABEL[k] + '</span></label>';
  }).join('');
  $('#pDays').innerHTML = [1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (n === 3 ? ' selected' : '') + '>' + n + (n === 1 ? ' Tag' : ' Tage') + ' pro Woche</option>'; }).join('');
}
function hasEquip(e, have) {
  var q = equipOf(e);
  return !(q === 'Bettkante' && !have.bett) && !(q === 'Erhöhung' && !have.erh);
}
function generate(o) {
  var warn = [];
  var have = o.equip || {};
  var allowed = EXERCISES.filter(function (e) {
    return hasEquip(e, have) && (o.level === 'Fortgeschritten' || e.level === 'Anfänger');
  });
  // Körpergewichts- und Hilfsmittelübungen abwechseln, damit beide im Plan landen.
  function mix(list) {
    var kg = list.filter(function (e) { return equipOf(e) === 'Körpergewicht'; });
    var eq = list.filter(function (e) { return equipOf(e) !== 'Körpergewicht'; });
    var out = [];
    for (var i = 0; i < Math.max(kg.length, eq.length); i++) { if (kg[i]) out.push(kg[i]); if (eq[i]) out.push(eq[i]); }
    return out;
  }
  function pool(m) {
    var p = allowed.filter(function (e) { return e.primary.indexOf(m) >= 0; });
    if (!p.length) {
      p = allowed.filter(function (e) { return e.secondary.indexOf(m) >= 0; });
      warn.push('Für ' + MLABEL[m] + ' gibt es mit diesem Niveau und diesen Hilfsmitteln nur wenige oder keine passenden Übungen.');
    }
    return o.garmin ? Garmin.prefer(mix(p)) : mix(p);
  }
  var ms = ORDER.filter(function (k) { return o.muscles.indexOf(k) >= 0; });
  var n = o.days, groups = [];
  if (ms.length >= n) {
    var base = Math.floor(ms.length / n), extra = ms.length % n, idx = 0;
    for (var i = 0; i < n; i++) { var sz = base + (i < extra ? 1 : 0); groups.push(ms.slice(idx, idx + sz)); idx += sz; }
  } else {
    for (var j = 0; j < n; j++) groups.push([ms[j % ms.length]]);
  }
  var occ = {}, days = [];
  var sets = o.level === 'Anfänger' ? 3 : 4, reps = o.level === 'Anfänger' ? '10–12' : '8–10', rest = o.level === 'Anfänger' ? 60 : 90;
  groups.forEach(function (g, gi) {
    var perM = g.length === 1 ? 4 : g.length === 2 ? 3 : 2;
    var items = [], used = {};
    g.forEach(function (m) {
      var p = pool(m); if (!p.length) return;
      var o2 = occ[m] || 0; occ[m] = o2 + 1;
      var k = Math.min(perM, p.length), start = (o2 * perM) % p.length, got = 0;
      for (var t = 0; t < p.length && got < k; t++) {
        var ex = p[(start + t) % p.length];
        if (used[ex.id]) continue;
        used[ex.id] = 1; got++;
        var small = m === 'bauch' || m === 'waden';
        items.push({ exId: ex.id, sets: small ? 3 : sets, reps: ex.timed ? '30–45 Sek.' : (small ? '15–20' : reps), rest: small ? 45 : rest });
      }
    });
    days.push({ title: 'Tag ' + (gi + 1) + ' – ' + g.map(function (m) { return MLABEL[m]; }).join(' & '), items: items });
  });
  return { warn: warn.filter(function (w, i, a) { return a.indexOf(w) === i; }), days: days };
}
function onGenerate(ev) {
  ev.preventDefault();
  var muscles = $$('input[name=pm]:checked').map(function (c) { return c.value; });
  var msg = $('#pMsg'); msg.textContent = '';
  if (!muscles.length) { msg.textContent = 'Bitte wähle mindestens einen Muskel aus.'; return; }
  var level = $('#pLevel').value, days = +$('#pDays').value;
  var g = generate({ muscles: muscles, level: level, days: days, equip: readEquip(), garmin: $('#pGarmin').checked });
  var name = $('#pName').value.trim() || 'Mein Trainingsplan';
  cur = { id: cur && cur.id && $('#keepId').checked ? cur.id : null, name: name, level: level, days: g.days, created: Date.now() };
  msg.textContent = g.warn.join(' ');
  renderEditor();
  $('#editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function sameMuscleOptions(exId, have) {
  var e = EXBYID[exId], k = e.primary[0];
  return EXERCISES.filter(function (x) { return x.id === exId || (x.primary.indexOf(k) >= 0 && hasEquip(x, have)); });
}
var GARMIN_HELP = '<details class="card garminhelp no-print"><summary>So kommt der Plan auf die Garmin-Uhr</summary>' +
  '<p><b>Mit Computer:</b></p><ol><li>Beim Trainingstag auf „Datei für Garmin-Uhr“ tippen.</li><li>Uhr per USB-Kabel anschließen und die Datei in den Ordner GARMIN/NewFiles kopieren. Fehlt der Ordner, nimm GARMIN/Workouts.</li><li>Uhr trennen. Das Training steht dann in der Kraft-Aktivität unter Trainings.</li></ol>' +
  '<p><b>Nur mit Handy:</b> „Garmin-Liste kopieren“ und das Training in Garmin Connect als Krafttraining nachbauen. Die Übungen heißen dort wie in der Liste.</p>' +
  '<p class="hint">Garmin Connect selbst kann die Datei nicht importieren. Deine Uhr muss Kraft-Trainings unterstützen. Bei Bereichen wie 10–12 gilt der höhere Wert als Ziel. „Ähnlich“ heißt: Garmin kennt die Übung nicht genau und zeigt eine verwandte.</p></details>';
function copyText(s) {
  function old() {
    var t = document.createElement('textarea'); t.value = s; t.className = 'sronly';
    document.body.appendChild(t); t.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
    t.remove(); return ok;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s).then(function () { return true; }, old);
  return Promise.resolve(old());
}
function renderEditor() {
  var box = $('#editor');
  if (!cur) { box.innerHTML = '<p class="empty">Erstelle oben einen Plan, er erscheint dann hier und kann angepasst werden.</p>'; $('#printArea').innerHTML = ''; return; }
  var html = '<div class="edhead"><label class="grow">Planname<input id="curName" type="text" maxlength="60" value="' + esc(cur.name) + '"></label>' +
    '<div class="btns no-print"><button class="btn primary" id="savePlan" type="button">Plan speichern</button><button class="btn" id="printPlan" type="button">Drucken</button></div></div>' +
    '<p class="hint">' + esc(cur.level) + ' · ' + cur.days.length + ' Trainingstag' + (cur.days.length === 1 ? '' : 'e') + ' · Du kannst alles bearbeiten, tauschen oder entfernen.</p><div class="days">';
  var have = readEquip();
  cur.days.forEach(function (d, di) {
    html += '<section class="card day"><h3>' + esc(d.title) + '</h3><div class="rows">';
    if (!d.items.length) html += '<p class="empty">Keine Übungen.</p>';
    d.items.forEach(function (it, ii) {
      var e = EXBYID[it.exId];
      var opts = sameMuscleOptions(it.exId, have).map(function (x) { return '<option value="' + x.id + '"' + (x.id === it.exId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
      html += '<div class="row" data-d="' + di + '" data-i="' + ii + '"><div class="rthumb">' + figureSVG(Object.assign({}, e, { poses: [e.poses[e.poses.length - 1]] })) + '</div>' +
        '<div class="rmain"><select class="swap" aria-label="Übung tauschen">' + opts + '</select><small>' + mlist(e.primary) + '</small><small class="garmin">' + esc(Garmin.label(e.id)) + '</small></div>' +
        '<label class="num">Sätze<input type="number" min="1" max="10" data-f="sets" value="' + it.sets + '"></label>' +
        '<label class="num">Wdh.<input type="text" data-f="reps" value="' + esc(it.reps) + '"></label>' +
        '<label class="num">Pause (s)<input type="number" min="0" max="600" step="5" data-f="rest" value="' + it.rest + '"></label>' +
        '<div class="rtimer no-print"><button type="button" class="btn primary startbtn no-print" title="Zeit für diese Übung stoppen" aria-label="Zeit für diese Übung starten">&#9654; Start</button>' +
        '<button type="button" class="btn restbtn no-print" title="Pausen-Countdown starten" aria-label="Pausen-Countdown starten">Pause</button></div>' +
        '<button type="button" class="btn icon del" title="Entfernen" aria-label="Übung entfernen">&times;</button>' +
        (e.month ? '<p class="month">' + monthText(e) + '</p>' : '') + '</div>';
    });
    var addOpts = MUSCLES.map(function (m) {
      return '<optgroup label="' + m.label + '">' + EXERCISES.filter(function (x) { return x.primary[0] === m.key && hasEquip(x, have); }).map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    html += '</div><div class="addrow no-print"><select class="addsel" aria-label="Übung hinzufügen">' + addOpts + '</select><button type="button" class="btn addbtn" data-d="' + di + '">+ Hinzufügen</button></div>' +
      (d.items.length ? '<div class="garminrow no-print"><button type="button" class="btn gfit" data-d="' + di + '">Datei für Garmin-Uhr</button><button type="button" class="btn gtext" data-d="' + di + '">Garmin-Liste kopieren</button></div>' : '') + '</section>';
  });
  html += '</div>' + GARMIN_HELP;
  box.innerHTML = html;
  renderPrint();
}
function renderPrint() {
  if (!cur) return;
  var h = '<h1>' + esc(cur.name) + '</h1><p>' + esc(cur.level) + ' · ' + cur.days.length + ' Trainingstage pro Woche</p>';
  cur.days.forEach(function (d) {
    h += '<h2>' + esc(d.title) + '</h2><table><thead><tr><th>Übung</th><th>Muskel</th><th>Sätze</th><th>Wdh.</th><th>Pause</th></tr></thead><tbody>';
    d.items.forEach(function (it) {
      var e = EXBYID[it.exId];
      h += '<tr><td>' + esc(e.name) + (e.month ? '<br><small>' + monthText(e) + '</small>' : '') + '</td><td>' + mlist(e.primary) + '</td><td>' + esc(it.sets) + '</td><td>' + esc(it.reps) + '</td><td>' + esc(it.rest) + ' s</td></tr>';
    });
    h += '</tbody></table>';
  });
  $('#printArea').innerHTML = h;
}
function onEditorEvents() {
  var box = $('#editor');
  box.addEventListener('input', function (ev) {
    if (ev.target.id === 'curName') { cur.name = ev.target.value; renderPrint(); return; }
    var row = ev.target.closest('.row'), f = ev.target.dataset.f;
    if (row && f) { cur.days[+row.dataset.d].items[+row.dataset.i][f] = f === 'reps' ? ev.target.value : (+ev.target.value || 0); renderPrint(); }
  });
  box.addEventListener('change', function (ev) {
    if (ev.target.classList.contains('swap')) {
      var row = ev.target.closest('.row');
      cur.days[+row.dataset.d].items[+row.dataset.i].exId = ev.target.value;
      renderEditor();
    }
  });
  box.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.id === 'savePlan') { savePlan(); }
    else if (t.classList.contains('gfit')) { window.fitToast('Gespeichert: ' + Garmin.download(cur, +t.dataset.d)); }
    else if (t.classList.contains('gtext')) { copyText(Garmin.text(cur.days[+t.dataset.d])).then(function (ok) { window.fitToast(ok ? 'Garmin-Liste kopiert.' : 'Kopieren hat nicht geklappt.'); }); }
    else if (t.id === 'printPlan') { renderPrint(); window.print(); }
    else if (t.classList.contains('del')) {
      var row = t.closest('.row'); cur.days[+row.dataset.d].items.splice(+row.dataset.i, 1); renderEditor();
    } else if (t.classList.contains('addbtn')) {
      var sel = t.parentNode.querySelector('.addsel'), ex = EXBYID[sel.value];
      var lv = cur.level === 'Anfänger';
      var small = ex.primary[0] === 'bauch' || ex.primary[0] === 'waden';
      cur.days[+t.dataset.d].items.push({ exId: ex.id, sets: small ? 3 : (lv ? 3 : 4), reps: ex.timed ? '30–45 Sek.' : (small ? '15–20' : (lv ? '10–12' : '8–10')), rest: small ? 45 : (lv ? 60 : 90) });
      renderEditor();
    }
  });
}
function savePlan() {
  if (!cur) return;
  cur.name = (cur.name || '').trim() || 'Mein Trainingsplan';
  if (!cur.id) cur.id = uid();
  cur.saved = Date.now();
  var copy = JSON.parse(JSON.stringify(cur));
  var i = plans.findIndex(function (p) { return p.id === cur.id; });
  if (i >= 0) plans[i] = copy; else plans.unshift(copy);
  persist(); renderSaved(); renderEditor();
  $('#pMsg').textContent = 'Plan "' + cur.name + '" gespeichert.';
}
function renderSaved() {
  var box = $('#saved');
  if (!plans.length) { box.innerHTML = '<p class="empty">Noch keine gespeicherten Pläne.</p>'; return; }
  box.innerHTML = plans.map(function (p) {
    var n = p.days.reduce(function (a, d) { return a + d.items.length; }, 0);
    return '<div class="saveditem" data-id="' + p.id + '"><div><b>' + esc(p.name) + '</b><br><small>' + esc(p.level) + ' · ' + p.days.length + ' Tage · ' + n + ' Übungen</small></div>' +
      '<div class="btns"><button class="btn open" type="button">Öffnen</button><button class="btn danger delplan" type="button">Löschen</button></div></div>';
  }).join('');
}
function readEquip() { return { bett: $('#pBed').checked, erh: $('#pRaise').checked, garmin: $('#pGarmin').checked }; }
function initEquip() {
  var s = null;
  try { s = JSON.parse(lsGet(EQ_KEY)); } catch (x) { s = null; }

  if (s) { $('#pBed').checked = s.bett !== false; $('#pRaise').checked = s.erh !== false; $('#pGarmin').checked = s.garmin !== false; }
  ['#pBed', '#pRaise', '#pGarmin'].forEach(function (id) {
    $(id).addEventListener('change', function () { lsSet(EQ_KEY, JSON.stringify(readEquip())); if (cur) renderEditor(); });

  });
}
function initPlanner() {
  buildPlanForm(); initEquip();
  $('#planForm').addEventListener('submit', onGenerate);
  $('#saved').addEventListener('click', function (ev) {
    var item = ev.target.closest('.saveditem'); if (!item) return;
    var id = item.dataset.id, p = plans.find(function (x) { return x.id === id; });
    if (ev.target.classList.contains('open') && p) { cur = JSON.parse(JSON.stringify(p)); renderEditor(); $('#editor').scrollIntoView({ behavior: 'smooth' }); }
    else if (ev.target.classList.contains('delplan') && p) {
      if (confirm('Plan "' + p.name + '" wirklich löschen?')) {
        plans = plans.filter(function (x) { return x.id !== id; }); persist();
        if (cur && cur.id === id) cur.id = null;
        renderSaved();
      }
    }
  });
  onEditorEvents(); renderEditor(); renderSaved();
}

initLibrary();
initPlanner();
showView('home');

