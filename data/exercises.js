/* Übungsdaten: ohne Geräte. equip = Körpergewicht (nur Boden), Bettkante (stabiles Bett)
   oder Erhöhung (stabile Kiste/Stufe).
   Die Bilder werden aus den Posen (Strichmännchen) in app.js als SVG erzeugt.
   Pose: h=Hüfte [x,y], t=Rumpfwinkel (0=unten, 90=rechts, 180=oben, 270=links),
   hd=Hand-Ziel, ft=Fuß-Ziel, ft2=zweites Bein, nk=Kopfwinkel (sonst wie t), eb/kb=Beugerichtung Ellbogen/Knie,
   toe=Zehenposition. front=Ansicht von vorn (ft rechts, ft2 links im Bild), force=Kraftpfeile [x1,y1,x2,y2].
   Arbeitsfläche je Pose: 100 x 62 (Boden bei y=62). */
window.MUSCLES = [
  { key: 'brust', label: 'Brust' },
  { key: 'ruecken', label: 'Rücken' },
  { key: 'schultern', label: 'Schultern' },
  { key: 'bizeps', label: 'Bizeps' },
  { key: 'trizeps', label: 'Trizeps' },
  { key: 'bauch', label: 'Bauch' },
  { key: 'quadrizeps', label: 'Quadrizeps' },
  { key: 'beinbizeps', label: 'Beinbizeps' },
  { key: 'gesaess', label: 'Gesäß' },
  { key: 'waden', label: 'Waden' }
];

(function () {
  var N = 'Anfänger', F = 'Fortgeschritten';
  var KG = 'Körpergewicht';
  function P(o) { return Object.assign({ h: [50, 32], t: 180 }, o); }
  function E(id, name, primary, secondary, equip, level, steps, a, b, extra) {
    var e = { id: id, name: name, primary: primary, secondary: secondary, equip: equip, level: level, steps: steps, poses: b ? [a, b] : [a] };
    if (extra) Object.assign(e, extra);
    return e;
  }
  var X = [];

  /* ---------- BRUST ---------- */
  X.push(E('liegestuetze', 'Liegestütze', ['brust'], ['trizeps', 'schultern', 'bauch'], KG, N, [
    'Stütze dich mit schulterbreit aufgesetzten Händen und gestreckten Beinen ab, Körper bildet eine gerade Linie.',
    'Spanne Bauch und Gesäß an und senke den Körper kontrolliert ab, bis die Brust knapp über dem Boden ist.',
    'Die Ellbogen zeigen dabei schräg nach hinten, nicht seitlich weg.',
    'Drücke dich kraftvoll zurück in die Ausgangsposition.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], eb: 1 }),
    P({ h: [44, 56], t: 101, hd: [64, 62], ft: [15, 61], eb: 1 })));

  X.push(E('knie_liegestuetze', 'Liegestütze auf den Knien', ['brust'], ['trizeps', 'schultern'], KG, N, [
    'Gehe in den Vierfüßlerstand und setze die Hände etwas weiter als schulterbreit auf, die Knie bleiben am Boden.',
    'Der Körper bildet eine gerade Linie von den Knien bis zum Kopf, der Bauch ist angespannt.',
    'Senke die Brust kontrolliert Richtung Boden, die Ellbogen zeigen schräg nach hinten.',
    'Drücke dich wieder hoch. Die Übung ist leichter als normale Liegestütze und gut zum Einstieg.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [21, 52], toe: [18, 53], eb: 1 }),
    P({ h: [46, 57], t: 100, hd: [64, 62], ft: [19, 53], toe: [16, 54], eb: 1 })));

  X.push(E('brustpresse_iso', 'Brustpresse mit den Händen (isometrisch)', ['brust'], ['schultern', 'trizeps'], KG, N, [
    'Stehe aufrecht und führe die Handflächen vor der Brust zusammen, die Ellbogen zeigen zur Seite.',
    'Drücke die Handflächen so fest wie möglich gegeneinander.',
    'Halte die Spannung 10 bis 15 Sekunden und atme dabei ruhig weiter.',
    'Löse die Spannung langsam und wiederhole die Übung.'],
    P({ front: true, h: [50, 31.2], hd: [50, 21], ft: [55, 61], ft2: [45, 61], force: [[27, 21, 36, 21], [73, 21, 64, 21]] }), null, { timed: true }));

  /* ---------- RÜCKEN ---------- */
  X.push(E('superman', 'Superman (Rückenstrecker)', ['ruecken'], ['gesaess', 'beinbizeps'], KG, N, [
    'Lege dich auf den Bauch, Arme nach vorn gestreckt, Beine gestreckt.',
    'Spanne Gesäß und unteren Rücken an.',
    'Hebe Arme, Brust und Beine gleichzeitig ein Stück vom Boden ab und halte kurz.',
    'Senke alles kontrolliert wieder ab.'],
    P({ h: [40, 57], t: 90, hd: [79, 58], ft: [10, 58], toe: [6, 60], kb: 1, eb: 1 }),
    P({ h: [40, 57], t: 104, hd: [79, 45], ft: [11, 50], toe: [6, 50], kb: 1, eb: 1 })));

  X.push(E('snowangel', 'Reverse Snow Angels', ['ruecken'], ['schultern', 'gesaess'], KG, N, [
    'Lege dich auf den Bauch, die Arme liegen seitlich neben dem Körper, die Handflächen zeigen nach unten.',
    'Hebe Brust und Arme leicht vom Boden ab, der Blick geht zum Boden.',
    'Führe die gestreckten Arme in einem großen Bogen über die Seite nach vorn über den Kopf, wie ein Schneeengel.',
    'Führe die Arme im gleichen Bogen zurück. Die Arme berühren den Boden nicht.'],
    P({ h: [40, 57], t: 101, hd: [41, 56], ft: [10, 58], toe: [6, 60], kb: 1, eb: -1 }),
    P({ h: [40, 57], t: 101, hd: [79, 47], ft: [10, 58], toe: [6, 60], kb: 1, eb: 1 })));

  X.push(E('birddog', 'Vierfüßler-Diagonalheben (Bird Dog)', ['ruecken'], ['bauch', 'gesaess'], KG, N, [
    'Gehe in den Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.',
    'Spanne den Bauch an, der Rücken bleibt gerade wie ein Tisch.',
    'Strecke gleichzeitig den rechten Arm nach vorn und das linke Bein nach hinten, bis beide waagerecht sind.',
    'Halte kurz, führe Arm und Bein zurück und wechsle die Seite.'],
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [24, 58], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 }),
    P({ h: [40, 42], t: 90, hd: [80, 42], ft: [10, 42], toe: [6, 44], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 })));

  X.push(E('swimmer', 'Schwimmer (Bauchlage)', ['ruecken'], ['gesaess', 'schultern'], KG, N, [
    'Lege dich auf den Bauch, Arme nach vorn gestreckt, Beine gestreckt, der Blick geht zum Boden.',
    'Hebe Arme und Beine leicht vom Boden ab.',
    'Hebe abwechselnd den rechten Arm mit dem linken Bein und dann den linken Arm mit dem rechten Bein, wie beim Schwimmen.',
    'Halte den Nacken lang, die Bewegung bleibt ruhig und kontrolliert.'],
    P({ h: [40, 56], t: 101, hd: [79, 45], ft: [10, 57], toe: [6, 59], kb: 1, eb: 1 }),
    P({ h: [40, 56], t: 101, hd: [79, 58], ft: [11, 48], toe: [6, 48], kb: 1, eb: 1 }), { timed: true }));

  /* ---------- SCHULTERN ---------- */
  X.push(E('pike', 'Pike-Liegestütze', ['schultern'], ['trizeps', 'brust'], KG, F, [
    'Gehe in die Liegestützposition, gehe dann mit den Füßen zu den Händen, bis der Körper ein umgekehrtes V bildet.',
    'Die Hüfte ist der höchste Punkt, Arme und Beine sind fast gestreckt.',
    'Beuge die Ellbogen und senke den Kopf kontrolliert zwischen die Hände Richtung Boden.',
    'Drücke dich wieder hoch, bis die Arme gestreckt sind.'],
    P({ h: [42, 32.2], t: 52, nk: 5, hd: [69, 61], ft: [34, 61], eb: 1 }),
    P({ h: [46, 35], t: 48, nk: 50, hd: [69, 61], ft: [34, 61], eb: 1 })));

  X.push(E('armkreisen', 'Arm-Kreisen', ['schultern'], [], KG, N, [
    'Stehe aufrecht, Füße hüftbreit, Arme zur Seite gestreckt auf Schulterhöhe.',
    'Kreise die gestreckten Arme in kleinen Kreisen nach vorn, etwa 20 Sekunden.',
    'Mache die Kreise nach und nach größer.',
    'Wechsle dann die Richtung und kreise nach hinten.'],
    P({ h: [50, 32], t: 180, hd: [70, 12], ft: [51, 62], eb: 1 }),
    P({ h: [50, 32], t: 180, hd: [50, -8], ft: [51, 62], eb: 1 }), { timed: true }));

  X.push(E('schulterklopfen', 'Schulterklopfen im Liegestütz', ['schultern'], ['bauch', 'brust'], KG, N, [
    'Gehe in die hohe Liegestützposition, die Füße stehen etwas breiter als hüftbreit.',
    'Spanne den Bauch fest an, die Hüfte bleibt ruhig und gerade.',
    'Tippe mit einer Hand an die gegenüberliegende Schulter, ohne die Hüfte zu drehen.',
    'Setze die Hand wieder ab und wechsle die Seite.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], eb: 1 }),
    P({ h: [42, 49], t: 116, hd: [56, 44], ft: [15, 61], eb: 1 })));

  /* ---------- BIZEPS (ohne Geräte nur eingeschränkt trainierbar) ---------- */
  X.push(E('selbstwiderstand', 'Curls mit Selbstwiderstand', ['bizeps'], [], KG, N, [
    'Stehe aufrecht, beuge einen Arm im Untergriff, die andere Hand legt sich von oben auf das Handgelenk.',
    'Beuge den Ellbogen und ziehe die Hand zur Schulter, die andere Hand drückt kräftig dagegen.',
    'Halte oben kurz die Spannung, der Oberarm bleibt am Körper.',
    'Strecke den Arm langsam gegen den Widerstand, dann Seitenwechsel.'],
    P({ h: [50, 32], t: 180, hd: [52, 32], ft: [51, 62], eb: 1 }),
    P({ h: [50, 32], t: 180, hd: [58, 10], ft: [51, 62], eb: 1 })));

  X.push(E('handzug_iso', 'Hand-Zug (Hände verhaken, isometrisch)', ['bizeps'], ['ruecken', 'schultern'], KG, N, [
    'Stehe aufrecht, beuge beide Ellbogen und verhake die Finger beider Hände vor dem Bauch (Handflächen zeigen nach oben).',
    'Ziehe die Hände mit voller Kraft auseinander, ohne die Finger zu lösen.',
    'Halte die Spannung 10 bis 15 Sekunden, die Ellbogen bleiben am Körper.',
    'Löse langsam. Ehrlich gesagt: Bizeps trainiert man ohne Geräte nur begrenzt, diese Übung ist eine Ergänzung.'],
    P({ front: true, h: [50, 31.2], hd: [50, 26], ft: [55, 61], ft2: [45, 61], force: [[36, 24, 27, 24], [64, 24, 73, 24]] }), null, { timed: true }));

  X.push(E('bizeps_liegestuetze', 'Bizeps-Liegestütze (Finger nach hinten)', ['bizeps'], ['brust', 'schultern'], KG, F, [
    'Gehe in die Liegestützposition, drehe die Hände aber so, dass die Finger zu den Füßen zeigen. Beginne wenn nötig auf den Knien.',
    'Die Ellbogen bleiben eng am Körper und zeigen nach hinten, der Körper bleibt gerade.',
    'Senke dich nur wenige Zentimeter langsam ab, so wird der Bizeps stark belastet.',
    'Drücke dich wieder hoch. Achtung: Das belastet die Handgelenke, höre bei Schmerzen sofort auf.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], eb: 1 }),
    P({ h: [44, 54], t: 106, hd: [62, 62], ft: [15, 61], eb: 1 })));

  /* ---------- TRIZEPS ---------- */
  X.push(E('diamant', 'Diamant-Liegestütze', ['trizeps'], ['brust', 'schultern'], KG, F, [
    'Gehe in die Liegestützposition und forme mit Daumen und Zeigefingern ein Dreieck (Diamant) direkt unter der Brust.',
    'Der Körper bildet eine gerade Linie, der Bauch ist angespannt.',
    'Senke die Brust kontrolliert zu den Händen, die Ellbogen bleiben eng am Körper.',
    'Drücke dich kraftvoll wieder hoch. Zu schwer? Mache die Übung zuerst von den Knien.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], eb: 1 }),
    P({ h: [44, 56], t: 101, hd: [64, 62], ft: [15, 61], eb: 1 })));

  X.push(E('boden_dips', 'Boden-Dips (Reverse Plank)', ['trizeps'], ['schultern', 'gesaess'], KG, N, [
    'Setze dich auf den Boden, stelle die Hände schulterbreit hinter dir ab (Finger zeigen nach vorn) und strecke die Beine aus, die Fersen stehen am Boden.',
    'Drücke die Hüfte nach oben, bis Schultern, Hüfte und Knie eine Linie bilden.',
    'Beuge die Ellbogen nach hinten und senke die Hüfte Richtung Boden.',
    'Strecke die Arme wieder und drücke die Hüfte hoch.'],
    P({ h: [48, 49], t: 258, hd: [28, 62], ft: [72, 62], kb: -1, eb: 1 }),
    P({ h: [46, 58], t: 250, hd: [28, 62], ft: [70, 62], kb: -1, eb: 1 })));

  X.push(E('sphinx', 'Sphinx-Liegestütze (Trizeps-Extension)', ['trizeps'], ['schultern', 'bauch'], KG, N, [
    'Gehe in den Unterarmstütz, die Unterarme liegen am Boden, der Körper ist gerade.',
    'Spanne Bauch und Gesäß an.',
    'Drücke dich mit den Handflächen aus dem Unterarmstütz nach oben, bis die Arme gestreckt sind.',
    'Senke dich wieder kontrolliert auf die Unterarme ab.'],
    P({ h: [42, 54], t: 96, hd: [74, 60], ft: [14, 60], eb: 1 }),
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], eb: 1 })));

  /* ---------- BAUCH ---------- */
  X.push(E('crunch', 'Crunches', ['bauch'], [], KG, N, [
    'Lege dich auf den Rücken, Füße aufgestellt, Hände leicht an den Schläfen.',
    'Spanne den Bauch an und rolle Kopf und Schultern vom Boden ab.',
    'Halte oben kurz und atme aus.',
    'Senke den Oberkörper kontrolliert ab, ohne ganz abzulegen.'],
    P({ h: [60, 57], t: 270, hd: [34, 56], ft: [76, 60], kb: -1, eb: 1 }),
    P({ h: [60, 57], t: 235, hd: [38, 41], ft: [76, 60], kb: -1, eb: 1 })));

  X.push(E('plank', 'Unterarmstütz (Plank)', ['bauch'], ['schultern', 'gesaess'], KG, N, [
    'Stütze dich auf Unterarme und Fußspitzen, die Ellbogen stehen unter den Schultern.',
    'Körper, Hüfte und Beine bilden eine gerade Linie.',
    'Spanne Bauch und Gesäß an und halte die Position.',
    'Atme gleichmäßig weiter; beginne mit 20 bis 30 Sekunden.'],
    P({ h: [42, 54], t: 96, hd: [74, 60], ft: [14, 60], eb: 1 }), null, { timed: true }));

  X.push(E('beinheben_liegend', 'Liegendes Beinheben', ['bauch'], ['quadrizeps'], KG, N, [
    'Lege dich auf den Rücken, die Arme liegen neben dem Körper, die Beine sind gestreckt.',
    'Drücke den unteren Rücken fest in den Boden.',
    'Hebe die gestreckten Beine, bis sie senkrecht nach oben zeigen.',
    'Senke sie langsam wieder ab, kurz vor dem Boden stoppen.'],
    P({ h: [58, 57], t: 270, hd: [57, 60], ft: [88, 58], toe: [90, 53], eb: 1 }),
    P({ h: [58, 57], t: 270, hd: [57, 60], ft: [59, 27], toe: [54, 26], eb: 1 })));

  X.push(E('deadbug', 'Käfer (Dead Bug)', ['bauch'], [], KG, N, [
    'Lege dich auf den Rücken, die Arme zeigen senkrecht zur Decke, die Knie sind 90 Grad gebeugt über der Hüfte.',
    'Drücke den unteren Rücken fest in den Boden.',
    'Strecke langsam einen Arm nach hinten über den Kopf und das gegenüberliegende Bein nach vorn aus.',
    'Kehre zurück und wechsle die Seite. Der Rücken bleibt die ganze Zeit am Boden.'],
    P({ h: [60, 57], t: 270, hd: [40, 37], ft: [75, 42], ft2: [75, 42], kb: -1, kb2: -1, eb: 1 }),
    P({ h: [60, 57], t: 270, hd: [22, 57], ft: [88, 58], ft2: [75, 42], kb: -1, kb2: -1, eb: 1 })));

  X.push(E('mountain', 'Bergsteiger (Mountain Climbers)', ['bauch'], ['schultern', 'quadrizeps'], KG, N, [
    'Starte in der hohen Liegestützposition, Hände unter den Schultern.',
    'Der Körper bildet eine gerade Linie, der Bauch ist angespannt.',
    'Ziehe abwechselnd ein Knie schnell in Richtung Brust.',
    'Wechsle zügig die Beine und atme gleichmäßig.'],
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], ft2: [15, 61], eb: 1 }),
    P({ h: [42, 49], t: 116, hd: [60, 62], ft: [15, 61], ft2: [52, 52], kb2: -1, eb: 1 })));

  /* ---------- QUADRIZEPS / BEINE ---------- */
  X.push(E('kniebeuge_kg', 'Kniebeugen', ['quadrizeps', 'gesaess'], ['beinbizeps'], KG, N, [
    'Stehe schulterbreit, Fußspitzen leicht nach außen, Arme vor dem Körper.',
    'Schiebe die Hüfte nach hinten und beuge die Knie.',
    'Gehe so tief, wie es der gerade Rücken zulässt; die Knie zeigen in Richtung der Fußspitzen.',
    'Drücke dich kraftvoll wieder nach oben.'],
    P({ h: [50, 32], t: 180, hd: [69, 14], ft: [51, 62], eb: 1 }),
    P({ h: [37, 47], t: 140, hd: [69, 31], ft: [51, 61], toe: [57, 62], eb: 1 })));

  X.push(E('ausfallschritt', 'Ausfallschritte', ['quadrizeps', 'gesaess'], ['beinbizeps'], KG, N, [
    'Stehe aufrecht, die Hände an der Hüfte oder vor der Brust.',
    'Mache einen großen Schritt nach vorn und beuge beide Knie.',
    'Das hintere Knie geht Richtung Boden, das vordere Knie bleibt über dem Fuß.',
    'Drücke dich kraftvoll zurück in den Stand und wechsle das Bein.'],
    P({ h: [50, 31], t: 180, hd: [52, 31], ft: [52, 62], ft2: [48, 62], eb: 1 }),
    P({ h: [50, 44], t: 180, hd: [52, 44], ft: [68, 62], ft2: [30, 60], kb: -1, kb2: -1, eb: 1 })));

  X.push(E('sprungkniebeuge', 'Sprung-Kniebeugen', ['quadrizeps', 'gesaess'], ['waden'], KG, F, [
    'Stehe schulterbreit und gehe in eine tiefe Kniebeuge, die Arme sind nach hinten geschwungen.',
    'Springe explosiv nach oben und schwinge die Arme nach vorn oben.',
    'Lande weich auf den Fußballen und gehe sofort wieder in die Kniebeuge.',
    'Mache 8 bis 12 Sprünge, bei Knieproblemen lieber normale Kniebeugen.'],
    P({ h: [37, 47], t: 140, hd: [32, 42], ft: [51, 61], toe: [57, 62], eb: 1 }),
    P({ h: [50, 22], t: 180, hd: [62, -9], ft: [49, 51], toe: [52, 56], eb: 1 })));

  X.push(E('seitausfall', 'Seitliche Ausfallschritte', ['quadrizeps', 'gesaess'], ['beinbizeps'], KG, N, [
    'Stehe aufrecht, Füße hüftbreit, die Hände vor der Brust.',
    'Mache einen großen Schritt zur Seite und beuge dabei das Knie dieses Beins, das andere Bein bleibt gestreckt.',
    'Schiebe die Hüfte nach hinten, der Oberkörper bleibt aufrecht, beide Füße zeigen nach vorn.',
    'Drücke dich kraftvoll zurück in den Stand, dann zur anderen Seite.'],
    P({ front: true, h: [50, 31.2], hd: [50, 21], ft: [55, 61], ft2: [45, 61] }),
    P({ front: true, h: [60, 44], hd: [60, 33], ft: [72, 61], ft2: [32.4, 61] })));

  /* ---------- BEINBIZEPS ---------- */
  X.push(E('bruecke_einbeinig', 'Einbeinige Hüftbrücke', ['beinbizeps', 'gesaess'], ['bauch'], KG, F, [
    'Lege dich auf den Rücken, ein Fuß steht aufgestellt, das andere Bein ist gestreckt in der Luft.',
    'Drücke die Ferse des Standbeins in den Boden und hebe die Hüfte an.',
    'Oben bilden Schultern, Hüfte und das gestreckte Bein eine Linie; Gesäß fest anspannen, die Hüfte bleibt gerade.',
    'Senke die Hüfte kontrolliert ab, nach allen Wiederholungen Seitenwechsel.'],
    P({ h: [56, 58], t: 270, hd: [56, 61], ft: [70, 61], ft2: [80, 38], kb: -1, eb: 1 }),
    P({ h: [53, 48], t: 300, hd: [55, 61], ft: [70, 61], ft2: [79, 33], kb: -1, eb: 1 })));

  X.push(E('fersenbruecke', 'Fersen-Hüftbrücke (Zehen angezogen)', ['beinbizeps', 'gesaess'], ['ruecken'], KG, N, [
    'Lege dich auf den Rücken, die Beine sind aufgestellt, die Füße etwas weiter von der Hüfte entfernt als bei der normalen Brücke.',
    'Ziehe die Zehen nach oben, nur die Fersen berühren den Boden.',
    'Drücke über die Fersen die Hüfte nach oben und spanne Beinrückseite und Gesäß fest an.',
    'Senke die Hüfte kontrolliert ab, ohne ganz abzulegen.'],
    P({ h: [56, 58], t: 270, hd: [56, 61], ft: [74, 61], toe: [79, 56], kb: -1, eb: 1 }),
    P({ h: [52, 47], t: 300, hd: [55, 61], ft: [74, 61], toe: [79, 56], kb: -1, eb: 1 })));

  X.push(E('goodmorning', 'Good Mornings (Rumpfbeuge)', ['beinbizeps'], ['gesaess', 'ruecken'], KG, N, [
    'Stehe schulterbreit, Knie leicht gebeugt, die Hände liegen locker hinter dem Kopf.',
    'Schiebe die Hüfte weit nach hinten und kippe den Oberkörper mit geradem Rücken nach vorn.',
    'Gehe nur so weit, bis du die Dehnung in der Beinrückseite spürst.',
    'Richte dich durch Hüftstreckung wieder auf.'],
    P({ h: [50, 32], t: 180, hd: [46, 11], ft: [51, 62], eb: -1 }),
    P({ h: [40, 36], t: 110, hd: [60, 35], ft: [49, 62], eb: -1 })));

  X.push(E('kreuzheben_einbein', 'Einbeiniges Kreuzheben (ohne Gewicht)', ['beinbizeps', 'gesaess'], ['ruecken', 'bauch'], KG, N, [
    'Stehe auf einem Bein, das Knie ist leicht gebeugt, die Arme hängen locker.',
    'Kippe den Oberkörper mit geradem Rücken nach vorn und strecke das andere Bein gleichzeitig nach hinten.',
    'Oberkörper und freies Bein bilden eine Linie, bis du die Dehnung in der Beinrückseite spürst.',
    'Richte dich durch Hüftstreckung wieder auf, nach allen Wiederholungen Seitenwechsel.'],
    P({ h: [50, 32], t: 180, hd: [52, 50], ft: [51, 62], ft2: [47, 62], eb: 1 }),
    P({ h: [50, 34], t: 100, hd: [70, 50], ft: [51, 62], ft2: [20, 39], eb: 1 })));

  /* ---------- GESÄSS ---------- */
  X.push(E('glutebridge', 'Glute Bridge (Gesäßheben)', ['gesaess'], ['beinbizeps'], KG, N, [
    'Lege dich auf den Rücken, Füße hüftbreit aufgestellt, Arme neben dem Körper.',
    'Drücke die Fersen in den Boden und hebe die Hüfte an.',
    'Oben bilden Schultern, Hüfte und Knie eine Linie; Gesäß fest anspannen.',
    'Senke die Hüfte kontrolliert, ohne ganz abzulegen.'],
    P({ h: [56, 58], t: 270, hd: [56, 61], ft: [70, 61], kb: -1, eb: 1 }),
    P({ h: [53, 48], t: 300, hd: [55, 61], ft: [70, 61], kb: -1, eb: 1 })));

  X.push(E('donkeykick', 'Donkey Kicks (Vierfüßlerstand)', ['gesaess'], ['beinbizeps'], KG, N, [
    'Gehe in den Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.',
    'Spanne den Bauch an, der Rücken bleibt gerade.',
    'Drücke ein Bein gebeugt oder gestreckt nach hinten oben, bis die Hüfte gestreckt ist.',
    'Senke das Bein kontrolliert und mache alle Wiederholungen, dann Seitenwechsel.'],
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [24, 58], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 }),
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [23, 25], toe: [18, 25], ft2: [26, 60], kb: -1, kb2: 1, eb: 1 })));

  /* ---------- WADEN ---------- */
  X.push(E('wadenheben', 'Wadenheben beidbeinig', ['waden'], [], KG, N, [
    'Stehe aufrecht, Füße hüftbreit, die Hände an der Hüfte.',
    'Drücke dich langsam auf die Zehenspitzen und gehe so hoch wie möglich.',
    'Halte oben eine Sekunde die Spannung.',
    'Senke die Fersen kontrolliert wieder ab.'],
    P({ h: [50, 31], t: 180, hd: [52, 30], ft: [50, 60], toe: [56, 62], eb: 1 }),
    P({ h: [50, 25], t: 180, hd: [52, 24], ft: [50, 54], toe: [56, 62], eb: 1 })));

  X.push(E('wadenheben_einbein', 'Einbeiniges Wadenheben', ['waden'], [], KG, F, [
    'Stehe auf einem Bein, das andere Knie ist angewinkelt und der Fuß schwebt hinter dir. Die Hände liegen an der Hüfte.',
    'Drücke dich langsam auf die Zehenspitze des Standbeins und gehe so hoch wie möglich.',
    'Halte oben eine Sekunde die Spannung, der Oberkörper bleibt ruhig.',
    'Senke die Ferse kontrolliert ab und wechsle nach allen Wiederholungen das Bein.'],
    P({ h: [50, 31], t: 180, hd: [52, 30], ft: [50, 60], ft2: [40, 48], toe: [56, 62], kb2: 1, eb: 1 }),
    P({ h: [50, 25], t: 180, hd: [52, 24], ft: [50, 54], ft2: [40, 42], toe: [56, 62], kb2: 1, eb: 1 })));

  X.push(E('wadensprung', 'Wadensprünge (Pogo-Hüpfer)', ['waden'], ['quadrizeps'], KG, F, [
    'Stehe aufrecht, Füße hüftbreit, Knie fast gestreckt.',
    'Springe nur aus dem Fußgelenk ab, schnell und federnd, die Knie bleiben fast gestreckt.',
    'Lande weich auf den Fußballen und springe sofort wieder ab.',
    'Mache 20 bis 30 Sprünge am Stück, lande leise.'],
    P({ h: [50, 31], t: 180, hd: [54, 24], ft: [50, 60], toe: [56, 62], eb: 1 }),
    P({ h: [50, 21], t: 180, hd: [54, 14], ft: [50, 50], toe: [56, 56], eb: 1 })));

  /* ---------- HOCHBETT (Bettkante) ---------- */
  var BK = 'Bettkante', EH = 'Erhöhung';
  var SICHER = 'Prüfe zuerst: Das Bett steht fest, ist an der Wand verankert oder kippsicher, du greifst die tragende Kante (keine lose Schutzleiste) und hast Kopffreiheit zur Decke.';
  // Bildbausteine: Hochbettkante und Kiste/Stufe
  var HOCHBETT = [['bench', 51, -1, 43, 6], ['line', 91, 5, 91, 61]];
  function KISTE(x, y, w) { return ['bench', x, y, w, 62 - y]; }
  // Hang mit nach hinten angewinkelten Unterschenkeln und obere Position
  var HANG = { h: [49, 40], t: 180, hd: [51, 0], ft: [37, 55], toe: [35, 59], eb: 1, props: HOCHBETT };
  var OBEN = { h: [45, 23], t: 180, hd: [51, 0], ft: [33, 38], toe: [31, 42], eb: 1, props: HOCHBETT };
  var MITKISTE = HOCHBETT.concat([KISTE(16, 50, 22)]);

  X.push(E('klimmzug_hochbett', 'Klimmzüge am Hochbett', ['ruecken'], ['bizeps', 'schultern'], BK, F, [
    SICHER,
    'Greife die Kante etwas weiter als schulterbreit mit den Handflächen von dir weg und winkle die Unterschenkel nach hinten an, bis du mit gestreckten Armen frei hängst.',
    'Ziehe zuerst die Schultern nach unten, dann den Körper hoch, bis das Kinn auf Höhe der Kante oder darüber ist.',
    'Lass dich kontrolliert wieder ab, ohne zu schwingen.'],
    P(HANG), P(OBEN)));

  X.push(E('klimmzug_hochbett_untergriff', 'Klimmzüge im Untergriff am Hochbett', ['bizeps', 'ruecken'], ['schultern'], BK, F, [
    SICHER,
    'Greife die Kante schulterbreit im Untergriff (Handflächen zeigen zu dir) und hänge dich mit angewinkelten Unterschenkeln aus. Findest du so keinen sicheren Halt, nimm den Obergriff.',
    'Ziehe dich hoch, bis das Kinn auf Höhe der Kante oder darüber ist, die Ellbogen bleiben eng am Körper.',
    'Senke dich langsam ab, bis die Arme fast gestreckt sind.'],
    P(HANG), P(OBEN)));

  X.push(E('klimmzug_beinhilfe', 'Klimmzüge mit Fußunterstützung', ['ruecken'], ['bizeps'], BK, N, [
    SICHER,
    'Greife die Kante und stelle die Füße auf eine stabile Erhöhung oder den Boden, die Knie sind gebeugt.',
    'Ziehe dich mit den Armen hoch und drücke mit den Beinen nur so viel nach, wie du wirklich brauchst.',
    'Senke dich langsam ab. Mit der Zeit helfen die Beine immer weniger.'],
    P({ h: [49, 40], t: 180, hd: [51, 0], ft: [36, 49], eb: 1, props: MITKISTE }),
    P({ h: [45, 23], t: 180, hd: [51, 0], ft: [31, 49], eb: 1, props: MITKISTE })));

  X.push(E('klimmzug_negativ', 'Negative Klimmzüge am Hochbett', ['ruecken'], ['bizeps'], BK, F, [
    SICHER,
    'Stelle dich auf die stabile Erhöhung, greife die Kante und bringe dich mit einem Schritt oder kleinen Absprung nach oben, das Kinn ist über der Kante.',
    'Winkle die Unterschenkel an und lass dich in 3 bis 5 Sekunden langsam ab, bis die Arme gestreckt sind.',
    'Steige wieder auf die Erhöhung, statt dich hochzuziehen, und beginne von vorn.'],
    P({ h: [45, 23], t: 180, hd: [51, 0], ft: [31, 49], eb: 1, props: MITKISTE }),
    P({ h: [49, 40], t: 180, hd: [51, 0], ft: [37, 55], toe: [35, 59], eb: 1, props: MITKISTE })));

  X.push(E('klimmzug_halten', 'Klimmzug-Halten am Hochbett', ['ruecken'], ['bizeps'], BK, F, [
    SICHER,
    'Steige mit Hilfe der Erhöhung in die obere Klimmzug-Position, das Kinn ist auf Höhe der Kante.',
    'Löse die Füße, winkle die Unterschenkel an und halte die Position, Schulterblätter nach unten.',
    'Atme ruhig weiter, halte 5 bis 20 Sekunden und lass dich dann langsam ab.'],
    P(OBEN), null, { timed: true }));

  X.push(E('haengen_hochbett', 'Aktives Hängen am Hochbett', ['ruecken'], ['schultern'], BK, N, [
    SICHER,
    'Greife die Kante schulterbreit und winkle die Unterschenkel nach hinten an, bis du frei hängst.',
    'Ziehe die Schulterblätter nach unten, weg von den Ohren, die Arme bleiben gestreckt.',
    'Halte 10 bis 30 Sekunden und stelle dann die Füße wieder ab.'],
    P(HANG), null, { timed: true }));

  X.push(E('knieheben_hang', 'Knieheben im Hang', ['bauch'], ['schultern'], BK, F, [
    SICHER,
    'Hänge dich mit gestreckten Armen an die Kante, die Unterschenkel sind nach hinten angewinkelt.',
    'Spanne den Bauch an und ziehe die Knie nach vorn oben bis etwa auf Hüfthöhe.',
    'Senke die Beine langsam wieder ab, ohne zu schwingen.'],
    P(HANG),
    P({ h: [49, 40], t: 180, hd: [51, 0], ft: [56, 53], toe: [59, 56], eb: 1, props: HOCHBETT })));

  X.push(E('schraeg_rudern_bett', 'Schräges Rudern an der Hochbettkante', ['ruecken'], ['bizeps'], BK, N, [
    SICHER,
    'Greife die Kante, setze die Füße nach vorn unter das Bett und lehne dich mit gestrecktem Körper und gestreckten Armen nach hinten.',
    'Ziehe die Brust zur Kante, die Schulterblätter gehen dabei zusammen.',
    'Lass dich langsam zurücksinken. Je weiter die Füße vorn stehen, desto schwerer; achte darauf, dass sie nicht wegrutschen.'],
    P({ h: [52, 36], t: 213, hd: [51, 1], ft: [68, 61], toe: [72, 57], eb: 1, props: HOCHBETT }),
    P({ h: [57, 33], t: 202, hd: [51, 1], ft: [68, 61], toe: [72, 57], eb: 1, props: HOCHBETT })));

  /* ---------- ERHÖHUNG ---------- */
  X.push(E('dips_erhoeht', 'Dips an der Erhöhung', ['trizeps'], ['schultern', 'brust'], EH, N, [
    'Setze dich auf die stabile Erhöhung, die nicht kippen oder wegrutschen kann, und stütze die Hände neben der Hüfte auf.',
    'Rutsche mit dem Gesäß vor die Kante, die Füße stehen vor dir am Boden.',
    'Beuge die Ellbogen nach hinten bis etwa 90 Grad und senke dich dicht an der Kante ab, die Schultern bleiben tief.',
    'Drücke dich wieder hoch. Je weiter die Füße vorn stehen, desto schwerer wird die Übung.'],
    P({ h: [39, 45], t: 189, hd: [33, 45], ft: [64, 61], eb: 1, props: [KISTE(8, 46, 25)] }),
    P({ h: [39, 54], t: 189, hd: [33, 45], ft: [64, 61], eb: 1, props: [KISTE(8, 46, 25)] })));

  X.push(E('hipthrust_erhoeht', 'Hip Thrust an der Erhöhung', ['gesaess'], ['beinbizeps'], EH, N, [
    'Setze dich vor die etwa kniehohe, stabile Erhöhung (am besten an der Wand) und lehne die Schulterblätter dagegen, die Füße stehen hüftbreit am Boden.',
    'Drücke die Fersen in den Boden und hebe die Hüfte an.',
    'Oben bilden Schultern, Hüfte und Knie eine Linie; Kinn leicht zur Brust, Gesäß fest anspannen.',
    'Senke die Hüfte kontrolliert ab, ohne ganz abzusetzen.'],
    P({ h: [46, 59], t: 221, hd: [39, 61], ft: [66, 61], kb: -1, eb: 1, props: [KISTE(8, 47, 24)] }),
    P({ h: [53, 44], t: 270, hd: [53, 43], ft: [68, 61], kb: -1, eb: 1, props: [KISTE(8, 47, 24)] })));

  X.push(E('liegestuetze_erhoeht', 'Erhöhte Liegestütze (Hände oben)', ['brust'], ['trizeps', 'schultern'], EH, N, [
    'Stütze die Hände etwas weiter als schulterbreit auf eine stabile Erhöhung, die nicht wegrutschen kann.',
    'Gehe mit den Füßen zurück, bis der Körper eine gerade Linie bildet.',
    'Senke die Brust kontrolliert zur Kante, die Ellbogen zeigen schräg nach hinten.',
    'Drücke dich wieder hoch. Je höher die Hände, desto leichter ist die Übung.'],
    P({ h: [56, 39], t: 134, hd: [75, 43], ft: [34, 60], eb: 1, props: [KISTE(70, 44, 24)] }),
    P({ h: [61, 45.5], t: 120, hd: [76, 43], ft: [34, 60], eb: 1, props: [KISTE(70, 44, 24)] })));

  X.push(E('liegestuetze_fuesse_hoch', 'Liegestütze mit erhöhten Füßen', ['brust'], ['trizeps', 'schultern'], EH, F, [
    'Lege die Fußspitzen auf eine stabile Erhöhung und stütze die Hände schulterbreit am Boden auf.',
    'Spanne Bauch und Gesäß an, der Körper bildet eine gerade Linie ohne Hohlkreuz.',
    'Senke die Brust kontrolliert Richtung Boden.',
    'Drücke dich kraftvoll wieder hoch. Je höher die Füße, desto schwerer ist die Übung.'],
    P({ h: [49, 43.5], t: 91, hd: [69, 62], ft: [19, 44], toe: [18, 47], eb: 1, props: [KISTE(5, 48, 19)] }),
    P({ h: [49, 50], t: 78, hd: [69, 62], ft: [19, 44], toe: [18, 47], eb: 1, props: [KISTE(5, 48, 19)] })));

  X.push(E('stepups', 'Step-ups (Aufsteigen auf die Erhöhung)', ['quadrizeps'], ['gesaess'], EH, N, [
    'Stelle dich vor die stabile Erhöhung und setze einen Fuß vollständig darauf.',
    'Drücke dich über die Ferse des oberen Beins hoch, möglichst ohne dich mit dem unteren Fuß abzustoßen.',
    'Strecke oben Hüfte und Knie und stelle den zweiten Fuß dazu.',
    'Steige kontrolliert wieder ab und wechsle nach allen Wiederholungen das Bein.'],
    P({ h: [49, 34], t: 172, hd: [52, 33], ft: [61, 49], ft2: [45, 61], eb: 1, props: [KISTE(54, 50, 30)] }),
    P({ h: [63, 20], t: 180, hd: [65, 19], ft: [64, 49], ft2: [61, 49], eb: 1, props: [KISTE(54, 50, 30)] })));

  X.push(E('bulgarisch', 'Bulgarische Kniebeuge', ['quadrizeps'], ['gesaess', 'beinbizeps'], EH, F, [
    'Stelle dich mit dem Rücken zur Erhöhung, etwa einen großen Schritt davor, und lege einen Fußrücken darauf ab.',
    'Der vordere Fuß steht fest, der Oberkörper ist aufrecht oder leicht nach vorn geneigt.',
    'Beuge das vordere Knie, bis der Oberschenkel etwa waagerecht ist, das hintere Knie geht Richtung Boden.',
    'Drücke dich über den vorderen Fuß hoch und wechsle nach allen Wiederholungen das Bein.'],
    P({ h: [49, 33], t: 174, hd: [52, 32], ft: [59, 61], ft2: [26, 44], kb2: -1, eb: 1, props: [KISTE(10, 46, 20)] }),
    P({ h: [46, 47], t: 166, hd: [49, 46], ft: [62, 61], ft2: [24, 44], kb2: -1, eb: 1, props: [KISTE(10, 46, 20)] })));

  X.push(E('waden_erhoeht', 'Wadenheben an der Stufenkante', ['waden'], [], EH, N, [
    'Stelle dich mit den Fußballen auf die Kante einer stabilen Stufe und halte dich an Wand oder Möbel fest.',
    'Senke die Fersen langsam unter die Stufenkante, bis die Waden gedehnt sind.',
    'Drücke dich so hoch wie möglich auf die Zehenspitzen und halte kurz.',
    'Senke die Fersen wieder kontrolliert ab.'],
    P({ h: [50, 28], t: 180, hd: [66, 17], ft: [50, 58], toe: [58, 54], eb: 1, props: [KISTE(54, 55.5, 28), ['line', 68, 8, 68, 55]] }),
    P({ h: [51, 20], t: 180, hd: [66, 12], ft: [51, 50], toe: [58, 54], eb: 1, props: [KISTE(54, 55.5, 28), ['line', 68, 8, 68, 55]] })));

  /* ---------- Was bringt die Übung nach etwa 4 Wochen? (bei 2–3 Einheiten pro Woche) ---------- */
  var MONAT = {
    liegestuetze: 'Du schaffst meist spürbar mehr Wiederholungen am Stück, Brust und Trizeps werden kräftiger und der Rumpf bleibt stabiler.',
    knie_liegestuetze: 'Die Grundkraft in Brust und Armen wächst, oft klappen dann die ersten sauberen normalen Liegestütze.',
    brustpresse_iso: 'Du kannst die Brust bewusster anspannen und länger Druck halten. Für Muskelaufbau bringen Liegestütze mehr.',
    superman: 'Der untere Rücken ermüdet langsamer und aufrechtes Sitzen und Stehen kann leichter fallen.',
    snowangel: 'Oberer Rücken und hintere Schultern werden ausdauernder, die Schultern bewegen sich kontrollierter.',
    birddog: 'Du hältst das Gleichgewicht sicherer und der Rumpf bleibt bei Bewegungen von Armen und Beinen ruhiger.',
    swimmer: 'Der ganze Rücken hält länger durch und das Zusammenspiel von Armen und Beinen wird flüssiger.',
    pike: 'Schultern und Trizeps werden kräftiger, du kommst tiefer oder schaffst mehr Wiederholungen. Gute Vorbereitung auf den Handstand.',
    armkreisen: 'Die Schultern werden ausdauernder und fühlen sich beweglicher an. Als Aufwärmübung top, für viel Muskelaufbau zu leicht.',
    schulterklopfen: 'Du wackelst im Stütz deutlich weniger, Schultern und Rumpf werden stabiler.',
    selbstwiderstand: 'Der Bizeps wird etwas kräftiger, wenn du wirklich fest dagegenhältst. Klimmzüge im Untergriff bringen mehr.',
    handzug_iso: 'Du hältst die Spannung länger und spürst den Bizeps besser. Sichtbarer Aufbau ist damit allein kaum zu erwarten.',
    bizeps_liegestuetze: 'Vordere Schulter und Arme werden kräftiger. Die Handgelenke brauchen Zeit, steigere dich langsam.',
    diamant: 'Der Trizeps wird deutlich gefordert, normale Liegestütze fühlen sich danach leichter an.',
    boden_dips: 'Der Trizeps wird kräftiger und du schaffst mehr Wiederholungen. Eine gute Vorstufe zu Dips an der Erhöhung.',
    sphinx: 'Die Streckkraft im Trizeps wächst und der Rumpf bleibt dabei besser gespannt.',
    crunch: 'Die Bauchmuskeln werden ausdauernder und kräftiger. Bauchfett verschwindet dadurch nicht gezielt, dafür zählt vor allem die Ernährung.',
    plank: 'Du hältst den Stütz meist deutlich länger und die Körpermitte wird stabiler, auch für andere Übungen.',
    beinheben_liegend: 'Bauch und Hüftbeuger werden kräftiger, der untere Rücken bleibt leichter am Boden.',
    deadbug: 'Du kontrollierst die Körpermitte besser und hältst den unteren Rücken sicherer am Boden.',
    mountain: 'Die Ausdauer verbessert sich spürbar, du kommst später außer Atem und der Rumpf bleibt ruhiger.',
    kniebeuge_kg: 'Oberschenkel und Gesäß werden ausdauernder, Treppensteigen fällt leichter und du kommst sauberer in die Tiefe.',
    ausfallschritt: 'Die Beine werden kräftiger und du stehst sicherer, Unterschiede zwischen links und rechts können kleiner werden.',
    sprungkniebeuge: 'Du springst kraftvoller ab, landest kontrollierter und verbesserst deine Ausdauer.',
    seitausfall: 'Seitliche Bewegungen werden sicherer, die Innenseiten der Oberschenkel kräftiger und oft beweglicher.',
    bruecke_einbeinig: 'Gesäß und hintere Oberschenkel werden kräftiger, die Hüfte bleibt auf einem Bein stabiler.',
    fersenbruecke: 'Die hinteren Oberschenkel werden kräftiger und verkrampfen bei der Übung meist seltener.',
    goodmorning: 'Du lernst das saubere Vorbeugen aus der Hüfte, das hilft beim Heben im Alltag.',
    kreuzheben_einbein: 'Das Gleichgewicht wird merklich besser, die Rückseite der Beine kräftiger und beweglicher.',
    glutebridge: 'Du spannst das Gesäß gezielter an und wirst dort kräftiger, danach ist die einbeinige Variante dran.',
    donkeykick: 'Du steuerst das Gesäß besser an und hältst den Rumpf ruhiger. Für mehr Aufbau später zu schwereren Übungen wechseln.',
    wadenheben: 'Die Waden halten länger durch und die Sprunggelenke werden stabiler. Sichtbares Wachstum dauert hier besonders lange.',
    wadenheben_einbein: 'Die Waden werden kräftiger und du stehst auf einem Bein deutlich sicherer.',
    wadensprung: 'Die Füße federn besser, du springst leichter und deine Ausdauer steigt. Langsam steigern, die Sehnen brauchen Zeit.',
    klimmzug_hochbett: 'Oft sind ein bis einige Wiederholungen mehr drin, Rücken, Bizeps und Griff werden kräftiger.',
    klimmzug_hochbett_untergriff: 'Bizeps und Rücken werden deutlich gefordert, oft schaffst du einige Wiederholungen mehr.',
    klimmzug_beinhilfe: 'Du brauchst weniger Hilfe von den Beinen und kommst dem ersten freien Klimmzug näher.',
    klimmzug_negativ: 'Du lässt dich langsamer und kontrollierter ab. Das ist einer der besten Wege zum ersten eigenen Klimmzug.',
    klimmzug_halten: 'Du hältst dich länger oben, der oberste Teil des Klimmzugs wird stärker.',
    haengen_hochbett: 'Der Griff hält deutlich länger und du kontrollierst die Schulterblätter besser. Die Basis für Klimmzüge.',
    knieheben_hang: 'Bauch und Griff werden kräftiger, du hebst die Knie höher und schwingst weniger.',
    schraeg_rudern_bett: 'Oberer Rücken und Bizeps werden kräftiger, das hilft bei der Haltung und auf dem Weg zum Klimmzug.',
    dips_erhoeht: 'Der Trizeps wird kräftiger und du schaffst mehr Wiederholungen. Bei Schulterschmerzen nicht so tief gehen.',
    hipthrust_erhoeht: 'Das Gesäß wird spürbar kräftiger, die Hüftstreckung hilft beim Laufen, Springen und Treppensteigen.',
    liegestuetze_erhoeht: 'Brust und Arme werden kräftiger, bald reicht eine niedrigere Erhöhung oder schon der Boden.',
    liegestuetze_fuesse_hoch: 'Obere Brust und Schultern werden kräftiger, normale Liegestütze fühlen sich leichter an.',
    stepups: 'Treppen und Anstiege fallen leichter, jedes Bein wird einzeln kräftiger und stabiler.',
    bulgarisch: 'Oberschenkel und Gesäß werden deutlich kräftiger und das Gleichgewicht besser. Am Anfang ist Muskelkater normal.',
    waden_erhoeht: 'Die Waden werden kräftiger und die Sprunggelenke beweglicher, weil du über den vollen Weg arbeitest.'
  };
  X.forEach(function (e) { e.month = MONAT[e.id] || ''; });

  window.EXERCISES = X;
})();
