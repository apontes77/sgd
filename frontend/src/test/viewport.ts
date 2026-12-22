import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

// jsdom 31 ties matchMedia and CSS media queries to a 1024x768 screen.
// Replacing window.innerWidth or window.matchMedia does not update computed styles.
const DEFAULT_VIEWPORT = { width: 1024, height: 768 }

const require = createRequire(import.meta.url)
const jsdomRoot = dirname(require.resolve('jsdom/package.json'))
const jsdomEnvironment = require(join(jsdomRoot, 'lib/jsdom/living/window/environment.js')) as {
  getScreenSize: (window: { _document: { _isDestroyed: boolean } }) => { width: number; height: number }
}

function jsdomScreenSize() {
  return jsdomEnvironment.getScreenSize({ _document: { _isDestroyed: false } })
}

function bustStyleCache() {
  const marker = document.createComment('viewport')
  document.documentElement.appendChild(marker)
  marker.remove()
}

export function setViewport(width: number, height = DEFAULT_VIEWPORT.height) {
  const size = jsdomScreenSize()
  if (size.width === width && size.height === height) return
  size.width = width
  size.height = height
  bustStyleCache()
  window.dispatchEvent(new Event('resize'))
}

export function resetViewport() {
  setViewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height)
}
