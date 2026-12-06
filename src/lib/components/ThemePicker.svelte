<script lang="ts">
  import { Check } from '@lucide/svelte'
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
  } from '$lib/components/ui/dialog'
  import { Button } from '$lib/components/ui/button'
  import { settings } from '$lib/stores/settings.svelte'
  import { themes } from '$lib/themes/themes'

  let { open = $bindable(false) }: { open: boolean } = $props()

  function choose(id: string) {
    settings.setTheme(id)
  }
</script>

<Dialog bind:open>
  <DialogContent class="sm:max-w-2xl">
    <DialogHeader>
      <DialogTitle>Farbschema</DialogTitle>
      <DialogDescription>
        Wähle eine Palette für den Tippbereich. Die Auswahl bleibt lokal gespeichert.
      </DialogDescription>
    </DialogHeader>

    <div class="theme-grid">
      {#each themes as theme (theme.id)}
        <button
          type="button"
          class="theme-card"
          class:selected={settings.value.theme === theme.id}
          style:background={theme.colors.bg}
          style:color={theme.colors.text}
          style:border-color={settings.value.theme === theme.id
            ? theme.colors.main
            : theme.colors.subAlt}
          onclick={() => choose(theme.id)}
          aria-pressed={settings.value.theme === theme.id}
        >
          <span class="theme-card-head">
            <span class="theme-name">{theme.name}</span>
            {#if settings.value.theme === theme.id}
              <span
                class="theme-check"
                style:background={theme.colors.main}
                style:color={theme.colors.bg}
              >
                <Check size={11} strokeWidth={3} />
              </span>
            {/if}
          </span>
          <span class="theme-preview" style:color={theme.colors.main}>Aa</span>
          <span class="theme-swatches" aria-hidden="true">
            <i style:background={theme.colors.main}></i>
            <i style:background={theme.colors.text}></i>
            <i style:background={theme.colors.sub}></i>
            <i style:background={theme.colors.error}></i>
          </span>
        </button>
      {/each}
    </div>

    <DialogFooter>
      <Button variant="outline" onclick={() => (open = false)}>Fertig</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
