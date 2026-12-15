import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { presets, findPreset, PRESET_FLAGS } from '../src/js/presets.js'
import { translations, setLanguage, t } from '../src/js/i18n.js'
import { TemplateManager } from '../src/js/templates.js'

const html = readFileSync('src/index.html', 'utf8')

/** Values offered by a <select> in the real markup. */
function optionValues(selectId) {
  const select = html.match(new RegExp(`<select[^>]*id="${selectId}"[\\s\\S]*?</select>`))[0]
  return [...select.matchAll(/value="([^"]+)"/g)].map(m => m[1])
}

const weathers = optionValues('weather')
const accommodations = optionValues('accommodation')

describe('preset definitions', () => {
  it('ships the four specified trips', () => {
    expect(presets.map(p => p.id)).toEqual(expect.arrayContaining([
      'business-overnight', 'business-gym', 'spa-weekend', 'mountain-hut'
    ]))
  })

  it('has unique ids', () => {
    const ids = presets.map(p => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(presets.map(p => [p.id, p]))('%s targets controls that exist', (_id, preset) => {
    for (const key of Object.keys(preset.formData)) {
      expect(html).toContain(`id="${key}"`)
    }
  })

  it.each(presets.map(p => [p.id, p]))('%s uses valid form values', (_id, preset) => {
    const { nights, weather, accommodation } = preset.formData
    expect(nights).toBeGreaterThanOrEqual(1)
    expect(nights).toBeLessThanOrEqual(365)
    expect(weathers).toContain(weather)
    expect(accommodations).toContain(accommodation)
  })

  it('states every activity flag explicitly, so a load is not order-dependent', () => {
    for (const preset of presets) {
      for (const flag of PRESET_FLAGS) {
        expect(typeof preset.formData[flag]).toBe('boolean')
      }
    }
  })

  it('resolves every name in both languages', () => {
    const missing = presets
      .map(p => p.nameKey)
      .filter(k => !translations.en[k] || !translations.de[k])
    expect(missing).toEqual([])
  })

  it('is frozen, so a caller cannot rewrite a preset', () => {
    expect(Object.isFrozen(presets)).toBe(true)
    expect(Object.isFrozen(presets[0].formData)).toBe(true)
  })

  it('findPreset resolves by id and misses cleanly', () => {
    expect(findPreset('mountain-hut').formData.nights).toBe(7)
    expect(findPreset('nope')).toBeUndefined()
  })
})

describe('the specified trips', () => {
  const expected = {
    'business-overnight': { nights: 1, accommodation: 'hotel' },
    'business-gym': { nights: 2, accommodation: 'hotel', gym: true },
    'spa-weekend': { nights: 3, sauna: true },
    'mountain-hut': { nights: 7, accommodation: 'mountain_cabin' }
  }

  it.each(Object.entries(expected))('%s matches its brief', (id, fields) => {
    expect(findPreset(id).formData).toMatchObject(fields)
  })
})

describe('rendering and loading presets', () => {
  function mount() {
    document.body.innerHTML = `
      <button id="languageToggle"><span class="en"></span><span class="de"></span></button>
      <input type="number" id="nights" value="3">
      <select id="weather">
        ${weathers.map(v => `<option value="${v}">${v}</option>`).join('')}
      </select>
      <select id="accommodation">
        ${accommodations.map(v => `<option value="${v}">${v}</option>`).join('')}
      </select>
      ${PRESET_FLAGS.map(id => `<input type="checkbox" id="${id}">`).join('')}
      <input id="templateName"><button id="saveTemplateBtn"></button>
      <div id="presetList"></div>
      <div id="templateList"></div>`
    window.appState = {}
  }

  beforeEach(() => {
    localStorage.clear()
    mount()
  })

  it('renders one load-only button per preset', () => {
    new TemplateManager().renderPresetList()
    const buttons = document.querySelectorAll('#presetList .load-preset')
    expect(buttons).toHaveLength(presets.length)
    // Nothing is stored, so there is nothing to delete.
    expect(document.querySelectorAll('#presetList .delete-template')).toHaveLength(0)
  })

  it('labels presets through .i18n spans so a language switch retranslates them', () => {
    new TemplateManager().renderPresetList()

    const labelFor = id => document
      .querySelector(`.load-preset[data-id="${id}"] .i18n`).textContent

    expect(labelFor('mountain-hut')).toBe(translations.en.presetMountainHut)
    setLanguage('de')
    expect(labelFor('mountain-hut')).toBe(translations.de.presetMountainHut)
    setLanguage('en')
    expect(labelFor('mountain-hut')).toBe(translations.en.presetMountainHut)
  })

  it('applies a preset to the form when its button is clicked', () => {
    const manager = new TemplateManager()
    manager.renderPresetList()

    document.querySelector('.load-preset[data-id="mountain-hut"]').click()

    expect(document.getElementById('nights').value).toBe('7')
    expect(document.getElementById('weather').value).toBe('cold')
    expect(document.getElementById('accommodation').value).toBe('mountain_cabin')
    expect(document.getElementById('hiking').checked).toBe(true)
    expect(document.getElementById('gym').checked).toBe(false)
  })

  it('clears flags left over from a previous preset', () => {
    const manager = new TemplateManager()
    manager.loadTemplate('beach-holiday')
    expect(document.getElementById('beach').checked).toBe(true)

    manager.loadTemplate('business-overnight')
    expect(document.getElementById('beach').checked).toBe(false)
    expect(document.getElementById('flight').checked).toBe(false)
  })

  it('does not write presets into stored templates', () => {
    const manager = new TemplateManager()
    manager.renderPresetList()
    manager.loadTemplate('spa-weekend')

    expect(manager.templates).toEqual([])
    expect(localStorage.getItem('packingListTemplates')).toBeNull()
  })

  it('leaves presets alone when a template is deleted', () => {
    const manager = new TemplateManager()
    manager.deleteTemplate('mountain-hut')
    expect(findPreset('mountain-hut')).toBeDefined()
    expect(manager.loadTemplate('mountain-hut')).toBe(true)
  })

  it('reports an unknown id rather than throwing', () => {
    expect(new TemplateManager().loadTemplate('not-a-preset')).toBe(false)
  })

  it('translates the load toast', () => {
    expect(t('templateLoaded', 'de')).toBe(translations.de.templateLoaded)
    expect(translations.de.templateLoaded).not.toBe(translations.en.templateLoaded)
  })
})
