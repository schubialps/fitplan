/* Übungsdaten (alle Übungen ohne Geräte und ohne Hilfsmittel: nur Körper und Boden).
   Die Bilder werden aus den Posen (Strichmännchen) in app.js als SVG erzeugt.
   Pose: h=Hüfte [x,y], t=Rumpfwinkel (0=unten, 90=rechts, 180=oben, 270=links),
   hd=Hand-Ziel, ft=Fuß-Ziel, ft2=zweites Bein, eb/kb=Beugerichtung Ellbogen/Knie,
   toe=Zehenposition. Arbeitsfläche je Pose: 100 x 62 (Boden bei y=62). */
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
    P({ h: [50, 32], t: 180, hd: [58, 16], ft: [51, 62], eb: 1 }), null, { timed: true }));

  /* ---------- RÜCKEN ---------- */
  X.push(E('superman', 'Superman (Rückenstrecker)', ['ruecken'], ['gesaess', 'beinbizeps'], KG, N, [
    'Lege dich auf den Bauch, Arme nach vorn gestreckt, Beine gestreckt.',
    'Spanne Gesäß und unteren Rücken an.',
    'Hebe Arme, Brust und Beine gleichzeitig ein Stück vom Boden ab und halte kurz.',
    'Senke alles kontrolliert wieder ab.'],
    P({ h: [40, 57], t: 90, hd: [80, 58], ft: [12, 58], kb: 1, eb: 1 }),
    P({ h: [40, 52], t: 78, hd: [80, 42], ft: [12, 44], kb: 1, eb: 1 })));

  X.push(E('snowangel', 'Reverse Snow Angels', ['ruecken'], ['schultern', 'gesaess'], KG, N, [
    'Lege dich auf den Bauch, die Arme liegen seitlich neben dem Körper, die Handflächen zeigen nach unten.',
    'Hebe Brust und Arme leicht vom Boden ab, der Blick geht zum Boden.',
    'Führe die gestreckten Arme in einem großen Bogen über die Seite nach vorn über den Kopf, wie ein Schneeengel.',
    'Führe die Arme im gleichen Bogen zurück. Die Arme berühren den Boden nicht.'],
    P({ h: [40, 57], t: 82, hd: [42, 57], ft: [12, 58], kb: 1, eb: 1 }),
    P({ h: [40, 57], t: 82, hd: [78, 50], ft: [12, 58], kb: 1, eb: 1 })));

  X.push(E('birddog', 'Vierfüßler-Diagonalheben (Bird Dog)', ['ruecken'], ['bauch', 'gesaess'], KG, N, [
    'Gehe in den Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.',
    'Spanne den Bauch an, der Rücken bleibt gerade wie ein Tisch.',
    'Strecke gleichzeitig den rechten Arm nach vorn und das linke Bein nach hinten, bis beide waagerecht sind.',
    'Halte kurz, führe Arm und Bein zurück und wechsle die Seite.'],
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [24, 58], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 }),
    P({ h: [40, 42], t: 90, hd: [80, 42], ft: [11, 42], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 })));

  X.push(E('swimmer', 'Schwimmer (Bauchlage)', ['ruecken'], ['gesaess', 'schultern'], KG, N, [
    'Lege dich auf den Bauch, Arme nach vorn gestreckt, Beine gestreckt, der Blick geht zum Boden.',
    'Hebe Arme und Beine leicht vom Boden ab.',
    'Hebe abwechselnd den rechten Arm mit dem linken Bein und dann den linken Arm mit dem rechten Bein, wie beim Schwimmen.',
    'Halte den Nacken lang, die Bewegung bleibt ruhig und kontrolliert.'],
    P({ h: [40, 55], t: 85, hd: [80, 44], ft: [12, 58], kb: 1, eb: 1 }),
    P({ h: [40, 55], t: 85, hd: [80, 58], ft: [12, 44], kb: 1, eb: 1 }), { timed: true }));

  /* ---------- SCHULTERN ---------- */
  X.push(E('pike', 'Pike-Liegestütze', ['schultern'], ['trizeps', 'brust'], KG, F, [
    'Gehe in die Liegestützposition, gehe dann mit den Füßen zu den Händen, bis der Körper ein umgekehrtes V bildet.',
    'Die Hüfte ist der höchste Punkt, Arme und Beine sind fast gestreckt.',
    'Beuge die Ellbogen und senke den Kopf kontrolliert zwischen die Hände Richtung Boden.',
    'Drücke dich wieder hoch, bis die Arme gestreckt sind.'],
    P({ h: [34, 32], t: 53, hd: [60, 62], ft: [30, 61], eb: 1 }),
    P({ h: [36, 34], t: 40, hd: [60, 62], ft: [31, 61], eb: 1 })));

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
    P({ h: [50, 32], t: 180, hd: [58, 26], ft: [51, 62], eb: 1 }), null, { timed: true }));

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
    P({ h: [48, 49], t: 258, hd: [28, 62], ft: [72, 62], kb: -1, eb: -1 }),
    P({ h: [46, 58], t: 250, hd: [28, 62], ft: [70, 62], kb: -1, eb: -1 })));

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
    P({ h: [58, 57], t: 270, hd: [36, 58], ft: [88, 59], eb: 1 }),
    P({ h: [58, 57], t: 270, hd: [36, 58], ft: [60, 28], eb: 1 })));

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
    P({ h: [50, 32], t: 180, hd: [64, 14], ft: [51, 62], eb: 1 }),
    P({ h: [40, 45], t: 140, hd: [66, 28], ft: [49, 62], eb: 1 })));

  X.push(E('ausfallschritt', 'Ausfallschritte', ['quadrizeps', 'gesaess'], ['beinbizeps'], KG, N, [
    'Stehe aufrecht, die Hände an der Hüfte oder vor der Brust.',
    'Mache einen großen Schritt nach vorn und beuge beide Knie.',
    'Das hintere Knie geht Richtung Boden, das vordere Knie bleibt über dem Fuß.',
    'Drücke dich kraftvoll zurück in den Stand und wechsle das Bein.'],
    P({ h: [50, 31], t: 180, hd: [52, 31], ft: [52, 62], ft2: [48, 62], eb: 1 }),
    P({ h: [50, 44], t: 180, hd: [52, 44], ft: [68, 62], ft2: [30, 60], kb: -1, kb2: 1, eb: 1 })));

  X.push(E('sprungkniebeuge', 'Sprung-Kniebeugen', ['quadrizeps', 'gesaess'], ['waden'], KG, F, [
    'Stehe schulterbreit und gehe in eine tiefe Kniebeuge, die Arme sind nach hinten geschwungen.',
    'Springe explosiv nach oben und schwinge die Arme nach vorn oben.',
    'Lande weich auf den Fußballen und gehe sofort wieder in die Kniebeuge.',
    'Mache 8 bis 12 Sprünge, bei Knieproblemen lieber normale Kniebeugen.'],
    P({ h: [40, 45], t: 140, hd: [66, 28], ft: [49, 62], eb: 1 }),
    P({ h: [50, 18], t: 180, hd: [56, 4], ft: [50, 44], toe: [56, 48], eb: 1 })));

  X.push(E('seitausfall', 'Seitliche Ausfallschritte', ['quadrizeps', 'gesaess'], ['beinbizeps'], KG, N, [
    'Stehe aufrecht, Füße hüftbreit, die Hände vor der Brust.',
    'Mache einen großen Schritt zur Seite und beuge dabei das Knie dieses Beins, das andere Bein bleibt gestreckt.',
    'Schiebe die Hüfte nach hinten, der Oberkörper bleibt aufrecht, beide Füße zeigen nach vorn.',
    'Drücke dich kraftvoll zurück in den Stand, dann zur anderen Seite.'],
    P({ h: [50, 32], t: 180, hd: [52, 22], ft: [47, 62], ft2: [53, 62], eb: 1 }),
    P({ h: [56, 42], t: 180, hd: [58, 32], ft: [68, 62], ft2: [30, 62], kb: -1, eb: 1 })));

  /* ---------- BEINBIZEPS ---------- */
  X.push(E('bruecke_einbeinig', 'Einbeinige Hüftbrücke', ['beinbizeps', 'gesaess'], ['bauch'], KG, F, [
    'Lege dich auf den Rücken, ein Fuß steht aufgestellt, das andere Bein ist gestreckt in der Luft.',
    'Drücke die Ferse des Standbeins in den Boden und hebe die Hüfte an.',
    'Oben bilden Schultern, Hüfte und das gestreckte Bein eine Linie; Gesäß fest anspannen, die Hüfte bleibt gerade.',
    'Senke die Hüfte kontrolliert ab, nach allen Wiederholungen Seitenwechsel.'],
    P({ h: [56, 58], t: 270, hd: [48, 60], ft: [70, 61], ft2: [80, 38], kb: -1, eb: 1 }),
    P({ h: [53, 48], t: 300, hd: [46, 60], ft: [70, 61], ft2: [79, 33], kb: -1, eb: 1 })));

  X.push(E('fersenbruecke', 'Fersen-Hüftbrücke (Zehen angezogen)', ['beinbizeps', 'gesaess'], ['ruecken'], KG, N, [
    'Lege dich auf den Rücken, die Beine sind aufgestellt, die Füße etwas weiter von der Hüfte entfernt als bei der normalen Brücke.',
    'Ziehe die Zehen nach oben, nur die Fersen berühren den Boden.',
    'Drücke über die Fersen die Hüfte nach oben und spanne Beinrückseite und Gesäß fest an.',
    'Senke die Hüfte kontrolliert ab, ohne ganz abzulegen.'],
    P({ h: [56, 58], t: 270, hd: [48, 60], ft: [74, 61], toe: [79, 56], kb: -1, eb: 1 }),
    P({ h: [52, 47], t: 300, hd: [45, 60], ft: [74, 61], toe: [79, 56], kb: -1, eb: 1 })));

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
    P({ h: [56, 58], t: 270, hd: [48, 60], ft: [70, 61], kb: -1, eb: 1 }),
    P({ h: [53, 48], t: 300, hd: [46, 60], ft: [70, 61], kb: -1, eb: 1 })));

  X.push(E('donkeykick', 'Donkey Kicks (Vierfüßlerstand)', ['gesaess'], ['beinbizeps'], KG, N, [
    'Gehe in den Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.',
    'Spanne den Bauch an, der Rücken bleibt gerade.',
    'Drücke ein Bein gebeugt oder gestreckt nach hinten oben, bis die Hüfte gestreckt ist.',
    'Senke das Bein kontrolliert und mache alle Wiederholungen, dann Seitenwechsel.'],
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [24, 58], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 }),
    P({ h: [40, 42], t: 90, hd: [62, 60], ft: [14, 38], ft2: [26, 60], kb: 1, kb2: 1, eb: 1 })));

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
    P({ h: [50, 17], t: 180, hd: [54, 10], ft: [50, 46], toe: [56, 52], eb: 1 })));

  window.EXERCISES = X;
})();
