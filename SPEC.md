# Schach-App – Spezifikation

## 1. Ziel

Eine Angular-Frontend-App in TypeScript, in der eine Person lokal Schach spielen kann. Die App verwendet Stockfish als WebAssembly-Engine für Analyse und Zugbewertung. Die Entwicklung erfolgt test-first auf UI-Ebene: Für jede sichtbare Frontend-Änderung wird zuerst mindestens ein passender Playwright-Test ergänzt oder angepasst und erst danach die Implementierung geändert.

Der erste Meilenstein ist ein funktionierendes, bewusst kleines Setup:

- Angular-Anwendung mit Standalone APIs
- zentriertes responsives Schachbrett
- vollständige Ausgangsstellung mit erkennbaren Figuren
- lokales Spiel Mensch gegen Stockfish
- legale Züge inklusive Schach, Matt, Patt, Rochade, En passant und Umwandlung
- Stockfish WASM in einem Web Worker angebunden
- Playwright-End-to-End-Tests für die sichtbaren Kernabläufe

## 2. Nicht-Ziele des ersten Meilensteins

- Benutzerkonten, Multiplayer, Server und Persistenz
- Eröffnungsdatenbank oder Online-Spiel
- vollständige Analyseoberfläche mit Variantenbaum
- mobile native App
- pixelgenaue Kopie einer bestehenden Stockfish-Oberfläche
- umfangreiche Analyseansicht mit Bewertung und Varianten

Der erste spielbare Modus ist Mensch gegen Stockfish. Die Engine-Anzeige bleibt im MVP zunächst auf Lade-, Bereit- und Fehlerstatus begrenzt; eine detaillierte Bewertungs- und Variantenansicht folgt später.

## 3. Nutzererlebnis

### 3.1 Hauptansicht

- Das Brett steht auf Desktop-Ansichten horizontal und vertikal im verfügbaren Inhaltsbereich zentriert.
- Auf kleinen Viewports passt sich das Brett an die verfügbare Breite an, ohne horizontal zu scrollen.
- Helle und dunkle Felder sind eindeutig unterscheidbar; der Kontrast bleibt für Tastaturfokus und farbfehlsichtige Nutzer ausreichend.
- Die Orientierung ist standardmäßig Weiß unten: `a1` liegt unten links aus Sicht von Weiß.
- Koordinaten werden sichtbar oder über zugängliche Beschriftungen eindeutig vermittelt.
- Die Spielstärke von Stockfish kann über eine zugängliche Auswahlbox in 100er-Schritten von 1000 bis 2000 eingestellt werden.
- Die Auswahlbox startet mit ELO 1400 und zeigt den aktuell gewählten Wert sichtbar an.

### 3.2 Spielablauf

1. Die App zeigt die Startstellung und markiert die aktive Seite.
2. Ein Zug wird durch Auswahl eines eigenen Steins und anschließend eines Zielfelds ausgeführt.
3. Nicht erlaubte Züge werden nicht ausgeführt und erzeugen eine verständliche Rückmeldung.
4. Nach einem gültigen Zug wechseln Stellung, Zugseite und Zugliste konsistent.
5. Geschlagene Figuren verschwinden; das Zielfeld enthält danach den ziehenden Stein.
6. Spielende durch Matt oder Patt wird sichtbar angezeigt und verhindert weitere Züge.

### 3.3 Engine

- Stockfish läuft in einem Web Worker, damit die UI während der Analyse reaktionsfähig bleibt.
- Die Engine erhält die aktuelle Stellung in einer standardisierten Notation (FEN/Position-Command).
- Die Engine erhält die konfigurierte Spielstärke über `UCI_LimitStrength` und `UCI_Elo`.
- Eine Änderung der ELO wird direkt übernommen und gilt ab dem nächsten Engine-Zug; die laufende Partie wird nicht zurückgesetzt.
- Analyseergebnisse werden dem UI als klar typisierte Nachrichten geliefert.
- Engine-Fehler, Ladefehler und Abbruch werden als eigener Zustand dargestellt; sie dürfen nicht still verschluckt werden.
- Die Engine ist kein Bestandteil der Regelvalidierung. Legale Züge werden durch ein deterministisches Schach-Regelmodell entschieden.

## 4. Architektur

### 4.1 Schichten

**UI-Schicht**

- Standalone Angular-Komponenten für Spielansicht, Brett, Feld, Zugliste und Status-/Engine-Anzeige.
- Angular Signals für lokale reaktive UI-Zustände wie Stellung, Auswahl, aktive Seite, Spielstatus und Engine-Zustand.
- UI-Komponenten kennen keine Worker-Protokolldetails und enthalten keine vollständige Schachregellogik.

**Domänenschicht**

- Reine TypeScript-Modelle für Brett, Figuren, Züge, Stellung und Spielstatus.
- Reine Funktionen/Services für Zugvalidierung, Zugausführung, Schach-/Matt-/Patt-Erkennung, FEN und PGN-nahe Zugdarstellung.
- Diese Schicht bleibt browser- und Angular-unabhängig und ist deterministisch testbar.

**Engine-Schicht**

- Ein `StockfishWorkerClient` kapselt Worker-Lifecycle, Nachrichtenprotokoll, Ladezustand, Analyse und Fehler.
- Der Worker-Adapter übersetzt Engine-Nachrichten in typisierte Domänenereignisse.
- Die Engine darf keine direkten UI- oder Angular-Imports benötigen.

### 4.2 Zustandsfluss

`Benutzeraktion → Spielzustand/Regelmodell → neue Stellung → UI-Signal-Update → Engine-Konfiguration/Analyse`

Die aktuelle Stellung ist die Quelle der Wahrheit. Brettdarstellung, Zugliste, aktive Seite und Engine-Anfrage werden daraus abgeleitet; sie werden nicht unabhängig nebeneinander mutiert.

### 4.3 Testgrenzen

- Playwright prüft sichtbares Verhalten und Nutzerabläufe im Browser.
- Regel- und Parserlogik wird zusätzlich mit schnellen TypeScript-Unit-Tests abgesichert.
- Engine-Worker-Tests verwenden für deterministische Tests einen Adapter/Fake; echte Browser-Smoke-Tests prüfen nur Laden, Kommunikation und sichtbaren Analysezustand.

## 5. Playwright-Konventionen

- Tests liegen unter `tests/` und verwenden `@playwright/test`.
- Tests nutzen web-first Assertions und warten nicht mit festen Timeouts.
- Locator-Priorität: zugängliche Rollen/Namen, dann stabile `data-testid`-Attribute; CSS-Klassen und DOM-Strukturen sind keine Testverträge.
- Für dynamische Brettfelder werden stabile semantische IDs verwendet:
  - `board`
  - `square-a1` bis `square-h8`
  - `piece-white-king`, `piece-black-pawn` und entsprechende Figurenmerkmale als semantische Test-Locators; Feld-IDs bleiben eindeutig
  - `move-list`, `game-status`, `engine-status`, `restart-button`, `restart-confirm`, `restart-cancel`
  - `engine-elo`, `engine-elo-value`
- Ein Feld ist als interaktives Element mit zugänglichem Namen wie `a1, weißes Feld` oder `e4, schwarzes Feld` bedienbar.
- Tests beschreiben Nutzerverhalten, zum Beispiel „Weiß zieht den Bauern von e2 nach e4“, nicht interne Methodenaufrufe.
- Page Objects/Fixtures werden nur für wiederverwendbare Abläufe verwendet; fachliche Assertions bleiben im Test.
- Jeder neue UI-Zustand erhält zuerst einen fokussierten Playwright-Test, der im fehlschlagenden Zustand ausgeführt wird.

## 6. Visuelle und responsive Anforderungen

- Keine positionsabhängigen Pixel-Selektoren als Test- oder Implementierungsvertrag.
- Brettgröße wird über CSS-Layout gesteuert und darf die Viewport-Breite/-Höhe nicht überlaufen.
- Figuren werden als zugängliche, skalierbare SVG-Darstellung eingebunden.
- Fokus, Hover, Auswahl und zuletzt ausgeführter Zug müssen visuell unterscheidbar sein.
- Bewegungs- und Engine-Anzeige darf die Bedienung des Bretts nicht blockieren, außer während eines expliziten Engine-Zugs.

## 7. Akzeptanzkriterien für den MVP

- `npm start` startet die Anwendung lokal.
- Der initiale Browser-Test findet ein zentriertes Brett mit 64 eindeutig adressierbaren Feldern und der vollständigen Startstellung.
- Ein Playwright-Test führt `e2-e4` über die Benutzeroberfläche aus und verifiziert Brett, aktive Seite und Zugliste.
- Ein ungültiger Zug verändert die Stellung nicht und zeigt einen verständlichen Status.
- Ein Browser-Smoke-Test verifiziert, dass Stockfish geladen wird und mindestens einen Engine-Status ohne UI-Blockierung liefert.
- Ein Playwright-Test verifiziert die ELO-Auswahl mit den Werten 1000 bis 2000, dem Startwert 1400 und der direkten sichtbaren Aktualisierung.
- Die gezielten Playwright-Tests und die vorhandenen Unit-/Lint-/Build-Prüfungen laufen erfolgreich.

## 8. Offene Produktentscheidungen

Die folgenden Punkte werden vor der Implementierung des jeweiligen Bereichs entschieden:

- Die erste Implementierungsphase verwendet Mensch gegen Stockfish.
- Figuren werden als SVG dargestellt.
- Die Engine-Anzeige zeigt zunächst nur Statuszustände.
- Die ELO-Auswahl verwendet 1400 als Startwert und 1000 bis 2000 in 100er-Schritten.
- ELO-Änderungen gelten ab dem nächsten Engine-Zug und setzen die Partie nicht zurück.
- Playwright läuft im MVP gegen Chromium.

