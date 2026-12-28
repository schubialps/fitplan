'use strict';
/* ====== Kamera: Wiederholungen automatisch zählen ======
   Körpererkennung: MediaPipe Tasks Vision 0.10.35 (PoseLandmarker, Modell lite float16),
   liegt lokal unter vendor/mediapipe/. Spätere 1.x-Versionen senden Nutzungsdaten an Google,
   deshalb nicht einfach aktualisieren. Das Kamerabild bleibt auf dem Gerät.
   Dieses Script wird vor app.js geladen (camButton); Ereignisse erst nach DOMContentLoaded.
   Ereignisse auf document (z. B. für boss.js):
   repcam:open {exId}, repcam:rep {delta, count, manual}, repcam:reset, repcam:close */
(function () {
  /* ---------- Zähllogik (ohne DOM) ---------- */
  var VIS = 0.5, LOST_MS = 700;
  // Gelenke als [links, rechts] in der Nummerierung von MediaPipe Pose
  var IDX = { shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28] };
  var PARTS = { elbow: ['shoulder', 'elbow', 'wrist'], knee: ['hip', 'knee', 'ankle'], hip: ['shoulder', 'hip', 'knee'], tilt: ['shoulder', 'hip'] };
  // Ansicht von vorn (Liegestütze): Höhe der Schultern über den Händen, geteilt durch die Schulterbreite
  var TOP_MIN = 0.85, UP = 0.85, DOWN = 0.62, HANDS_STILL = 0.45;

  function angle(a, b, c) {
    var x1 = a.x - b.x, y1 = a.y - b.y, x2 = c.x - b.x, y2 = c.y - b.y;
    return Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)) * 180 / Math.PI;
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  // Landmarke eines Körperteils; x mit dem Seitenverhältnis entzerrt, null wenn nicht sicher sichtbar
  function point(lm, part, side, aspect) {
    var p = lm[IDX[part][side]];
    if (!p || (p.visibility != null && p.visibility < VIS) || p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) return null;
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
  function measure(cfg, lm, side, aspect) {
    var pts = [], vis = 1, i;
    for (i = 0; i < PARTS[cfg.measure].length; i++) {
      var p = point(lm, PARTS[cfg.measure][i], side, aspect);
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
  function measureFront(lm, aspect) {
    var ls = point(lm, 'shoulder', 0, aspect), rs = point(lm, 'shoulder', 1, aspect);
    var lw = point(lm, 'wrist', 0, aspect), rw = point(lm, 'wrist', 1, aspect);
    if (!ls || !rs || !lw || !rw) return { status: 'hidden' };
    var width = dist(ls, rs), h = ((lw.y + rw.y) - (ls.y + rs.y)) / 2;
    if (width < 0.05) return { status: 'hidden' };
    if (h <= 0) return { status: 'pose' };
    return { value: h / width, width: width, hands: [lw, rw] };
  }

  function createRepCounter(cfg) {
    var dir = cfg.active < cfg.rest ? -1 : 1;                 // -1: Winkel wird in der Bewegung kleiner
    var minMs = cfg.minMs || 600;
    var count = 0, phase, side, view, buf, smooth, lastT, lastSeen, restT, top, anchor;
    function abort() { phase = 'wait'; buf = []; smooth = null; restT = 0; top = 0; anchor = null; }
    function clear() { abort(); side = null; view = 'side'; lastT = 0; lastSeen = null; }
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
    function result(status, counted) { return { count: count, phase: phase, status: status, value: smooth, side: side, view: view, counted: !!counted }; }
    function missing(status, t) {
      if (lastSeen == null || t - lastSeen > LOST_MS) abort();
      return result(status);
    }
    // Median über drei Bilder gegen Ausreißer, danach zeitabhängig glätten
    function filter(v, t) {
      buf.push(v); if (buf.length > 3) buf.shift();
      var med = buf.slice().sort(function (x, y) { return x - y; })[Math.floor(buf.length / 2)];
      var k = smooth == null ? 1 : 1 - Math.exp(-Math.max(1, t - lastT) / 80);
      smooth = smooth == null ? med : smooth + (med - smooth) * k;
      lastT = t;
      return buf.length >= 3;
    }
    function complete(t) {
      var ok = t - restT >= minMs;
      if (ok) count++;
      return ok;
    }

    // Von vorn: relativ zur eigenen oberen Position zählen, die Hände müssen liegen bleiben
    function updateFront(lm, t, aspect) {
      var m = measureFront(lm, aspect);
      if (m.value == null) return missing(m.status, t);
      if (lastSeen != null && t - lastSeen > LOST_MS) abort();
      lastSeen = t;
      if (!filter(m.value, t)) return result('ok');
      if (anchor && Math.max(dist(anchor[0], m.hands[0]), dist(anchor[1], m.hands[1])) > HANDS_STILL * m.width) { abort(); return result('pose'); }
      var counted = false;
      if (phase === 'wait') {
        if (smooth >= TOP_MIN) { phase = 'rest'; top = smooth; anchor = m.hands; restT = t; }
        else return result('pose');
      } else if (smooth >= top * UP) {
        if (phase === 'active') counted = complete(t);
        phase = 'rest'; restT = t; anchor = m.hands;
        top = Math.max(smooth, top - (top - smooth) * 0.05);
      } else if (phase === 'rest' && smooth <= top * DOWN) phase = 'active';
      return result('ok', counted);
    }

    function update(lm, t, aspect) {
      aspect = aspect || 1;
      if (!lm || lm.length < 29) return missing('nobody', t);
      if (cfg.front) {
        var r = phase === 'active' ? null : frontRatio(lm, aspect);
        if (r != null) {
          var next = r > 0.75 ? 'front' : r < 0.45 ? 'side' : view;
          if (next !== view) { view = next; abort(); side = null; lastSeen = null; }
        }
        if (view === 'front') return updateFront(lm, t, aspect);
      }
      var list = [], status = 'hidden';
      [0, 1].forEach(function (s) {
        var m = measure(cfg, lm, s, aspect);
        if (!m) return;
        if (gateOk(cfg.gate, lm, s, aspect)) list.push(m); else status = 'pose';
      });
      if (!list.length) return missing(status, t);
      var m = pick(list);
      if (lastSeen != null && t - lastSeen > LOST_MS) abort();
      else if ((cfg.side || 'best') === 'best' && side != null && m.side !== side) { buf = []; smooth = null; if (phase === 'active') abort(); }
      side = m.side; lastSeen = t;
      if (!filter(m.value, t)) return result('ok');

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
  var PUSH = C('elbow', 150, 105, FLACH, { front: true, hint: STUETZ });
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

  function camButton(id) {
    return CONF[id] ? '<button type="button" class="btn cambtn no-print" data-ex="' + id + '" title="Wiederholungen mit der Kamera zählen" aria-label="Wiederholungen mit der Kamera zählen">Kamera</button>' : '';
  }
  window.camButton = camButton;
  window.RepCam = { createRepCounter: createRepCounter, configs: CONF };

  /* ---------- Kamera und Modell ---------- */
  var SND_KEY = 'fit_camsound';
  var BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  var box, video, canvas, ctx;
  var ses = null;                 // offene Ansicht: { counter, conf, goal, opener }
  var stream = null, camReq = 0;  // camReq entwertet laufende getUserMedia-Anfragen
  var model = null, modelPromise = null, delegate = '', forceCpu = false;
  var raf = 0, lastRun = 0, lastVideoTime = -1, errors = 0, frames = 0;
  var facing = 'user', sound = true;
  try { sound = localStorage.getItem(SND_KEY) !== 'off'; } catch (x) { /* ohne Speicher */ }

  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function status(msg) { setText('#camStatus', msg); }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent('repcam:' + name, { detail: detail || {} })); }
  function showError(msg, retry) {
    $('#camError').hidden = !msg;
    setText('#camErrorText', msg || '');
    $('#camRetry').hidden = !retry;
  }
  function showLoading(msg) { $('#camLoading').hidden = !msg; setText('#camLoading', msg || ''); }

  function stopStream() {
    camReq++;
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
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) {
      showLoading('');
      showError('Die Kamera ist hier nicht verfügbar. Öffne die Seite über https in einem aktuellen Browser. Du kannst trotzdem mit +1 zählen.');
      status('Manuell zählen mit +1 und −1');
      return;
    }
    var req = camReq;
    showLoading('Kamera wird gestartet …');
    status('Bitte den Zugriff auf die Kamera erlauben.');
    md.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 } } }).then(function (s) {
      // Inzwischen geschlossen, gewechselt oder im Hintergrund: Kamera sofort wieder aus.
      if (req !== camReq || !ses) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var track = s.getVideoTracks()[0];
      var real = track.getSettings ? track.getSettings().facingMode : '';
      $('#camStage').classList.toggle('mirror', (real || facing) !== 'environment');
      track.onended = function () {
        stopStream(); showError('Die Kamera wurde unterbrochen.', true); status('Manuell zählen mit +1 und −1');
      };
      video.srcObject = s;
      var p = video.play();
      if (p) p.catch(function () {});
      lastVideoTime = -1;
      loadModel();
      raf = requestAnimationFrame(loop);
    }).catch(function (x) {
      if (req !== camReq || !ses) return;
      showLoading('');
      showError(cameraError(x) + ' Du kannst trotzdem mit +1 zählen.', true);
      status('Manuell zählen mit +1 und −1');
    });
  }

  function createModel() {
    var base = new URL('vendor/mediapipe/', document.baseURI).href;
    return import(base + 'vision_bundle.mjs').then(function (mp) {
      return mp.FilesetResolver.forVisionTasks(base + 'wasm').then(function (files) {
        function make(d) {
          return mp.PoseLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: base + 'pose_landmarker_lite.task', delegate: d },
            runningMode: 'VIDEO', numPoses: 1
          }).then(function (m) { delegate = d; return m; });
        }
        return forceCpu ? make('CPU') : make('GPU').catch(function () { return make('CPU'); });
      });
    });
  }
  function loadModel() {
    if (model) { showLoading(''); return; }
    showLoading('Körpererkennung wird geladen … (beim ersten Mal ca. 17 MB)');
    status('Einen Moment – du kannst dich schon aufstellen.');
    if (modelPromise) return;
    modelPromise = createModel().then(function (m) {
      model = m; modelPromise = null; errors = 0;
      if (ses) showLoading('');
    }).catch(function (x) {
      modelPromise = null;
      console.warn('Körpererkennung nicht geladen:', x);
      if (ses) modelFailed();
    });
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
    if (now - lastRun < 42 || video.currentTime === lastVideoTime) return;   // höchstens rund 24 Bilder/s
    lastRun = now; lastVideoTime = video.currentTime;
    var t = performance.now(), lm;
    try {
      var res = model.detectForVideo(video, t);
      lm = res.landmarks && res.landmarks[0];
      errors = 0; frames++;
    } catch (x) { detectFailed(x); return; }
    var w = video.videoWidth, h = video.videoHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    drawSkeleton(lm, w, h);
    var r = ses.counter.update(lm, t, w / h);
    status(statusText(r));
    if (r.counted) repDone(1, false);
  }
  function drawSkeleton(lm, w, h) {
    ctx.clearRect(0, 0, w, h);
    if (!lm) return;
    var seen = function (i) { return lm[i] && (lm[i].visibility == null || lm[i].visibility >= VIS); };
    ctx.lineWidth = Math.max(3, w / 130); ctx.lineCap = 'round';
    ctx.strokeStyle = '#5b8cff'; ctx.fillStyle = '#fff';
    var used = {};
    ctx.beginPath();
    BONES.forEach(function (b) {
      if (!seen(b[0]) || !seen(b[1])) return;
      ctx.moveTo(lm[b[0]].x * w, lm[b[0]].y * h); ctx.lineTo(lm[b[1]].x * w, lm[b[1]].y * h);
      used[b[0]] = used[b[1]] = true;
    });
    ctx.stroke();
    Object.keys(used).forEach(function (i) {
      ctx.beginPath(); ctx.arc(lm[i].x * w, lm[i].y * h, ctx.lineWidth * 0.9, 0, 2 * Math.PI); ctx.fill();
    });
  }

  /* ---------- Anzeige und Bedienung ---------- */
  function tickSound() { if (sound && window.fitAudio) window.fitAudio.tick(); }
  function paintCount() {
    var n = ses.counter.count;
    setText('#camNum', String(n));
    setText('#camGoal', ses.goal ? '/ ' + ses.goal.label : '');
    $('#camCount').classList.toggle('done', !!ses.goal && n >= ses.goal.min);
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
  function repDone(delta, manual) {
    paintCount();
    if (delta > 0) { pop(); tickSound(); }
    emit('rep', { delta: delta, count: ses.counter.count, manual: manual });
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
  function setBackground(on) {
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== box && el.tagName !== 'SCRIPT') el.inert = on;
    });
    document.documentElement.classList.toggle('camopen', on);
  }
  function open(id, reps, opener) {
    var conf = CONF[id];
    if (!conf || ses) return;
    if (window.fitAudio) window.fitAudio.unlock();
    ses = { counter: createRepCounter(conf), conf: conf, goal: parseGoal(reps), opener: opener };
    frames = 0;
    setText('#camName', EXBYID[id].name);
    setText('#camHint', conf.hint + (conf.note ? ' ' + conf.note : ''));
    $('#camCount').classList.remove('pop');
    paintCount(); paintSound();
    box.hidden = false;
    setBackground(true);
    emit('open', { exId: id });
    $('#camClose').focus();
    if (window.fitAudio) window.fitAudio.keepAwake(true);
    startCamera();
  }
  function close() {
    if (!ses) return;
    var opener = ses.opener;
    ses = null;
    stopStream();
    showLoading(''); showError('');
    box.hidden = true;
    setBackground(false);
    if (window.fitAudio) window.fitAudio.keepAwake(false);
    emit('close');
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  }

  function init() {
    box = $('#cam'); video = $('#camVideo'); canvas = $('#camCanvas'); ctx = canvas.getContext('2d');
    video.muted = true;
    $('#exlist').addEventListener('click', function (ev) {
      var b = ev.target.closest('.cambtn');
      if (b) open(b.dataset.ex, null, b);
    });
    $('#editor').addEventListener('click', function (ev) {
      var b = ev.target.closest('.cambtn'); if (!b) return;
      var row = b.closest('.row');
      var it = cur.days[+row.dataset.d].items[+row.dataset.i];
      open(it.exId, it.reps, b);
    });
    $('#camClose').addEventListener('click', close);
    $('#camPlus').addEventListener('click', function () { manual(1); });
    $('#camMinus').addEventListener('click', function () { manual(-1); });
    $('#camReset').addEventListener('click', function () { if (!ses) return; ses.counter.reset(); paintCount(); emit('reset'); });
    $('#camSwitch').addEventListener('click', function () {
      if (!ses) return;
      facing = facing === 'user' ? 'environment' : 'user';
      ses.counter.interrupt();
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
    document.addEventListener('keydown', function (ev) { if (ses && ev.key === 'Escape') { ev.preventDefault(); close(); } });
    document.addEventListener('visibilitychange', function () {
      if (!ses) return;
      if (document.visibilityState === 'hidden') { stopStream(); ses.counter.interrupt(); }
      else startCamera();
    });
    window.addEventListener('pagehide', close);
  }
  document.addEventListener('DOMContentLoaded', init);

  window.RepCam.open = open;
  window.RepCam.close = close;
  window.RepCam.soundOn = function () { return sound; };
  window.RepCam.info = function () { return { open: !!ses, frames: frames, delegate: delegate, model: !!model, live: !!stream }; };
})();
