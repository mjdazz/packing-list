// Custom items management
import { escapeHtml } from './escapeHtml.js';
import { t } from './i18n.js';
import { validateItemShape, validateStoredArray } from './validation.js';

export class CustomItemsManager {
  constructor() {
    this.customItems = this.loadFromStorage();
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem('customPackingItems');
      if (!raw) return [];

      // The try/catch alone only covered JSON.parse throwing: "null", "{}" and
      // "5" all parse successfully and used to leave a non-array here, after
      // which render() and addItem() threw and the feature was dead for good.
      const parsed = JSON.parse(raw);
      const items = validateStoredArray(parsed, validateItemShape);

      // Write back once if anything was dropped or repaired, so the bad data
      // does not have to be re-validated on every load.
      const before = Array.isArray(parsed) ? parsed.length : -1;
      if (items.length !== before) this.persist(items);

      return items;
    } catch (e) {
      console.error('Error loading custom items:', e);
      localStorage.removeItem('customPackingItems');
      return [];
    }
  }

  persist(items) {
    try {
      localStorage.setItem('customPackingItems', JSON.stringify(items));
    } catch (e) {
      console.error('Error saving custom items:', e);
    }
  }

  save() {
    this.persist(this.customItems);
  }

  addItem(name, quantity, category) {
    const item = {
      id: crypto.randomUUID(),
      name: name.trim(),
      quantity: parseInt(quantity) || 1,
      category: category || 'misc',
      isCustom: true,
      createdAt: Date.now()
    };

    this.customItems = [...this.customItems, item];
    this.save();
    this.render();
    return item;
  }

  editItem(id, updates) {
    if (!this.customItems.some(i => i.id === id)) return false;

    // Replace rather than Object.assign onto the stored object, and allow-list
    // the updatable fields -- the old version let a caller rewrite `id`.
    const { name, quantity, category } = updates;
    this.customItems = this.customItems.map(item =>
      item.id === id
        ? validateItemShape({
          ...item,
          ...(name !== undefined ? { name } : {}),
          ...(quantity !== undefined ? { quantity } : {}),
          ...(category !== undefined ? { category } : {}),
          updatedAt: Date.now()
        }) ?? item
        : item
    );

    this.save();
    this.render();
    return true;
  }

  deleteItem(id) {
    this.customItems = this.customItems.filter(i => i.id !== id);
    this.save();
    this.render();
  }

  getAll() {
    return this.customItems;
  }

  /**
   * Replace the whole collection. Exposed so TemplateManager no longer has to
   * assign to `.customItems` and push into it from outside.
   */
  setItems(items) {
    this.customItems = validateStoredArray(items, validateItemShape);
    this.save();
    this.render();
  }

  /** Add items that are not already present by name (case-insensitive). */
  mergeItems(items) {
    const existing = new Set(this.customItems.map(i => i.name.toLowerCase()));
    const additions = validateStoredArray(items, validateItemShape)
      .filter(item => !existing.has(item.name.toLowerCase()))
      .map(item => ({ ...item, id: crypto.randomUUID() }));

    this.customItems = [...this.customItems, ...additions];
    this.save();
    this.render();
    return additions.length;
  }

  render() {
    const container = document.getElementById('customItemsList');
    if (!container) return;

    if (!this.customItems.length) {
      container.innerHTML =
        `<p class="text-sm text-gray-500 italic">${escapeHtml(t('noCustomItems'))}</p>`;
      return;
    }

    container.innerHTML = this.customItems.map(item => `
      <div class="flex items-center justify-between p-3 bg-white rounded border border-gray-200">
        <span class="text-sm text-gray-700">
          ${escapeHtml(item.name)}
          ${item.quantity > 1 ? `<span class="text-gray-500">(${escapeHtml(item.quantity)})</span>` : ''}
          <span class="text-xs text-gray-400 ml-2">${escapeHtml(item.category)}</span>
        </span>
        <div class="flex gap-2">
          <button
            class="edit-custom-item text-sm text-blue-600 hover:text-blue-800 focus:outline-none focus:underline"
            data-id="${escapeHtml(item.id)}"
            aria-label="${escapeHtml(t('srEditItem'))} ${escapeHtml(item.name)}"
          >
            ${escapeHtml(t('editButton'))}
          </button>
          <button
            class="delete-custom-item text-sm text-red-600 hover:text-red-800 focus:outline-none focus:underline"
            data-id="${escapeHtml(item.id)}"
            aria-label="${escapeHtml(t('srDeleteItem'))} ${escapeHtml(item.name)}"
          >
            ${escapeHtml(t('deleteItemButton'))}
          </button>
        </div>
      </div>
    `).join('');

    this.attachItemEventListeners();
  }

  init() {
    const form = document.getElementById('customItemForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('customItemName').value;
      const qty = document.getElementById('customItemQty').value;
      const category = document.getElementById('customItemCategory').value;

      if (name.trim()) {
        this.addItem(name, qty, category);
        form.reset();
        document.getElementById('customItemQty').value = '1';

        // Regenerate packing list to include new item
        if (window.generatePackingList) {
          window.generatePackingList();
        }
      }
    });

    // Initial render
    this.render();
  }

  attachItemEventListeners() {
    document.querySelectorAll('.delete-custom-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        if (confirm(t('confirmDeleteItem'))) {
          this.deleteItem(id);

          // Regenerate list
          if (window.generatePackingList) {
            window.generatePackingList();
          }
        }
      });
    });

    document.querySelectorAll('.edit-custom-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        const item = this.customItems.find(i => i.id === id);
        if (item) {
          // Simple inline edit - could be enhanced with modal
          const newName = prompt(t('editItemPrompt'), item.name);
          if (newName && newName.trim()) {
            this.editItem(id, { name: newName.trim() });

            // Regenerate list
            if (window.generatePackingList) {
              window.generatePackingList();
            }
          }
        }
      });
    });
  }
}
