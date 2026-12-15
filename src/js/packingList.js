// Packing list generation logic
import { translations, pluralKeys } from './i18n.js';

export function generatePackingList(formData, customItemsManager = null) {
  const {
    nights,
    weather,
    beach,
    sauna,
    gym,
    work_trip,
    hiking,
    climbing,
    abroad,
    flight,
    fotos,
    accommodation,
    washing_machine
  } = formData;

  let items = [];

  // Helper function to add item with duplicate check and translation
  function addItem(itemKey, quantity, category) {
    // Get current language
    const lang = document.documentElement.lang || 'en';

    // Get translated item name
    let translatedName = translations[lang]?.[itemKey] || itemKey;

    // Handle pluralization for quantities > 1. The previous rule derived the
    // plural key as `key + 's'` (or y -> ies), which could never reach an
    // authored plural like `pairsOfShorts`; the y -> ies branch was dead too,
    // since the only y-key is always quantity 1.
    if (quantity > 1) {
      const pluralKey = pluralKeys[itemKey] || `${itemKey}s`;
      if (translations[lang]?.[pluralKey]) {
        translatedName = translations[lang][pluralKey];
      }
    }

    addResolvedItem(translatedName, quantity, category, { originalKey: itemKey });
  }

  /**
   * Add an already-resolved (untranslated) name, de-duplicating by name.
   * Shared by addItem and the custom-items pass, which previously pushed
   * straight onto `items` and so bypassed the duplicate check entirely.
   */
  function addResolvedItem(name, quantity, category, extra = {}) {
    const exists = items.some(
      item => item.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) return false;

    items = [...items, { name, quantity, category, ...extra }];
    return true;
  }

  // Clothing basics - adjust quantities based on washing machine availability
  if (washing_machine) {
    const shirtsQty = Math.min(7, Math.ceil(nights));
    const underpantsQty = Math.min(7, Math.ceil(nights));
    const socksQty = Math.min(7, Math.ceil(nights));
    addItem('shirt', shirtsQty, 'clothing');
    addItem('detergent', 1, 'clothing');
    addItem('underpant', underpantsQty, 'clothing');
    addItem('sockPair', socksQty, 'clothing');
  } else {
    addItem('shirt', nights, 'clothing');
    addItem('underpant', nights, 'clothing');
    addItem('sockPair', nights, 'clothing');
  }

  if (weather === 'warm') {
    addItem('sunscreen', 1, 'personal');
    addItem('sunglasses', 1, 'personal');
    if (washing_machine) {
      const vestsQty = Math.min(2, Math.ceil(nights / 10));
      const shortsQty = Math.min(2, Math.ceil(nights / 5));
      addItem('vest', vestsQty, 'clothing');
      addItem('pairOfShorts', shortsQty, 'clothing');
    } else {
      const vestsQty = Math.ceil(nights / 10);
      const shortsQty = Math.ceil(nights / 5);
      addItem('vest', vestsQty, 'clothing');
      addItem('pairOfShorts', shortsQty, 'clothing');
    }
  } else if (weather === 'medium') {
    addItem('jacket', 1, 'clothing');
    if (washing_machine) {
      const vestsQty = Math.min(2, Math.ceil(nights / 5));
      const shortsQty = Math.min(2, Math.ceil(nights / 5));
      const pantsQty = Math.min(2, Math.ceil(nights / 5));
      addItem('vest', vestsQty, 'clothing');
      addItem('pairOfShorts', shortsQty, 'clothing');
      addItem('pairOfPants', pantsQty, 'clothing');
    } else {
      const qty = Math.ceil(nights / 5);
      addItem('vest', qty, 'clothing');
      addItem('pairOfShorts', qty, 'clothing');
      addItem('pairOfPants', qty, 'clothing');
    }
  } else if (weather === 'cold') {
    addItem('jacket', 1, 'clothing');
    addItem('pairOfGloves', 1, 'clothing');
    addItem('hat', 1, 'clothing');
    if (washing_machine) {
      const vestsQty = Math.min(2, Math.ceil(nights / 5));
      const pantsQty = Math.min(2, Math.ceil(nights / 5));
      addItem('vest', vestsQty, 'clothing');
      addItem('pairOfPants', pantsQty, 'clothing');
    } else {
      const qty = Math.ceil(nights / 5);
      addItem('vest', qty, 'clothing');
      addItem('pairOfPants', qty, 'clothing');
    }
  }

  if (nights > 5) {
    addItem('additionalShoes', 1, 'clothing');
  }

  // Beach items
  if (beach) {
    addItem('swimsuit', 1, 'beach');
    addItem('flipFlops', 1, 'beach');
    addItem('beachTowel', 1, 'beach');
    addItem('sunHat', 1, 'beach');
  }

  // Sauna items
  if (sauna) {
    addItem('swimsuit', 1, 'beach');
    addItem('saunaTowel', 1, 'sauna');
    addItem('bathrobe', 1, 'sauna');
    addItem('slippers', 1, 'sauna');
    addItem('saunaHat', 1, 'sauna');
  }

  // Gym items.
  //
  // Placed after the sauna block on purpose: saunaTowel and slippers are shared
  // between the two, and addItem() de-duplicates by resolved name keeping the
  // first occurrence. Running sauna first means that with both selected those
  // two stay under Sauna (the more specific context) and Gym contributes only
  // its own kit, rather than the list carrying each shared item twice.
  if (gym) {
    addItem('sportswear', 1, 'gym');
    addItem('sportShoes', 1, 'gym');
    addItem('sportHeadphones', 1, 'gym');
    addItem('saunaTowel', 1, 'gym');
    addItem('slippers', 1, 'gym');
  }

  // Work trip items.
  //
  // Additive by design: the Electronics block below always packs a notebook,
  // headphones and a phone, and these do not replace them -- a work trip lists
  // both the personal and the work device. De-duplication is by resolved name,
  // and these names differ, so nothing is swallowed either way.
  if (work_trip) {
    addItem('workNotebook', 1, 'work');
    addItem('meetingHeadphones', 1, 'work');
    addItem('workPhone', 1, 'work');
    addItem('accessBadge', 1, 'work');
  }

  // Hiking items
  if (hiking) {
    addItem('hikingBoots', 1, 'hiking');
    addItem('hikingPants', 1, 'hiking');
    addItem('hikingSocks', 2, 'hiking');
    addItem('hikingStick', 2, 'hiking');
    addItem('backpack', 1, 'hiking');
    addItem('waterBag', 1, 'hiking');
    addItem('hat', 1, 'clothing');
    addItem('headlamp', 1, 'clothing');
    if (weather === 'medium') {
      addItem('sunscreen', 1, 'personal');
      addItem('sunglasses', 1, 'personal');
    }
  }

  // Climbing items
  if (climbing) {
    addItem('climbingShoes', 1, 'climbing');
    addItem('viaFerrata', 1, 'climbing');
    addItem('carabiner', 1, 'climbing');
    addItem('climbingHarness', 1, 'climbing');
    addItem('helmet', 1, 'climbing');
  }

  // Electronics
  addItem('phone', 1, 'electronics');
  addItem('phoneCharger', 1, 'electronics');
  addItem('notebook', 1, 'electronics');
  addItem('notebookCharger', 1, 'electronics');
  addItem('headphones', 1, 'electronics');
  addItem('powerBank', 1, 'electronics');
  addItem('steamDeck', 1, 'electronics');
  addItem('usbAdapter', 1, 'electronics');
  addItem('hdmiCable', 1, 'electronics');

  if (fotos) {
    addItem('camera', 1, 'electronics');
    addItem('cameraCharger', 1, 'electronics');
  }

  // Travel essentials
  if (abroad) {
    addItem('passport', 1, 'travel');
    addItem('travelAdapter', 1, 'travel');
  }

  if (flight) {
    addItem('neckPillow', 1, 'travel');
    addItem('earplugs', 1, 'travel');
  }

  // Accommodation items
  if (accommodation === 'hostel') {
    addItem('padlock', 1, 'accommodation');
    addItem('earplugs', 1, 'accommodation');
    addItem('slippers', 1, 'personal');
    addItem('towels', 1, 'accommodation');
  } else if (accommodation === 'mountain_cabin') {
    addItem('sleepingBag', 1, 'accommodation');
    addItem('towel', 1, 'accommodation');
  } else if (accommodation === 'holiday_home') {
    addItem('aeropress', 1, 'accommodation');
    addItem('knife', 1, 'accommodation');
    addItem('spicery', 1, 'accommodation');
  }

  // Personal care
  addItem('toothbrush', 1, 'personal');
  addItem('toothpaste', 1, 'personal');
  addItem('showerGel', 1, 'personal');
  addItem('deodorant', 1, 'personal');
  addItem('combBrush', 1, 'personal');
  addItem('nightGuard', 1, 'personal');
  if (nights > 3) {
    addItem('shaver', 1, 'personal');
  }
  if (nights > 7) {
    addItem('nailClipper', 1, 'personal');
  }

  // Miscellaneous
  addItem('cash', 1, 'misc');
  addItem('waterBottle', 1, 'misc');
  addItem('driversLicense', 1, 'misc');
  addItem('painkillers', 1, 'misc');
  addItem('bandAid', 1, 'misc');
  addItem('disinfectant', 1, 'misc');
  addItem('chewingGum', 1, 'misc');
  addItem('books', 1, 'misc');
  addItem('washingBag', 1, 'clothing');
  addItem('condoms', 1, 'misc');

  // Add custom items if available
  if (customItemsManager) {
    customItemsManager.getAll().forEach(customItem => {
      addResolvedItem(customItem.name, customItem.quantity, customItem.category, {
        originalKey: `custom_${customItem.id}`,
        isCustom: true
      });
    });
  }

  return items;
}

export const categoryTranslations = {
  'clothing': 'categoryClothing',
  'personal': 'categoryPersonal',
  'beach': 'categoryBeach',
  'sauna': 'categorySauna',
  'hiking': 'categoryHiking',
  'climbing': 'categoryClimbing',
  'electronics': 'categoryElectronics',
  'travel': 'categoryTravel',
  'accommodation': 'categoryAccommodation',
  'misc': 'categoryMisc',
  'gym': 'categoryGym',
  'work': 'categoryWork'
};
