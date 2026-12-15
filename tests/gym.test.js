import { describe, it, expect } from 'vitest'
import { generatePackingList, categoryTranslations } from '../src/js/packingList.js'
import { translations } from '../src/js/i18n.js'

function form(overrides = {}) {
  return {
    nights: 3, weather: 'medium', beach: false, sauna: false, gym: false,
    work_trip: false,
    hiking: false, climbing: false, abroad: false, flight: false, fotos: false,
    accommodation: 'hotel', washing_machine: false, ...overrides
  }
}

const names = items => items.map(i => i.name)
const find = (items, name) => items.filter(i => i.name === name)

describe('Gym option', () => {
  it('adds nothing when unchecked', () => {
    const items = generatePackingList(form(), null)
    expect(names(items)).not.toContain('Sportswear')
    expect(names(items)).not.toContain('Sport shoes')
  })

  it('adds all five items when checked alone', () => {
    const items = names(generatePackingList(form({ gym: true }), null))
    expect(items).toContain('Sportswear')
    expect(items).toContain('Sport shoes')
    expect(items).toContain('Sport headphones')
    expect(items).toContain('Sauna towel')
    expect(items).toContain('Slippers')
  })

  it('keeps sport headphones distinct from the general-purpose pair', () => {
    const items = names(generatePackingList(form({ gym: true }), null))
    // Electronics always packs 'Headphones'; these are a separate item, not a
    // rename, so both must survive de-duplication.
    expect(items).toContain('Sport headphones')
    expect(items).toContain('Headphones')
  })

  it('files its own items under the Gym category', () => {
    const items = generatePackingList(form({ gym: true }), null)
    for (const name of ['Sportswear', 'Sport shoes', 'Sport headphones']) {
      expect(find(items, name)[0].category).toBe('gym')
    }
  })

  it('exposes a translated Gym category label', () => {
    expect(categoryTranslations.gym).toBe('categoryGym')
    expect(translations.en.categoryGym).toBe('Gym')
    expect(translations.de.categoryGym).toBe('Fitnessstudio')
  })
})

describe('Gym and Sauna do not duplicate shared items', () => {
  const both = () => generatePackingList(form({ gym: true, sauna: true }), null)

  it.each(['Sauna towel', 'Slippers'])('lists %s exactly once', (name) => {
    expect(find(both(), name)).toHaveLength(1)
  })

  it('keeps shared items under Sauna, the more specific context', () => {
    const items = both()
    expect(find(items, 'Sauna towel')[0].category).toBe('sauna')
    expect(find(items, 'Slippers')[0].category).toBe('sauna')
  })

  it('still contributes the gym-only items', () => {
    const items = names(both())
    expect(items).toContain('Sportswear')
    expect(items).toContain('Sport shoes')
  })

  it('produces no duplicate names anywhere in the list', () => {
    const all = names(both())
    expect(new Set(all).size).toBe(all.length)
  })

  it('has no duplicates across every activity combination', () => {
    const flags = ['beach', 'sauna', 'gym', 'work_trip', 'hiking', 'climbing', 'abroad', 'flight', 'fotos']
    for (let mask = 0; mask < (1 << flags.length); mask += 37) {
      const overrides = Object.fromEntries(
        flags.map((f, i) => [f, Boolean(mask & (1 << i))])
      )
      const all = names(generatePackingList(form(overrides), null))
      expect(new Set(all).size, `duplicates with ${JSON.stringify(overrides)}`)
        .toBe(all.length)
    }
  })
})

describe('Gym with a colliding custom item', () => {
  it('does not duplicate a custom item named like a gym item', () => {
    const customItemsManager = {
      getAll: () => [{ id: 'c1', name: 'Sportswear', quantity: 1, category: 'misc' }]
    }
    const items = generatePackingList(form({ gym: true }), customItemsManager)
    expect(find(items, 'Sportswear')).toHaveLength(1)
  })
})

describe('pluralisation reaches authored plural strings', () => {
  // 10 nights without a washing machine -> Math.ceil(10/5) = 2 of each
  const items = () => generatePackingList(
    form({ nights: 10, weather: 'medium', washing_machine: false }), null
  )

  it('uses "Pairs of shorts", not the singular', () => {
    const all = names(items())
    // The old rule derived `pairOfShortss`, which does not exist, so the
    // authored `pairsOfShorts` string was unreachable.
    expect(all).toContain(translations.en.pairsOfShorts)
    expect(all).not.toContain(translations.en.pairOfShorts)
  })

  it('uses "Pairs of pants", not the singular', () => {
    const all = names(items())
    expect(all).toContain(translations.en.pairsOfPants)
    expect(all).not.toContain(translations.en.pairOfPants)
  })

  it('still uses the singular at quantity 1', () => {
    const all = names(generatePackingList(form({ nights: 3 }), null))
    expect(all).toContain(translations.en.pairOfShorts)
    expect(all).not.toContain(translations.en.pairsOfShorts)
  })

  it('falls back to key + s where that plural exists', () => {
    const all = names(items())
    expect(all).toContain(translations.en.shirts)
  })
})

describe('earplugs are not filed under Accommodation on a flight', () => {
  it('produces no Accommodation section for flight + hotel', () => {
    const items = generatePackingList(form({ flight: true, accommodation: 'hotel' }), null)
    // Previously earplugs were added as 'accommodation', rendering a section
    // that contained nothing else.
    expect(items.filter(i => i.category === 'accommodation')).toHaveLength(0)
    expect(find(items, translations.en.earplugs)[0].category).toBe('travel')
  })
})
