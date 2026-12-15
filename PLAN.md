# Schach-App – Implementierungsplan

## Arbeitsregel

Frontend-Änderungen werden test-first umgesetzt:

1. Einen fokussierten Playwright-Test für das gewünschte sichtbare Verhalten schreiben.
2. Den Test gegen den aktuellen Stand ausführen und den erwarteten Fehlschlag prüfen.
3. Die kleinste Implementierung ergänzen, die den Test erfüllt.
4. Den Test erneut ausführen und anschließend passende Unit-, Build- und Lint-Prüfungen starten.
5. Erst danach das nächste sichtbare Verhalten beginnen.

Playwright-Tests verwenden stabile Rollen, zugängliche Namen und semantische `data-testid`-Werte. Keine festen Wartezeiten und keine tiefen CSS-/DOM-Selektoren.

## Phase 0 – Entscheidungen und Grundgerüst

- [x] Zielversionen für Node.js, Angular CLI und Playwright festlegen.
- [x] Angular-Projekt als standalone TypeScript-App erzeugen.
- [x] Formatierung, Unit-Test-Runner und Playwright-Test-Runner einrichten.
- [ ] Linting einrichten.
- [x] Lokale Befehle in `package.json` definieren: `npm start`, `npm run build`, `npm test`, `npm run e2e` und `npm run e2e:single`.
- [x] Playwright-Konfiguration mit Webserver, stabiler Base-URL, Trace auf Fehlern und Chromium als MVP-Browser anlegen.
- [x] Einen reproduzierbaren Test-Startpunkt und eine README mit Setup ergänzen.

## Phase 1 – App-Shell und Brettdarstellung

**Test zuerst**

- [x] App lädt erfolgreich.
- [ ] Brettcontainer ist explizit als zentriert getestet.
- [x] 64 Felder haben stabile IDs und zugängliche Namen.
- [ ] Startstellung enthält per Browser-Test die erwarteten 32 Figuren.

**Implementierung danach**

- [x] Root-Layout und responsive CSS anlegen.
- [x] Brettkoordinaten als Datenmodell rendern, nicht als 64 manuell duplizierte Templates.
- [x] Figurenmodell und initiale Stellung definieren.
- [x] Auswahlzustände für Felder implementieren; Fokuszustand ist vorhanden.

## Phase 2 – Reines Schach-Domänenmodell

- [x] Typen für Farbe, Figur, Quadrat, Zug und Stellung definieren.
- [ ] Zugausführung und Rücknahme sauber trennen.
- [x] Legale Züge und Angriffsermittlung implementieren.
- [x] Schach, Matt, Patt, Rochade, En passant und Bauernumwandlung abdecken.
- [x] FEN-Ein-/Ausgabe für Engine-Kommunikation implementieren.
- [x] Unit-Tests für Grenzfälle und repräsentative Stellungen ergänzen.

## Phase 3 – Interaktion und lokales Spiel

**Test zuerst**

- [x] Eigenen Stein auswählen und gültig ziehen.
- [x] Ungültigen Zug ablehnen.
- [x] Zugseite wechseln.
- [x] Zugliste sichtbar aktualisieren, einschließlich Schlagzügen.
- [x] Spielende für mindestens Matt/Patt sichtbar anzeigen.

**Implementierung danach**

- [ ] Brett-Controller/Facade zwischen UI und Domänenmodell einführen.
- [ ] Klick- und Tastaturinteraktion auf Feldern anbinden.
- [ ] Status- und Zuglisten-Komponenten ergänzen.
- [ ] Updates aus einem zentralen Signal-basierten Spielzustand ableiten.

## Phase 4 – Stockfish WASM

- [x] Eine konkrete, kompatible Stockfish-WASM-Distribution auswählen und Lizenz-/Asset-Herkunft dokumentieren.
- [x] Worker-Datei und typisiertes Nachrichtenprotokoll anlegen.
- [x] Lade-, Bereitschafts-, Analyse-, Abbruch- und Fehlerzustände modellieren.
- [x] FEN-Positionen an Stockfish senden und `bestmove`/Bewertung auswerten.
- [x] Engine-Berechnung abbrechen oder verwerfen, wenn inzwischen eine neue Stellung gilt.

**Test zuerst**

- [x] Engine-Status wechselt sichtbar von Laden zu Bereit/Fehler.
- [x] Ein Analyseauftrag erzeugt einen sichtbaren Ergebniszustand oder einen expliziten Fehlerzustand.
- [x] UI bleibt während der Analyse bedienbar.
- [x] Veraltete Analyseergebnisse werden bei einer neuen Stellung verworfen.

**Implementierung danach**

- [x] Worker-Client und Adapter integrieren.
- [x] Analyseanzeige und optionalen besten Zug ergänzen.
- [x] Fake-Adapter für deterministische Tests verwenden; echter Worker nur im Smoke-Test.

## Phase 5 – Mensch gegen Stockfish

- [x] Modusauswahl und aktive Seite festlegen.
- [x] Nach einem gültigen menschlichen Zug einen Engine-Zug ausführen.
- [x] Während des Engine-Zugs Eingaben korrekt sperren oder eindeutig als wartend anzeigen.
- [x] Engine-Zug erst nach Legalitätsprüfung in den Spielzustand übernehmen.
- [ ] Abbruch und Spielende gegen Engine testen.
- [x] Neustart-Button mit Bestätigung setzt Partie zurück, verwirft laufende Analyse und behält die ELO.

## Phase 6 – Qualität und Auslieferung

- [x] Playwright gegen Chromium als MVP-Browser ausführen.
- [ ] Accessibility- und Tastaturpfad für das Brett prüfen.
- [ ] Responsive Viewports für Desktop und mobile Breite testen.
- [x] Build ohne Entwicklungsserver ausführen.
- [x] Unit-Tests und E2E-Tests als CI-Schritte konfigurieren.
- [ ] Sobald ein Linter eingerichtet ist, Linting als CI-Schritt ausführen.
- [ ] Bundle-Größe und WASM-Ladeverhalten prüfen.
- [x] Lizenzhinweise für Stockfish und verwendete Figuren-Assets aufnehmen.

## Testfälle für den ersten vertikalen Slice

1. **Startstellung:** [ ] Brett, 64 Felder und alle Figuren sind sichtbar.
2. **Menschlicher Standardzug:** [x] `e2` nach `e4` aktualisiert Stellung, Zugliste und aktive Seite; Engine-Status bleibt offen.
3. **Engine-Zug:** [ ] Nach dem menschlichen Zug wird ein legaler Stockfish-Zug sichtbar ausgeführt.
4. **Ungültiger Zug:** [ ] Ein ungültiger menschlicher Zug verändert keine Stellung und zeigt einen Status.
5. **Engine-Smoke-Test:** [ ] Stockfish erreicht einen definierten Status und die UI bleibt responsiv.

## Nächster Schritt

**Phase 4: Stockfish WASM**

1. [x] FEN-Analyseauftrag und sichtbaren Ergebnis-/Fehlerzustand in die App integrieren.
2. Fake-Adapter für deterministische UI-Tests ergänzen.
3. Analyseanzeige und optionalen besten Zug ergänzen.
4. Unit-Tests, Playwright-Tests und Build ausführen.

## Definition of Done je Frontend-Änderung

- Playwright-Test ist vor der Implementierung vorhanden und zunächst erwartungsgemäß fehlgeschlagen.
- Test nutzt stabile, zugängliche Locators und web-first Assertions.
- Implementierung erfüllt den Test ohne unnötige Test-spezifische Sonderlogik.
- Betroffene Unit-Tests und Build sind erfolgreich; vorhandenes Linting ist ebenfalls erfolgreich.
- Keine festen Sleeps, zufälligen IDs oder DOM-internen Selektoren wurden eingeführt.
- Zustände für Fehler und Abbruch sind sichtbar bzw. diagnostizierbar.
