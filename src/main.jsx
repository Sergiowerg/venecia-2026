import { render } from 'preact'
import { App } from './components/App.jsx'
import './styles.css'
import { NATIVE, initNative } from './lib/native.js'

render(<App />, document.getElementById('app'))

if (NATIVE) { document.documentElement.classList.add('native'); initNative() }
