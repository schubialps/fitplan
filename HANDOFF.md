# Übergabe FitPlan (2026-12-23)

## Ziel
Deutsche Home-Workout-Web-App: Übungen mit Zielmuskeln + Strichmännchen-Bild, Filter, Trainingsplan-Generator, Timer.

## Erledigt
- Plain HTML/CSS/JS, kein Build: index.html, style.css, app.js, timer.js, data/exercises.js
- 49 Übungen: 34 nur Körper + Boden, 8 am Hochbett (equip 'Bettkante'), 7 an der Erhöhung (equip 'Erhöhung')
- Hochbett: Hang nur mit angewinkelten Unterschenkeln möglich, Übungen sind darauf ausgelegt
- Timer-Tab: Stoppuhr mit Runden, Countdown mit Ton; "Zeit stoppen" je Übung, "Start" und "Pause" je Planzeile (lösen sich ab), Leiste unten
- Filter: Suche, Muskel, Niveau, Hilfsmittel; Planer berücksichtigt vorhandene Hilfsmittel
- Strichmännchen-Posen überarbeitet (Kniebeugen, Beinheben, Bauchlage u. a.)
- GitHub: https://github.com/schubialps/fitplan, live: https://schubialps.github.io/fitplan/
- QR-Code: fitplan-qr.png

## Offen
- Am Handy testen: QR-Code, Timer-Ton, Vibration (iOS kann das nicht), Bildschirm-wach
- Noch grobe Posen: pike, brustpresse_iso, handzug_iso, hipthrust_erhoeht (Start), seitausfall
- Tausch-/Hinzufügen-Listen im Plan zeigen auch abgewählte Hilfsmittel
- claude.ai-Artifact ist veraltet: https://claude.ai/artifact/8esuGoDukth3U9uP7TDg1R

## Hinweise
- Kein Node/Python installiert; Tests über Edge headless
- Veröffentlichen: git add/commit/push → Pages aktualisiert automatisch
