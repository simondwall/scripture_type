<script lang="ts">
  import { test } from '$lib/engine/session.svelte'
  import { Keyboard } from '@lucide/svelte'
  import { onMount, tick } from 'svelte'
  import Word from './Word.svelte'

  let inputEl = $state<HTMLInputElement | null>(null)
  let wordsEl = $state<HTMLDivElement | null>(null)
  let focused = $state(false)
  // Dead keys (macOS Option+u etc.) and IMEs build their result over several
  // events. Never clear the input while a composition is in progress.
  let composing = false
  let pendingComposition = ''
  let caretX = $state(0)
  let caretY = $state(0)
  let caretVisible = $state(false)
  let offsetY = $state(0)

  const activeIndex = $derived(test.activeIndex)
  const currentTyped = $derived(test.typed[test.activeIndex] ?? '')
  const loading = $derived(test.status === 'loading')
  const finished = $derived(test.status === 'finished' || test.status === 'failed')

  function focusInput() {
    inputEl?.focus({ preventScroll: true })
  }

  function measure() {
    if (!wordsEl || test.status === 'loading' || test.status === 'error') {
      caretVisible = false
      return
    }

    const anchor = wordsEl.querySelector<HTMLElement>('.caret-anchor')
    if (!anchor) {
      caretVisible = false
      return
    }

    const wordsRect = wordsEl.getBoundingClientRect()
    const anchorRect = anchor.getBoundingClientRect()
    caretX = anchorRect.left - wordsRect.left
    caretY = anchorRect.top - wordsRect.top
    caretVisible = true

    const activeWord = wordsEl.querySelector<HTMLElement>(
      `[data-word-index="${test.activeIndex}"]`,
    )
    if (activeWord) {
      const lineHeight =
        Number.parseFloat(getComputedStyle(wordsEl).lineHeight) || activeWord.offsetHeight
      const line = Math.floor((activeWord.offsetTop + 1) / lineHeight)
      offsetY = Math.max(0, (line - 1) * lineHeight)
    }
  }

  function handleInput(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    if (composing || (event as InputEvent).isComposing) return

    const value = input.value
    input.value = ''
    if (value) {
      pendingComposition = ''
      test.insert(value)
    }
  }

  function handleCompositionStart() {
    composing = true
  }

  function handleCompositionEnd(event: CompositionEvent) {
    composing = false
    const input = event.currentTarget as HTMLInputElement
    pendingComposition = input.value || event.data || ''

    // Browsers usually emit a final input event after compositionend. If they
    // do not, or it arrives empty, commit the composition on the next tick.
    setTimeout(() => {
      if (!inputEl) return
      const value = inputEl.value || pendingComposition
      pendingComposition = ''
      if (!value) return
      inputEl.value = ''
      test.insert(value)
    }, 0)
  }

  function handleKeydown(event: KeyboardEvent) {
    if (composing) return
    if (event.key === 'Backspace' && !event.isComposing) {
      event.preventDefault()
      if (event.altKey || event.ctrlKey) {
        test.deleteWord()
      } else {
        test.backspace()
      }
    }
  }

  function hasOpenDialog(): boolean {
    return Boolean(document.querySelector('[data-slot="dialog-content"][data-state="open"]'))
  }

  function handleWindowFocus() {
    if (hasOpenDialog()) return
    if (test.status === 'ready' || test.status === 'running') focusInput()
  }

  /** Type anywhere to start: capture the first keystroke and focus the input. */
  function handleWindowTypingKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (document.activeElement === inputEl) return
    if (hasOpenDialog()) return
    if (test.status !== 'ready' && test.status !== 'running') return
    if (event.key === 'Dead' || event.key === 'Process') {
      focusInput()
      return
    }
    if (event.key.length !== 1 || event.key === ' ') return

    event.preventDefault()
    test.insert(event.key)
    focusInput()
  }

  onMount(() => {
    focusInput()
    const resize = () => measure()
    window.addEventListener('resize', resize)
    document.fonts?.ready.then(() => measure()).catch(() => undefined)
    return () => window.removeEventListener('resize', resize)
  })

  $effect(() => {
    void test.generation
    void test.status
    if (test.status === 'ready') {
      tick().then(() => {
        if (test.status === 'ready') focusInput()
      })
    }
  })

  $effect(() => {
    void activeIndex
    void currentTyped
    void test.status
    void test.typed.length
    tick().then(() => measure())
  })
</script>

<svelte:window onfocus={handleWindowFocus} onkeydown={handleWindowTypingKey} />

<div class="typing-surface">
  {#if loading}
    <div class="typing-skeleton" aria-label="Bibeltext wird geladen">
      <div></div>
      <div></div>
      <div></div>
    </div>
  {:else}
    <div class="typing-viewport">
      <div
        bind:this={wordsEl}
        class="typing-words"
        style:transform={`translateY(-${offsetY}px)`}
        aria-label="Tippe den angezeigten Bibeltext"
      >
        {#each test.words as word, i (i)}
          <Word
            {word}
            typed={test.typed[i] ?? ''}
            active={i === test.activeIndex && !finished}
            passed={i < test.activeIndex || (i === test.activeIndex && finished)}
            index={i}
          />
        {/each}
        <span
          class="typing-caret"
          class:blinking={test.status !== 'running'}
          style:transform={`translate3d(${caretX}px, ${caretY}px, 0)`}
          class:hidden={!caretVisible}
        ></span>
      </div>
    </div>

    <input
      bind:this={inputEl}
      class="typing-input"
      type="text"
      aria-label="Tippbereich"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      inputmode="text"
      oninput={handleInput}
      oncompositionstart={handleCompositionStart}
      oncompositionend={handleCompositionEnd}
      onkeydown={handleKeydown}
      onpaste={(event) => event.preventDefault()}
      ondrop={(event) => event.preventDefault()}
      onfocus={() => (focused = true)}
      onblur={() => (focused = false)}
    />

    {#if !focused}
      <button class="typing-focus-overlay" type="button" onclick={focusInput}>
        <Keyboard size={18} strokeWidth={1.8} />
        <span>
          {test.status === 'ready' ? 'Klicke oder tippe los' : 'Klicke oder tippe weiter'}
        </span>
      </button>
    {/if}
  {/if}
</div>
