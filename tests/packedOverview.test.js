import { describe, it, expect, beforeEach } from 'vitest'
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
  { name: 'Socks', quantity: 3, category: 'clothing' },
  { name: 'Pyjamas', quantity: 1, category: 'clothing' },
  { name: 'Towel', quantity: 1, category: 'beach' },
  { name: 'Sunscreen', quantity: 1, category: 'beach' }
]

/** Visible top-to-bottom item names in a category, as rendered. */
function rowNames(category) {
  const list = [...document.querySelectorAll('.items-list')]
    .find(l => l.querySelector(`[data-category="${category}"]`))
  return [...list.children].map(row => row.querySelector('.item-name').textContent)
}

function checkboxFor(name) {
  return [...document.querySelectorAll('.packing-item')]
    .find(row => row.querySelector('.item-name').textContent.startsWith(name))
    .querySelector('input[type="checkbox"]')
}

function tick(name, checked = true) {
  const box = checkboxFor(name)
  box.checked = checked
  box.dispatchEvent(new Event('change'))
  return box
}

function sectionFor(category) {
  return document.querySelector(`[data-category="${category}"]`).closest('.packing-category')
}

describe('sinking packed items', () => {
  let ui
  beforeEach(() => {
    mountShell()
    ui = new UIManager()
    ui.displayPackingList(ITEMS, () => ui.updatePackedCount())
  })

  it('renders in generated order before anything is packed', () => {
    expect(rowNames('clothing')).toEqual(['Shirt (2)', 'Socks (3)', 'Pyjamas'])
  })

  it('moves a packed row to the bottom of its own category', () => {
    tick('Socks')
    expect(rowNames('clothing')).toEqual(['Shirt (2)', 'Pyjamas', 'Socks (3)'])
    // The other category is untouched.
    expect(rowNames('beach')).toEqual(['Towel', 'Sunscreen'])
  })

  it('keeps both partitions in generated order', () => {
    tick('Pyjamas')
    tick('Shirt')
    // Packed items sort by generated position, not by the order they were ticked.
    expect(rowNames('clothing')).toEqual(['Socks (3)', 'Shirt (2)', 'Pyjamas'])
  })

  it('returns a row to its place when it is unpacked again', () => {
    tick('Shirt')
    expect(rowNames('clothing')).toEqual(['Socks (3)', 'Pyjamas', 'Shirt (2)'])
    tick('Shirt', false)
    expect(rowNames('clothing')).toEqual(['Shirt (2)', 'Socks (3)', 'Pyjamas'])
  })

  it('marks exactly one row as the divider, and none when the split is empty', () => {
    tick('Socks')
    const marked = () => [...document.querySelectorAll('.is-first-packed')]
      .map(row => row.querySelector('.item-name').textContent)
    expect(marked()).toEqual(['Socks (3)'])

    // Nothing to divide once the whole category is packed.
    tick('Shirt')
    tick('Pyjamas')
    expect(marked()).toEqual([])
  })

  it('keeps focus on the checkbox that was just toggled', () => {
    const box = checkboxFor('Socks')
    box.focus()
    expect(document.activeElement).toBe(box)

    box.checked = true
    box.dispatchEvent(new Event('change'))

    // The row carrying this checkbox was moved, which is a remove + insert.
    expect(document.activeElement).toBe(box)
  })

  it('re-partitions every category after a regeneration', () => {
    tick('Socks')
    // Simulate the rebuild path: fresh DOM, ticks re-applied by identity.
    ui.displayPackingList(ITEMS, () => ui.updatePackedCount())
    expect(rowNames('clothing')).toEqual(['Shirt (2)', 'Socks (3)', 'Pyjamas'])

    checkboxFor('Socks').checked = true
    ui.reorderPackedItems()
    expect(rowNames('clothing')).toEqual(['Shirt (2)', 'Pyjamas', 'Socks (3)'])
  })
})

describe('completed categories', () => {
  let ui
  beforeEach(() => {
    mountShell()
    ui = new UIManager()
    ui.displayPackingList(ITEMS, () => ui.updatePackedCount())
    ui.updatePackedCount()
  })

  it('starts expanded', () => {
    const section = sectionFor('beach')
    expect(section.classList.contains('is-collapsed')).toBe(false)
    expect(section.querySelector('.category-toggle').getAttribute('aria-expanded')).toBe('true')
  })

  it('collapses once every item in the category is packed', () => {
    tick('Towel')
    expect(sectionFor('beach').classList.contains('is-collapsed')).toBe(false)

    tick('Sunscreen')
    const section = sectionFor('beach')
    expect(section.classList.contains('is-complete')).toBe(true)
    expect(section.classList.contains('is-collapsed')).toBe(true)
    expect(section.querySelector('.category-toggle').getAttribute('aria-expanded')).toBe('false')

    // An unfinished category is unaffected.
    expect(sectionFor('clothing').classList.contains('is-collapsed')).toBe(false)
  })

  it('stays open when the user reopens it by hand', () => {
    tick('Towel')
    tick('Sunscreen')
    const section = sectionFor('beach')

    section.querySelector('.category-toggle').click()
    expect(section.classList.contains('is-collapsed')).toBe(false)

    // Auto-collapse fires on the transition only, so further updates must not
    // slam it shut again.
    ui.updatePackedCount()
    ui.updatePackedCount()
    expect(section.classList.contains('is-collapsed')).toBe(false)
  })

  it('reopens on its own when an item is unpacked', () => {
    tick('Towel')
    tick('Sunscreen')
    expect(sectionFor('beach').classList.contains('is-collapsed')).toBe(true)

    tick('Towel', false)
    const section = sectionFor('beach')
    expect(section.classList.contains('is-collapsed')).toBe(false)
    expect(section.classList.contains('is-complete')).toBe(false)
    expect(section.querySelector('.category-toggle').getAttribute('aria-expanded')).toBe('true')
  })

  it('hands focus to the heading when collapsing out from under it', () => {
    tick('Towel')
    const last = checkboxFor('Sunscreen')
    last.focus()
    last.checked = true
    last.dispatchEvent(new Event('change'))

    // Focus would otherwise be dropped on <body> along with the hidden list.
    expect(document.activeElement).toBe(sectionFor('beach').querySelector('.category-toggle'))
  })

  it('points the heading at the list it controls', () => {
    const toggle = sectionFor('beach').querySelector('.category-toggle')
    const id = toggle.getAttribute('aria-controls')
    expect(id).toMatch(/^category-items-\d+$/)
    expect(document.getElementById(id).classList.contains('items-list')).toBe(true)
  })

  it('re-collapses a still-finished category after a rebuild', () => {
    tick('Towel')
    tick('Sunscreen')

    ui.displayPackingList(ITEMS, () => ui.updatePackedCount())
    checkboxFor('Towel').checked = true
    checkboxFor('Sunscreen').checked = true
    ui.updatePackedCount()

    expect(sectionFor('beach').classList.contains('is-collapsed')).toBe(true)
  })
})
