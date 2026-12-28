'use strict';
/* ====== Boss-Kampf im Kamera-Zähler ======
   1 gezählte Wiederholung = 1 Schaden. Kein Gegenangriff, kein Zeitdruck.
   Hängt an den Ereignissen von camera.js (repcam:open, repcam:rep, repcam:reset). */
(function () {
  /* ---------- Spiellogik (ohne DOM) ----------
     Stand: { i: Nummer des aktuellen Bosses, dmg: angerechnete Wiederholungen }.
     dmg darf über die Lebenspunkte hinausgehen: So nimmt „−1“ zuerst das Überzählen zurück
     und erst danach den Sieg. Der nächste Boss beginnt immer bei 0 Schaden. */
  var STORE = 'fit_boss';
  var BOSSES = [
    { name: 'Sofaschleim', hp: 5, color: '#4ade80', art: '<path d="M8 66c0-6 8-8 9-18 2-18 12-28 23-28s21 10 23 28c1 10 9 12 9 18z"/><circle class="w" cx="31" cy="44" r="6"/><circle class="w" cx="49" cy="44" r="6"/><circle class="p" cx="32" cy="46" r="2.5"/><circle class="p" cx="48" cy="46" r="2.5"/><path class="l" d="M32 57q8 5 16 0"/>' },
    { name: 'Wecker Schnarrbert', hp: 8, color: '#fbbf24', art: '<circle cx="21" cy="20" r="10"/><circle cx="59" cy="20" r="10"/><path class="l" d="M25 66l-7 9m37-9l7 9"/><circle cx="40" cy="45" r="27"/><circle class="w" cx="40" cy="45" r="19"/><path class="l" d="M40 45V32m0 13l9 5"/><path class="l" d="M29 36l7 3m15-3l-7 3"/>' },
    { name: 'Kühlschrank-Kurt', hp: 12, color: '#93c5fd', art: '<rect x="18" y="6" width="44" height="66" rx="7"/><path class="l" d="M18 32h44M25 14v10M25 40v14M28 72v5m24-5v5"/><circle class="w" cx="39" cy="19" r="5"/><circle class="w" cx="52" cy="19" r="5"/><circle class="p" cx="40" cy="20" r="2.2"/><circle class="p" cx="51" cy="20" r="2.2"/><path class="w" d="M34 46h22l-3 11-4-6-4 7-4-7-4 6z"/>' },
    { name: 'Nebelkrake', hp: 16, color: '#c084fc', art: '<path class="t" d="M22 48q-14 8-7 22m18-20q-8 14 1 26m13-26q8 14-1 26m12-28q14 8 7 22"/><path d="M14 40C14 18 26 8 40 8s26 10 26 32c0 9-12 13-26 13S14 49 14 40z"/><circle class="w" cx="30" cy="33" r="7"/><circle class="w" cx="50" cy="33" r="7"/><circle class="p" cx="31" cy="35" r="3"/><circle class="p" cx="49" cy="35" r="3"/><path class="l" d="M34 46q6-4 12 0"/>' },
    { name: 'Brocken Grummel', hp: 20, color: '#a8a29e', art: '<path d="M14 34L27 12l24-4 17 20 6 30-16 16H20L6 56z"/><path class="l" d="M22 30l14 7m24-7l-14 7M28 60l6-5 6 5 6-5 6 5M51 8l-4 13 8 6"/><circle class="w" cx="30" cy="42" r="4.5"/><circle class="w" cx="52" cy="42" r="4.5"/><circle class="p" cx="31" cy="43" r="2"/><circle class="p" cx="51" cy="43" r="2"/>' },
    { name: 'König Morgenmuffel', hp: 25, color: '#fb7185', art: '<path style="fill:#facc15" d="M19 26l-3-22 13 11L40 2l11 13 13-11-3 22z"/><path d="M12 50c0-18 12-28 28-28s28 10 28 28-12 27-28 27-28-9-28-27z"/><path class="l" d="M22 37l13 7m23-7l-13 7M29 66q11-10 22 0"/><circle class="w" cx="30" cy="49" r="5"/><circle class="w" cx="50" cy="49" r="5"/><circle class="p" cx="31" cy="50" r="2.3"/><circle class="p" cx="49" cy="50" r="2.3"/>' }
  ];
  function fresh() { return { i: 0, dmg: 0 }; }
  function hpLeft(s) { return Math.max(0, BOSSES[s.i].hp - s.dmg); }
  function won(s) { return hpLeft(s) === 0; }
  function allDone(s) { return s.i === BOSSES.length - 1 && won(s); }
  function beaten(s) { return s.i + (won(s) ? 1 : 0); }
  function damage(s, delta) { return { i: s.i, dmg: Math.max(0, s.dmg + delta) }; }
  function resetCurrent(s) { return { i: s.i, dmg: 0 }; }
  // Nach einem Sieg zum nächsten Boss, nach dem letzten von vorn
  function next(s) {
    if (!won(s)) return s;
    return allDone(s) ? fresh() : { i: s.i + 1, dmg: 0 };
  }
  // Fehlender, gesperrter oder kaputter Speicher ergibt einen neuen Spielstand
  function load(store) {
    try {
      var s = JSON.parse(store.getItem(STORE));
      var int = function (n) { return typeof n === 'number' && n >= 0 && n % 1 === 0; };
      if (s && int(s.i) && s.i < BOSSES.length && int(s.dmg)) return { i: s.i, dmg: s.dmg };
    } catch (x) { /* neu beginnen */ }
    return fresh();
  }
  function save(store, s) {
    try { store.setItem(STORE, JSON.stringify({ i: s.i, dmg: s.dmg })); } catch (x) { /* ohne Speicher weiter */ }
  }
  window.BossLogic = { BOSSES: BOSSES, fresh: fresh, hpLeft: hpLeft, won: won, allDone: allDone, beaten: beaten, damage: damage, resetCurrent: resetCurrent, next: next, load: load, save: save };

  /* ---------- Anzeige ---------- */
  var ON_KEY = 'fit_boss_on';
  var store = null, on = false;
  try { store = window.localStorage; on = store.getItem(ON_KEY) === 'on'; } catch (x) { /* ohne Speicher */ }
  var state = load(store);

  function setText(sel, v) { var el = $(sel); if (el.textContent !== v) el.textContent = v; }
  function figure(b) { return '<svg viewBox="0 0 80 80" aria-hidden="true" style="--boss:' + b.color + '">' + b.art + '</svg>'; }
  function announce(msg) { setText('#bossLive', msg); }
  function winText() {
    return allDone(state) ? 'Alle besiegt! Du hast alle ' + BOSSES.length + ' Bosse geschafft.' : 'Sieg! ' + BOSSES[state.i].name + ' ist besiegt.';
  }
  function render() {
    var t = $('#bossToggle');
    t.textContent = 'Boss-Kampf: ' + (on ? 'an' : 'aus');
    t.setAttribute('aria-pressed', on);
    t.classList.toggle('on', on);
    $('#boss').hidden = !on;
    $('#bossWin').hidden = !on || !won(state);
    if (!on) return;
    var b = BOSSES[state.i], hp = hpLeft(state);
    if ($('#bossFig').dataset.i !== String(state.i)) { $('#bossFig').innerHTML = figure(b); $('#bossFig').dataset.i = state.i; }
    setText('#bossName', b.name);
    setText('#bossHp', hp + ' / ' + b.hp);
    $('#bossFill').style.width = (hp / b.hp * 100) + '%';
    var bar = $('#bossBar');
    bar.setAttribute('aria-valuemax', b.hp);
    bar.setAttribute('aria-valuenow', hp);
    bar.setAttribute('aria-valuetext', b.name + ': ' + hp + ' von ' + b.hp);
    $('#boss').classList.toggle('dead', hp === 0);
    if (hp === 0) {
      setText('#bossWinText', winText());
      setText('#bossNext', allDone(state) ? 'Neu starten' : 'Nächster Boss');
    }
  }
  function sound(fn) { if (window.fitAudio && window.RepCam.soundOn()) fn(window.fitAudio); }
  function hit() {
    var el = $('#boss');
    el.classList.remove('hit');
    void el.offsetWidth;          // Animation neu starten
    el.classList.add('hit');
  }
  function onRep(ev) {
    if (!on) return;
    var before = state;
    state = damage(state, ev.detail.delta);
    save(store, state);
    render();
    if (hpLeft(state) < hpLeft(before)) {
      hit();
      sound(function (a) { a.tone(190, 0.16, 0.05, 'triangle'); });
      if (won(state)) {
        announce(winText());
        sound(function (a) { [523, 659, 784, 1047].forEach(function (f, i) { a.tone(f, 0.22, 0.2 + i * 0.14); }); });
      }
    } else if (won(before) && !won(state)) announce('');
  }

  document.addEventListener('repcam:rep', onRep);
  document.addEventListener('repcam:reset', function () {
    if (!on) return;
    state = resetCurrent(state); save(store, state); announce(''); render();
  });
  document.addEventListener('repcam:open', function () {
    state = load(store);
    $('#boss').classList.remove('hit'); announce(''); render();
  });
  $('#bossToggle').addEventListener('click', function () {
    on = !on;
    try { store.setItem(ON_KEY, on ? 'on' : 'off'); } catch (x) { /* ohne Speicher */ }
    render();
  });
  $('#bossNext').addEventListener('click', function () {
    state = next(state); save(store, state); render();
    announce('Neuer Gegner: ' + BOSSES[state.i].name + ', ' + BOSSES[state.i].hp + ' Lebenspunkte.');
    $('#bossToggle').focus({ preventScroll: true });
  });
})();
