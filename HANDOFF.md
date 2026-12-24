# Übergabe FitPlan (2026-12-23)

Ordner: C:\AI Projekte\fitness app

## Ziel
Deutsche Home-Workout-Web-App: Übungen mit Zielmuskeln + Strichmännchen-Bild, Filter, Trainingsplan-Generator, Timer.
Live: https://schubialps.github.io/fitplan/ · Repo: https://github.com/schubialps/fitplan

## Erledigt (alles gepusht und live, Commit 3ac6c77)
- Plain HTML/CSS/JS, kein Build: index.html, style.css, app.js, timer.js, data/exercises.js
- 49 Übungen: 34 nur Körper + Boden, 8 am Hochbett (equip 'Bettkante'), 7 an der Erhöhung (equip 'Erhöhung')
- Timer-Tab: Stoppuhr mit Runden, Countdown mit Ton, Leiste unten
- Übungskarte: "Zeit stoppen". Trainingsplan: "Start" und "Pause" je Übung, lösen sich ab
- Filter nach Hilfsmittel; Planer berücksichtigt Bettkante/Erhöhung
- Viele Strichmännchen-Posen verbessert
- QR-Code fitplan-qr.png: per Decoder geprüft, führt zur Live-Adresse
- Globaler Skill /qr: C:\Users\Leon Schubert\.claude\skills\qr (SKILL.md, qr.ps1, lib)

## Erledigt am 2026-12-24 (gepusht, in Edge headless geprüft)
- Tausch-/Hinzufügen-Listen zeigen nur Übungen mit vorhandenen Hilfsmitteln; bereits gewählte bleiben im Plan
- Posen neu: pike, hipthrust_erhoeht, seitausfall, brustpresse_iso, handzug_iso (neu: Vorderansicht front, Kraftpfeile force, Kopfwinkel nk)
- Jede Übungskarte zeigt "Nach etwa einem Monat" (MONAT in data/exercises.js)
- "Fertig" nach einer Übung startet automatisch die Pause: im Plan die eingestellte Zeit, aus der Bibliothek 60 s (Bauch/Waden 45 s)

## Offen
- Am echten Handy testen: QR-Scan, Countdown-Ton, Bildschirm bleibt an (iPhone: Stummschalter kann Ton unterdrücken, keine Vibration)
- claude.ai-Artifact ist veraltet: https://claude.ai/artifact/8esuGoDukth3U9uP7TDg1R

## Entscheidungen
- Leon hat ein Hochbett: Hang nur mit angewinkelten Unterschenkeln, daher keine liegenden Bettkanten-Übungen
- Im Plan läuft immer nur eine Zeit (Übung oder Pause)

## Hinweise
- Kein Node/Python installiert; Tests über Edge headless, unabhängige Läufe parallel starten
- Testskripte lagen im temporären Scratchpad und können weg sein
- Veröffentlichen: git add/commit/push → Pages aktualisiert automatisch
