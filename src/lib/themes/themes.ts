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
      bg: '#191714',
      text: '#e8e2d6',
      sub: '#7d776a',
      subAlt: '#27231d',
      main: '#a9b78b',
      caret: '#a9b78b',
      error: '#cf6b5b',
      errorExtra: '#8a3f35',
    },
  },
  {
    id: 'parchment',
    name: 'Pergament',
    dark: false,
    colors: {
      bg: '#f2ead9',
      text: '#3b3429',
      sub: '#8b7f6c',
      subAlt: '#e5d9c1',
      main: '#6f7b52',
      caret: '#6f7b52',
      error: '#a8433a',
      errorExtra: '#7a2d27',
    },
  },
  {
    id: 'amber-dark',
    name: 'Amber Dark',
    dark: true,
    colors: {
      bg: '#303338',
      text: '#d3d2c7',
      sub: '#62656b',
      subAlt: '#2b2d31',
      main: '#e0b23c',
      caret: '#e0b23c',
      error: '#c74a56',
      errorExtra: '#7b2a32',
    },
  },
  {
    id: 'amber-light',
    name: 'Amber Light',
    dark: false,
    colors: {
      bg: '#e3e3e5',
      text: '#303338',
      sub: '#a7abb0',
      subAlt: '#d3d5da',
      main: '#c99a16',
      caret: '#c99a16',
      error: '#c74a56',
      errorExtra: '#7b2a32',
    },
  },
  {
    id: 'aubergine',
    name: 'Aubergine',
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
    id: 'fjord',
    name: 'Fjord',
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
    id: 'ember',
    name: 'Ember',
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
    id: 'mocha',
    name: 'Mocha',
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
    id: 'crema',
    name: 'Crema',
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
    id: 'rosewood',
    name: 'Rosewood',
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
    id: 'moss',
    name: 'Moss',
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
    id: 'charcoal',
    name: 'Charcoal',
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

/** Old IDs from earlier versions, kept so saved themes survive the rename. */
export const THEME_ID_MIGRATIONS: Record<string, string> = {
  'serika-dark': 'amber-dark',
  'serika-light': 'amber-light',
  dracula: 'aubergine',
  nord: 'fjord',
  'gruvbox-dark': 'ember',
  'catppuccin-mocha': 'mocha',
  'catppuccin-latte': 'crema',
  'rose-pine': 'rosewood',
  everforest: 'moss',
  monokai: 'charcoal',
}

export function migrateThemeId(id: string): string {
  return THEME_ID_MIGRATIONS[id] ?? id
}

export function themeById(id: string): Theme {
  return themes.find((theme) => theme.id === migrateThemeId(id)) ?? themes[0]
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
