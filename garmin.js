'use strict';
/* Garmin-Anbindung: ordnet jede FitPlan-Übung einer Übung aus Garmins Liste zu und
   erzeugt je Trainingstag eine Workout-Datei (.fit) für die Uhr. Läuft ganz im Browser,
   es wird nichts an Garmin oder andere gesendet.
   Nummern: FIT-SDK-Profil 21.225 (exercise_category, exercise_name).
   Namen: deutsche Übungsliste von Garmin Connect, unverändert übernommen. */
window.Garmin = (function () {
  // id: [Kategorie, Übung, Name in Garmin Connect, 1 = nur ähnlich]
  var MAP = {
    liegestuetze: [22, 77, 'Liegestütze'],
    knie_liegestuetze: [22, 33, 'Liegestütze auf den Knien'],
    superman: [13, 29, 'Körperheben in Bauchlage vom Boden aus'],
    snowangel: [25, 8, 'Seitliches T-Armheben in Bauchlage', 1],
    birddog: [13, 0, 'Rückenstrecken mit entgegengesetztem Arm- und Beinheben'],
    swimmer: [13, 0, 'Rückenstrecken mit entgegengesetztem Arm- und Beinheben', 1],
    pike: [22, 84, 'Pike-Liegestütz'],
    armkreisen: [31, 5, 'Armkreisen'],
    schulterklopfen: [19, 94, 'Frontstütz mit gestreckten Armen und Schulterberühren'],
    selbstwiderstand: [7, 39, 'Statischer Curl', 1],
    handzug_iso: [7, 39, 'Statischer Curl', 1],
    bizeps_liegestuetze: [22, 82, 'Bizeps-Liegestütz'],
    diamant: [22, 15, 'Diamant-Liegestütze'],
    boden_dips: [30, 36, 'Beugestütze am Tisch', 1],
    sphinx: [30, 38, 'Trizepsstrecker auf dem Boden', 1],
    crunch: [6, 83, 'Crunch'],
    plank: [19, 43, 'Unterarmstütz'],
    beinheben_liegend: [16, 8, 'Beinheben aus der Rückenlage'],
    deadbug: [11, 1, 'Dead Bug'],
    mountain: [19, 34, 'Bergsteiger'],
    kniebeuge_kg: [28, 61, 'Kniebeuge'],
    ausfallschritt: [17, 32, 'Ausfallschritt'],
    sprungkniebeuge: [20, 3, 'Kniebeuge mit Sprung'],
    seitausfall: [17, 61, 'Ausfallschritt zur Seite'],
    bruecke_einbeinig: [10, 30, 'Einbeiniger Beckenlift'],
    fersenbruecke: [10, 11, 'Beckenlift', 1],
    goodmorning: [15, 2, 'Good-Mornings'],
    kreuzheben_einbein: [8, 6, 'Kreuzheben Mit Einem Arm Und Einem Bein', 1],
    glutebridge: [10, 11, 'Beckenlift'],
    donkeykick: [11, 17, 'Hüftstrecken im Vierfüßlerstand'],
    wadenheben: [1, 18, 'Wadenheben im Stehen'],
    wadenheben_einbein: [1, 15, 'Einbeiniges stehendes Wadenheben'],
    wadensprung: [2, 6, 'Seilspringen', 1],
    klimmzug_hochbett: [21, 38, 'Klimmzug'],
    klimmzug_hochbett_untergriff: [21, 39, 'Klimmzug im Untergriff'],
    klimmzug_beinhilfe: [21, 42, 'Klimmzug im Obergriff mit Band', 1],
    klimmzug_negativ: [21, 38, 'Klimmzug', 1],
    klimmzug_halten: [21, 38, 'Klimmzug', 1],
    haengen_hochbett: [21, 38, 'Klimmzug', 1],
    knieheben_hang: [16, 0, 'Hängendes Knieheben'],
    schraeg_rudern_bett: [23, 35, 'Umgekehrtes Rudern'],
    dips_erhoeht: [30, 0, 'Arnold-Dips'],
    hipthrust_erhoeht: [10, 11, 'Beckenlift', 1],
    liegestuetze_erhoeht: [22, 27, 'Positiv-Liegestütze'],
    liegestuetze_fuesse_hoch: [22, 13, 'Negativ-Liegestütze'],
    stepups: [28, 66, 'Step-Up'],
    bulgarisch: [17, 18, 'Bulgarische Split-Kniebeuge mit Kurzhanteln', 1],
    waden_erhoeht: [1, 18, 'Wadenheben im Stehen']
    // brustpresse_iso: bei Garmin gibt es nichts Vergleichbares
  };

  function of(id) {
    var m = Object.prototype.hasOwnProperty.call(MAP, id) ? MAP[id] : null;
    return m ? { cat: m[0], num: m[1], name: m[2], near: !!m[3] } : null;
  }
  function label(id) {
    var g = of(id);
    return g ? 'Garmin: ' + g.name + (g.near ? ' (ähnlich)' : '') : 'Bei Garmin nicht vorhanden';
  }
  // Für neue Pläne: genaue Treffer zuerst, dann ähnliche. Ohne jeden Treffer bleibt die Liste, wie sie ist.
  function prefer(list) {
    var hit = list.filter(function (e) { return of(e.id) && !of(e.id).near; });
    var near = list.filter(function (e) { return of(e.id) && of(e.id).near; });
    return hit.length + near.length ? hit.concat(near) : list;
  }

  // "10–12" -> 12 Wiederholungen, "30–45 Sek." -> 45 Sekunden, ohne Zahl -> offen (Lap-Taste)
  function goal(reps, timed) {
    var s = String(reps == null ? '' : reps).toLowerCase().replace(/,/g, '.');
    var n = (s.match(/\d+(\.\d+)?/g) || []).slice(0, 2).map(Number);
    var v = n.length === 2 && /\d\s*(-|–|—|bis)\s*\d/.test(s) ? Math.max(n[0], n[1]) : n[0];
    if (!v) return { type: 5, value: 0 };
    if (/min/.test(s)) return { type: 0, value: Math.round(v * 60) * 1000 };
    if (/sek|sec|\d\s*s\b/.test(s) || (timed && !/w/.test(s))) return { type: 0, value: Math.round(v) * 1000 };
    return { type: 29, value: Math.max(1, Math.round(v)) };
  }

  /* ----- FIT-Datei ----- */
  var U16 = 0xFFFF, U32 = 0xFFFFFFFF;
  function utf8(s, size) { // auf size-1 Bytes kürzen, ohne ein Zeichen zu zerteilen; Rest Nullen
    var enc = new TextEncoder(), out = [];
    Array.from(String(s || '')).some(function (c) {
      var b = Array.from(enc.encode(c));
      if (out.length + b.length > size - 1) return true;
      out = out.concat(b); return false;
    });
    while (out.length < size) out.push(0);
    return out;
  }
  function le(v, n) { var o = []; for (var i = 0; i < n; i++) { o.push(v % 256); v = Math.floor(v / 256); } return o; }
  function crc(bytes) {
    var T = [0x0000, 0xCC01, 0xD801, 0x1400, 0xF001, 0x3C00, 0x2800, 0xE401, 0xA001, 0x6C00, 0x7800, 0xB401, 0x5000, 0x9C01, 0x8801, 0x4400], c = 0;
    bytes.forEach(function (b) {
      var t = T[c & 15]; c = (c >> 4) & 0x0FFF; c = c ^ t ^ T[b & 15];
      t = T[c & 15]; c = (c >> 4) & 0x0FFF; c = c ^ t ^ T[(b >> 4) & 15];
    });
    return c;
  }
  // fields: [Feldnummer, Größe, Basistyp]
  function def(local, mesg, fields) {
    var o = [0x40 | local, 0, 0].concat(le(mesg, 2), [fields.length]);
    fields.forEach(function (f) { o = o.concat(f); });
    return o;
  }
  function data(local, fields, vals) {
    var o = [local];
    fields.forEach(function (f, i) { o = o.concat(f[2] === 7 ? utf8(vals[i], f[1]) : le(vals[i], f[1])); });
    return o;
  }
  var F_ID = [[0, 1, 0], [1, 2, 132], [2, 2, 132], [3, 4, 140], [4, 4, 134]];
  var F_WKT = [[4, 1, 0], [11, 1, 0], [6, 2, 132], [8, 48, 7]];
  var F_STEP = [[254, 2, 132], [0, 48, 7], [1, 1, 0], [2, 4, 134], [3, 1, 0], [4, 4, 134], [7, 1, 0], [8, 80, 7], [10, 2, 132], [11, 2, 132]];

  function steps(items) {
    var out = [];
    items.forEach(function (it) {
      var e = EXBYID[it.exId], g = of(it.exId), d = goal(it.reps, e.timed), first = out.length;
      var sets = Math.max(1, Math.round(+it.sets) || 1), rest = Math.max(0, Math.round(+it.rest) || 0);
      out.push([first, e.name, d.type, d.type === 5 ? U32 : d.value, 2, 0, 0, e.name + ': ' + it.reps, g ? g.cat : U16, g ? g.num : U16]);
      if (rest) out.push([out.length, 'Pause', 0, rest * 1000, 2, 0, 1, '', U16, U16]);
      if (sets > 1) out.push([out.length, '', 6, first, 2, sets, 0xFF, '', U16, U16]);
    });
    return out;
  }
  function fit(name, items) {
    var st = steps(items), now = Math.floor(Date.now() / 1000);
    var serial = 1 + Math.floor(Math.random() * 0xFFFFFFFD); // die Uhr unterscheidet Dateien daran
    var body = def(0, 0, F_ID).concat(data(0, F_ID, [5, 255, 0, serial, now - 631065600]),
      def(1, 26, F_WKT), data(1, F_WKT, [10, 20, st.length, name]), def(2, 27, F_STEP));
    st.forEach(function (s) { body = body.concat(data(2, F_STEP, s)); });
    var head = [14, 0x10].concat(le(21225, 2), le(body.length, 4), [0x2E, 0x46, 0x49, 0x54]);
    head = head.concat(le(crc(head), 2));
    var all = head.concat(body);
    return new Uint8Array(all.concat(le(crc(all), 2)));
  }
  function fileName(plan, i) {
    var s = String(plan.name || '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
    s = s.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'FitPlan';
    return s + '-Tag-' + (i + 1) + '.fit';
  }
  function download(plan, i) {
    var d = plan.days[i], a = document.createElement('a');
    var url = URL.createObjectURL(new Blob([fit(d.title, d.items)], { type: 'application/octet-stream' }));
    a.href = url; a.download = fileName(plan, i);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    return a.download;
  }
  // Liste zum Nachbauen in Garmin Connect (Training > Trainings > Krafttraining)
  function text(d) {
    return d.title + '\n' + d.items.map(function (it, n) {
      var g = of(it.exId), e = EXBYID[it.exId];
      return (n + 1) + '. ' + (g ? g.name : e.name + ' (bei Garmin nicht vorhanden)') + ' – ' + it.sets + ' × ' + it.reps + ', Pause ' + it.rest + ' s' +
        (g && g.near ? ' (gemeint: ' + e.name + ')' : '');
    }).join('\n');
  }
  return { of: of, label: label, prefer: prefer, goal: goal, fit: fit, download: download, text: text };
})();
