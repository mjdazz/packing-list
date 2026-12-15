import { describe, it, expect } from 'vitest'
import { generatePackingList, categoryTranslations } from '../src/js/packingList.js'
import { translations } from '../src/js/i18n.js'
import { presets, findPreset, PRESET_FLAGS } from '../src/js/presets.js'

function form(overrides = {}) {
  return {
    nights: 3, weather: 'medium', beach: false, sauna: false, gym: false,
    work_trip: false, hiking: false, climbing: false, abroad: false,
    flight: false, fotos: false, accommodation: 'hotel', washing_machine: false,
    ...overrides
  }
}

const names = items => items.map(i => i.name)
const find = (items, name) => items.filter(i => i.name === name)

const WORK_ITEMS = ['Work notebook', 'Meeting headphones', 'Work phone', 'Access badge']

describe('Work trip option', () => {
  it('adds nothing when unchecked', () => {
    const items = names(generatePackingList(form(), null))
    for (const name of WORK_ITEMS) {
      expect(items).not.toContain(name)
    }
  })

  it('adds all four items when checked', () => {
    const items = names(generatePackingList(form({ work_trip: true }), null))
    for (const name of WORK_ITEMS) {
      expect(items).toContain(name)
    }
  })

  it('files them under the Work category', () => {
    const items = generatePackingList(form({ work_trip: true }), null)
    for (const name of WORK_ITEMS) {
      expect(find(items, name)[0].category).toBe('work')
    }
  })

  it('exposes a translated Work category label', () => {
    expect(categoryTranslations.work).toBe('categoryWork')
    expect(translations.en.categoryWork).toBe('💼 Work')
    expect(translations.de.categoryWork).toBe('💼 Arbeit')
  })

  it('translates every item and the toggle label in both languages', () => {
    const keys = ['workNotebook', 'meetingHeadphones', 'workPhone', 'accessBadge', 'workTrip']
    const missing = keys.filter(k => !translations.en[k] || !translations.de[k])
    expect(missing).toEqual([])
  })

  it('produces a Work section only when the option is on', () => {
    const sections = fd => new Set(generatePackingList(fd, null).map(i => i.category))
    expect(sections(form())).not.toContain('work')
    expect(sections(form({ work_trip: true }))).toContain('work')
  })
})

describe('work devices sit alongside the personal ones', () => {
  // This is a deliberate product decision, not an accident of de-duplication:
  // Electronics always packs a notebook, headphones and a phone, and the work
  // items do not replace them. Locked in so changing it has to be deliberate.
  const items = () => names(generatePackingList(form({ work_trip: true }), null))

  it.each([
    ['Notebook', 'Work notebook'],
    ['Phone', 'Work phone'],
    ['Headphones', 'Meeting headphones']
  ])('keeps both %s and %s', (personal, work) => {
    const all = items()
    expect(all).toContain(personal)
    expect(all).toContain(work)
  })
})

describe('Work trip combined with other options', () => {
  it('lists three distinct kinds of headphones with Gym on', () => {
    const items = names(generatePackingList(form({ work_trip: true, gym: true }), null))
    expect(items).toContain('Headphones')
    expect(items).toContain('Sport headphones')
    expect(items).toContain('Meeting headphones')
  })

  it('produces no duplicate names across every activity combination', () => {
    const flags = ['beach', 'sauna', 'gym', 'work_trip', 'hiking', 'climbing', 'abroad', 'flight', 'fotos']
    for (let mask = 0; mask < (1 << flags.length); mask += 41) {
      const overrides = Object.fromEntries(
        flags.map((f, i) => [f, Boolean(mask & (1 << i))])
      )
      const all = names(generatePackingList(form(overrides), null))
      expect(new Set(all).size, `duplicates with ${JSON.stringify(overrides)}`)
        .toBe(all.length)
    }
  })

  it('does not duplicate a custom item named like a work item', () => {
    const customItemsManager = {
      getAll: () => [{ id: 'c1', name: 'Work phone', quantity: 1, category: 'misc' }]
    }
    const items = generatePackingList(form({ work_trip: true }), customItemsManager)
    expect(find(items, 'Work phone')).toHaveLength(1)
  })
})

describe('the flag is wired into every list that tracks it', () => {
  it('is a preset flag, so all presets state it explicitly', () => {
    expect(PRESET_FLAGS).toContain('work_trip')
    for (const preset of presets) {
      expect(typeof preset.formData.work_trip).toBe('boolean')
    }
  })

  it('is enabled by both business presets and no others', () => {
    const enabled = presets.filter(p => p.formData.work_trip).map(p => p.id)
    expect(enabled.sort()).toEqual(['business-gym', 'business-overnight'])
  })

  it('actually produces work items when a business preset is loaded', () => {
    const items = names(generatePackingList(
      form(findPreset('business-overnight').formData), null
    ))
    for (const name of WORK_ITEMS) {
      expect(items).toContain(name)
    }
  })
})
