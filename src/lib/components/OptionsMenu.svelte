<script lang="ts">
  import { SlidersHorizontal } from '@lucide/svelte'
  import { tick, type Component } from 'svelte'

  export interface MenuItem {
    id: string
    label: string
    value?: string
    active?: boolean
    icon: Component<{ size?: number; strokeWidth?: number }>
  }

  let {
    items,
    onSelect,
    label = 'Optionen',
  }: {
    items: MenuItem[]
    onSelect: (id: string) => void
    label?: string
  } = $props()

  let open = $state(false)
  let wrapEl = $state<HTMLDivElement | null>(null)
  let triggerEl = $state<HTMLButtonElement | null>(null)
  let itemEls: HTMLButtonElement[] = []

  const anyActive = $derived(items.some((item) => item.active))

  async function toggle() {
    open = !open
    if (open) {
      await tick()
      itemEls[0]?.focus()
    }
  }

  function close(refocus = false) {
    open = false
    if (refocus) triggerEl?.focus()
  }

  function choose(id: string) {
    close()
    onSelect(id)
  }

  function handleWindowClick(event: MouseEvent) {
    if (!open || !wrapEl) return
    if (event.target instanceof Node && wrapEl.contains(event.target)) return
    close()
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (!open) return

    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const index = itemEls.findIndex((element) => element === document.activeElement)
    const next =
      event.key === 'ArrowDown'
        ? Math.min(itemEls.length - 1, index + 1)
        : Math.max(0, index - 1)
    itemEls[next]?.focus()
  }
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<div class="options-wrap" bind:this={wrapEl}>
  <button
    type="button"
    class="filter-trigger options-trigger"
    class:active={anyActive}
    bind:this={triggerEl}
    onclick={toggle}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={anyActive ? 'Optionen, einige Einstellungen sind aktiv' : 'Optionen'}
    title="Optionen"
  >
    <SlidersHorizontal size={14} strokeWidth={1.9} />
    <span class="filter-trigger-text">{label}</span>
    {#if anyActive}<span class="options-dot" aria-hidden="true"></span>{/if}
  </button>

  {#if open}
    <div class="options-menu" role="menu">
      {#each items as item, index (item.id)}
        <button
          type="button"
          class="options-item"
          class:active={item.active}
          role="menuitem"
          bind:this={itemEls[index]}
          onclick={() => choose(item.id)}
        >
          <item.icon size={14} strokeWidth={1.9} />
          <span class="options-item-label">{item.label}</span>
          {#if item.value}
            <span class="options-item-value">{item.value}</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
