# Übergabe FitPlan (2026-12-24)

Ordner: C:\AI Projekte\fitness app

## Ziel
Deutsche Home-Workout-Web-App: Übungen mit Zielmuskeln + Strichmännchen-Bild, Filter, Trainingsplan-Generator, Timer.
Live: https://schubialps.github.io/fitplan/ · Repo: https://github.com/schubialps/fitplan

## Erledigt und live (Commit 420bfea)
- "Fertig" nach einer Übung startet automatisch die Pause: im Plan die eingestellte Zeit, aus der Bibliothek 60 s (Bauch/Waden 45 s); "Anhalten" stoppt nur die Zeit
- Jede der 49 Übungskarten zeigt "Nach etwa einem Monat" (Texte: MONAT in data/exercises.js)
- Tausch-/Hinzufügen-Listen im Plan zeigen nur Übungen mit vorhandenen Hilfsmitteln; bereits gewählte bleiben
- Posen neu: pike, hipthrust_erhoeht, seitausfall, brustpresse_iso, handzug_iso (Pose-Felder front, force, nk)

## Erledigt, aber nur lokal (nicht committet, nicht live)
- Monatstext auch unter jeder Übung im Trainingsplan und im Ausdruck (app.js, style.css); in Edge headless bei 1000 und 500 px geprüft
- Diese HANDOFF.md und HANDOFF-2026-12-24.md

## Offen
- Leon wurde gefragt, ob der Monatstext im Plan committet und gepusht werden soll; Antwort steht aus
- Am echten Handy testen: Ton am Pausenende, Bildschirm bleibt an (iPhone: Stummschalter kann Ton unterdrücken, keine Vibration)
- claude.ai-Artifact ist veraltet: https://claude.ai/artifact/8esuGoDukth3U9uP7TDg1R (Vorschlag: so lassen, die Live-Seite zählt)

## Entscheidungen
- Leon hat ein Hochbett: Hang nur mit angewinkelten Unterschenkeln, daher keine liegenden Bettkanten-Übungen
- Im Plan läuft immer nur eine Zeit (Übung oder Pause)
- Monatstexte sind bewusst grobe Richtwerte ohne Versprechen (2–3 Einheiten pro Woche)

## Hinweise
- Kein Build, kein Node/Python; Tests über Edge headless, unabhängige Läufe parallel starten
- Testskripte lagen im temporären Scratchpad und können weg sein
- QR-Code fitplan-qr.png führt zur Live-Adresse und bleibt gültig
- Veröffentlichen: git add/commit/push → Pages aktualisiert automatisch
