# Chess App

Eine Angular-Frontend-App für eine lokale Schachpartie gegen Stockfish. Die Oberfläche wird test-first mit Playwright entwickelt. Der aktuelle Stand enthält ein zentriertes Schachbrett mit Ausgangsstellung, lokale Zugausführung inklusive Zugliste und Spielende sowie die feste Zuordnung Mensch = Weiß und Stockfish = Schwarz.

## Voraussetzungen

- Node.js und npm
- Chromium für Playwright

## Installation

```bash
npm install
npx playwright install chromium
```

## Entwicklung

```bash
npm start
```

Die App ist anschließend unter [http://localhost:4200](http://localhost:4200) erreichbar.

## Tests und Build

```bash
# Angular Unit-Tests
npm test -- --watch=false

# Alle Playwright-End-to-End-Tests
npm run e2e

# Einzelne Testdatei oder einzelnen Test ausführen
npm run e2e:single -- tests/board.spec.ts
npm run e2e:single -- tests/board.spec.ts -g "initial board"

# Interaktive Playwright-Oberfläche
npm run e2e:ui

# Produktions-Build
npm run build
```

Frontend-Änderungen werden zuerst durch einen passenden Playwright-Test beschrieben und erst danach implementiert. Die Test-Locator-Konventionen und Architekturregeln stehen in `SPEC.md` und `PLAN.md`.

Die Produktions-App verwendet den Stockfish-WebWorker für Engine-Analysen; Unit-Tests verwenden dafür einen deterministischen Fake-Adapter. Die Benutzerseite ist fest auf Weiß eingestellt, Stockfish spielt Schwarz. Die Figuren stammen aus dem klassischen Cburnett-SVG-Satz.

## Automatischer Playwright-Test-first-Ablauf

Die verbindliche Regel steht in `.github/copilot-instructions.md`. Sie wird von Copilot-Sessions automatisch als Repository-Anweisung geladen. Bei jeder Frontend-, Layout-, Styling-, Interaktions- oder Accessibility-Anforderung gilt:

1. Bestehende UI und Tests prüfen.
2. Einen fokussierten Playwright-Test für das gewünschte sichtbare Verhalten schreiben.
3. Den Test ausführen und den erwarteten Fehlschlag prüfen.
4. Die Implementierung ergänzen.
5. Den fokussierten Test, die Unit-Tests und den Build ausführen.

Dadurch reicht künftig eine Anforderung wie „Alle Felder quadratisch machen und die Figurengröße anpassen“ aus. Copilot soll zuerst einen messbaren Browser-Test ergänzen, zum Beispiel über `boundingBox()` für Feldbreite/-höhe, und erst danach SCSS oder Angular-Code ändern.

### Zuständige Dateien

- `.github/copilot-instructions.md`: verbindlicher Arbeitsablauf und Locator-Regeln für Copilot.
- `tests/`: Playwright-End-to-End-Tests für sichtbare Nutzerabläufe.
- `playwright.config.ts`: Chromium-Projekt, Base-URL, Angular-Devserver, Traces und Test-Timeouts.
- `package.json`: lokale Playwright-Befehle.
- `.github/workflows/ci-cd.yml`: führt Unit-Tests, Playwright und Build aus; nur ein erfolgreicher `main`-Build wird deployed.

### Playwright-Befehle

```bash
# Alle Chromium-E2E-Tests
npm run e2e -- --project=chromium

# Eine Testdatei oder einen einzelnen Test
npm run e2e:single -- tests/board.spec.ts
npm run e2e:single -- tests/board.spec.ts -g "keeps every square"

# Interaktive Fehlersuche
npm run e2e:ui
npm run e2e:debug
```

Tests verwenden bevorzugt Rollen, zugängliche Namen und stabile `data-testid`-Werte. Feste Sleeps sowie fragile CSS- oder DOM-Struktur-Selektoren werden vermieden.

## CI/CD

GitHub Actions führt bei Pull Requests und Pushes auf `main` den Build, die Angular-Unit-Tests und die Playwright-Tests gegen Chromium aus. Ein erfolgreicher Push auf `main` wird anschließend automatisch nach GitHub Pages deployt.

Für das Repository muss unter **Settings → Pages** als Veröffentlichungsquelle **GitHub Actions** ausgewählt sein. Die veröffentlichte URL entspricht danach dem Repository-Pfad:

```text
https://<organisation-oder-benutzer>.github.io/<repository>/
```
