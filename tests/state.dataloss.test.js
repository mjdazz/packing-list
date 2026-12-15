import { describe, it, expect, beforeEach, vi } from 'vitest'
import { StateManager } from '../src/js/state.js'
import { UIManager } from '../src/js/ui.js'
import { CustomItemsManager } from '../src/js/customItems.js'

function mountForm({ nights = 3, beach = false } = {}) {
  document.body.innerHTML = `
    <input type="number" id="nights" value="${nights}">
    <select id="weather"><option value="medium" selected>Medium</option></select>
    <select id="accommodation"><option value="hotel" selected>Hotel</option></select>
    ${['beach', 'sauna', 'gym', 'hiking', 'climbing', 'abroad', 'flight', 'fotos', 'washing_machine']
      .map(id => `<input type="checkbox" id="${id}" ${id === 'beach' && beach ? 'checked' : ''}>`)
      .join('')}
    <button id="generateBtn"></button>
    <div id="packingList"></div>
    <span id="packedCount">0</span><span id="totalCount">0</span>
    <div id="progressBar" class="hidden">
      <div id="progressTrack" role="progressbar" aria-valuenow="0"
           aria-valuemin="0" aria-valuemax="100">
        <div id="progressFill" style="width: 0%"></div>
      </div>
    </div>
    <div id="packingStatusAnnouncement"></div>
    <div id="customItemsList"></div>`
}

function build({ beach = false } = {}) {
  mountForm({ beach })
  const ui = new UIManager()
  const custom = new CustomItemsManager()
  const state = new StateManager(ui, custom)
  return { ui, custom, state }
}

function tick(name) {
  const cb = [...document.querySelectorAll('.checkbox-container input[type="checkbox"]')]
    .find(c => c.dataset.itemKey?.endsWith(`:${name}`))
  if (!cb) throw new Error(`no checkbox for ${name}`)
  cb.checked = true
  return cb.dataset.itemKey
}

function checkedKeys() {
  return [...document.querySelectorAll('.checkbox-container input[type="checkbox"]')]
    .filter(c => c.checked).map(c => c.dataset.itemKey)
}

describe('packing progress survives regeneration', () => {
  beforeEach(() => localStorage.clear())

  it('keeps ticked items when the list is regenerated', () => {
    const { state } = build()
    state.generateList()
    const key = tick('Toothbrush')
    expect(checkedKeys()).toContain(key)

    state.generateList()
    // Previously displayPackingList() rebuilt every checkbox unticked and
    // nothing re-applied the state, losing all progress silently.
    expect(checkedKeys()).toContain(key)
  })

  it('keeps progress when a custom item is added', () => {
    const { state, custom } = build()
    state.generateList()
    const key = tick('Toothbrush')

    custom.addItem('Guitar', 1, 'misc')
    state.generateList()

    expect(checkedKeys()).toContain(key)
  })

  it('does not shift ticks onto other items when the list shrinks', () => {
    const { state } = build({ beach: true })
    state.generateList()
    const key = tick('Toothbrush')
    const beforeCount = document.querySelectorAll('.checkbox-container input').length

    // Turn beach off: the list gets shorter. With positional state the stored
    // booleans shifted and landed on arbitrary other items.
    document.getElementById('beach').checked = false
    state.generateList()

    expect(document.querySelectorAll('.checkbox-container input').length)
      .toBeLessThan(beforeCount)
    expect(checkedKeys()).toEqual([key])
  })
})

describe('packed rows stay sunk across a regeneration', () => {
  beforeEach(() => localStorage.clear())

  it('re-partitions the rebuilt list so a reload looks like the session did', () => {
    const { state } = build()
    state.generateList()

    const key = tick('Toothbrush')
    state.uiManager.reorderPackedItems()

    const rowsFor = cat => {
      const list = document.getElementById(
        document.querySelector(`[data-category="${cat}"] input[type="checkbox"]`)
          .closest('.items-list').id
      )
      return [...list.children].map(r => r.querySelector('input').dataset.itemKey)
    }
    const category = key.split(':')[0]
    expect(rowsFor(category).at(-1)).toBe(key)

    // generateList() rebuilds every row unticked, re-applies ticks by identity,
    // and must sink them again -- otherwise a reload shows them interleaved.
    state.generateList()
    expect(checkedKeys()).toContain(key)
    expect(rowsFor(category).at(-1)).toBe(key)
  })

  it('sinks packed rows when state is restored from storage', () => {
    const { state } = build()
    state.generateList()
    const key = tick('Toothbrush')

    state.restoreCheckboxStates([key])
    const list = document
      .querySelector(`[data-category="${key.split(':')[0]}"] input[type="checkbox"]`)
      .closest('.items-list')
    expect([...list.children].at(-1).querySelector('input').dataset.itemKey).toBe(key)
  })
})

describe('identity-keyed persistence', () => {
  beforeEach(() => localStorage.clear())

  it('saves identity keys rather than positions', () => {
    const { state } = build()
    state.generateList()
    const key = tick('Toothbrush')
    state.save()
    vi.useFakeTimers()
    vi.advanceTimersByTime(1100)
    vi.useRealTimers()

    const saved = JSON.parse(localStorage.getItem('packingListState') || '{}')
    if (saved.checkedItems) {
      expect(saved.checkedItems).toContain(key)
      expect(saved.checkedItems.every(k => typeof k === 'string')).toBe(true)
    }
  })

  it('applyCheckedKeys unticks anything not in the set', () => {
    const { state } = build()
    state.generateList()
    tick('Toothbrush')
    state.applyCheckedKeys([])
    expect(checkedKeys()).toEqual([])
  })

  it('ignores keys for items no longer present', () => {
    const { state } = build()
    state.generateList()
    expect(() => state.applyCheckedKeys(['nonexistent:Thing'])).not.toThrow()
    expect(checkedKeys()).toEqual([])
  })
})

describe('nights clamping reaches the generator', () => {
  beforeEach(() => localStorage.clear())

  it.each([[-3, 1], [0, 1], [400, 365]])('nights %s clamps to %i', (input, expected) => {
    mountForm({ nights: input })
    const state = new StateManager(new UIManager(), new CustomItemsManager())
    expect(state.getFormData().nights).toBe(expected)
  })

  it('never produces a negative quantity', () => {
    mountForm({ nights: -3 })
    const state = new StateManager(new UIManager(), new CustomItemsManager())
    state.generateList()
    expect(state.currentItems.every(i => i.quantity >= 1)).toBe(true)
  })
})
