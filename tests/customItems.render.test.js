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
