'use strict';
/* ====== Timer: Stoppuhr und Countdown ======
   Zeiten werden aus Zeitstempeln (Date.now) berechnet, nicht aus gezählten Ticks. */
(function () {
  var sw = { state: 'idle', base: 0, since: 0, laps: [], name: '', item: null };          // idle | run | pause
  var cd = { state: 'idle', dur: 60000, left: 60000, end: 0, name: '' };      // idle | run | pause | done
  var mode = 'sw', tick = null, audio = null, lock = null, lockPending = false, toastT = null, awake = false;

  /* ---------- Zeit ---------- */
  function swMs() { return sw.base + (sw.state === 'run' ? Date.now() - sw.since : 0); }
  function cdMs() { return cd.state === 'run' ? Math.max(0, cd.end - Date.now()) : cd.left; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function fmtSw(ms) {
    var t = Math.floor(ms / 100);
    return two(Math.floor(t / 600)) + ':' + two(Math.floor(t / 10) % 60) + '.' + (t % 10);
  }
  function fmtCd(ms) {
    var s = Math.ceil(ms / 1000);
    return two(Math.floor(s / 60)) + ':' + two(s % 60);
  }
  function running() { return sw.state === 'run' || cd.state === 'run'; }

  /* ---------- Ton und Vibration ---------- */
  function unlockAudio() {
    // Muss aus einem Klick heraus aufgerufen werden (iOS).
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audio || audio.state === 'closed') audio = new AC();
      if (audio.state !== 'running') audio.resume().catch(function () {});
      var src = audio.createBufferSource();
      src.buffer = audio.createBuffer(1, 1, 22050);
      src.connect(audio.destination);
      src.start(0);
    } catch (x) { /* ohne Ton weiter */ }
  }
  function beep() {
    if (!audio) return;
    try {
      if (audio.state !== 'running') audio.resume().catch(function () {});
      [0, 0.35, 0.7].forEach(function (at, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at, len = i === 2 ? 0.5 : 0.22;
        o.frequency.value = i === 2 ? 1175 : 880;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(audio.destination);
        o.start(t); o.stop(t + len + 0.02);
      });
    } catch (x) { /* ohne Ton weiter */ }
  }

  // Einzelne kurze Töne (Kamera-Zähler und Boss-Kampf), at = Verzögerung in Sekunden
  function tone(freq, len, at, type) {
    if (!audio) return;
    try {
      if (audio.state !== 'running') audio.resume().catch(function () {});
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + (at || 0);
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + len + 0.02);
    } catch (x) { /* ohne Ton weiter */ }
  }

  /* ---------- Bildschirm wachhalten ---------- */
  function syncWake() {
    if (!navigator.wakeLock) return;
    if (running() || awake) {
      if (lock || lockPending || document.visibilityState !== 'visible') return;
      lockPending = true;
      try {
        navigator.wakeLock.request('screen').then(function (l) {
          lockPending = false; lock = l;
          l.addEventListener('release', function () { if (lock === l) lock = null; });
          if (!running() && !awake) syncWake();
        }).catch(function () { lockPending = false; });
      } catch (x) { lockPending = false; }
    } else if (lock) {
      var old = lock; lock = null;
      try { old.release().catch(function () {}); } catch (x) { /* egal */ }
    }
  }

  /* ---------- Anzeige ---------- */
  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function paintTimes() {
    var s = fmtSw(swMs()), c = fmtCd(cdMs());
    setText('#swTime', s); setText('#cdTime', c);
    setText('#barSwTime', s);
    setText('#barCdTime', cd.state === 'done' ? 'Fertig!' : c);
  }
  function barVisible() { return $('#view-timer').hidden && (sw.state !== 'idle' || cd.state !== 'idle'); }
  function syncBar() {
    var show = barVisible();
    $('#timerBar').hidden = !show;
    var h = show ? $('#timerBar').offsetHeight : 0;
    document.body.style.paddingBottom = show ? h + 'px' : '';
    document.documentElement.style.setProperty('--barh', h + 'px');   // Kamera-Knopf sitzt darüber
  }
  function render() {
    var hold = sw.item ? 'Anhalten' : 'Pause';
    setText('#swStart', sw.state === 'run' ? hold : sw.state === 'pause' ? 'Weiter' : 'Start');
    $('#swLap').disabled = sw.state !== 'run';
    setText('#swReset', sw.item ? 'Fertig' : 'Zurücksetzen');
    setText('#barSwStop', sw.item ? 'Fertig' : 'Stopp');
    $('#barSwStop').classList.toggle('danger', !sw.item);
    $('#barSwStop').classList.toggle('primary', !!sw.item);
    $('#swReset').disabled = sw.state === 'idle';
    setText('#swName', sw.name ? 'Übung: ' + sw.name : '');
    var prev = 0;
    $('#swLaps').innerHTML = sw.laps.map(function (ms, i) {
      var d = ms - prev; prev = ms;
      return '<li><span>Runde ' + (i + 1) + '</span><span>' + fmtSw(d) + '</span><span class="total">' + fmtSw(ms) + '</span></li>';
    }).reverse().join('');

    setText('#cdStart', cd.state === 'run' ? 'Pause' : cd.state === 'pause' ? 'Weiter' : 'Start');
    $('#cdReset').disabled = cd.state === 'idle';
    $('#cdDone').hidden = cd.state !== 'done';
    setText('#cdName', cd.name);
    $$('#cdPresets button').forEach(function (b) {
      var on = +b.dataset.s * 1000 === cd.dur;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });

    $('#barSw').hidden = sw.state === 'idle';
    $('#barCd').hidden = cd.state === 'idle';
    setText('#barSwName', sw.name || 'Stoppuhr');
    setText('#barCdName', cd.name || 'Countdown');
    setText('#barSwPause', sw.state === 'run' ? hold : 'Weiter');
    setText('#barCdPause', cd.state === 'run' ? 'Pause' : 'Weiter');
    $('#barCdPause').hidden = cd.state === 'done';

    paintTimes();
    syncBar();
    syncWake();
    if (running() && !tick) tick = setInterval(update, 100);
    else if (!running() && tick) { clearInterval(tick); tick = null; }
  }
  function update() {
    if (cd.state === 'run' && Date.now() >= cd.end) { finish(); return; }
    paintTimes();
  }
  function announce(msg) {
    var el = $('#timerLive');
    el.textContent = '';
    if (msg) setTimeout(function () { el.textContent = msg; }, 50);
  }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.hidden = true; }, 3000);
  }

  /* ---------- Stoppuhr ---------- */
  function swStart() { if (sw.state === 'run') return; sw.since = Date.now(); sw.state = 'run'; render(); }
  function swPause() { if (sw.state !== 'run') return; sw.base = swMs(); sw.state = 'pause'; render(); }
  function swToggle() { if (sw.state === 'run') swPause(); else swStart(); }
  function swReset() { sw.state = 'idle'; sw.base = 0; sw.laps = []; sw.name = ''; sw.item = null; render(); }
  // Satz fertig: Die eingestellte Pause startet automatisch.
  function swDone() {
    var it = sw.item, name = sw.name;
    swReset();
    if (it && it.rest >= 1) rest(it.rest, name);
  }
  function swLap() { if (sw.state !== 'run') return; sw.laps.push(swMs()); render(); }

  /* ---------- Countdown ---------- */
  function cdStart() {
    if (cd.state === 'run') return;
    if (cd.state !== 'pause') cd.left = cd.dur;
    cd.end = Date.now() + cd.left; cd.state = 'run';
    announce(''); render();
  }
  function cdPause() {
    if (cd.state !== 'run') return;
    cd.left = cdMs(); cd.state = 'pause';
    if (cd.left <= 0) finish(); else render();
  }
  function cdToggle() { if (cd.state === 'run') cdPause(); else cdStart(); }
  function cdReset() { cd.state = 'idle'; cd.left = cd.dur; announce(''); render(); }
  function cdSet(sec) { cd.dur = sec * 1000; cd.name = ''; cdReset(); }
  function finish() {
    cd.state = 'done'; cd.left = 0;
    beep();
    if (navigator.vibrate) { try { navigator.vibrate([300, 150, 300, 150, 500]); } catch (x) { /* egal */ } }
    announce('Countdown fertig!');
    render();
  }
  function readInput() {
    var v = Math.floor(+$('#cdSec').value);
    return v >= 1 ? Math.min(v, 5999) : 0;
  }
  function setMode(m) {
    mode = m;
    $('#swPanel').hidden = m !== 'sw';
    $('#cdPanel').hidden = m !== 'cd';
    $$('#timerModes button').forEach(function (b) {
      var on = b.dataset.mode === mode;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
  }

  /* ---------- Aufruf von Übungskarte und Planzeile ---------- */
  function timeExercise(name, item) {
    unlockAudio();
    sw.state = 'run'; sw.base = 0; sw.since = Date.now(); sw.laps = []; sw.name = name; sw.item = item;
    setMode('sw'); render();
  }
  function rest(sec, name) {
    sec = Math.floor(+sec);
    if (!(sec >= 1)) { toast('Für diese Übung ist keine Pause eingestellt.'); return false; }
    unlockAudio();
    cd.dur = sec * 1000; cd.state = 'idle'; cd.name = name ? 'Pause: ' + name : 'Pause';
    $('#cdSec').value = sec;
    setMode('cd'); cdStart();
    return true;
  }

  /* ---------- Ereignisse ---------- */
  function on(sel, fn) { $(sel).addEventListener('click', fn); }
  on('#swStart', function () { unlockAudio(); swToggle(); });
  on('#swLap', swLap);
  on('#swReset', swDone);
  on('#cdStart', function () {
    unlockAudio();
    if (cd.state === 'idle' || cd.state === 'done') {
      var v = readInput();
      if (!v) { toast('Bitte mindestens 1 Sekunde eingeben.'); return; }
      if (v * 1000 !== cd.dur) { cd.dur = v * 1000; cd.name = ''; }
    }
    cdToggle();
  });
  on('#cdReset', cdReset);
  $('#cdPresets').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    $('#cdSec').value = b.dataset.s; cdSet(+b.dataset.s);
  });
  $('#cdSec').addEventListener('input', function () { var v = readInput(); if (v) cdSet(v); });
  $('#timerModes').addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (b) setMode(b.dataset.mode);
  });
  on('#barSwPause', function () { unlockAudio(); swToggle(); });
  on('#barCdPause', function () { unlockAudio(); cdToggle(); });
  on('#barSwStop', swDone);
  on('#barCdStop', cdReset);
  $$('#timerBar .bargo').forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode); showView('timer'); syncBar(); });
  });
  $$('.tab').forEach(function (b) { b.addEventListener('click', syncBar); });
  $('#exlist').addEventListener('click', function (ev) {
    var b = ev.target.closest('.stopbtn');
    if (!b) return;
    var e = EXBYID[b.dataset.ex], small = e.primary[0] === 'bauch' || e.primary[0] === 'waden';
    cdReset(); timeExercise(e.name, { rest: small ? 45 : 60 });
  });
  $('#editor').addEventListener('click', function (ev) {
    var b = ev.target.closest('.restbtn, .startbtn'); if (!b) return;
    var row = b.closest('.row');
    var it = cur.days[+row.dataset.d].items[+row.dataset.i];
    var name = EXBYID[it.exId].name;
    // Im Plan lösen sich Übung und Pause ab, es läuft immer nur eine Zeit.
    if (b.classList.contains('startbtn')) { cdReset(); timeExercise(name, it); }
    else if (rest(it.rest, name)) swReset();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (running()) update();
    syncWake();
  });
  window.addEventListener('resize', syncBar);

  // Für camera.js und boss.js: Ton und Wake Lock mitbenutzen
  window.fitAudio = { unlock: unlockAudio, tone: tone, tick: function () { tone(1320, 0.12); }, keepAwake: function (on) { awake = on; syncWake(); } };

  setMode('sw'); render();
})();
