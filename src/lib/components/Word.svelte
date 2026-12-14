<script lang="ts">
  import type { PassageWord } from '$lib/bible/types'

  let {
    word,
    typed,
    active,
    passed,
    index,
  }: {
    word: PassageWord
    typed: string
    active: boolean
    passed: boolean
    index: number
  } = $props()

  const chars = $derived(Array.from(word.text))
  const extras = $derived(Array.from(typed.slice(word.text.length)))
</script>

<span class="typing-word" class:active data-word-index={index}>{#each chars as char, i}{#if active && i === typed.length}<span class="caret-anchor"></span>{/if}<span class="typing-letter" class:correct={i < typed.length && typed[i] === char} class:incorrect={i < typed.length ? typed[i] !== char : passed}>{char}</span>{/each}{#each extras as char}<span class="typing-letter extra">{char}</span>{/each}{#if active && typed.length >= word.text.length}<span class="caret-anchor"></span>{/if}</span>
