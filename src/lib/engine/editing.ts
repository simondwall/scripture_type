export interface EditState {
  typed: string[]
  activeIndex: number
}

/**
 * Removes one character from the current word. If the current word is empty,
 * only steps back over the preceding space; it must not eat the last letter of
 * the previous word.
 */
export function backspaceEdit(state: EditState): EditState {
  const typed = state.typed.slice()
  const activeIndex = Math.max(0, Math.min(state.activeIndex, typed.length - 1))
  const value = typed[activeIndex] ?? ''

  if (value.length > 0) {
    typed[activeIndex] = value.slice(0, -1)
    return { typed, activeIndex }
  }
  if (activeIndex > 0) {
    return { typed, activeIndex: activeIndex - 1 }
  }
  return { typed, activeIndex }
}

/**
 * Deletes the whole word to the left of the typing cursor:
 * - mid-word: clear the current word and stay on it
 * - at a word boundary: step back and clear the previous word
 */
export function deleteWordEdit(state: EditState): EditState {
  const typed = state.typed.slice()
  const activeIndex = Math.max(0, Math.min(state.activeIndex, typed.length - 1))

  if ((typed[activeIndex] ?? '').length > 0) {
    typed[activeIndex] = ''
    return { typed, activeIndex }
  }
  if (activeIndex > 0) {
    typed[activeIndex - 1] = ''
    return { typed, activeIndex: activeIndex - 1 }
  }
  return { typed, activeIndex }
}
