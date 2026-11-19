import './index.css'
import { App } from './App.ts'

const root = document.getElementById('root')
if (root) {
  root.appendChild(App())
}
