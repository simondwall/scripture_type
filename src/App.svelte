<script lang="ts">
  import { onMount, tick } from 'svelte'
  import AboutDialog from '$lib/components/AboutDialog.svelte'
  import Footer from '$lib/components/Footer.svelte'
  import Header from '$lib/components/Header.svelte'
  import StatsScreen from '$lib/components/StatsScreen.svelte'
  import TestScreen from '$lib/components/TestScreen.svelte'
  import ThemePicker from '$lib/components/ThemePicker.svelte'
  import { test } from '$lib/engine/session.svelte'
  import { isStandaloneWebApp, persistence } from '$lib/stores/persistence.svelte'
  import {
    amountForSettings,
    filterFromSettings,
    preprocessingFromSettings,
    settings,
  } from '$lib/stores/settings.svelte'
  import { applyTheme } from '$lib/themes/themes'

  let themeOpen = $state(false)
  let aboutOpen = $state(false)
  let view = $state<'typing' | 'stats'>('typing')

  const amount = $derived(amountForSettings(settings.value))

  $effect(() => {
    applyTheme(settings.value.theme)
  })

  onMount(() => {
    if (settings.value.playMode === 'story') {
      void test.startStory(settings.value.storyBookId, {
        failAccuracy: settings.value.failAccuracy,
        preprocess: preprocessingFromSettings(settings.value),
      })
    } else {
      void test.start(settings.value.mode, amount, {
        filter: filterFromSettings(settings.value),
        failAccuracy: settings.value.failAccuracy,
        preprocess: preprocessingFromSettings(settings.value),
      })
    }

    void persistence.refresh().then(() => {
      if (
        isStandaloneWebApp() &&
        persistence.status === 'best-effort' &&
        persistence.canRequest
      ) {
        void persistence.request()
      }
    })
  })

  // Keep the persisted book in sync when story mode advances to the next book.
  $effect(() => {
    if (test.storyMode && test.storyBookId !== settings.value.storyBookId) {
      settings.set({ storyBookId: test.storyBookId })
    }
  })

  $effect(() => {
    if (!themeOpen && !aboutOpen && view === 'typing') {
      tick().then(() => {
        if (test.status === 'ready' || test.status === 'running') {
          document.querySelector<HTMLInputElement>('.typing-input')?.focus({ preventScroll: true })
        }
      })
    }
  })

  function openStats() {
    if (test.status === 'running') return
    view = 'stats'
  }

  function closeStats() {
    view = 'typing'
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return

    if (
      event.key === 'Enter' &&
      (event.metaKey || event.ctrlKey) &&
      !event.altKey &&
      !event.shiftKey
    ) {
      if (view === 'stats') return
      if (themeOpen || aboutOpen) return
      if (document.querySelector('[data-slot="dialog-content"][data-state="open"]')) return
      if (document.querySelector('.options-menu')) return
      if (
        test.status !== 'ready' &&
        test.status !== 'running' &&
        test.status !== 'finished' &&
        test.status !== 'failed'
      ) {
        return
      }
      event.preventDefault()
      test.retrySame()
      return
    }

    if (view === 'stats') return
    if (event.key !== 'Tab' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return
    }
    if (themeOpen || aboutOpen) return
    if (document.querySelector('[data-slot="dialog-content"][data-state="open"]')) return

    const active = document.activeElement
    const typingInput = active instanceof HTMLInputElement && active.classList.contains('typing-input')
    const typingContext =
      typingInput ||
      test.status === 'running' ||
      test.status === 'finished' ||
      test.status === 'failed'
    if (!typingContext) return

    if (test.storyMode) {
      event.preventDefault()
      if (test.status === 'finished' || test.status === 'failed') {
        const story = test.result?.story
        if (story && (story.counted || story.alreadyCompleted)) {
          void test.nextStoryVerse()
        } else {
          test.retrySame()
        }
      }
      return
    }

    event.preventDefault()
    if (test.status !== 'loading') void test.restart()
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="app-shell">
  <Header
    onTheme={() => (themeOpen = true)}
    onAbout={() => (aboutOpen = true)}
    onStats={openStats}
    statsDisabled={test.status === 'running'}
    statsActive={view === 'stats'}
  />

  <main class="app-main">
    {#if view === 'stats'}
      <StatsScreen onBack={closeStats} />
    {:else}
      <TestScreen />
    {/if}
  </main>

  <Footer onAbout={() => (aboutOpen = true)} />
</div>

<ThemePicker bind:open={themeOpen} />
<AboutDialog bind:open={aboutOpen} />
