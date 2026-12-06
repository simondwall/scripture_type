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
  import { BookOpen, HardDrive, Keyboard } from '@lucide/svelte'

  let { open = $bindable(false) }: { open: boolean } = $props()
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
          Getippt wird die <strong>Elberfelder Bibel 1905</strong> (unrevidierte Fassung).
          Der Text ist gemeinfrei. Quelle: eBible.org (Edition <em>deuelo</em>), aufbereitet
          über das <a href="https://github.com/midvash/bible-data" target="_blank" rel="noreferrer">bible-data</a>-Projekt.
          Für neue Tests lassen sich Bereich und Verslänge filtern. Der Text kann außerdem
          ohne Satzzeichen, in Kleinschreibung oder mit ausgeschriebenen Umlauten getippt werden.
        </p>
        <p class="about-note">
          Die ELB-BK von bibelkommentare.de ist urheberrechtlich geschützt und wird hier
          bewusst nicht verwendet. Deshalb kommt die öffentlich freie Ausgabe von 1905 zum Einsatz.
        </p>
      </section>

      <section>
        <h3><HardDrive size={16} /> Deine Daten</h3>
        <p>
          Farbschema, Testart und Bestleistungen liegen ausschließlich im
          <code>localStorage</code> deines Browsers. Es gibt keine Konten, keine Analyse und
          keine Übertragung an Dritte. Wenn du die Websitedaten löschst, sind auch deine
          Bestleistungen weg.
        </p>
      </section>

      <section>
        <h3><Keyboard size={16} /> Tastenkürzel</h3>
        <div class="shortcut-list">
          <span><kbd>Tab</kbd> neuer Abschnitt</span>
          <span><kbd>Esc</kbd> Dialog schließen</span>
        </div>
      </section>
    </div>

    <DialogFooter>
      <Button variant="outline" onclick={() => (open = false)}>Schließen</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
