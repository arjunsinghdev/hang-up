import '@fontsource-variable/bricolage-grotesque/wdth.css'
import { mount } from 'svelte'
import App from './ui/App.svelte'
import './ui/app.css'

mount(App, { target: document.getElementById('app')! })
