<script lang="ts">
  import { onMount, tick } from 'svelte'
  import AboutDialog from '$lib/components/AboutDialog.svelte'
  import Footer from '$lib/components/Footer.svelte'
  import Header from '$lib/components/Header.svelte'
  import TestScreen from '$lib/components/TestScreen.svelte'
  import ThemePicker from '$lib/components/ThemePicker.svelte'
  import { test } from '$lib/engine/session.svelte'
  import {
    filterFromSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'
  import { applyTheme } from '$lib/themes/themes'

  let themeOpen = $state(false)
  let aboutOpen = $state(false)

  const amount = $derived(
    settings.value.mode === 'time' ? settings.value.time : settings.value.words,
  )

  $effect(() => {
    applyTheme(settings.value.theme)
  })

  onMount(() => {
    void test.start(settings.value.mode, amount, {
      filter: filterFromSettings(settings.value),
      failAccuracy: settings.value.failAccuracy,
      preprocess: preprocessingFromSettings(settings.value),
    })
  })

  $effect(() => {
    if (!themeOpen && !aboutOpen) {
      tick().then(() => {
        if (test.status === 'ready' || test.status === 'running') {
          document.querySelector<HTMLInputElement>('.typing-input')?.focus({ preventScroll: true })
        }
      })
    }
  })

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return
    if (event.key !== 'Tab' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return
    }
    if (themeOpen || aboutOpen) return

    const active = document.activeElement
    const typingInput = active instanceof HTMLInputElement && active.classList.contains('typing-input')
    const typingContext =
      typingInput ||
      test.status === 'running' ||
      test.status === 'finished' ||
      test.status === 'failed'
    if (!typingContext) return

    event.preventDefault()
    if (test.status !== 'loading') void test.restart()
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="app-shell">
  <Header onTheme={() => (themeOpen = true)} onAbout={() => (aboutOpen = true)} />

  <main class="app-main">
    <TestScreen />
  </main>

  <Footer onAbout={() => (aboutOpen = true)} />
</div>

<ThemePicker bind:open={themeOpen} />
<AboutDialog bind:open={aboutOpen} />
