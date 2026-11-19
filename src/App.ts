export function App(): HTMLElement {
  const div = document.createElement('div')
  const h1 = document.createElement('h1')
  h1.textContent = 'MC LCG Campaign Tracker'
  div.appendChild(h1)
  return div
}
