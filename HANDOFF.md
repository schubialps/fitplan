# Übergabe FitPlan (2026-12-22)

## Ziel
Deutsche Home-Workout-Web-App: Übungen mit Zielmuskeln + Strichmännchen-Bild, Filter nach Muskel, Trainingsplan-Generator.

## Erledigt
- Plain HTML/CSS/JS, kein Build: index.html, style.css, app.js, data/exercises.js
- 34 Übungen, nur Körper + Boden (keine Geräte, keine Hilfsmittel wie Stuhl/Wand/Handtuch); jede Muskelgruppe ≥3
- Bilder: SVG-Strichmännchen (Start/Ende), in JS aus Posen-Daten erzeugt
- Filter: Suche, Muskel-Chips, Körperkarte; Planer (Muskeln, 1–6 Tage, Niveau), bearbeiten, speichern (localStorage), drucken
- Logo FitPlan: icon.svg, logo.svg, apple-touch-icon.png, manifest.webmanifest
- GitHub: Repo https://github.com/schubialps/fitplan (öffentlich), Pages live: https://schubialps.github.io/fitplan/
- QR-Code: fitplan-qr.png (zeigt auf GitHub-Pages-URL)
- Zusätzlich privates claude.ai-Artifact (veraltet): https://claude.ai/artifact/8esuGoDukth3U9uP7TDg1R

## Offen
- fitplan-qr.png (neue Version) und HANDOFF.md noch nicht committet/gepusht
- QR-Code am Handy nicht getestet
- Einige Posen grob (Beinheben, Kniebeuge-Posen); Plank/Wandsitzen-Größe in Karte ungeprüft; Körperkarte schlicht

## Hinweise
- Kein Node/Python installiert; Tests über Edge headless
- Änderungen veröffentlichen: git add/commit/push → Pages aktualisiert automatisch
