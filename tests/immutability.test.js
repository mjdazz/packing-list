import { describe, it, expect, beforeEach } from 'vitest'
import { CustomItemsManager } from '../src/js/customItems.js'
import { TemplateManager } from '../src/js/templates.js'

describe('TemplateManager does not mutate state while rendering', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = '<div id="templateList"></div>'
  })

  it('leaves the canonical order untouched when rendering', () => {
    localStorage.setItem('packingListTemplates', JSON.stringify([
      { id: 'a', name: 'Oldest', formData: {}, createdAt: 1 },
      { id: 'c', name: 'Newest', formData: {}, createdAt: 3 },
      { id: 'b', name: 'Middle', formData: {}, createdAt: 2 }
    ]))

    const manager = new TemplateManager()
    const before = manager.templates.map(t => t.id)
    manager.renderTemplateList()

    // .sort() is in-place: rendering used to reorder the canonical array, and
    // the next save() persisted that reordering.
    expect(manager.templates.map(t => t.id)).toEqual(before)
  })

  it('still renders newest-first', () => {
    localStorage.setItem('packingListTemplates', JSON.stringify([
      { id: 'a', name: 'Oldest', formData: {}, createdAt: 1 },
      { id: 'c', name: 'Newest', formData: {}, createdAt: 3 }
    ]))
    const manager = new TemplateManager()
    manager.renderTemplateList()
    const html = document.getElementById('templateList').innerHTML
    expect(html.indexOf('Newest')).toBeLessThan(html.indexOf('Oldest'))
  })

  it('tolerates a template with no createdAt', () => {
    localStorage.setItem('packingListTemplates', JSON.stringify([
      { id: 'a', name: 'NoDate', formData: {} },
      { id: 'b', name: 'Dated', formData: {}, createdAt: 2 }
    ]))
    const manager = new TemplateManager()
    // A NaN comparator result produced implementation-defined ordering.
    expect(() => manager.renderTemplateList()).not.toThrow()
    expect(manager.templates).toHaveLength(2)
  })
})

describe('CustomItemsManager immutability', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = '<div id="customItemsList"></div>'
  })

  it('does not mutate the previous array when adding', () => {
    const manager = new CustomItemsManager()
    manager.addItem('A', 1, 'misc')
    const first = manager.getAll()
    manager.addItem('B', 1, 'misc')
    expect(first).toHaveLength(1)
    expect(manager.getAll()).toHaveLength(2)
  })

  it('replaces rather than mutates the edited item', () => {
    const manager = new CustomItemsManager()
    const created = manager.addItem('Before', 1, 'misc')
    const snapshot = manager.getAll()[0]

    manager.editItem(created.id, { name: 'After' })

    expect(snapshot.name).toBe('Before')
    expect(manager.getAll()[0].name).toBe('After')
  })

  it('refuses to let an edit rewrite the id', () => {
    const manager = new CustomItemsManager()
    const created = manager.addItem('Thing', 1, 'misc')
    manager.editItem(created.id, { id: 'hijacked', name: 'Thing2' })

    expect(manager.getAll()[0].id).toBe(created.id)
    expect(manager.getAll()[0].name).toBe('Thing2')
  })

  it('normalises an edited category to a known one', () => {
    const manager = new CustomItemsManager()
    const created = manager.addItem('Thing', 1, 'misc')
    manager.editItem(created.id, { category: 'nonsense' })
    expect(manager.getAll()[0].category).toBe('misc')
  })

  it('returns false for an unknown id', () => {
    const manager = new CustomItemsManager()
    expect(manager.editItem('nope', { name: 'x' })).toBe(false)
  })
})

describe('mergeItems de-duplicates by name', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = '<div id="customItemsList"></div>'
  })

  it('keeps existing items and adds only new ones', () => {
    const manager = new CustomItemsManager()
    manager.addItem('Guitar', 1, 'misc')

    const added = manager.mergeItems([
      { name: 'guitar', quantity: 1, category: 'misc' },
      { name: 'Yoga mat', quantity: 1, category: 'misc' }
    ])

    expect(added).toBe(1)
    expect(manager.getAll().map(i => i.name).sort()).toEqual(['Guitar', 'Yoga mat'])
  })
})
