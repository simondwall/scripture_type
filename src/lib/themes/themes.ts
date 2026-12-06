export interface ThemeColors {
  bg: string
  text: string
  sub: string
  subAlt: string
  main: string
  caret: string
  error: string
  errorExtra: string
}

export interface Theme {
  id: string
  name: string
  dark: boolean
  colors: ThemeColors
}

export const themes: Theme[] = [
  {
    id: 'scriptorium',
    name: 'Scriptorium',
    dark: true,
    colors: {
      bg: '#191614',
      text: '#e9e1d3',
      sub: '#7c7263',
      subAlt: '#28231e',
      main: '#d5a65c',
      caret: '#d5a65c',
      error: '#d95c4a',
      errorExtra: '#8c342b',
    },
  },
  {
    id: 'parchment',
    name: 'Pergament',
    dark: false,
    colors: {
      bg: '#f3ead6',
      text: '#3a3226',
      sub: '#8a7c65',
      subAlt: '#e6dabd',
      main: '#9a4d1f',
      caret: '#9a4d1f',
      error: '#b23a34',
      errorExtra: '#7e201c',
    },
  },
  {
    id: 'serika-dark',
    name: 'Serika Dark',
    dark: true,
    colors: {
      bg: '#323437',
      text: '#d1d0c5',
      sub: '#646669',
      subAlt: '#2c2e31',
      main: '#e2b714',
      caret: '#e2b714',
      error: '#ca4754',
      errorExtra: '#7e2a33',
    },
  },
  {
    id: 'serika-light',
    name: 'Serika Light',
    dark: false,
    colors: {
      bg: '#e1e1e3',
      text: '#323437',
      sub: '#aaaeb3',
      subAlt: '#d1d3d8',
      main: '#d1a000',
      caret: '#d1a000',
      error: '#ca4754',
      errorExtra: '#7e2a33',
    },
  },
  {
    id: 'dracula',
    name: 'Dracula',
    dark: true,
    colors: {
      bg: '#282a36',
      text: '#f8f8f2',
      sub: '#6272a4',
      subAlt: '#44475a',
      main: '#bd93f9',
      caret: '#bd93f9',
      error: '#ff5555',
      errorExtra: '#b23a48',
    },
  },
  {
    id: 'nord',
    name: 'Nord',
    dark: true,
    colors: {
      bg: '#2e3440',
      text: '#d8dee9',
      sub: '#616e88',
      subAlt: '#3b4252',
      main: '#88c0d0',
      caret: '#88c0d0',
      error: '#bf616a',
      errorExtra: '#7f3a41',
    },
  },
  {
    id: 'gruvbox-dark',
    name: 'Gruvbox Dark',
    dark: true,
    colors: {
      bg: '#282828',
      text: '#ebdbb2',
      sub: '#928374',
      subAlt: '#3c3836',
      main: '#fabd2f',
      caret: '#fabd2f',
      error: '#fb4934',
      errorExtra: '#9d2b24',
    },
  },
  {
    id: 'catppuccin-mocha',
    name: 'Catppuccin Mocha',
    dark: true,
    colors: {
      bg: '#1e1e2e',
      text: '#cdd6f4',
      sub: '#6c7086',
      subAlt: '#313244',
      main: '#89b4fa',
      caret: '#f5e0dc',
      error: '#f38ba8',
      errorExtra: '#a04460',
    },
  },
  {
    id: 'catppuccin-latte',
    name: 'Catppuccin Latte',
    dark: false,
    colors: {
      bg: '#eff1f5',
      text: '#4c4f69',
      sub: '#9ca0b0',
      subAlt: '#ccd0da',
      main: '#1e66f5',
      caret: '#dc8a78',
      error: '#d20f39',
      errorExtra: '#8f0c28',
    },
  },
  {
    id: 'rose-pine',
    name: 'Rosé Pine',
    dark: true,
    colors: {
      bg: '#191724',
      text: '#e0def4',
      sub: '#6e6a86',
      subAlt: '#26233a',
      main: '#ebbcba',
      caret: '#ebbcba',
      error: '#eb6f92',
      errorExtra: '#9c435f',
    },
  },
  {
    id: 'everforest',
    name: 'Everforest',
    dark: true,
    colors: {
      bg: '#2d353b',
      text: '#d3c6aa',
      sub: '#859289',
      subAlt: '#3d484d',
      main: '#a7c080',
      caret: '#a7c080',
      error: '#e67e80',
      errorExtra: '#a04f52',
    },
  },
  {
    id: 'monokai',
    name: 'Monokai',
    dark: true,
    colors: {
      bg: '#272822',
      text: '#f8f8f2',
      sub: '#75715e',
      subAlt: '#3e3d32',
      main: '#a6e22e',
      caret: '#f8f8f2',
      error: '#f92672',
      errorExtra: '#a31248',
    },
  },
]

export const defaultThemeId = 'scriptorium'

export function themeById(id: string): Theme {
  return themes.find((theme) => theme.id === id) ?? themes[0]
}

/**
 * Applies a theme both to the typing surface and to shadcn's semantic tokens,
 * so dialogs, buttons and toggles always use the current palette.
 */
export function applyTheme(id: string): void {
  if (typeof document === 'undefined') return
  const theme = themeById(id)
  const root = document.documentElement
  const c = theme.colors

  root.dataset.theme = theme.id
  root.classList.toggle('dark', theme.dark)
  root.style.colorScheme = theme.dark ? 'dark' : 'light'
  root.style.background = c.bg
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', c.bg)

  const tokens: Record<string, string> = {
    '--typing-bg': c.bg,
    '--typing-text': c.text,
    '--typing-sub': c.sub,
    '--typing-sub-alt': c.subAlt,
    '--typing-main': c.main,
    '--typing-caret': c.caret,
    '--typing-error': c.error,
    '--typing-error-extra': c.errorExtra,
    '--background': c.bg,
    '--foreground': c.text,
    '--card': c.subAlt,
    '--card-foreground': c.text,
    '--popover': c.subAlt,
    '--popover-foreground': c.text,
    '--primary': c.main,
    '--primary-foreground': c.bg,
    '--secondary': c.subAlt,
    '--secondary-foreground': c.text,
    '--muted': c.subAlt,
    '--muted-foreground': c.sub,
    '--accent': c.subAlt,
    '--accent-foreground': c.text,
    '--destructive': c.error,
    '--destructive-foreground': c.bg,
    '--border': c.subAlt,
    '--input': c.subAlt,
    '--ring': c.main,
  }

  for (const [name, value] of Object.entries(tokens)) {
    root.style.setProperty(name, value)
  }
}
