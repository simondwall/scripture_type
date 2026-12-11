# ScriptureType

Ein ruhiger Tipptrainer mit Bibelversen aus der **Schlachter-Bibel 1951**
(CC BY 4.0), inspiriert von klassischen Tipptrainern. Gebaut mit Svelte 5, Vite,
Tailwind CSS und shadcn-svelte. Läuft vollständig statisch auf GitHub Pages.

## Funktionen

- **Zeitmodus** (15/30/60/120 s), **Wörtermodus** (10/25/50/100) und
  **Versmodus**: ein vollständiger, gefilterter Vers ohne Zeit- oder Wörterlimit
- **Story-Modus**: die Bibel Buch für Buch, Vers für Vers durchtippen, mit
  Fortschritt pro Buch und für die ganze Bibel; freies Tippen bleibt daneben
  vollständig erhalten
- **Statistik**: Fehlerquote und Anschlagzeit pro Taste, Buchstabenpaar,
  Umschalt-Kombination und Wort sowie Ø WPM der letzten 10 gewerteten Tests –
  getrennt für freies Tippen und Story
- **Datenhoheit**: Installationshinweise für Home-Bildschirm/Dock, Anzeige des
  Browser-Speicherstatus sowie JSON-Export/Import für alle lokalen Daten
- **Versfilter**: ganze Bibel, Altes/Neues Testament oder ein einzelnes Buch;
  zusätzlich nach Verslänge (kurz 1–17, mittel 18–29, lang 30+ Wörter)
- **Abbruchbedingung**: Test endet automatisch, wenn die Genauigkeit unter
  80/85/90/95 % fällt (geprüft ab 10 Anschlägen); abgebrochene Tests werden
  nicht als Bestleistung gespeichert
- **Textaufbereitung**: Satzzeichen entfernen, konsequente Kleinschreibung und
  Umlaute ausschreiben (ä → ae, ö → oe, ü → ue, ß → ss) – mit Live-Vorschau
- Abschnitte aus fortlaufenden Versen; bei aktivem Filter werden nicht passende
  Verse ausgelassen (die Referenz zeigt weiterhin die Spanne des Abschnitts)
- Live-WPM, Genauigkeit, Countdown, animierter Cursor und Zeilenfokus
- Ergebnisansicht mit WPM, Genauigkeit, Roh-WPM, Konsistenz, Zeichenstatistik
  und einem selbst gezeichneten Verlaufsdiagramm
- Bestleistungen pro Modus und Testlänge, gespeichert im Browser (die
  Versfilter verändern den Schwierigkeitsgrad der Bestleistung nicht)
- 12 eigenständige Farbschemata (dunkel und hell), inkl. Scriptorium und Pergament
- Deutsche Oberfläche, Tastatursteuerung und responsive Darstellung
- Kein Backend, kein Konto, keine Analyse: Einstellungen und Bestleistungen
  liegen ausschließlich im `localStorage`

## Tastenkürzel

| Taste | Funktion |
| --- | --- |
| `Tab` | neuer Abschnitt (startet einen neuen Test) |
| `Strg`/`⌘` + `Enter` | aktuellen Test wiederholen |
| `Esc` | Dialog schließen |
| `Backspace` | Zeichen löschen |
| `Opt`/`Strg` + `Backspace` | ganzes Wort löschen |

## Entwicklung

Voraussetzungen: Node.js 24+ und pnpm.

```bash
pnpm install
pnpm dev
```

Weitere Befehle:

```bash
pnpm check       # Svelte/TypeScript-Prüfung
pnpm test        # Unit-Tests (Vitest)
pnpm build       # Produktionsbuild nach dist/
pnpm preview     # Build lokal ansehen
pnpm build:bible # Bibeldaten neu erzeugen (lädt die Quelle herunter)
```

## Bibeltext und Lizenz

Der Text ist die **Schlachter-Bibel 1951**. Quelle ist die Edition `deu1951`
von [eBible.org](https://ebible.org/deu1951/), © 1951 Genfer Bibelgesellschaft.
Der Text steht unter der
[Creative Commons Attribution 4.0-Lizenz (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).

Für ScriptureType wurde ausschließlich die Rechtschreibung behutsam an die
heutige deutsche Orthographie angepasst (vor allem ß → ss nach kurzem Vokal,
z. B. `daß` → `dass`). Wortlaut, Grammatik, Eigennamen und theologische
Schreibweisen bleiben unverändert. Typografische Anführungszeichen,
Gedankenstriche und redaktionelle Klammern wurden für die Tastatureingabe
vereinfacht. Der ursprüngliche Lizenzgeber unterstützt diese Änderungen nicht.

Die Daten werden beim Build aus `public/bible/sch1951/` geladen. Die
vollständigen Lizenz- und Quellenhinweise stehen in
`public/bible/sch1951/LICENSE.txt`, die Änderungsliste in
`public/bible/sch1951/MODIFICATIONS.md`.

Der Quellcode steht unter der MIT-Lizenz (siehe `LICENSE`). Der Bibeltext
unterliegt CC BY 4.0 und bleibt davon getrennt. Bereits gespeicherte
Bestleistungen bleiben erhalten; sie beziehen sich nun auf die
Schlachter-Bibel 1951.

Die verwendeten Schriften (Source Sans 3, Source Serif 4, IBM Plex Mono) stehen
unter der SIL Open Font License 1.1, die Icons unter der ISC-Lizenz und die
eingesetzten Bibliotheken unter MIT. Die vollständigen Hinweise stehen in
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) und auf der ausgelieferten
Seite `/licenses`. Die Farbschemata sind eigenständige Paletten; ScriptureType
ist ein unabhängiges Projekt ohne Verbindung zu Monkeytype.

## Datenspeicherung und Safari

Alle Fortschritte, Bestleistungen, Statistiken und Einstellungen liegen im
`localStorage` des Browsers. In Safari können script-writable Website-Daten nach
sieben Tagen Safari-Nutzung ohne Interaktion gelöscht werden. Die Installation
als Web-App (Home-Bildschirm bzw. Dock) ist von dieser Löschung ausgenommen.

Unter **Über die App → Deine Daten** gibt es deshalb:

- eine Anzeige des Browser-Speicherstatus und, wo unterstützt, die Aktion
  **Dauerhaft speichern** (`navigator.storage.persist()`),
- Hinweise zur Installation als Web-App,
- **Daten exportieren** und **Daten importieren** als versioniertes
  JSON-Backup für Einstellungen, Bestleistungen, Story-Fortschritt und Statistik.

`persist()` hilft gegen Speicherdruck, ist in Safari aber keine Garantie gegen
die 7-Tage-Löschung. Für die Übertragung in die installierte Web-App sollten die
Daten vorher exportiert und dort wieder importiert werden, da Safari den
App-Speicher getrennt hält.

## GitHub Pages

1. Repository auf GitHub anlegen und den Code pushen (Branch `main`).
2. Unter **Settings → Pages → Build and deployment** die Quelle
   **GitHub Actions** auswählen.
3. Der Workflow `.github/workflows/deploy.yml` baut und veröffentlicht die Seite
   automatisch.

Der Workflow setzt `BASE_PATH` automatisch:

- Projektseite `https://user.github.io/repo/` → `/repo/`
- Benutzerseite `https://user.github.io/` → `/`

Bei einer eigenen Domain kann `BASE_PATH=/` beim Build gesetzt werden.

## Projektstruktur

```
scripts/build-bible.mjs      Bibeldaten erzeugen (einmalig / bei Updates)
public/bible/sch1951/        gebündelte Schlachter-1951-Daten
public/licenses/             Lizenzen und Danksagungen für die ausgelieferte Seite
src/lib/bible/               Ladevorgang, Referenzen, Abschnittsauswahl
src/lib/engine/              Tipplogik, Metriken, Session-Store
src/lib/components/          Testoberfläche, Ergebnisse, Dialoge
src/lib/components/ui/       shadcn-svelte-Komponenten
src/lib/stores/              Einstellungen, Bestleistungen, Story und Statistik (localStorage)
src/lib/themes/              Farbschemata
```
