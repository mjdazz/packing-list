// UI rendering and DOM manipulation
import { translations, t } from './i18n.js';
import { categoryTranslations } from './packingList.js';
import { escapeHtml } from './escapeHtml.js';

export class UIManager {
  constructor() {
    this.elements = {};
    // Which categories were at 100% on the previous update. Auto-collapse fires
    // only on the transition into completion, so a category the user reopens by
    // hand is not slammed shut again on the next tick.
    this.completedCategories = new Set();
    this.cacheElements();
  }

  cacheElements() {
    this.elements = {
      generateBtn: document.getElementById('generateBtn'),
      packingList: document.getElementById('packingList'),
      packedCount: document.getElementById('packedCount'),
      totalCount: document.getElementById('totalCount'),
      progressBar: document.getElementById('progressBar'),
      progressTrack: document.getElementById('progressTrack'),
      progressFill: document.getElementById('progressFill'),
      packingStatusAnnouncement: document.getElementById('packingStatusAnnouncement')
    };
  }

  displayPackingList(items, onCheckboxChange) {
    // Clear the current packing list
    this.elements.packingList.innerHTML = '';

    // Get current language
    const lang = document.documentElement.lang || 'en';

    // Group items by category
    const categories = items.reduce((acc, item) => ({
      ...acc,
      [item.category]: [...(acc[item.category] || []), item]
    }), {});

    // A rebuild invalidates every remembered completion state: the sections below
    // are brand new and expanded, so the next updatePackedCount() has to be free to
    // re-collapse the ones that are still finished.
    this.completedCategories = new Set();

    // Create a section for each category
    Object.entries(categories).forEach(([category, categoryItems], categoryIndex) => {
      const categorySection = document.createElement('div');
      categorySection.className = 'mb-6 packing-category';

      const categoryTitle = document.createElement('h3');
      categoryTitle.className = 'text-lg font-semibold text-gray-800 mb-3 border-b pb-1';

      // Use translated category name
      const translationKey = categoryTranslations[category] || category;
      const translatedCategory = translations[lang]?.[translationKey] ||
        (category.charAt(0).toUpperCase() + category.slice(1));

      // Index-based, never the raw category: a category string can originate from
      // stored custom-item data and is not guaranteed to be a valid id.
      const itemsListId = `category-items-${categoryIndex}`;

      // Standard accordion shape -- a button inside the heading, so the section
      // keeps its place in the document outline.
      const categoryToggle = document.createElement('button');
      categoryToggle.type = 'button';
      categoryToggle.className =
        'category-toggle w-full flex items-center gap-2 text-left focus:outline-none';
      categoryToggle.setAttribute('aria-expanded', 'true');
      categoryToggle.setAttribute('aria-controls', itemsListId);

      const chevron = document.createElement('span');
      chevron.className = 'category-chevron text-gray-400';
      chevron.setAttribute('aria-hidden', 'true');
      chevron.textContent = '▾';

      const check = document.createElement('span');
      check.className = 'category-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = '✓';

      const categoryName = document.createElement('span');
      categoryName.className = 'category-name';
      categoryName.textContent = translatedCategory;

      // Announced as "Clothing, complete" once the category is finished; the
      // chevron and tick are decorative and hidden from assistive tech.
      const completeNote = document.createElement('span');
      completeNote.className = 'sr-only category-complete-note';
      completeNote.textContent = ` ${t('srCategoryComplete')}`;

      categoryToggle.append(chevron, check, categoryName, completeNote);
      categoryToggle.addEventListener('click', () => {
        this.setCategoryCollapsed(
          categorySection,
          !categorySection.classList.contains('is-collapsed')
        );
      });

      categoryTitle.appendChild(categoryToggle);
      categorySection.appendChild(categoryTitle);

      // Create progress bar container
      const progressContainer = document.createElement('div');
      progressContainer.className = 'mb-4';

      // Create progress text (counter)
      const progressText = document.createElement('div');
      progressText.className = 'flex justify-between items-center mb-1';

      const progressCount = document.createElement('span');
      progressCount.className = 'text-xs text-gray-500';
      progressCount.textContent = '0/0';

      progressText.appendChild(progressCount);

      // Create progress bar
      const progressBar = document.createElement('div');
      progressBar.className = 'w-full bg-gray-200 rounded-full h-1.5';
      progressBar.setAttribute('role', 'progressbar');
      progressBar.setAttribute('aria-valuenow', '0');
      progressBar.setAttribute('aria-valuemin', '0');
      progressBar.setAttribute('aria-valuemax', '100');
      progressBar.setAttribute('aria-label', `${translatedCategory}: 0%`);

      // Built with DOM APIs rather than innerHTML: category can originate from
      // unvalidated stored data, and a quote would inject an attribute here.
      const progressInner = document.createElement('div');
      progressInner.className = 'bg-indigo-600 h-1.5 rounded-full category-progress';
      progressInner.style.width = '0%';
      progressInner.dataset.category = category;
      progressBar.appendChild(progressInner);

      // Append elements to container
      progressContainer.appendChild(progressText);
      progressContainer.appendChild(progressBar);

      // Add to category section
      categorySection.appendChild(progressContainer);

      const itemsList = document.createElement('div');
      itemsList.className = 'items-list space-y-4';
      itemsList.id = itemsListId;

      categoryItems.forEach((item, itemIndex) => {
        const itemDiv = document.createElement('div');
        itemDiv.className =
          'packing-item flex items-center justify-between p-4 bg-gray-50 rounded-lg';
        itemDiv.dataset.category = category;
        // Generated position, so reorderCategory() can restore a row to its place
        // when it is unpacked again instead of leaving the list scrambled.
        itemDiv.dataset.order = String(itemIndex);

        const label = document.createElement('label');
        label.className = 'checkbox-container flex items-center gap-3 cursor-pointer';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'sr-only';
        checkbox.setAttribute('aria-label', `${t('srPackItem')} ${item.name}`);
        // Identity used to persist packed state. Index positions shift whenever
        // the list is regenerated, so they cannot be used for this.
        checkbox.dataset.itemKey = `${category}:${item.name}`;
        checkbox.addEventListener('change', () => this.reorderCategory(itemsList));
        checkbox.addEventListener('change', onCheckboxChange);

        const checkmark = document.createElement('span');
        checkmark.className = 'checkmark w-5 h-5 border border-gray-300 rounded-md bg-white flex-shrink-0';

        const itemText = document.createElement('span');
        itemText.className = 'item-name text-gray-700';
        itemText.textContent = `${item.name}${item.quantity > 1 ? ` (${item.quantity})` : ''}`;

        label.appendChild(checkbox);
        label.appendChild(checkmark);
        label.appendChild(itemText);

        itemDiv.appendChild(label);
        itemsList.appendChild(itemDiv);
      });

      categorySection.appendChild(itemsList);
      this.elements.packingList.appendChild(categorySection);
    });

    // Show progress bar
    this.elements.progressBar.classList.remove('hidden');
  }

  /**
   * Partition one category's rows: unpacked first, then packed, each partition in
   * the order the list was generated. A row only ever crosses the boundary, so the
   * list never scrambles. Idempotent, hence safe to call on every change and again
   * after a regeneration.
   */
  reorderCategory(itemsList) {
    if (!itemsList) return;

    const rows = [...itemsList.children];
    const isPacked = row => !!row.querySelector('input[type="checkbox"]')?.checked;
    const byOrder = (a, b) => Number(a.dataset.order) - Number(b.dataset.order);

    // filter() already returns fresh arrays, so sorting them mutates nothing shared.
    const unpacked = rows.filter(row => !isPacked(row)).sort(byOrder);
    const packed = rows.filter(isPacked).sort(byOrder);

    // appendChild on a node already in the document moves it, and a move is a
    // remove + insert that can blur the node -- which here is exactly the checkbox
    // the user just pressed Space on. Put focus back where it was.
    const focused = document.activeElement;
    [...unpacked, ...packed].forEach(row => itemsList.appendChild(row));
    if (focused && focused.isConnected && document.activeElement !== focused) {
      focused.focus();
    }

    // Marks the divider between what is left and what is done.
    rows.forEach(row => row.classList.remove('is-first-packed'));
    if (packed.length && unpacked.length) {
      packed[0].classList.add('is-first-packed');
    }
  }

  /** Re-partition every category. Used after the list is rebuilt and re-ticked. */
  reorderPackedItems() {
    document.querySelectorAll('.items-list').forEach(list => this.reorderCategory(list));
  }

  setCategoryCollapsed(section, collapsed) {
    section.classList.toggle('is-collapsed', collapsed);

    const toggle = section.querySelector('.category-toggle');
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(!collapsed));

      // Collapsing hides the items list outright. If focus was inside it -- ticking
      // the last item in a category does exactly that -- it would be dropped on the
      // body, so hand it to the heading that now represents the section.
      const itemsList = section.querySelector('.items-list');
      if (collapsed && itemsList && itemsList.contains(document.activeElement)) {
        toggle.focus();
      }
    }
  }

  /**
   * Fold a category away once everything in it is packed, and unfold it again if an
   * item is unticked. Only the transitions act, so a manual click in between stands.
   */
  syncCategoryCompletion(section, category, isComplete) {
    const wasComplete = this.completedCategories.has(category);
    section.classList.toggle('is-complete', isComplete);

    if (isComplete && !wasComplete) {
      this.setCategoryCollapsed(section, true);
      this.completedCategories.add(category);
    } else if (!isComplete && wasComplete) {
      this.setCategoryCollapsed(section, false);
      this.completedCategories.delete(category);
    }
  }

  updatePackedCount() {
    const checkboxes = document.querySelectorAll('.checkbox-container input[type="checkbox"]');
    const checkedCount = Array.from(checkboxes).filter(checkbox => checkbox.checked).length;
    const total = checkboxes.length;

    this.elements.packedCount.textContent = checkedCount;
    this.elements.totalCount.textContent = total;

    // Update progress bar
    const progress = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
    // The fill is the moving part; the role belongs on the track, and is declared
    // in the markup so the bar is never exposed without one.
    this.elements.progressFill.style.width = `${progress}%`;
    if (this.elements.progressTrack) {
      this.elements.progressTrack.setAttribute('aria-valuenow', progress);
      this.elements.progressTrack.setAttribute(
        'aria-label', `${t('srPackingProgress')}: ${progress}%`
      );
    }

    // Update screen reader announcement
    if (this.elements.packingStatusAnnouncement) {
      this.elements.packingStatusAnnouncement.textContent =
        `${checkedCount} ${t('of')} ${total} ${t('srItemsPacked')}`;
    }

    // Update category progress
    const categoryItems = {};
    document.querySelectorAll('.checkbox-container input[type="checkbox"]').forEach((checkbox) => {
      const category = checkbox.closest('[data-category]')?.dataset.category || 'uncategorized';
      if (!categoryItems[category]) {
        categoryItems[category] = { total: 0, checked: 0 };
      }
      categoryItems[category].total++;
      if (checkbox.checked) {
        categoryItems[category].checked++;
      }
    });

    // Update each category's progress
    Object.entries(categoryItems).forEach(([category, { total, checked }]) => {
      const progress = Math.round((checked / total) * 100);
      const progressElement = document.querySelector(`.category-progress[data-category="${CSS.escape(category)}"]`);

      if (progressElement) {
        progressElement.style.width = `${progress}%`;

        const track = progressElement.parentElement;
        if (track && track.getAttribute('role') === 'progressbar') {
          track.setAttribute('aria-valuenow', progress);
          const label = (track.getAttribute('aria-label') || '').replace(/: \d+%$/, '');
          track.setAttribute('aria-label', `${label}: ${progress}%`);
        }

        // Update category count
        const progressContainer = progressElement.closest('.mb-4');
        if (progressContainer) {
          const countElement = progressContainer.querySelector('.text-xs');
          if (countElement) {
            countElement.textContent = `${checked}/${total}`;
          }
        }

        // Update progress bar color based on completion
        if (progress === 100) {
          progressElement.classList.remove('bg-indigo-600');
          progressElement.classList.add('bg-green-500');
        } else {
          progressElement.classList.remove('bg-green-500');
          progressElement.classList.add('bg-indigo-600');
        }

        const section = progressElement.closest('.packing-category');
        if (section) {
          this.syncCategoryCompletion(section, category, total > 0 && checked === total);
        }
      }
    });
  }
}
