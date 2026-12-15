import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { translations, setLanguage, t } from '../src/js/i18n.js'

// vitest root is the repo root (see vitest.config.js); import.meta.url is not a
// file: URL under the jsdom environment.
const html = readFileSync('src/index.html', 'utf8')

describe('translation tables', () => {
  it('en and de expose the same keys', () => {
    const en = Object.keys(translations.en).sort()
    const de = Object.keys(translations.de).sort()
    expect(de).toEqual(en)
  })

  it('every data-key in index.html resolves in both languages', () => {
    const keys = [...html.matchAll(/data-key="([^"]+)"/g)].map(m => m[1])
    expect(keys.length).toBeGreaterThan(0)
    const missing = keys.filter(k => !translations.en[k] || !translations.de[k])
    expect(missing).toEqual([])
  })

  it('every data-i18n option key resolves in both languages', () => {
    const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1])
    expect(keys.length).toBeGreaterThan(0)
    const missing = keys.filter(k => !translations.en[k] || !translations.de[k])
    expect(missing).toEqual([])
  })
})

describe('weather option icons', () => {
  const ICONS = { weatherWarm: '☀️', weatherMedium: '🌤️', weatherCold: '❄️' }

  it.each(Object.entries(ICONS))('%s keeps its icon in both languages', (key, icon) => {
    expect(translations.en[key].startsWith(icon)).toBe(true)
    expect(translations.de[key].startsWith(icon)).toBe(true)
  })

  it('survives repeated language switching in the DOM', () => {
    document.body.innerHTML = `
      <button id="languageToggle"><span class="en"></span><span class="de"></span></button>
      <select id="weather">
        <option value="warm" data-i18n="weatherWarm">☀️ Warm</option>
        <option value="medium" data-i18n="weatherMedium">🌤️ Medium</option>
        <option value="cold" data-i18n="weatherCold">❄️ Cold</option>
      </select>`

    for (const lang of ['de', 'en', 'de', 'en']) {
      setLanguage(lang)
      const opts = [...document.querySelectorAll('#weather option')]
      expect(opts[0].textContent.startsWith('☀️')).toBe(true)
      expect(opts[1].textContent.startsWith('🌤️')).toBe(true)
      // ❄️ is U+2744, which the old emoji regex silently dropped
      expect(opts[2].textContent.startsWith('❄️')).toBe(true)
    }
  })
})

describe('language toggle aria-hidden', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button id="languageToggle">
        <span class="en" aria-hidden="false">🇩🇪 DE</span>
        <span class="de hidden" aria-hidden="true">🇬🇧 EN</span>
      </button>`
  })

  it('keeps aria-hidden in step with visibility', () => {
    setLanguage('de')
    const en = document.querySelector('#languageToggle .en')
    const de = document.querySelector('#languageToggle .de')
    expect(de.classList.contains('hidden')).toBe(false)
    expect(de.getAttribute('aria-hidden')).toBe('false')
    expect(en.classList.contains('hidden')).toBe(true)
    expect(en.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('t()', () => {
  it('falls back to English then to the key itself', () => {
    expect(t('weatherCold', 'de')).toBe('❄️ Kalt')
    expect(t('definitelyMissingKey', 'de')).toBe('definitelyMissingKey')
  })
})

describe('element labelling by tag', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button id="languageToggle"><span class="en"></span><span class="de"></span></button>
      <button id="generateBtn" class="i18n" data-key="generateButton">
        ✨ Generate Packing List ✨
      </button>
      <input id="submitInput" class="i18n" type="submit" data-key="saveButton" value="Save" />
      <input id="textInput" class="i18n" type="text" data-key="templateNamePlaceholder" />`
  })

  it('labels a <button> by its text content, not its value', () => {
    // .value on a <button> is its form-submission value, not its label. Routing
    // buttons there left the main call-to-action permanently English.
    setLanguage('de')
    expect(document.getElementById('generateBtn').textContent.trim())
      .toBe(translations.de.generateButton)

    setLanguage('en')
    expect(document.getElementById('generateBtn').textContent.trim())
      .toBe(translations.en.generateButton)
  })

  it('still labels <input type="submit"> by value', () => {
    setLanguage('de')
    expect(document.getElementById('submitInput').value).toBe(translations.de.saveButton)
  })

  it('still sets the placeholder on a text input', () => {
    setLanguage('de')
    expect(document.getElementById('textInput').placeholder)
      .toBe(translations.de.templateNamePlaceholder)
  })
})
