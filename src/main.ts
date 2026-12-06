import '@fontsource/lexend-deca/latin-400.css'
import '@fontsource/lexend-deca/latin-500.css'
import '@fontsource/lexend-deca/latin-600.css'
import '@fontsource/roboto-mono/latin-400.css'
import '@fontsource/roboto-mono/latin-500.css'
import '@fontsource/roboto-mono/latin-700.css'
import './app.css'
import { mount } from 'svelte'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
