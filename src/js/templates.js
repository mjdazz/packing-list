// Template management
import { notify } from './notifications.js';
import { escapeHtml } from './escapeHtml.js';
import { t } from './i18n.js';
import { validateTemplateShape, validateStoredArray } from './validation.js';
import { presets, findPreset } from './presets.js';

export class TemplateManager {
  constructor() {
    this.templates = this.loadTemplates();
  }

  loadTemplates() {
    try {
      const raw = localStorage.getItem('packingListTemplates');
      if (!raw) return [];

      // Same gap as customPackingItems had: a stored "null"/"{}"/"5" parses
      // fine and used to leave a non-array, breaking the whole feature.
      const parsed = JSON.parse(raw);
      const templates = validateStoredArray(parsed, validateTemplateShape);

      const before = Array.isArray(parsed) ? parsed.length : -1;
      if (templates.length !== before) {
        this.templates = templates;
        this.save();
      }

      return templates;
    } catch (e) {
      console.error('Error loading templates:', e);
      localStorage.removeItem('packingListTemplates');
      return [];
    }
  }

  save() {
    try {
      localStorage.setItem('packingListTemplates', JSON.stringify(this.templates));
    } catch (e) {
      console.error('Error saving templates:', e);
    }
  }

  saveTemplate(name) {
    // Capture current form state
    const formData = {
      nights: document.getElementById('nights').value,
      weather: document.getElementById('weather').value,
      accommodation: document.getElementById('accommodation').value,
      beach: document.getElementById('beach').checked,
      sauna: document.getElementById('sauna').checked,
      gym: document.getElementById('gym').checked,
      work_trip: document.getElementById('work_trip').checked,
      hiking: document.getElementById('hiking').checked,
      climbing: document.getElementById('climbing').checked,
      abroad: document.getElementById('abroad').checked,
      flight: document.getElementById('flight').checked,
      fotos: document.getElementById('fotos').checked,
      washing_machine: document.getElementById('washing_machine').checked
    };

    // Get custom items
    const customItems = window.appState.customItemsManager
      ? window.appState.customItemsManager.getAll()
      : [];

    // Capture checklist state as identity keys, matching packingListState v2.
    // A positional array landed on the wrong items as soon as the generated
    // list changed shape.
    const checklistState = window.appState.stateManager
      ? window.appState.stateManager.getCheckedKeys()
      : [];

    const template = {
      id: crypto.randomUUID(),
      name: name.trim(),
      formData,
      customItems: JSON.parse(JSON.stringify(customItems)), // Deep clone
      checklistState,
      createdAt: Date.now()
    };

    this.templates = [...this.templates, template];
    this.save();
    this.renderTemplateList();

    return template;
  }

  /** A saved template, or one of the built-in presets. */
  findById(id) {
    return this.templates.find(t => t.id === id) || findPreset(id);
  }

  loadTemplate(id) {
    const template = this.findById(id);
    if (!template) return false;

    // Restore form inputs
    Object.entries(template.formData).forEach(([key, value]) => {
      const element = document.getElementById(key);
      if (element) {
        if (element.type === 'checkbox') {
          element.checked = value;
        } else {
          element.value = value;
        }
      }
    });

    // Merge the template's custom items into the existing ones. This used to
    // assign `customItems = []` and then save(), which erased every custom item
    // the user had accumulated, with no confirmation and no way back.
    if (template.customItems && window.appState.customItemsManager) {
      window.appState.customItemsManager.mergeItems(template.customItems);
    }

    // Regenerate packing list
    if (window.generatePackingList) {
      window.generatePackingList();
    }

    // Persist the restored form state. Programmatic .value/.checked assignment
    // fires no change event, so without this the next reload restored the
    // pre-template formData and the template appeared to silently unload.
    if (window.appState.stateManager) {
      window.appState.stateManager.save();
    }

    // Restore checklist state. Uses the same double-rAF wait as
    // StateManager.waitForDOMReady() rather than the old setTimeout(100) race.
    if (template.checklistState) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (window.appState.stateManager) {
          window.appState.stateManager.applyCheckedKeys(template.checklistState);
        }

        // Update packed count
        if (window.appState && window.appState.uiManager) {
          window.appState.uiManager.updatePackedCount();
        }
      }));
    }

    return true;
  }

  deleteTemplate(id) {
    this.templates = this.templates.filter(t => t.id !== id);
    this.save();
    this.renderTemplateList();
  }

  /**
   * Built-in presets: load-only, with no date and no delete button, since there is
   * nothing stored to delete. The label is a `.i18n` span rather than raw text, so
   * setLanguage() re-translates it in place on the next switch -- it re-queries
   * `.i18n` from the live document, so nothing has to be re-rendered.
   */
  renderPresetList() {
    const container = document.getElementById('presetList');
    if (!container) return;

    container.innerHTML = presets.map(p => `
      <button
        class="load-preset w-full text-left text-sm px-3 py-2 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
        data-id="${escapeHtml(p.id)}"
        aria-label="${escapeHtml(t('srLoadTemplate'))} ${escapeHtml(t(p.nameKey))}"
      >
        <span class="i18n" data-key="${escapeHtml(p.nameKey)}">${escapeHtml(t(p.nameKey))}</span>
      </button>
    `).join('');

    container.querySelectorAll('.load-preset').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (this.loadTemplate(e.currentTarget.dataset.id)) {
          notify.success(t('templateLoaded'));
        }
      });
    });
  }

  renderTemplateList() {
    const container = document.getElementById('templateList');
    if (!container) return;

    if (!this.templates.length) {
      container.innerHTML =
        `<p class="text-sm text-gray-500 italic">${escapeHtml(t('noSavedTemplates'))}</p>`;
      return;
    }

    const html = [...this.templates]
      // Copy first: sort() is in-place, so rendering used to reorder the
      // canonical array, which the next save() then persisted. A template
      // without createdAt also made the comparator return NaN.
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .map(template => `
        <div class="p-3 bg-gray-50 rounded border border-gray-200">
          <div class="mb-2">
            <p class="text-sm font-medium text-gray-700">${escapeHtml(template.name)}</p>
            <p class="text-xs text-gray-500">${new Date(template.createdAt).toLocaleDateString()}</p>
          </div>
          <div class="flex gap-2">
            <button
              class="load-template flex-1 text-sm px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
              style="background-color: #16a34a; color: white;"
              data-id="${escapeHtml(template.id)}"
              aria-label="${escapeHtml(t('srLoadTemplate'))} ${escapeHtml(template.name)}"
              onmouseover="this.style.backgroundColor='#15803d'"
              onmouseout="this.style.backgroundColor='#16a34a'"
            >
              ${escapeHtml(t('loadButton'))}
            </button>
            <button
              class="delete-template text-sm px-3 py-2 rounded focus:outline-none focus:ring-2 focus:ring-red-500"
              style="background-color: #dc2626; color: white;"
              data-id="${escapeHtml(template.id)}"
              aria-label="${escapeHtml(t('srDeleteTemplate'))} ${escapeHtml(template.name)}"
              onmouseover="this.style.backgroundColor='#b91c1c'"
              onmouseout="this.style.backgroundColor='#dc2626'"
            >
              ${escapeHtml(t('deleteButton'))}
            </button>
          </div>
        </div>
      `).join('');

    container.innerHTML = html;

    this.attachTemplateEventListeners();
  }

  init() {
    // Save template button
    const saveBtn = document.getElementById('saveTemplateBtn');
    const templateNameInput = document.getElementById('templateName');

    if (saveBtn && templateNameInput) {
      saveBtn.addEventListener('click', () => {
        const name = templateNameInput.value.trim();
        if (name) {
          this.saveTemplate(name);
          templateNameInput.value = '';
          notify.success(t('templateSaved'));
        } else {
          notify.error(t('templateNameRequired'));
        }
      });

      // Allow Enter key to save
      templateNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveBtn.click();
        }
      });
    }

    // Initial render
    this.renderPresetList();
    this.renderTemplateList();
  }

  attachTemplateEventListeners() {
    const loadButtons = document.querySelectorAll('.load-template');
    const deleteButtons = document.querySelectorAll('.delete-template');

    loadButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        if (this.loadTemplate(id)) {
          notify.success(t('templateLoaded'));
        }
      });
    });

    deleteButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        const template = this.templates.find(t => t.id === id);
        if (template && confirm(`${t('confirmDeleteTemplate')} "${template.name}"`)) {
          this.deleteTemplate(id);
          notify.success(t('templateDeleted'));
        }
      });
    });
  }
}
