<script lang="ts">
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '$lib/components/ui/dialog'
  import { Button } from '$lib/components/ui/button'
  import { BookOpen, FileText, HardDrive, Keyboard } from '@lucide/svelte'

  let { open = $bindable(false) }: { open: boolean } = $props()

  const licensesHref = `${import.meta.env.BASE_URL}licenses/`
</script>

<Dialog bind:open>
  <DialogContent class="sm:max-w-lg">
    <DialogHeader>
      <DialogTitle>Über ScriptureType</DialogTitle>
      <DialogDescription>
        Ein Tipptrainer mit Bibelversen. Kein Konto, kein Server, keine Ablenkung.
      </DialogDescription>
    </DialogHeader>

    <div class="about-sections">
      <section>
        <h3><BookOpen size={16} /> Bibeltext</h3>
        <p>
          Getippt wird die <strong>Schlachter-Bibel 1951</strong> in einer behutsam an
          die heutige Rechtschreibung angepassten Fassung. Wortlaut, Grammatik und
          Eigennamen bleiben unverändert. Quelle: <a
            href="https://ebible.org/deu1951/"
            target="_blank"
            rel="noreferrer">eBible.org</a
          >, © 1951 Genfer Bibelgesellschaft, Lizenz
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"
            >CC BY 4.0</a
          >. Für neue Tests lassen sich Bereich und Verslänge filtern. Der Text kann
          außerdem ohne Satzzeichen, in Kleinschreibung oder mit ausgeschriebenen
          Umlauten getippt werden. Im <strong>Story-Modus</strong> wanderst du Buch für
          Buch durch alle Verse; dein Fortschritt bleibt lokal in diesem Browser
          gespeichert. Freies Tippen bleibt daneben vollständig erhalten.
        </p>
        <p class="about-note">
          Die Rechtschreibung wurde für ScriptureType modernisiert (z. B. daß → dass);
          Anführungszeichen und redaktionelle Klammern wurden für die Tastatureingabe
          vereinfacht. Der ursprüngliche Lizenzgeber unterstützt diese Änderungen nicht.
          Die vollständigen Hinweise stehen auf der Seite
          <a href={licensesHref} target="_blank" rel="noreferrer">Lizenzen</a>.
        </p>
      </section>

      <section>
        <h3><HardDrive size={16} /> Deine Daten</h3>
        <p>
          Farbschema, Testart und Bestleistungen liegen ausschließlich im
          <code>localStorage</code> deines Browsers. Es gibt keine Konten, keine Analyse und
          keine Übertragung an Dritte. Wenn du die Websitedaten löschst, sind auch deine
          Bestleistungen weg. Das gilt ebenfalls für die Tipp-Statistik und den
          Story-Fortschritt.
        </p>
      </section>

      <section>
        <h3><Keyboard size={16} /> Tastenkürzel</h3>
        <div class="shortcut-list">
          <span><kbd>Tab</kbd> neuer Abschnitt</span>
          <span><kbd>Strg/⌘</kbd> + <kbd>Enter</kbd> Test wiederholen</span>
          <span><kbd>Esc</kbd> Dialog schließen</span>
          <span><kbd>Opt/Strg</kbd> + <kbd>⌫</kbd> ganzes Wort löschen</span>
        </div>
      </section>

      <section>
        <h3><FileText size={16} /> Lizenzen</h3>
        <p>
          Schriften, Icons, Bibliotheken und der Bibeltext sind offen lizenziert.
          Die vollständigen Hinweise stehen unter
          <a href={licensesHref} target="_blank" rel="noreferrer">Lizenzen und Danksagungen</a>.
        </p>
        <p class="about-note">
          ScriptureType ist ein unabhängiges Projekt ohne Verbindung zu Monkeytype.
          Die Farbschemata sind eigenständige Paletten; einzelne sind von gängigen
          Community-Themes inspiriert.
        </p>
      </section>
    </div>

    <DialogFooter>
      <Button variant="outline" onclick={() => (open = false)}>Schließen</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
