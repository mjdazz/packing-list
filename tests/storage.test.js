import { describe, it, expect, beforeEach, vi } from 'vitest'
import { loadSavedState, saveState, debounce } from '../src/js/storage.js'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('loadSavedState', () => {
    it('returns null when no data is stored', () => {
      expect(loadSavedState()).toBeNull()
    })

    it('returns valid state', () => {
      const state = {
        version: 2,
        formData: { nights: 3 },
        items: [],
        checkedItems: []
      }
      localStorage.setItem('packingListState', JSON.stringify(state))
      expect(loadSavedState()).toEqual(state)
    })

    it('returns null and clears storage on schema version mismatch', () => {
      const state = {
        version: 999,
        formData: {},
        items: [],
        checkedItems: []
      }
      localStorage.setItem('packingListState', JSON.stringify(state))
      expect(loadSavedState()).toBeNull()
      expect(localStorage.getItem('packingListState')).toBeNull()
    })

    it('returns null and clears storage on corrupted JSON', () => {
      localStorage.setItem('packingListState', '{not valid json')
      expect(loadSavedState()).toBeNull()
      expect(localStorage.getItem('packingListState')).toBeNull()
    })

    it('returns null when structure is invalid', () => {
      const state = { version: 2, formData: 'not an object' }
      localStorage.setItem('packingListState', JSON.stringify(state))
      expect(loadSavedState()).toBeNull()
    })

    it('clears storage when structure is invalid', () => {
      const state = { version: 2, formData: 'not an object' }
      localStorage.setItem('packingListState', JSON.stringify(state))
      loadSavedState()
      expect(localStorage.getItem('packingListState')).toBeNull()
    })

    it('rejects state missing items array', () => {
      const state = { version: 2, formData: {}, checkedItems: [] }
      localStorage.setItem('packingListState', JSON.stringify(state))
      expect(loadSavedState()).toBeNull()
    })

    it('rejects state missing checkedItems array', () => {
      const state = { version: 2, formData: {}, items: [] }
      localStorage.setItem('packingListState', JSON.stringify(state))
      expect(loadSavedState()).toBeNull()
    })
  })

  describe('saveState', () => {
    it('saves state with version and timestamp', () => {
      const state = { formData: { nights: 5 }, items: [], checkedItems: [] }
      saveState(state)
      const saved = JSON.parse(localStorage.getItem('packingListState'))
      expect(saved.version).toBe(2)
      expect(saved.timestamp).toBeDefined()
      expect(saved.formData.nights).toBe(5)
    })

    it('does not mutate the original state object', () => {
      const state = { formData: {}, items: [], checkedItems: [] }
      saveState(state)
      expect(state.version).toBeUndefined()
      expect(state.timestamp).toBeUndefined()
    })

    it('re-throws QuotaExceededError', () => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = () => {
        const error = new DOMException('quota exceeded', 'QuotaExceededError')
        throw error
      }

      const state = { formData: {}, items: [], checkedItems: [] }
      expect(() => saveState(state)).toThrow()

      Storage.prototype.setItem = original
    })

    it('roundtrips: saveState then loadSavedState returns equivalent data', () => {
      const state = {
        formData: { nights: 7, weather: 'cold' },
        items: [{ name: 'test', quantity: 1 }],
        checkedItems: ['clothing:Shirt', 'personal:Toothbrush']
      }
      saveState(state)
      const loaded = loadSavedState()
      expect(loaded.formData).toEqual(state.formData)
      expect(loaded.items).toEqual(state.items)
      expect(loaded.checkedItems).toEqual(state.checkedItems)
      expect(loaded.version).toBe(2)
      expect(loaded.timestamp).toBeGreaterThan(0)
    })
  })

  describe('debounce', () => {
    it('delays function execution', () => {
      vi.useFakeTimers()
      const fn = vi.fn()
      const debounced = debounce(fn, 100)

      debounced()
      expect(fn).not.toHaveBeenCalled()

      vi.advanceTimersByTime(100)
      expect(fn).toHaveBeenCalledOnce()

      vi.useRealTimers()
    })

    it('resets timer on subsequent calls', () => {
      vi.useFakeTimers()
      const fn = vi.fn()
      const debounced = debounce(fn, 100)

      debounced()
      vi.advanceTimersByTime(50)
      debounced()
      vi.advanceTimersByTime(50)
      expect(fn).not.toHaveBeenCalled()

      vi.advanceTimersByTime(50)
      expect(fn).toHaveBeenCalledOnce()

      vi.useRealTimers()
    })

    it('passes arguments to the debounced function', () => {
      vi.useFakeTimers()
      const fn = vi.fn()
      const debounced = debounce(fn, 100)

      debounced('a', 'b')
      vi.advanceTimersByTime(100)
      expect(fn).toHaveBeenCalledWith('a', 'b')

      vi.useRealTimers()
    })
  })
})

describe('schema v2 checkedItems', () => {
  beforeEach(() => localStorage.clear())

  it('rejects the v1 positional boolean array', () => {
    // v1 stored [true, false, true]; those positions cannot be migrated to
    // identity keys, so the state must be discarded rather than misapplied.
    localStorage.setItem('packingListState', JSON.stringify({
      version: 2, formData: {}, items: [], checkedItems: [true, false, true]
    }))
    expect(loadSavedState()).toBeNull()
  })

  it('discards a v1 state outright on version mismatch', () => {
    localStorage.setItem('packingListState', JSON.stringify({
      version: 1, formData: { nights: 5 }, items: [], checkedItems: [true, true]
    }))
    expect(loadSavedState()).toBeNull()
    expect(localStorage.getItem('packingListState')).toBeNull()
  })

  it('accepts an array of identity keys', () => {
    const state = {
      version: 2,
      formData: { nights: 3 },
      items: [],
      checkedItems: ['clothing:Shirt', 'beach:Towel']
    }
    localStorage.setItem('packingListState', JSON.stringify(state))
    expect(loadSavedState().checkedItems).toEqual(['clothing:Shirt', 'beach:Towel'])
  })

  it('rejects a mixed array', () => {
    localStorage.setItem('packingListState', JSON.stringify({
      version: 2, formData: {}, items: [], checkedItems: ['clothing:Shirt', true]
    }))
    expect(loadSavedState()).toBeNull()
  })
})
