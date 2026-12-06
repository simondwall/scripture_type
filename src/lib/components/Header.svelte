<script lang="ts">
  import { BookOpen, Info, Palette } from '@lucide/svelte'
  import { Button } from '$lib/components/ui/button'

  let { onTheme, onAbout }: { onTheme: () => void; onAbout: () => void } = $props()
</script>

<header class="app-header">
  <div class="brand">
    <span class="brand-mark" aria-hidden="true">
      <BookOpen size={20} strokeWidth={1.9} />
    </span>
    <span class="brand-text">
      <span class="brand-name">Scripture<span class="brand-accent">Type</span></span>
      <span class="brand-tagline">Bibel-Tipptrainer</span>
    </span>
  </div>

  <div class="header-actions">
    <Button
      variant="ghost"
      size="icon-sm"
      onclick={onTheme}
      aria-label="Farbschema wählen"
      title="Farbschema"
    >
      <Palette size={18} />
    </Button>
    <Button
      variant="ghost"
      size="icon-sm"
      onclick={onAbout}
      aria-label="Über ScriptureType"
      title="Über die App"
    >
      <Info size={18} />
    </Button>
  </div>
</header>
