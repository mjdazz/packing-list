// State management
import { loadSavedState, debouncedSaveState } from './storage.js';
import { validateNights } from './validation.js';
import { generatePackingList } from './packingList.js';

export class StateManager {
  constructor(uiManager, customItemsManager = null) {
    this.uiManager = uiManager;
    this.customItemsManager = customItemsManager;
    this.currentItems = [];
  }

  getFormData() {
    return {
      // `parseInt(x) || 3` let -3 through and rewrote 0 to 3, because 0 is falsy.
      nights: validateNights(document.getElementById('nights').value),
      weather: document.getElementById('weather').value,
      beach: document.getElementById('beach').checked,
      sauna: document.getElementById('sauna').checked,
      gym: document.getElementById('gym').checked,
      work_trip: document.getElementById('work_trip').checked,
      hiking: document.getElementById('hiking').checked,
      climbing: document.getElementById('climbing').checked,
      abroad: document.getElementById('abroad').checked,
      flight: document.getElementById('flight').checked,
      fotos: document.getElementById('fotos').checked,
      accommodation: document.getElementById('accommodation').value,
      washing_machine: document.getElementById('washing_machine').checked
    };
  }

  async restoreState() {
    const state = loadSavedState();
    if (!state) return;

    // 1. Restore form inputs
    this.restoreFormInputs(state.formData);

    // 2. Generate list
    this.generateList();

    // 3. Wait for DOM update (fixes race condition - no more 100ms timeout!)
    await this.waitForDOMReady();

    // 4. Restore checkbox states
    this.restoreCheckboxStates(state.checkedItems);
  }

  restoreFormInputs(formData) {
    if (!formData) return;

    if (formData.nights) document.getElementById('nights').value = formData.nights;
    if (formData.weather) document.getElementById('weather').value = formData.weather;
    if (formData.accommodation) document.getElementById('accommodation').value = formData.accommodation;

    const checkboxes = ['beach', 'sauna', 'gym', 'work_trip', 'hiking', 'climbing', 'abroad', 'flight', 'fotos', 'washing_machine'];
    checkboxes.forEach(id => {
      if (formData[id] !== undefined) {
        const element = document.getElementById(id);
        if (element) {
          element.checked = formData[id];
        }
      }
    });
  }

  /** Identity keys of every currently-ticked item. */
  getCheckedKeys() {
    return Array.from(
      document.querySelectorAll('.checkbox-container input[type="checkbox"]')
    )
      .filter(cb => cb.checked)
      .map(cb => cb.dataset.itemKey)
      .filter(Boolean);
  }

  /** Re-tick items by identity. Items no longer in the list are simply absent. */
  applyCheckedKeys(keys) {
    if (!Array.isArray(keys)) return;
    const wanted = new Set(keys);

    document
      .querySelectorAll('.checkbox-container input[type="checkbox"]')
      .forEach(cb => {
        cb.checked = wanted.has(cb.dataset.itemKey);
      });
  }

  restoreCheckboxStates(checkedItems) {
    this.applyCheckedKeys(checkedItems);

    // Ticks are restored onto a freshly generated list, which is in generated
    // order; sink the packed ones so a reload looks like the session did.
    this.uiManager.reorderPackedItems();

    // Update the progress after all checkboxes are set
    this.uiManager.updatePackedCount();
  }

  waitForDOMReady() {
    return new Promise(resolve => {
      // Use double requestAnimationFrame to ensure DOM is fully updated
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });
  }

  generateList() {
    // displayPackingList() clears the list and rebuilds every checkbox
    // unticked. Carry the packed state across by identity so regenerating --
    // from the Generate button, adding a custom item, or switching language --
    // no longer silently wipes the user's progress.
    const checkedBefore = this.getCheckedKeys();

    const formData = this.getFormData();
    this.currentItems = generatePackingList(formData, this.customItemsManager);
    this.uiManager.displayPackingList(this.currentItems, () => {
      this.uiManager.updatePackedCount();
      this.save();
    });

    this.applyCheckedKeys(checkedBefore);
    this.uiManager.reorderPackedItems();
    this.uiManager.updatePackedCount();
  }

  /**
   * Untick everything, keeping the generated list, the trip settings, the custom
   * items and the saved templates. Rows return to generated order, and a category
   * that had auto-collapsed on completion reopens -- updatePackedCount() sees the
   * transition out of 100% and expands it, so that needs no special handling here.
   */
  resetProgress() {
    this.applyCheckedKeys([]);
    this.uiManager.reorderPackedItems();
    this.uiManager.updatePackedCount();
    this.save();
  }

  save() {
    const formData = this.getFormData();
    // Identity keys rather than positions: the list is regenerated from
    // formData on load, so a positional array lands on the wrong items as soon
    // as the generated list changes shape.
    const checkedItems = this.getCheckedKeys();

    const state = {
      formData,
      items: this.currentItems,
      checkedItems
    };

    debouncedSaveState(state);
  }

  setupEventListeners() {
    // Save state on form input changes
    const formInputs = [
      'nights', 'weather', 'accommodation', 'beach', 'sauna', 'gym', 'work_trip',
      'hiking', 'climbing', 'abroad', 'flight', 'fotos', 'washing_machine'
    ];

    formInputs.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('change', () => this.save());
      }
    });

    // Reset button -- clears progress only, so it acts immediately with no confirm
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetProgress());
    }

    // Generate button
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        this.generateList();
        this.save();
      });
    }
  }
}
