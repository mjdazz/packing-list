import { describe, it, expect, beforeEach } from 'vitest'
import { CustomItemsManager } from '../src/js/customItems.js'

const PAYLOAD = '" onmouseover="alert(1)'

describe('CustomItemsManager.render escaping', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = '<div id="customItemsList"></div>'
  })

  it('does not let a crafted item name inject an attribute', () => {
    const manager = new CustomItemsManager()
    manager.addItem(PAYLOAD, 1, 'misc')

    const editBtn = document.querySelector('.edit-custom-item')
    expect(editBtn).not.toBeNull()
    // The payload must survive as literal text, not as a live handler
    expect(editBtn.hasAttribute('onmouseover')).toBe(false)
    expect(editBtn.getAttribute('aria-label')).toBe(`Edit ${PAYLOAD}`)
  })

  it('does not inject through category', () => {
    const manager = new CustomItemsManager()
    manager.addItem('Socks', 1, '"><img src=x onerror="alert(1)')

    const container = document.getElementById('customItemsList')
    expect(container.querySelector('img')).toBeNull()
  })

  it('renders a reloaded malicious item safely', () => {
    localStorage.setItem('customPackingItems', JSON.stringify([
      { id: 'a', name: PAYLOAD, quantity: 2, category: 'misc', isCustom: true }
    ]))

    const manager = new CustomItemsManager()
    manager.render()

    const deleteBtn = document.querySelector('.delete-custom-item')
    expect(deleteBtn.hasAttribute('onmouseover')).toBe(false)
    expect(deleteBtn.getAttribute('aria-label')).toBe(`Delete ${PAYLOAD}`)
  })
})

describe('CustomItemsManager storage hardening', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = '<div id="customItemsList"></div>'
  })

  it.each(['null', '{}', '5', '"str"', 'true'])(
    'recovers from a stored %s instead of breaking the feature',
    (raw) => {
      localStorage.setItem('customPackingItems', raw)
      const manager = new CustomItemsManager()
      expect(Array.isArray(manager.getAll())).toBe(true)
      expect(() => manager.render()).not.toThrow()
      expect(() => manager.addItem('Socks', 1, 'misc')).not.toThrow()
    }
  )

  it('recovers from unparseable JSON', () => {
    localStorage.setItem('customPackingItems', '{not json')
    const manager = new CustomItemsManager()
    expect(manager.getAll()).toEqual([])
  })

  it('drops unusable entries and rewrites storage once', () => {
    localStorage.setItem('customPackingItems', JSON.stringify([
      { id: 'a', name: 'Keep', quantity: 1, category: 'misc' },
      null,
      { noName: true }
    ]))
    const manager = new CustomItemsManager()
    expect(manager.getAll().map(i => i.name)).toEqual(['Keep'])
    expect(JSON.parse(localStorage.getItem('customPackingItems'))).toHaveLength(1)
  })

  it('normalises a bad category and quantity on load', () => {
    localStorage.setItem('customPackingItems', JSON.stringify([
      { id: 'a', name: 'Odd', quantity: -4, category: 'not-a-category' }
    ]))
    const [item] = new CustomItemsManager().getAll()
    expect(item.category).toBe('misc')
    expect(item.quantity).toBe(1)
  })
})
