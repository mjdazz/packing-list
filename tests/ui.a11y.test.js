import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { UIManager } from '../src/js/ui.js'

function mountShell() {
  document.body.innerHTML = `
    <div id="packingList"></div>
    <span id="packedCount">0</span><span id="totalCount">0</span>
    <div id="progressBar" class="hidden">
      <div id="progressTrack" role="progressbar" aria-valuenow="0"
           aria-valuemin="0" aria-valuemax="100">
        <div id="progressFill" style="width: 0%"></div>
      </div>
    </div>
    <div id="packingStatusAnnouncement"></div>`
}

const ITEMS = [
  { name: 'Shirt', quantity: 2, category: 'clothing' },
  { name: 'Towel', quantity: 1, category: 'beach' }
]

describe('progress bar ARIA', () => {
  beforeEach(mountShell)

  it('puts role=progressbar on the track, not the moving fill', () => {
    const ui = new UIManager()
    ui.displayPackingList(ITEMS, () => {})
    ui.updatePackedCount()

    expect(document.getElementById('progressTrack').getAttribute('role')).toBe('progressbar')
    expect(document.getElementById('progressFill').hasAttribute('role')).toBe(false)
  })

  it('exposes a role before any update runs', () => {
    // The bar is revealed by displayPackingList; it must already carry a role.
    const ui = new UIManager()
    ui.displayPackingList(ITEMS, () => {})
    expect(document.getElementById('progressBar').classList.contains('hidden')).toBe(false)
    expect(document.getElementById('progressTrack').getAttribute('role')).toBe('progressbar')
  })

  it('tracks aria-valuenow as items are checked', () => {
    const ui = new UIManager()
    ui.displayPackingList(ITEMS, () => {})
    ui.updatePackedCount()
    expect(document.getElementById('progressTrack').getAttribute('aria-valuenow')).toBe('0')

    document.querySelector('.checkbox-container input[type="checkbox"]').checked = true
    ui.updatePackedCount()
    expect(document.getElementById('progressTrack').getAttribute('aria-valuenow')).toBe('50')
  })

  it('gives every per-category bar a progressbar role', () => {
    const ui = new UIManager()
    ui.displayPackingList(ITEMS, () => {})
    ui.updatePackedCount()

    const bars = [...document.querySelectorAll('.category-progress')]
      .map(fill => fill.parentElement)
    expect(bars.length).toBe(2)
    for (const bar of bars) {
      expect(bar.getAttribute('role')).toBe('progressbar')
      expect(bar.getAttribute('aria-valuenow')).toBe('0')
      expect(bar.getAttribute('aria-label')).toMatch(/: 0%$/)
    }
  })

  it('does not accumulate percentages in the category label', () => {
    const ui = new UIManager()
    ui.displayPackingList(ITEMS, () => {})
    ui.updatePackedCount()
    ui.updatePackedCount()
    ui.updatePackedCount()

    const bar = document.querySelector('.category-progress').parentElement
    expect(bar.getAttribute('aria-label').match(/%/g).length).toBe(1)
  })
})

describe('form labels', () => {
  it('associates every trip-detail label with its control', () => {
    // Guards against the labels drifting back to having no `for` attribute.
    const html = readFileSync('src/index.html', 'utf8')
    for (const id of ['nights', 'weather', 'accommodation']) {
      expect(html).toMatch(new RegExp(`for="${id}"`))
    }
  })
})
