import { describe, it, expect } from 'vitest'
import {
  validateNumberInRange, validateNights, validateRequired,
  isValidCategory, validateItemShape, validateTemplateShape, validateStoredArray
} from '../src/js/validation.js'

describe('validateNumberInRange', () => {
  it('clamps below and above the range', () => {
    expect(validateNumberInRange(-3, 1, 365, 3)).toBe(1)
    expect(validateNumberInRange(500, 1, 365, 3)).toBe(365)
  })

  it('keeps 0 distinct from a falsy fallback', () => {
    // `parseInt(x) || fallback` wrongly mapped 0 to the fallback
    expect(validateNumberInRange(0, 0, 10, 7)).toBe(0)
  })

  it('falls back for non-numeric input', () => {
    expect(validateNumberInRange('abc', 1, 365, 3)).toBe(3)
    expect(validateNumberInRange('', 1, 365, 3)).toBe(3)
    expect(validateNumberInRange(null, 1, 365, 3)).toBe(3)
    expect(validateNumberInRange(NaN, 1, 365, 3)).toBe(3)
  })

  it('truncates fractions', () => {
    expect(validateNumberInRange('3.9', 1, 365, 3)).toBe(3)
  })
})

describe('validateNights', () => {
  it.each([
    [-3, 1], [0, 1], [1, 1], [365, 365], [366, 365],
    ['abc', 3], ['', 3], ['7', 7]
  ])('nights %s -> %i', (input, expected) => {
    expect(validateNights(input)).toBe(expected)
  })
})

describe('validateRequired', () => {
  it('rejects blank and non-string values', () => {
    expect(validateRequired('x')).toBe(true)
    expect(validateRequired('   ')).toBe(false)
    expect(validateRequired('')).toBe(false)
    expect(validateRequired(null)).toBe(false)
    expect(validateRequired(5)).toBe(false)
  })
})

describe('isValidCategory', () => {
  it('accepts the known categories only', () => {
    expect(isValidCategory('sauna')).toBe(true)
    expect(isValidCategory('misc')).toBe(true)
    expect(isValidCategory('nonsense')).toBe(false)
    expect(isValidCategory(undefined)).toBe(false)
  })
})

describe('validateItemShape', () => {
  it('repairs a partial item', () => {
    const out = validateItemShape({ name: '  Socks  ' })
    expect(out.name).toBe('Socks')
    expect(out.quantity).toBe(1)
    expect(out.category).toBe('misc')
    expect(typeof out.id).toBe('string')
  })

  it('coerces an unknown category to misc', () => {
    // This is the value that used to be interpolated raw into innerHTML
    expect(validateItemShape({ name: 'x', category: '"><img src=x>' }).category).toBe('misc')
  })

  it('clamps a negative quantity', () => {
    expect(validateItemShape({ name: 'x', quantity: -5 }).quantity).toBe(1)
  })

  it('rejects unusable entries', () => {
    expect(validateItemShape(null)).toBeNull()
    expect(validateItemShape({})).toBeNull()
    expect(validateItemShape({ name: '   ' })).toBeNull()
    expect(validateItemShape([])).toBeNull()
    expect(validateItemShape('string')).toBeNull()
  })
})

describe('validateTemplateShape', () => {
  it('requires a name and formData', () => {
    expect(validateTemplateShape({ name: 'T' })).toBeNull()
    expect(validateTemplateShape({ formData: {} })).toBeNull()
    expect(validateTemplateShape({ name: 'T', formData: {} })).not.toBeNull()
  })

  it('filters unusable custom items inside the template', () => {
    const out = validateTemplateShape({
      name: 'T', formData: {}, customItems: [{ name: 'ok' }, null, {}, 'junk']
    })
    expect(out.customItems).toHaveLength(1)
    expect(out.customItems[0].name).toBe('ok')
  })

  it('defaults customItems to an array when absent or wrong type', () => {
    expect(validateTemplateShape({ name: 'T', formData: {}, customItems: 'x' }).customItems).toEqual([])
  })
})

describe('validateStoredArray', () => {
  it('returns [] for the values JSON.parse accepts but that are not arrays', () => {
    // "null", "{}" and "5" all parse successfully and used to break the app
    for (const raw of ['null', '{}', '5', '"str"', 'true']) {
      expect(validateStoredArray(JSON.parse(raw), validateItemShape)).toEqual([])
    }
  })

  it('drops unusable entries but keeps the good ones', () => {
    const out = validateStoredArray(
      [{ name: 'a' }, null, { nope: 1 }, { name: 'b' }], validateItemShape
    )
    expect(out.map(i => i.name)).toEqual(['a', 'b'])
  })
})
