# ScriptureType

Ein ruhiger Tipptrainer mit Bibelversen aus der **gemeinfreien Elberfelder Bibel
1905**, inspiriert von klassischen Tipptrainern. Gebaut mit Svelte 5, Vite,
Tailwind CSS und shadcn-svelte. Läuft vollständig statisch auf GitHub Pages.

## Funktionen

- **Zeitmodus** (15/30/60/120 s), **Wörtermodus** (10/25/50/100) und
  **Versmodus**: ein vollständiger, gefilterter Vers ohne Zeit- oder Wörterlimit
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

Der Text ist die **unrevidierte Elberfelder Übersetzung von 1905** und damit
**gemeinfrei**. Quelle ist die Edition `deuelo` von
[eBible.org](https://ebible.org/find/details.php?id=deuelo), bezogen über das
[bible-data](https://github.com/midvash/bible-data)-Projekt (Commit
`9586bd8`). Die Daten werden beim Build aus `public/bible/elb1905/` geladen.

Die ELB-BK von bibelkommentare.de ist urheberrechtlich geschützt
(© Verbreitung des christlichen Glaubens e.V.) und wird bewusst **nicht**
verwendet.

Für die Tastatureingabe wurden typografische Anführungszeichen und
Gedankenstriche auf ASCII-Zeichen normalisiert. Umlaute und ß bleiben erhalten.
Details stehen in `public/bible/elb1905/LICENSE.txt`.

Der Quellcode steht unter der MIT-Lizenz (siehe `LICENSE`). Die Bibeldaten
unterliegen der oben genannten Gemeinfreiheit.

Die verwendeten Schriften (Source Sans 3, Source Serif 4, IBM Plex Mono) stehen
unter der SIL Open Font License 1.1, die Icons unter der ISC-Lizenz und die
eingesetzten Bibliotheken unter MIT. Die vollständigen Hinweise stehen in
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) und auf der ausgelieferten
Seite `/licenses`. Die Farbschemata sind eigenständige Paletten; ScriptureType
ist ein unabhängiges Projekt ohne Verbindung zu Monkeytype.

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
public/bible/elb1905/        gebündelte Elberfelder-1905-Daten
public/licenses/             Lizenzen und Danksagungen für die ausgelieferte Seite
src/lib/bible/               Ladevorgang, Referenzen, Abschnittsauswahl
src/lib/engine/              Tipplogik, Metriken, Session-Store
src/lib/components/          Testoberfläche, Ergebnisse, Dialoge
src/lib/components/ui/       shadcn-svelte-Komponenten
src/lib/stores/              Einstellungen und Bestleistungen (localStorage)
src/lib/themes/              Farbschemata
```
