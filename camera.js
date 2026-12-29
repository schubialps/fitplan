'use strict';
/* ====== Kamera: Wiederholungen automatisch zählen ======
   Körpererkennung: MediaPipe Tasks Vision 0.10.35 (PoseLandmarker, Modell lite float16),
   liegt lokal unter vendor/mediapipe/. Spätere 1.x-Versionen senden Nutzungsdaten an Google,
   deshalb nicht einfach aktualisieren. Das Kamerabild bleibt auf dem Gerät.
   Bedienung: der START-Knopf der Aktionsreihe öffnet die Übungsauswahl, sie startet die Kamera.
   Im Duell (open(..., {mode:'duel'})) steuert duel.js die Ansicht.

   Ereignisse werden erst nach DOMContentLoaded verbunden.
   Ereignisse auf document (z. B. für boss.js):
   repcam:open {exId, mode}, repcam:rep
 {delta, count, manual, praise}, repcam:reset, repcam:close,
   repcam:hold {on} (Menü, Hintergrund, Kamerawechsel), repcam:picker {exId, reps} (Auswahl gezeichnet) */
(function () {
  /* ---------- Zähllogik (ohne DOM) ---------- */
  var VIS = 0.5, LOST_MS = 700, SMOOTH_MS = 50;
  // Gelenke als [links, rechts] in der Nummerierung von MediaPipe Pose
  var IDX = { shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] };
  var PARTS = { elbow: ['shoulder', 'elbow', 'wrist'], knee: ['hip', 'knee', 'ankle'], hip: ['shoulder', 'hip', 'knee'], tilt: ['shoulder', 'hip'] };
  // Ansicht von vorn (Liegestütze): Höhe der Schultern über den Händen, geteilt durch die Schulterbreite
  var TOP_MIN = 0.75, UP = 0.85, DOWN = 0.68, HANDS_STILL = 0.6;
  // Liegestütze: Wendepunkte aus der eigenen Bewegung statt fester Winkel. Verdeckte Gelenke werden länger überbrückt.
  // BACK = Anteil des Wegs nach oben, ab dem gezählt wird; Winkel in Grad für die Ansicht von der Seite
  var PUSH_VIS = 0.3, PUSH_LOST_MS = 1200, BACK = 0.65, SIDE_TOP = 130, SIDE_LOW = 118, SIDE_DROP = 35, MOVED_MS = 600;

  function angle(a, b, c) {
    var x1 = a.x - b.x, y1 = a.y - b.y, x2 = c.x - b.x, y2 = c.y - b.y;
    return Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)) * 180 / Math.PI;
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  // Landmarke eines Körperteils; x mit dem Seitenverhältnis entzerrt, null wenn nicht sicher sichtbar
  function point(lm, part, side, aspect, minVis) {
    var p = lm[IDX[part][side]];
    if (!p || (p.visibility != null && p.visibility < (minVis || VIS)) || p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) return null;
    return { x: p.x * aspect, y: p.y, v: p.visibility == null ? 1 : p.visibility };
  }
  // Grobe Körperlage, damit Herumlaufen oder Aufstehen nicht mitzählt
  function gateOk(gate, lm, side, aspect) {
    if (!gate) return true;
    var s = point(lm, 'shoulder', side, aspect);
    if (!s) return false;
    if (gate.hands) {
      var w = point(lm, 'wrist', side, aspect);
      return !!w && w.y < s.y + 0.06;
    }
    var h = point(lm, 'hip', side, aspect);
    if (!h) return false;
    var steep = Math.atan2(Math.abs(h.y - s.y), Math.abs(h.x - s.x)) * 180 / Math.PI;
    if (gate.flat) return steep <= gate.flat;
    if (gate.upright) return s.y < h.y;
    if (gate.hipsUp) return h.y < s.y + 0.03;
    return true;
  }
  // Liegestütze von der Seite: ohne sichtbare Hüfte reicht es, dass die Hand unter dem Ellbogen steht
  function pushGateOk(cfg, lm, side, aspect) {
    if (point(lm, 'hip', side, aspect)) return gateOk(cfg.gate, lm, side, aspect);
    var s = point(lm, 'shoulder', side, aspect, PUSH_VIS), e = point(lm, 'elbow', side, aspect, PUSH_VIS), w = point(lm, 'wrist', side, aspect, PUSH_VIS);
    return !!s && !!e && !!w && w.y > e.y && w.y > s.y;
  }
  function measure(cfg, lm, side, aspect) {
    var pts = [], vis = 1, i;
    for (i = 0; i < PARTS[cfg.measure].length; i++) {
      var p = point(lm, PARTS[cfg.measure][i], side, aspect, cfg.front ? PUSH_VIS : 0);
      if (!p) return null;
      pts.push(p); vis = Math.min(vis, p.v);
    }
    var v = cfg.measure === 'tilt'
      ? Math.atan2(pts[1].y - pts[0].y, Math.abs(pts[0].x - pts[1].x)) * 180 / Math.PI
      : angle(pts[0], pts[1], pts[2]);
    return { side: side, value: v, vis: vis, footY: pts[pts.length - 1].y };
  }
  // Schulterbreite im Verhältnis zum Oberarm (bzw. Rumpf): groß = Blick von vorn, klein = von der Seite
  function frontRatio(lm, aspect) {
    var raw = function (i) { return { x: lm[i].x * aspect, y: lm[i].y }; };
    var ls = point(lm, 'shoulder', 0, aspect), rs = point(lm, 'shoulder', 1, aspect);
    if (!ls && !rs) return null;
    var width = dist(raw(11), raw(12)), ref = 0;
    [0, 1].forEach(function (s) {
      var sh = point(lm, 'shoulder', s, aspect), el = point(lm, 'elbow', s, aspect), hip = point(lm, 'hip', s, aspect);
      if (sh && el) ref = Math.max(ref, dist(sh, el));
      if (sh && hip) ref = Math.max(ref, dist(sh, hip) * 0.8);
    });
    if (ref) return width / ref;
    return ls && rs && width > 0.12 ? 1 : null;    // Ellbogen und Hüfte verdeckt: breite Schultern = von vorn
  }
  // anchor: zuletzt sichere Lage der Hände. Sie liegen am Boden, also gilt sie weiter, wenn eine Hand verdeckt ist
  function measureFront(lm, aspect, anchor) {
    var ls = point(lm, 'shoulder', 0, aspect, PUSH_VIS), rs = point(lm, 'shoulder', 1, aspect, PUSH_VIS);
    if (!ls || !rs) return { status: 'hidden' };
    var width = dist(ls, rs), limit = Math.max(HANDS_STILL * width, 0.08), moved = false, sum = 0, n = 0;
    if (width < 0.05) return { status: 'hidden' };
    var hands = [0, 1].map(function (s) {
      var w = point(lm, 'wrist', s, aspect, PUSH_VIS), a = anchor && anchor[s];
      if (w && a && dist(w, a) > limit) { moved = true; w = null; }
      var use = w || a;
      if (use) { sum += use.y; n++; }
      return use;
    });
    if (!n) return { status: 'hidden' };
    var h = sum / n - (ls.y + rs.y) / 2;
    if (h <= 0 && !anchor) return { status: 'pose' };
    return { value: h / width, hands: hands, moved: moved };
  }

  /* Ausführung einer Liegestütze in Prozent. Alle Grenzen sind geschätzte Richtwerte.
     Teile: Tiefe, Arme oben gestreckt, Körper gerade (nur von der Seite messbar). Fehlt ein Teil, zählen die übrigen. */
  function ramp(v, zero, full) { return Math.max(0, Math.min(1, (v - zero) / (full - zero))); }
  function formScore(o) {
    var parts = [
      [45, o.view === 'front' ? ramp(o.low / o.top, 0.9, 0.5) : ramp(o.low, 140, 95), 'Geh tiefer runter'],
      [25, o.stretch == null ? null : ramp(o.stretch, 125, 160), 'Streck oben die Arme'],
      [30, o.body == null ? null : ramp(o.body, 135, 168), 'Halte den Körper gerade']
    ].filter(function (p) { return p[1] != null; });
    var sum = 0, weight = 0, worst = parts[0];
    parts.forEach(function (p) { sum += p[0] * p[1]; weight += p[0]; if (p[1] < worst[1]) worst = p; });
    return { score: Math.round(sum / weight * 100), tip: worst[1] < 0.8 ? worst[2] : 'Sauber!' };
  }
  function jointAngle(part, lm, side, aspect) {
    var p = PARTS[part].map(function (k) { return point(lm, k, side, aspect); });
    return p[0] && p[1] && p[2] ? angle(p[0], p[1], p[2]) : null;
  }
  function meanAngle(part, lm, aspect) {
    var a = [0, 1].map(function (s) { return jointAngle(part, lm, s, aspect); }).filter(function (v) { return v != null; });
    return a.length ? (a[0] + a[a.length - 1]) / 2 : null;
  }

  function createRepCounter(cfg) {
    var dir = cfg.active < cfg.rest ? -1 : 1;                 // -1: Winkel wird in der Bewegung kleiner
    var minMs = cfg.minMs || 600;
    var count = 0, phase, side, view, buf, smooth, lastT, lastSeen, restT, top, low, anchor, movedT, viewT, proven;
    var arm, stretch, bodySum, bodyN, form;       // Messwerte für die Ausführung
    function clearForm() { arm = stretch = null; bodySum = bodyN = 0; }
    var lostMs = cfg.front ? PUSH_LOST_MS : LOST_MS;
    function abort() { phase = 'wait'; buf = []; smooth = null; restT = 0; top = 0; low = 0; anchor = null; movedT = 0; clearForm(); }
    function clear() { abort(); side = null; view = 'side'; viewT = 0; proven = false; lastT = 0; lastSeen = null; }
    clear();

    // Seite bzw. Bein wählen: 'best' = besser sichtbar, 'min'/'max' = Winkel, 'low' = Standbein (tieferer Fuß)
    function pick(list) {
      var mode = cfg.side || 'best';
      if (list.length === 1) return list[0];
      var a = list[0], b = list[1];
      if (mode === 'min') return a.value <= b.value ? a : b;
      if (mode === 'max') return a.value >= b.value ? a : b;
      if (mode === 'low' && Math.abs(a.footY - b.footY) > 0.05) return a.footY > b.footY ? a : b;
      var cur = a.side === side ? a : b.side === side ? b : null;
      var best = a.vis >= b.vis ? a : b;
      return cur && (phase === 'active' || best.vis - cur.vis < 0.15) ? cur : best;
    }
    function result(status, counted) { return { count: count, phase: phase, status: status, value: smooth, side: side, view: view, counted: !!counted, form: counted && cfg.front ? form : null }; }
    function missing(status, t) {
      if (lastSeen == null || t - lastSeen > lostMs) abort();
      return result(status);
    }
    // Median über drei Bilder gegen Ausreißer, danach zeitabhängig glätten
    function filter(v, t) {
      buf.push(v); if (buf.length > 3) buf.shift();
      var med = buf.slice().sort(function (x, y) { return x - y; })[Math.floor(buf.length / 2)];
      var k = smooth == null ? 1 : 1 - Math.exp(-Math.max(1, t - lastT) / SMOOTH_MS);
      smooth = smooth == null ? med : smooth + (med - smooth) * k;
      lastT = t;
      return buf.length >= 3;
    }
    function complete(t) {
      var ok = t - restT >= minMs;
      if (ok) { count++; proven = true; }
      return ok;
    }

    function trackForm(lm, aspect) {
      if (phase === 'rest') {
        var e = view === 'front' ? meanAngle('elbow', lm, aspect) : smooth;
        if (e != null) { arm = arm == null ? e : arm + (e - arm) * 0.4; stretch = Math.max(stretch || 0, arm); }
      } else if (phase === 'active' && view === 'side') {
        var b = jointAngle('hip', lm, side, aspect);
        if (b != null) { bodySum += b; bodyN++; }
      }
    }
    // Zurück nach oben: der größte Teil des eigenen Wegs reicht, ganz durchgestreckte Arme sind nicht nötig
    function pushStep(t, start, down, nearTop) {
      if (phase === 'wait') {
        if (smooth < start) return false;
        phase = 'rest'; top = smooth; restT = t;
      } else if (phase === 'rest') {
        if (smooth >= nearTop) { restT = t; top = Math.max(smooth, top - (top - smooth) * 0.05); }
        if (smooth <= down) { phase = 'active'; low = smooth; }
      } else {
        low = Math.min(low, smooth);
        if (smooth >= low + (top - low) * BACK) {
          var counted = complete(t);
          if (counted) form = formScore({ view: view, top: top, low: low, stretch: stretch, body: bodyN ? bodySum / bodyN : null });
          clearForm();
          phase = 'rest'; restT = t; top = smooth;
          return counted;
        }
      }
      return false;
    }

    // Von vorn: Höhe der Schultern über den Händen, die Hände müssen liegen bleiben
    function updateFront(lm, t, aspect) {
      if (lastSeen != null && t - lastSeen > lostMs) abort();
      var m = measureFront(lm, aspect, anchor);
      if (m.value == null) return missing(m.status, t);
      lastSeen = t;
      if (!m.moved) movedT = 0;
      else if (!movedT) movedT = t;
      else if (t - movedT > MOVED_MS) { abort(); return result('pose'); }
      if (!filter(m.value, t)) return result('ok');
      trackForm(lm, aspect);
      var counted = pushStep(t, TOP_MIN, top * DOWN, top * UP);
      if (phase === 'wait') return result('pose');
      if (!anchor || (phase === 'rest' && !m.moved && smooth >= top * UP)) anchor = m.hands;
      return result('ok', counted);
    }

    function update(lm, t, aspect) {
      aspect = aspect || 1;
      if (!lm || lm.length < 29) return missing('nobody', t);
      if (cfg.front) {
        var r = phase === 'active' ? null : frontRatio(lm, aspect);
        if (r != null) {
          var next = r > 0.75 ? 'front' : r < 0.45 ? 'side' : view;
          // Erst wechseln, wenn die neue Ansicht anhält: ein Sprung darf keine Wiederholung kosten
          if (next === view) viewT = 0;
          else if (!viewT) viewT = t;
          else if (t - viewT > (proven ? 1000 : 200)) { view = next; viewT = 0; proven = false; abort(); side = null; lastSeen = null; }
        }
        if (view === 'front') return updateFront(lm, t, aspect);
      }
      var list = [], status = 'hidden';
      [0, 1].forEach(function (s) {
        var m = measure(cfg, lm, s, aspect);
        if (!m) return;
        if ((cfg.front ? pushGateOk(cfg, lm, s, aspect) : gateOk(cfg.gate, lm, s, aspect))) list.push(m); else status = 'pose';
      });
      if (!list.length) return missing(status, t);
      var m = pick(list);
      if (lastSeen != null && t - lastSeen > lostMs) abort();
      else if ((cfg.side || 'best') === 'best' && side != null && m.side !== side) { buf = []; smooth = null; if (phase === 'active' && !cfg.front) abort(); }
      side = m.side; lastSeen = t;
      if (!filter(m.value, t)) return result('ok');

      if (cfg.front) {
        trackForm(lm, aspect);
        var done = pushStep(t, SIDE_TOP, Math.min(SIDE_LOW, top - SIDE_DROP), top - 15);
        return result('ok', done);
      }
      var atRest = (smooth - cfg.rest) * dir <= 0, atActive = (smooth - cfg.active) * dir >= 0, counted = false;
      if (atRest) {
        if (phase === 'active') counted = complete(t);
        phase = 'rest'; restT = t;
      } else if (atActive && phase === 'rest') phase = 'active';
      return result('ok', counted);
    }

    return {
      update: update,
      add: function (n) { count = Math.max(0, count + n); return count; },
      reset: function () { count = 0; clear(); },
      interrupt: clear,
      get count() { return count; }
    };
  }

  /* ---------- Unterstützte Übungen ----------
     measure: elbow/knee/hip = Gelenkwinkel, tilt = Neigung des Rumpfs gegen die Waagerechte.
     rest = Ausgangsstellung, active = Umkehrpunkt (Grad). Eine Wiederholung: rest → active → rest.
     front: zusätzlich Ansicht von vorn (Handy liegt vor einem am Boden an). */
  var SEITE = 'Stell das Handy seitlich von dir auf, etwa 2–3 m entfernt. Der ganze Körper muss im Bild sein.';
  var VORN = 'Stell das Handy vor dir auf (oder leicht seitlich), etwa 2–3 m entfernt. Körper und Hände müssen im Bild sein.';
  var STUETZ = 'Lehne das Handy vor dir am Boden an, sodass Kopf, Schultern und beide Hände im Bild sind. Oder stell es seitlich auf, dann mit dem ganzen Körper im Bild.';
  var FLACH = { flat: 55 }, STEHT = { upright: true }, HANG = { hands: true };
  function C(m, rest, active, gate, extra) {
    return Object.assign({ measure: m, rest: rest, active: active, gate: gate || null, hint: SEITE }, extra);
  }
  var PUSH = C('elbow', 150, 105, FLACH, { front: true, hint: STUETZ, minMs: 350 });
  var PULL = C('elbow', 145, 95, HANG, { hint: VORN, minMs: 800 });
  var SEITENWECHSEL = 'Gezählt wird das arbeitende Bein. Nach dem Seitenwechsel läuft die Zahl weiter.';
  var BEIDE = 'Jede Streckung zählt 1, links und rechts zusammen.';
  var CONF = {
    liegestuetze: PUSH,
    knie_liegestuetze: PUSH,
    diamant: PUSH,
    liegestuetze_erhoeht: PUSH,
    liegestuetze_fuesse_hoch: PUSH,
    pike: C('elbow', 150, 110, { hipsUp: true }),
    sphinx: C('elbow', 115, 150, FLACH),
    boden_dips: C('elbow', 150, 115),
    dips_erhoeht: C('elbow', 150, 110),
    klimmzug_hochbett: PULL,
    klimmzug_hochbett_untergriff: PULL,
    klimmzug_beinhilfe: PULL,
    schraeg_rudern_bett: C('elbow', 145, 100, null, { minMs: 700 }),
    kniebeuge_kg: C('knee', 155, 110, STEHT),
    sprungkniebeuge: C('knee', 150, 110, STEHT, { minMs: 500 }),
    ausfallschritt: C('knee', 155, 115, STEHT, { note: 'Jeder Ausfallschritt zählt 1, links und rechts zusammen.' }),
    bulgarisch: C('knee', 150, 110, STEHT, { side: 'low', note: SEITENWECHSEL }),
    glutebridge: C('hip', 140, 160, FLACH),
    hipthrust_erhoeht: C('hip', 135, 158, { flat: 70 }),
    fersenbruecke: C('hip', 148, 164, FLACH),
    bruecke_einbeinig: C('hip', 140, 160, FLACH, { side: 'low', note: SEITENWECHSEL }),
    donkeykick: C('hip', 115, 145, FLACH, { side: 'max', note: SEITENWECHSEL }),
    birddog: C('hip', 115, 150, FLACH, { side: 'max', note: BEIDE, minMs: 800 }),
    deadbug: C('hip', 115, 145, FLACH, { side: 'max', note: BEIDE, minMs: 800 }),
    goodmorning: C('hip', 158, 125, null),
    kreuzheben_einbein: C('hip', 158, 125, null, { side: 'min', note: SEITENWECHSEL, minMs: 800 }),
    beinheben_liegend: C('hip', 150, 115, FLACH),
    knieheben_hang: C('hip', 150, 120, HANG),
    crunch: C('tilt', 10, 22, null, { note: 'Bei Crunches ist die Bewegung klein: Handy auf Bodenhöhe und gerade aufstellen. Zählung bitte prüfen.' })
  };

  /* ---------- Bildausschnitt und Erkennungstakt (ohne DOM) ---------- */
  var PANEL_H = 196, PANEL_W = 300, MAX_CROP = 0.1;
  // Platz für das Kamerabild in der Fläche W x H bei Videoformat a = Breite / Höhe.
  // Volle Breite (hochkant) bzw. volle Höhe (quer); für die Anzeigen höchstens MAX_CROP beschneiden.
  function stageBox(W, H, a) {
    var keep = 1 - MAX_CROP, full, w, h;
    if (W <= H) {
      full = W / a;
      h = Math.min(full, Math.max(H - PANEL_H, full * keep), H - 170);
      w = h < full * keep ? h * a / keep : W;
      return { side: false, x: (W - w) / 2, y: 0, w: w, h: h };
    }
    full = H * a;
    w = Math.min(full, Math.max(W - PANEL_W, full * keep), W - 240);
    h = w < full * keep ? w / a / keep : H;
    return { side: true, x: 0, y: (H - h) / 2, w: w, h: h };
  }
  // Abstand zwischen zwei Erkennungen: rund 30/s; dauert eine länger, bleiben rund 10 ms Luft für die Anzeige
  function detectGap(avgMs) { return Math.min(120, Math.max(33, avgMs + 10)); }

  window.RepCam = { createRepCounter: createRepCounter, configs: CONF, stageBox: stageBox, detectGap: detectGap };

  /* ---------- Kamera und Modell ---------- */
  var SND_KEY = 'fit_camsound', LAST_KEY = 'fit_camlast';
  var BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  var box, video, canvas, ctx;
  var pickOpener = null;          // Knopf, der die Auswahl geöffnet hat (bekommt den Fokus zurück)

  var ses = null;                 // offene Ansicht: { counter, conf, goal, opener }
  var stream = null, camReq = 0;  // camReq entwertet laufende getUserMedia-Anfragen
  var model = null, modelPromise = null, delegate = '', forceCpu = false;
  var raf = 0, lastRun = 0, lastVideoTime = -1, errors = 0, frames = 0;
  var avgMs = 0, switching = false, held = false, tracked = false, seenAt = 0;
  var facing = 'user', sound = true;
  try { sound = localStorage.getItem(SND_KEY) !== 'off'; } catch (x) { /* ohne Speicher */ }

  // Aufstellhinweis: nur zu Beginn, bis zur ersten Ausgangsposition, höchstens TIP_MS
  var TIP_MS = 9000, tipT = null;
  function hideTip() { clearTimeout(tipT); $('#camTip').hidden = true; }
  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function status(msg) { setText('#camStatus', msg); }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent('repcam:' + name, { detail: detail || {} })); }
  // Die Kampfuhr steht bei offenem Menü, im Hintergrund und während des Kamerawechsels
  function syncHold() {
    var on = !!ses && (!$('#camMenu').hidden || switching || document.visibilityState === 'hidden');
    if (on === held) return;
    held = on;
    emit('hold', { on: on });
  }
  // Grüner Punkt und Rahmen: alle nötigen Körperteile sind erkannt
  function setTracked(on) {
    if (on === tracked) return;
    tracked = on;
    box.classList.toggle('tracked', on);
    setText('#camTrack', on ? 'Erkannt' : 'Suche dich …');
  }
  function layout() {
    if (!ses) return;
    var live = stream && video.videoWidth, W = box.clientWidth, H = box.clientHeight;
    var r = stageBox(W, H, live ? video.videoWidth / video.videoHeight : W > H ? 4 / 3 : 3 / 4);
    box.classList.toggle('side', r.side);
    box.classList.toggle('tall', !r.side && H - r.h > 430);   // viel Platz darunter: Figur über die Zahl
    ['x', 'y', 'w', 'h'].forEach(function (k) { box.style.setProperty('--s' + k, Math.round(r[k]) + 'px'); });
  }
  function showError(msg, retry) {
    $('#camError').hidden = !msg;
    setText('#camErrorText', msg || '');
    $('#camRetry').hidden = !retry;
    $(msg ? '#camManualSlot' : '#camManualHome').appendChild($('#camManual'));
    if (msg) hideTip();
  }
  function showLoading(msg) { $('#camLoading').hidden = !msg; setText('#camLoading', msg || ''); }

  function stopStream() {
    camReq++;
    if (box) setTracked(false);
    cancelAnimationFrame(raf); raf = 0;
    if (stream) stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); });
    stream = null;
    if (video) { video.pause(); video.srcObject = null; }
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  function cameraError(x) {
    var n = x && x.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Der Zugriff auf die Kamera wurde verweigert. Erlaube die Kamera in den Einstellungen deines Browsers für diese Seite und versuche es erneut.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'Es wurde keine Kamera gefunden.';
    if (n === 'NotReadableError' || n === 'AbortError') return 'Die Kamera ist belegt oder lässt sich nicht starten. Schließe andere Apps, die die Kamera nutzen, und versuche es erneut.';
    return 'Die Kamera konnte nicht gestartet werden.';
  }
  function startCamera() {
    stopStream();
    showError('');
    layout();
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) {
      switching = false; syncHold();
      showLoading('');
      showError('Die Kamera ist hier nicht verfügbar. Öffne die Seite über https in einem aktuellen Browser. Du kannst trotzdem mit +1 zählen.');
      status('Manuell zählen mit +1 und −1');
      return;
    }
    var req = camReq;
    showLoading('Kamera wird gestartet …');
    status('Bitte den Zugriff auf die Kamera erlauben.');
    md.getUserMedia({ audio: false, video: {
      facingMode: { ideal: facing },
      width: { ideal: 640 }, height: { ideal: 480 },     // 4:3 = in der Regel der ganze Sensor
      resizeMode: { ideal: 'none' }                      // kein Zuschnitt durch den Browser; unbekannt = ignoriert
    } }).then(function (s) {
      // Inzwischen geschlossen, gewechselt oder im Hintergrund: Kamera sofort wieder aus.
      if (req !== camReq || !ses) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var track = s.getVideoTracks()[0];
      var real = track.getSettings ? track.getSettings().facingMode : '';
      $('#camStage').classList.toggle('mirror', (real || facing) !== 'environment');
      widestView(track);
      track.onended = function () {
        stopStream(); showError('Die Kamera wurde unterbrochen.', true); status('Manuell zählen mit +1 und −1');
      };
      video.srcObject = s;
      var p = video.play();
      if (p) p.catch(function () {});
      lastVideoTime = -1;
      if (model) showLoading(''); else loadModel();
      raf = requestAnimationFrame(loop);
    }).catch(function (x) {
      if (req !== camReq || !ses) return;
      switching = false; syncHold();
      showLoading('');
      showError(cameraError(x) + ' Du kannst trotzdem mit +1 zählen.', true);
      status('Manuell zählen mit +1 und −1');
    });
  }

  // Weitestes Sichtfeld: kleinster Zoom, falls das Gerät ihn anbietet
  function widestView(track) {
    try {
      var caps = track.getCapabilities && track.getCapabilities();
      if (caps && caps.zoom && typeof caps.zoom.min === 'number') track.applyConstraints({ advanced: [{ zoom: caps.zoom.min }] }).catch(function () {});
    } catch (x) { /* ohne Zoom weiter */ }
  }

  function createModel() {
    var base = new URL('vendor/mediapipe/', document.baseURI).href;
    return import(base + 'vision_bundle.mjs').then(function (mp) {
      return mp.FilesetResolver.forVisionTasks(base + 'wasm').then(function (files) {
        function make(d) {
          return mp.PoseLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: base + 'pose_landmarker_lite.task', delegate: d },
            runningMode: 'VIDEO', numPoses: 1,
            // Etwas unter dem Standard 0,5: Person schneller finden und seltener verlieren (jede neue
            // Suche kostet Zeit). Gezählt wird nur mit sichtbaren Gelenken (VIS, bei Liegestützen PUSH_VIS).
            minPoseDetectionConfidence: 0.35, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.4
          }).then(function (m) { delegate = d; return warmUp(m); });
        }
        return forceCpu ? make('CPU') : make('GPU').catch(function () { return make('CPU'); });
      });
    });
  }
  // Ein Leerbild vorab, damit das erste echte Bild nicht auf die Einrichtung wartet
  function warmUp(m) {
    try {
      var blank = document.createElement('canvas');
      blank.width = blank.height = 256;
      blank.getContext('2d').fillRect(0, 0, 256, 256);
      m.detectForVideo(blank, performance.now());
    } catch (x) { console.warn('Aufwärmen der Körpererkennung fehlgeschlagen:', x); }
    return m;
  }
  // Schon beim Öffnen der Auswahl laden; ein Fehler zeigt sich erst beim Start der Kamera
  function fetchModel() {
    if (model || modelPromise) return;
    modelPromise = createModel().then(function (m) {
      model = m; modelPromise = null; errors = 0;
      if (ses) showLoading('');
    }).catch(function (x) {
      modelPromise = null;
      console.warn('Körpererkennung nicht geladen:', x);
      if (ses) modelFailed();
    });
  }
  function loadModel() {
    if (model) { showLoading(''); return; }
    showLoading('Körpererkennung wird geladen … (beim ersten Mal ca. 17 MB)');
    status('Einen Moment – du kannst dich schon aufstellen.');
    fetchModel();
  }
  function modelFailed() {
    showLoading('');
    showError('Die Körpererkennung konnte nicht geladen werden. Das Kamerabild läuft weiter, zähle mit +1.', true);
    status('Manuell zählen mit +1 und −1');
  }
  function detectFailed(x) {
    if (++errors < 5) return;
    console.warn('Körpererkennung abgebrochen:', x);
    var old = model; model = null; errors = 0;
    try { old.close(); } catch (e) { /* egal */ }
    // Manche Grafikchips scheitern erst beim Rechnen: einmal mit dem Prozessor neu laden.
    if (delegate === 'GPU') { forceCpu = true; loadModel(); }
    else modelFailed();
  }

  /* ---------- Erkennungsschleife und Skelett ---------- */
  function statusText(r) {
    var stuetz = !!ses.conf.front;
    if (r.status === 'nobody') return stuetz ? 'Körper nicht erkannt – Kopf, Schultern und Hände ins Bild' : 'Körper nicht erkannt – weiter weg gehen';
    if (r.status === 'hidden') return stuetz ? 'Schultern und beide Hände ins Bild' : 'Nicht alle Gelenke sichtbar – ganzen Körper ins Bild';
    if (r.status === 'pose' || r.phase === 'wait') return 'Nimm die Ausgangsposition ein';
    return r.phase === 'active' ? 'Gut – jetzt zurück' : 'Bereit – los geht’s';
  }
  function loop(now) {
    raf = 0;
    if (!ses || !stream) return;
    raf = requestAnimationFrame(loop);
    if (!model || video.readyState < 2 || !video.videoWidth) return;
    // Etwas Spielraum, damit bei 60 Hz jedes zweite Bild drankommt
    if (now - lastRun < detectGap(avgMs) - 5 || video.currentTime === lastVideoTime) return;
    lastRun = now; lastVideoTime = video.currentTime;
    var t = performance.now(), lm;
    try {
      var res = model.detectForVideo(video, t);
      lm = res.landmarks && res.landmarks[0];
      errors = 0; frames++;
    } catch (x) { detectFailed(x); return; }
    var took = performance.now() - t;
    avgMs = avgMs ? avgMs * 0.9 + Math.min(took, 200) * 0.1 : Math.min(took, 40);
    var w = video.videoWidth, h = video.videoHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    drawSkeleton(lm, w, h);
    drawAngles(lm, w, h);
    var r = ses.counter.update(lm, t, w / h);
    status(statusText(r));
    if (r.status === 'ok' || r.status === 'pose') { seenAt = t; setTracked(true); }
    else if (t - seenAt > 400) setTracked(false);          // kurze Aussetzer nicht anzeigen
    if (r.phase === 'rest') hideTip();     // Ausgangsposition erkannt
    if (r.counted) { if (r.form) formDone(r.form); repDone(1, false, r.form); }
  }
  function drawSkeleton(lm, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;
    var seen = function (i) { return lm[i] && (lm[i].visibility == null || lm[i].visibility >= VIS); };
    var lw = Math.max(3, w / 140);
    ctx.lineCap = 'round';
    ctx.fillStyle = '#fff';
    var used = {};
    ctx.beginPath();
    BONES.forEach(function (b) {
      if (!seen(b[0]) || !seen(b[1])) return;
      ctx.moveTo(lm[b[0]].x * w, lm[b[0]].y * h); ctx.lineTo(lm[b[1]].x * w, lm[b[1]].y * h);
      used[b[0]] = used[b[1]] = true;
    });
    [[4, 'rgba(56,189,248,.22)'], [2.2, 'rgba(56,189,248,.55)'], [0.8, '#e0f7ff']].forEach(function (p) {
      ctx.lineWidth = lw * p[0]; ctx.strokeStyle = p[1]; ctx.stroke();
    });
    Object.keys(used).forEach(function (i) {
      ctx.beginPath(); ctx.arc(lm[i].x * w, lm[i].y * h, lw, 0, 2 * Math.PI); ctx.fill();
    });
  }

  // Gradzahlen an Ellbogen, Schulter, Hüfte und Knie: Winkel, wie er im Bild zu sehen ist
  var JOINTS = [[11, 13, 15], [12, 14, 16], [13, 11, 23], [14, 12, 24], [11, 23, 25], [12, 24, 26], [23, 25, 27], [24, 26, 28]], shown = {};
  function drawAngles(lm, w, h) {
    if (!lm) { shown = {}; return; }
    var scale = Math.max(canvas.clientWidth / w, canvas.clientHeight / h) || 1, px = 14 / scale;
    var flip = $('#camStage').classList.contains('mirror'), placed = [];
    var px3 = function (i) { return { x: lm[i].x * w, y: lm[i].y * h }; };
    ctx.font = '800 ' + px + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    JOINTS.map(function (j) {
      return { j: j, v: Math.min.apply(null, j.map(function (i) { return lm[i] ? lm[i].visibility == null ? 1 : lm[i].visibility : 0; })) };
    }).sort(function (a, b) { return b.v - a.v; }).forEach(function (o) {
      var id = o.j[1];
      if (o.v < VIS) { delete shown[id]; return; }
      var a = angle(px3(o.j[0]), px3(id), px3(o.j[2])), c = px3(id);
      shown[id] = shown[id] == null ? a : shown[id] + (a - shown[id]) * 0.35;      // ruhige Anzeige
      var bw = px * 2.9, bh = px * 1.35, x = c.x, y = c.y - px * 1.3;
      x = Math.max(bw / 2, Math.min(w - bw / 2, x)); y = Math.max(bh / 2, Math.min(h - bh / 2, y));
      // Liegen linke und rechte Seite übereinander, bleibt nur die besser sichtbare Zahl
      if (placed.some(function (p) { return Math.abs(p.x - x) < bw && Math.abs(p.y - y) < bh; })) return;
      placed.push({ x: x, y: y });
      ctx.save();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);                 // das Bild ist gespiegelt, die Zahl soll lesbar bleiben
      ctx.fillStyle = 'rgba(10,10,11,.78)'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = '#fbb50b'; ctx.fillText(Math.round(shown[id]) + '°', 0, px * 0.06);
      ctx.restore();
    });
  }

  /* ---------- Anzeige und Bedienung ---------- */
  function formAvg() { return ses && ses.forms.length ? Math.round(ses.forms.reduce(function (a, b) { return a + b; }, 0) / ses.forms.length) : null; }
  function clearForms() { ses.forms = []; $('#camForm').hidden = true; }
  // Großes Lob im Bild; leer, wenn die Ausführung dafür nicht reicht
  function praise(f) { return !f ? '' : f.score >= 90 ? 'PERFEKT!' : f.score >= 75 ? 'SEHR GUT!' : f.score >= 60 ? 'GUT!' : ''; }
  function formDone(f) {
    ses.forms.push(f.score);
    var el = $('#camForm');
    el.className = 'camform ' + (f.score >= 80 ? 'good' : f.score >= 50 ? 'mid' : 'low');
    setText('#camFormNow', f.score + ' %');
    setText('#camFormTip', f.tip);
    setText('#camFormAvg', 'Schnitt ' + formAvg() + ' %');
    el.hidden = false;
  }
  function tickSound() { if (sound && window.fitAudio) window.fitAudio.tick(); }
  /* Punkte-Skala: jeder Punkt eine Wiederholung (ab 50 mehrere), der Strich steht beim aktuellen Stand.
     Sie reicht bis zum Ziel aus dem Plan, sonst bis 10; danach wächst sie mit. */
  var scaleMax = 0;
  function scaleEnd(n, goal) {
    if (goal && n <= goal) return goal;
    var steps = [10, 20, 30, 50];
    for (var i = 0; i < steps.length; i++) if (n <= steps[i]) return steps[i];
    return Math.ceil(n / 50) * 50;
  }
  function paintScale(n) {
    var max = scaleEnd(n, ses.goal ? ses.goal.min : 0), step = Math.ceil(max / 30), i, html = '';
    if (max !== scaleMax) {
      scaleMax = max;
      for (i = 0; i <= max; i += step) html += '<i data-n="' + i + '" style="left:' + i / max * 100 + '%"' + (i % 5 === 0 ? ' class="big"' : '') + '></i>';
      [0, max / 2, max].forEach(function (v) { if (v % 1 === 0) html += '<small style="left:' + v / max * 100 + '%">' + v + '</small>'; });
      $('#scaleDots').innerHTML = html;
    }
    $('#scaleDots').querySelectorAll('i').forEach(function (el) { el.classList.toggle('on', n > 0 && +el.dataset.n <= n); });
    $('#scaleFill').style.width = $('#scaleMark').style.left = n / max * 100 + '%';
    setText('#scaleNum', String(n));
  }
  function paintCount() {
    var n = ses.counter.count;
    paintScale(n);
    setText('#camNum', String(n));
    setText('#camGoal', ses.goal ? '/ ' + ses.goal.label : '');
    var el = $('#camCount');
    el.classList.toggle('done', !!ses.goal && n >= ses.goal.min);
    el.classList.toggle('nogoal', !ses.goal);
    el.classList.toggle('wide', n > 99);
    $('#camArc').style.strokeDashoffset = ses.goal ? 100 - Math.min(100, n / ses.goal.min * 100) : 100;
    $('#camMinus').disabled = n === 0;
    setText('#camLive', n + (n === 1 ? ' Wiederholung' : ' Wiederholungen'));
  }
  function pop() {
    var el = $('#camCount');
    el.classList.remove('pop');
    void el.offsetWidth;          // Animation neu starten
    el.classList.add('pop');
  }
  // Jede Änderung um eine Wiederholung läuft hier durch (automatisch oder per Knopf)
  function repDone(delta, manual, form) {
    paintCount();
    if (delta > 0) { hideTip(); pop(); tickSound(); }
    if (form && form.score >= 90 && sound && window.fitAudio) window.fitAudio.tone(1760, 0.18, 0.1);
    emit('rep', { delta: delta, count: ses.counter.count, manual: manual, praise: praise(form) });
  }
  function manual(n) {
    if (!ses) return;
    var before = ses.counter.count;
    if (ses.counter.add(n) !== before) repDone(n, true);
  }
  function paintSound() {
    var b = $('#camSound');
    b.textContent = sound ? 'Ton an' : 'Ton aus';
    b.setAttribute('aria-pressed', sound);
  }
  // Ziel nur bei Zahl oder Bereich wie "12" oder "10–12", nicht bei Zeitangaben
  function parseGoal(reps) {
    var m = /^\s*(\d+)\s*(?:[–—-]\s*(\d+)\s*)?$/.exec(String(reps == null ? '' : reps));
    return m && +m[1] > 0 ? { min: +m[1], label: m[2] ? m[1] + '–' + m[2] : m[1] } : null;
  }
  function setBackground(dialog) {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el.tagName !== 'SCRIPT') el.inert = !!dialog && el !== dialog;
    });
    document.documentElement.classList.toggle('camopen', !!dialog);
  }

  // Übungen aus dem Plan im Editor (sonst dem zuletzt gespeicherten), doppelte nur einmal
  function planItems() {
    var plan = cur || plans[0], seen = {}, list = [];
    if (plan) plan.days.forEach(function (d) {
      d.items.forEach(function (it) {
        if (CONF[it.exId] && !seen[it.exId]) { seen[it.exId] = true; list.push({ id: it.exId, reps: it.reps }); }
      });
    });
    return list;
  }
  function lastUsed() {
    try { var id = localStorage.getItem(LAST_KEY); return CONF.hasOwnProperty(id) ? id : null; } catch (x) { return null; }
  }
  function tile(id, reps) {
    var goal = parseGoal(reps);
    return '<button type="button" class="tile" data-ex="' + id + '"' + (goal ? ' data-reps="' + esc(reps) + '"' : '') + '>' +
      figureSVG(EXBYID[id]) + '<b>' + esc(EXBYID[id].name) + '</b>' + (goal ? '<small>Ziel ' + goal.label + ' Wdh.</small>' : '') + '</button>';
  }
  function renderPicker() {
    var plan = planItems(), last = lastUsed(), html = '', reps = null;
    var hit = plan.filter(function (p) { return p.id === (last || 'liegestuetze'); })[0];
    if (hit && parseGoal(hit.reps)) reps = hit.reps;
    // Ohne Boss-Kampf; mit Boss-Kampf übernimmt die Kampfkarte (boss.js) diesen Platz
    if (last) html += '<button type="button" class="gamebtn pickgo pickcont" data-ex="' + last + '"' + (reps ? ' data-reps="' + esc(reps) + '"' : '') + '>Weiter mit ' + esc(EXBYID[last].name) + '</button>';
    if (plan.length) html += '<h3>Aus deinem Trainingsplan</h3><div class="tiles" id="pickPlan">' + plan.map(function (p) { return tile(p.id, p.reps); }).join('') + '</div>';
    html += '<h3>Alle Übungen mit Kamera</h3><div class="tiles" id="pickAll">' + EXERCISES.filter(function (e) { return CONF[e.id]; }).map(function (e) { return tile(e.id); }).join('') + '</div>';
    $('#pickList').innerHTML = html;
    emit('picker', { exId: last, reps: reps });
  }
  function openPicker(opener) {
    if (ses) return;
    pickOpener = opener && opener.focus ? opener : $('#actStart');

    renderPicker();
    fetchModel();
    $('#pick').hidden = false;
    setBackground($('#pick'));
    $('#pickBody').scrollTop = 0;
    ($('#pickFight:not([hidden]) .pickgo') || $('#pickList .pickcont:not([hidden])') || $('#pickClose')).focus();
  }
  function closePicker() {
    if ($('#pick').hidden) return;
    $('#pick').hidden = true;
    $('#pickList').innerHTML = '';
    setBackground(null);
    if (pickOpener) pickOpener.focus({ preventScroll: true });
  }

  function setMenu(on) {
    if ($('#camMenu').hidden === !on) return;
    $('#camMenu').hidden = !on;
    $('#camMore').setAttribute('aria-expanded', on);
    $('.camhud').inert = on;
    syncHold();
    $(on ? '#camMenuClose' : '#camMore').focus({ preventScroll: true });
  }
  function open(id, reps, opener, opts) {
    var conf = CONF[id], mode = (opts && opts.mode) || '';
    if (!conf || ses) return;
    if (window.fitAudio) window.fitAudio.unlock();
    ses = { counter: createRepCounter(conf), conf: conf, goal: parseGoal(reps), opener: opener, forms: [] };
    clearForms(); shown = {};
    box.classList.toggle('duel', mode === 'duel');
    if (mode === 'duel') box.classList.add('noboss');

    frames = 0; switching = false; held = false;
    setText('#camName', EXBYID[id].name);
    var hint = conf.hint + (conf.note ? ' ' + conf.note : '');
    setText('#camHint', hint);
    setText('#camTip', hint);
    $('#camTip').hidden = false;
    clearTimeout(tipT);
    tipT = setTimeout(hideTip, TIP_MS);
    $('#camCount').classList.remove('pop');
    paintCount(); paintSound();
    if (!mode) { try { localStorage.setItem(LAST_KEY, id); } catch (x) { /* ohne Speicher */ } }

    box.hidden = false;
    layout();
    setBackground(box);
    emit('open', { exId: id, mode: mode });

    $('#camClose').focus();
    if (window.fitAudio) window.fitAudio.keepAwake(true);
    startCamera();
    loadModel();               // parallel zur Kamera
  }
  function close() {
    if (!ses) return;
    var opener = ses.opener;
    emit('close');              // zuerst: boss.js rechnet die Kampfzeit ab
    ses = null; held = false; switching = false;
    stopStream();
    showLoading(''); showError('');
    hideTip();
    $('#camMenu').hidden = true; $('.camhud').inert = false;
    $('#camMore').setAttribute('aria-expanded', false);
    box.hidden = true;
    setBackground(null);
    if (window.fitAudio) window.fitAudio.keepAwake(false);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  }

  // Beginn eines Duells: Aufwärm-Wiederholungen zählen nicht
  function resetCount() {
    if (!ses) return;
    ses.counter.reset(); clearForms();
    hideTip();
    paintCount();
  }

  function init() {
    box = $('#cam'); video = $('#camVideo'); canvas = $('#camCanvas'); ctx = canvas.getContext('2d');
    video.muted = true;
    video.addEventListener('playing', function () { switching = false; syncHold(); });   // Kamerawechsel fertig
    video.addEventListener('loadedmetadata', layout);
    video.addEventListener('resize', layout);          // Drehen des Geräts ändert das Videoformat
    window.addEventListener('resize', layout);
    $('#actStart').addEventListener('click', function () { openPicker($('#actStart')); });

    $('#pickClose').addEventListener('click', closePicker);
    $('#pickBody').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ex]'); if (!b) return;
      var id = b.dataset.ex, reps = b.dataset.reps;
      closePicker();
      open(id, reps, pickOpener);

    });
    $('#camMore').addEventListener('click', function () { setMenu(true); });
    $('#camMenuClose').addEventListener('click', function () { setMenu(false); });
    $('#camStage').addEventListener('click', function () { setMenu(false); });
    $('#camTip').addEventListener('click', function () { hideTip(); $('#camMore').focus(); });
    $('#camClose').addEventListener('click', close);
    $('#camPlus').addEventListener('click', function () { manual(1); });
    $('#camMinus').addEventListener('click', function () { manual(-1); });
    $('#camReset').addEventListener('click', function () { if (!ses) return; ses.counter.reset(); clearForms(); paintCount(); emit('reset'); });
    $('#camSwitch').addEventListener('click', function () {
      if (!ses) return;
      facing = facing === 'user' ? 'environment' : 'user';
      ses.counter.interrupt();
      switching = true; syncHold();
      startCamera();
    });
    $('#camSound').addEventListener('click', function () {
      sound = !sound;
      try { localStorage.setItem(SND_KEY, sound ? 'on' : 'off'); } catch (x) { /* ohne Speicher */ }
      paintSound();
      if (sound && window.fitAudio) { window.fitAudio.unlock(); window.fitAudio.tick(); }
    });
    $('#camRetry').addEventListener('click', function () {
      if (!ses) return;
      if (stream) { showError(''); loadModel(); } else startCamera();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || (!ses && $('#pick').hidden)) return;
      ev.preventDefault();
      if (!ses) closePicker();
      else if (!$('#camMenu').hidden) setMenu(false);
      else close();
    });
    document.addEventListener('visibilitychange', function () {
      if (!ses) return;
      if (document.visibilityState === 'hidden') { syncHold(); stopStream(); ses.counter.interrupt(); }
      else { switching = true; startCamera(); syncHold(); }
    });
    window.addEventListener('pagehide', close);
  }
  document.addEventListener('DOMContentLoaded', init);

  window.RepCam.open = open;
  window.RepCam.close = close;
  window.RepCam.openPicker = openPicker;
  window.RepCam.resetCount = resetCount;

  window.RepCam.formAvg = formAvg;
  window.RepCam.soundOn = function () { return sound; };
  window.RepCam.info = function () { return { open: !!ses, frames: frames, delegate: delegate, model: !!model, live: !!stream, ms: Math.round(avgMs), held: held, tracked: tracked }; };
})();
