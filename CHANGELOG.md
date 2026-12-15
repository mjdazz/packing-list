# Changelog

All notable changes to the Smart Packing List Generator project.

## [Unreleased]

### ✨ Added

- **Reset button.** Sits next to the "x of y packed" counter and unpacks everything, so
  the same trip can be run again from scratch. Rows return to generated order and any
  category that had folded itself away on completion reopens.

  It clears checkmarks **only** — trip settings, custom items and saved templates are
  untouched — so there is nothing to lose and it acts immediately, with no confirmation
  dialog.

### ✨ Added

- **Work trip option.** A new activity toggle that packs a work notebook, meeting
  headphones, a work phone and an access badge under a new **Work** category. Both
  business-trip presets switch it on.

  The work devices sit **alongside** the personal ones rather than replacing them: the
  Electronics block always packs a notebook, headphones and a phone, so a work trip lists
  both of each. That is deliberate and is pinned by a test, so changing it has to be a
  decision rather than a side effect.

### 🧪 Tests

- Added round-trip coverage for the form flags, prompted by the Work trip work. The flag
  list is maintained by hand in **four** places — `getFormData()`,
  `restoreFormInputs()` and `setupEventListeners()` in `state.js`, plus `saveTemplate()`
  in `templates.js` — and omitting one fails silently: the setting is saved and then
  quietly dropped on reload, or missing from every saved template. The new tests derive
  their expectations from `getFormData()` itself, so any flag added later is covered
  without touching them. Both omissions were confirmed to be undetected before these
  tests existed.

### ✨ Added

- **Sport headphones** are now part of the Gym kit, filed under the Gym category with the
  rest of it. They are a separate item from the general-purpose Headphones that
  Electronics always packs, not a rename, so both appear when Gym is selected.

### ✨ Added

- **Seven built-in "Quick Start" presets**: business overnight (1 night, hotel),
  business trip + gym (2 nights), spa weekend (3 nights, sauna), mountain hut (1 week,
  cold, hiking), beach holiday abroad (2 weeks), city break abroad (3 nights) and a
  climbing weekend (2 nights). One click fills the form and regenerates the list.

  Presets are read-only and live in `src/js/presets.js` rather than being seeded into
  the user's stored templates — a deleted preset would otherwise silently return on the
  next load, and a stored name could never be re-translated. Their labels are rendered
  as `.i18n` spans, so a language switch retranslates them in place. Every activity flag
  is stated explicitly, so loading one is never order-dependent on what was ticked
  before.

### 🐛 Fixed

- The template toasts ("Template saved", "Template loaded", "Template deleted",
  "Please enter a template name") were hardcoded English. They now come from the
  translation tables.

### ✨ Added

- **A readable overview once items are checked off.** Previously a packed item looked
  identical to an unpacked one apart from the tick in its box, so a 40-item list gave no
  way to scan what was left.
  - Packed items are now **struck through and dimmed** (pure CSS, so it lands in the
    same frame as the tick).
  - They **sink to the bottom of their own category**, with a dotted divider marking the
    split. Both partitions stay in generated order, so a row only ever crosses the
    boundary and the list never scrambles. Real DOM nodes are moved rather than CSS
    `order`, because tab order follows DOM order — and because a move can blur the node,
    focus is captured and restored around it.
  - A category **folds down to its heading once everything in it is packed**, and
    reopens on its own if an item is unticked. Auto-collapse fires only on the transition
    into completion, so reopening a finished category by hand sticks. The heading is a
    button inside the `<h3>` with `aria-expanded` and `aria-controls`; collapsing while
    focus is inside the list moves focus to the heading instead of dropping it on
    `<body>`.

### 🗑️ Removed

- **Print support, in full.** The Print button, `src/js/export.js`, `src/styles/print.css`
  and the `printButton` translations are gone, along with every reference to them in
  `README.md`, `docs/ARCHITECTURE.md` and `CLAUDE.md`. Browsers can still print the page;
  it will simply include the controls, since the `@media print` rules that hid them went
  with it.

### 🔄 Changed

- **Dropped the project version.** `package.json` claimed `2.0.0`, set by hand in a
  single commit in February 2026 and never touched since; there were no git tags, no
  releases, and nothing in the code or UI read it. The site ships as one HTML page to
  GitHub Pages and is never published to a registry, so the number carried no
  information. `package.json` is now `private` with no `version`, and the lockfile and
  `docs/ARCHITECTURE.md` follow. `CHANGELOG.md` remains the record of what changed.

### 🐛 Fixed

- **The main "Generate Packing List" button was never translated.** `setLanguage()`
  routed both `<input type="submit|button">` and `<button>` to `element.value`. On a
  `<button>` that sets the form-submission value, not the label, so `#generateBtn` — the
  only element carrying `.i18n` directly on a button — stayed English in German. Buttons
  are now labelled by `textContent`; inputs still use `.value`.
- The template-name placeholder was hardcoded English and wired into no i18n path. It
  now has a `templateNamePlaceholder` key in both tables, which also makes the
  previously-dead placeholder branch of `setLanguage()` reachable.

### 🔄 Changed

- **Immutability pass**, per the project's stated immutable-data rule:
  - `renderTemplateList()` called `.sort()` directly on `this.templates`. `sort` is
    in-place, so a *display* operation reordered canonical state on every page load (via
    `init()`), and the next `save()` persisted the reordering. It now sorts a copy, and
    a template missing `createdAt` no longer makes the comparator return `NaN`.
  - `editItem()` used `Object.assign` to mutate the stored object with no key allow-list,
    so a caller could rewrite `id`. It now replaces the entry and accepts only
    `name`/`quantity`/`category`, revalidating the result.
  - `TemplateManager` no longer assigns to and pushes into `CustomItemsManager`'s private
    array; it goes through `setItems()`/`mergeItems()`.
  - Remaining `push` calls on persisted state and the category-grouping accumulator in
    `ui.js` were converted to non-mutating forms.
- Delete and edit handlers read `e.currentTarget.dataset.id` instead of `e.target`, which
  silently yielded `undefined` as soon as any child element was added inside those buttons.

### 📝 Documentation

- `docs/ARCHITECTURE.md` documented the custom items key as `packingListCustomItems`; the
  code has always used `customPackingItems`. Corrected, along with the `SCHEMA_VERSION`
  and state-shape examples.

### ✨ Added

- **Gym option.** A new activity toggle that adds sportswear, sport shoes, a sauna towel
  and slippers, under a new "Gym" category (translated in both languages). The sauna
  towel and slippers are shared with the Sauna option; the Gym block runs after Sauna so
  that with both selected those two stay under Sauna — the more specific context — and
  Gym contributes only the sportswear, with nothing listed twice.

### 🐛 Fixed

- **Multi-quantity items rendered in the singular.** The plural key was derived as
  `key + 's'`, so `pairOfShorts` looked up `pairOfShortss` and the authored
  `pairsOfShorts` / `Kurze Hosen` strings were unreachable. A 10-night trip without a
  washing machine showed "Pair of shorts (2)". Added an explicit `pluralKeys` map, and
  removed the dead `y → ies` branch plus the `else if` that repeated the lookup that had
  just failed.
- **Custom items bypassed the duplicate check.** They were pushed straight onto the item
  array rather than going through the helper that de-duplicates by name, so a custom item
  named "Phone" produced two independent "Phone" checkboxes and inflated the total.
- **Earplugs were filed under Accommodation by the flight block**, so flight + hotel
  rendered an "Accommodation" section containing nothing but earplugs. They are now a
  travel item.

### ⚠️ Breaking

- **`packingListState` schema bumped to v2.** `checkedItems` changed from a positional
  boolean array to an array of `category:name` identity keys. Positional data cannot be
  migrated, so **saved packing progress is discarded once on upgrade** — the existing
  version-mismatch branch clears it cleanly. Custom items and templates are unaffected.

### 🐛 Fixed

- **Packed checkmarks landed on the wrong items.** `checkedItems` was saved by position
  while the list is regenerated from `formData` on load. Changing an activity saved the
  new `formData` alongside the old booleans without regenerating, so on the next load the
  list was a different length and every tick shifted. Ticking "Passport" and "Phone",
  then unticking Beach, resurfaced as an arbitrary set of items marked packed. State is
  now keyed by item identity, so items that disappear simply drop out.
- **Every regeneration silently wiped all packing progress.** `displayPackingList()`
  clears the list and rebuilds each checkbox unticked, and nothing re-applied the saved
  state. Packing 30 of 40 items and then adding one custom item — or just switching
  language — lost all 30 with no warning, and the zeroed state was then persisted.
  Progress is now carried across by identity.
- **Loading a template erased every custom item.** `loadTemplate()` assigned
  `customItems = []` and saved, with no merge and no confirmation (unlike delete, which
  does confirm). Template items are now merged into the existing ones, de-duplicated by
  name. `CustomItemsManager` gained `setItems()`/`mergeItems()` so `TemplateManager` no
  longer reaches into its array.
- **Loading a template did not survive a reload.** Programmatic `.value`/`.checked`
  assignment fires no `change` event and `loadTemplate()` never saved, so
  `packingListState` kept the pre-template `formData` and the next refresh silently
  reverted the template. It now persists.
- Template checklists are stored as identity keys too, and the `setTimeout(…, 100)` race
  in `loadTemplate()` was replaced with the double-`requestAnimationFrame` wait that
  `StateManager.waitForDOMReady()` already used.

### ✨ Added

- **`src/js/validation.js`** — documented in README.md and docs/ARCHITECTURE.md since 2.0
  but never actually written. Provides `validateNumberInRange`, `validateNights`,
  `validateRequired`, `isValidCategory`, `validateItemShape`, `validateTemplateShape` and
  `validateStoredArray`. Its absence was the root cause of the three fixes below.

### 🐛 Fixed

- **Negative night counts reached the generator.** `getFormData()` used
  `parseInt(value) || 3`, which let `-3` through unchanged while silently rewriting `0`
  to `3` because `0` is falsy. `min="1"` on the input was never enforced, since the field
  is read on change rather than submitted. A trip of `-3` nights produced items with
  negative quantities (hidden by the `quantity > 1` display guard) and
  `Math.ceil(-3/10) = -0` vests. Nights are now clamped to 1–365.
- **`customPackingItems` and `packingListTemplates` had no validation at all**, unlike
  `packingListState`. Their `try/catch` only caught `JSON.parse` throwing — a stored
  `"null"`, `"{}"` or `"5"` parses successfully and left a non-array, after which
  `render()` and `addItem()` threw and the feature stayed broken with no recovery path.
  Both keys now validate their shape on load, repair or drop bad entries, and write back
  once. This also removes the vector that fed unvalidated `category`/`quantity` values
  into the markup.
- **`saveState` threw out of a `setTimeout` callback.** `debouncedSaveState` invoked it
  from a timer, so the re-thrown `QuotaExceededError` could not be caught by any caller
  and surfaced as an unhandled exception; the existing toast system was never wired up,
  as the code comment conceded. The debounced path now reports via `notify.show()` while
  `saveState` itself still throws for direct callers.

### 🐛 Fixed

- **The checkmark tick rendered outside its box.** `.checkmark:after` is absolutely
  positioned, but nothing gave `.checkmark` or `.checkbox-container` a positioning
  context — the only `position` rules in the project were `.sr-only` and a print
  override. The tick resolved against the initial containing block and appeared near the
  top-left of the page. Added `position: relative` to `.checkmark`.
- **Three trip-detail controls had no accessible name.** The labels for `#nights`,
  `#weather` and `#accommodation` neither wrapped their control nor carried `for`, and the
  controls had no `aria-label`, so screen readers announced an unlabelled spin button and
  two unlabelled combo boxes. Added `for` attributes.
- **`role="progressbar"` was on the moving fill rather than the track**, and was applied
  only inside `updatePackedCount()` — so between the bar being revealed and the first
  update it was exposed with no role at all. The role and `aria-valuemin`/`max` now live
  in the markup on a `#progressTrack` element, with `aria-valuenow` updated in place. The
  per-category bars, which previously had no role or `aria-value*` whatsoever, now get
  them too.

- **The ❄️ icon was deleted from the "Cold" weather option.** `setLanguage()` scraped the
  emoji prefix off each `<option>` with a regex covering `U+1F300–U+1F9FF` and
  `U+2600–U+26FF`. `❄` is **U+2744** (Dingbats), outside both ranges, so it matched
  nothing and the option was rewritten without it. `initLanguage()` runs on
  `DOMContentLoaded`, so the icon was already gone on first paint, and switching back
  never restored it. Option icons now live in the translation strings — the same
  convention the `.i18n` elements already used — and the regex is gone.
- **The Templates panel stayed English.** `data-key="templates"`, `"saveTemplate"` and
  `"savedTemplates"` had no entries in either translation table, so the lookup guard
  skipped them silently. Added.
- **The Generate button was never translated.** A `generateButton` string existed in both
  tables but `#generateBtn` carried no `.i18n` class. Wired up, along with the Print,
  Save and "+ Add" buttons.
- **The `<button>` branch of `setLanguage()` was inert**, setting `.value` (a
  form-submission value) instead of the rendered label. Split from the
  `<input type=submit>` branch, which does use `.value`.
- **`aria-hidden` on the language toggle was inverted after a switch** — it was hardcoded
  in the markup while only the `hidden` class was toggled. Both now move together.
- The custom-item category dropdown was permanently English and offered only 6 of the 10
  categories; it is now translated and covers all of them.
- Generated and screen-reader content is translated: the per-item "Pack …" labels, the
  progress bar label, the `aria-live` announcement, the custom-item and template list
  buttons, and the confirm/prompt dialogs. A German user previously got an English-only
  live region.

### 🔄 Changed

- **TailwindCSS now compiles as part of the Vite build** via `@tailwindcss/vite`, instead
  of being a hand-generated `output.css` committed to the repo. The old artifact was
  built in Aug 2025 and never regenerated after the 2.0 refactor, so **49 utilities the
  markup uses were missing from it** — including `flex-col`, `flex-1`, `gap-2`,
  `space-y-4`, `p-4`, `border-b`, `shadow-lg`, `fixed`, `z-50`, `top-4`, `right-4` and
  `translate-x-96`, which left the toast notifications and parts of the layout unstyled
  in production. The CSS can no longer drift out of sync with the markup.
- `styles.css` → `src/styles/tailwind.css`; `output.css` deleted.

### 🐛 Fixed

- **Dev and preview servers were unreachable from Docker.** `vite.config.js` set only
  `server.port`, so Vite fell back to its default host and bound loopback *inside* the
  container — `-p 3000:3000` forwarded to an interface where nothing was listening, and
  `localhost:3000` showed nothing. Both `server` and `preview` now set `host: true`
  (plus `strictPort`), so the `docker run … -p 3000:3000 … npm run dev` command in
  README.md and docs/ARCHITECTURE.md works as documented.

### 🔒 Security

- **Fixed stored XSS in custom items and templates.** `escapeHtml()` relied on the HTML
  text-node serializer, which escapes only `&`, `<` and `>` — quotes passed through
  untouched. Because its output is interpolated into double-quoted attributes
  (`aria-label`, `data-id`), an item or template named `" onmouseover="alert(1)` closed
  the attribute and attached a live event handler. The payload persisted in
  localStorage, so it re-armed on every page load. `escapeHtml()` now escapes `"` and
  `'` as well.
- Escaped the remaining unescaped interpolations: `quantity`, `category` and `id` in the
  custom items list, and the trip values in the print header.
- Rebuilt the per-category progress bar with DOM APIs instead of `innerHTML`, and
  wrapped the matching `querySelector` lookup in `CSS.escape()` — a quote in a category
  previously both injected an attribute and threw a `SyntaxError` that aborted
  `updatePackedCount()` mid-loop.

## [2.0.0] - 2026-02-26

### 🎉 Major Refactor - Complete Overhaul

This release represents a complete rewrite of the application with modern architecture, enhanced accessibility, and new features.

### ✨ Added

#### New Features
- **Custom Items System**: Add, edit, and delete your own packing items
  - Persistent storage across sessions
  - Category assignment
  - Quantity specification
  - Integration with main packing list

- **Template Management**: Save and load trip configurations
  - Save current form settings as reusable templates
  - Store custom items with templates
  - Load templates with one click
  - Delete unwanted templates
  - Templates persist in localStorage

- **Print Functionality**: Professional print support
  - Print-friendly stylesheet
  - Clean layout without UI controls
  - Trip summary header
  - Optimized for black & white printing

- **Toast Notifications**: Modern user feedback
  - Non-intrusive notifications
  - Success, error, warning, and info types
  - Auto-dismiss after 3 seconds
  - Accessible (ARIA live regions)

#### Accessibility Improvements
- **WCAG AA Compliance**: Full accessibility support
  - Proper ARIA labels on all interactive elements
  - ARIA live regions for dynamic content updates
  - Screen reader compatible throughout
  - Keyboard navigation for all functionality
  - Focus visible indicators on all focusable elements
  - High contrast mode support
  - Reduced motion preferences respected

- **Semantic HTML**: Improved structure
  - Proper heading hierarchy
  - Semantic form elements
  - Accessible modal dialogs
  - Role attributes where appropriate

#### Technical Improvements
- **Modular Architecture**: Complete code reorganization
  - Separated into 11 JavaScript modules
  - Clean separation of concerns
  - Reduced HTML from 759 lines to 268 lines
  - Improved maintainability and testability

- **Build System**: Modern development workflow
  - Vite for fast development and building
  - Single-file output via vite-plugin-singlefile
  - GitHub Actions for automated deployment
  - Hot module replacement in development

- **State Management**: Robust state handling
  - Centralized state management
  - Validated localStorage with schema versioning
  - Debounced saves to reduce writes
  - Eliminated race conditions (removed 100ms timeout hack)

- **Error Handling**: Comprehensive validation
  - Input validation for form fields
  - localStorage quota handling
  - Malformed data recovery
  - User-friendly error messages

### 🔧 Changed

#### UI/UX Improvements
- Reorganized header with template and print buttons
- Improved mobile responsiveness
- Better visual feedback for user actions
- Cleaner modal designs
- Enhanced progress tracking display

#### Code Quality
- **From monolithic to modular**:
  - `storage.js`: localStorage with validation
  - `state.js`: State management
  - `packingList.js`: List generation logic
  - `ui.js`: DOM manipulation
  - `customItems.js`: Custom items manager
  - `templates.js`: Template system
  - `export.js`: Print functionality
  - `notifications.js`: Toast system
  - `validation.js`: Input validation
  - `i18n.js`: Internationalization (refactored)
  - `main.js`: Application entry point

- **Improved i18n system**:
  - Fixed select option translation bug
  - Proper handling of `data-i18n` attributes
  - Added translations for new features
  - Export functions for use in modules

- **Better performance**:
  - DOM element caching
  - Debounced state saves
  - Event delegation where appropriate
  - Optimized rendering

### 🐛 Fixed

#### Critical Fixes
- **Accessibility Issues**:
  - Custom checkboxes now keyboard accessible (changed from `opacity-0 absolute` to `sr-only`)
  - Select options properly translatable (removed broken `<span>` elements inside `<option>`)
  - Added missing ARIA labels throughout
  - Fixed focus management in modals

- **Race Conditions**:
  - Eliminated 100ms timeout hack in state restoration
  - Implemented proper event-driven state restoration using `requestAnimationFrame`
  - Synchronous state updates with DOM rendering

- **Security**:
  - localStorage data now validated before use
  - Schema versioning prevents data corruption
  - HTML escaping for user-generated content
  - Proper error handling for quota exceeded

- **Bugs**:
  - Fixed checkbox ID mismatch (fotos vs photos)
  - Fixed translation system for dynamic content
  - Fixed progress bar ARIA attributes
  - Fixed state persistence edge cases

### 🎨 Styling

- Created `accessibility.css`:
  - Screen reader only class (`.sr-only`)
  - Focus visible styles
  - High contrast mode support
  - Reduced motion support

- Created `print.css`:
  - Clean print layout
  - Hidden non-essential elements
  - Optimized for paper/PDF
  - Black and white friendly

### 📚 Documentation

- Comprehensive README.md with:
  - Feature overview
  - Quick start guide
  - Project structure
  - Usage instructions
  - Technology stack details
  - Accessibility information
  - Contributing guidelines

- CHANGELOG.md (this file)
- ARCHITECTURE.md with technical details

### 🔒 Security

- Schema validation for localStorage data
- JSON.parse error handling
- Quota exceeded error handling
- Input sanitization for custom items
- HTML escaping for user content

### ⚡ Performance

- Reduced HTML file size by 65%
- Debounced localStorage saves
- DOM element caching
- Optimized rendering pipeline
- Event delegation for dynamic content

---

## [1.0.0] - Previous Version

### Initial Release
- Basic packing list generation
- Trip parameter inputs
- Weather-based recommendations
- Activity-based items
- Progress tracking
- English/German translations
- localStorage persistence
- Mobile responsive design

---

## Version Comparison

| Feature | v1.0 | v2.0 |
|---------|------|------|
| Lines of HTML | 759 | 268 |
| JavaScript Modules | 0 (inline) | 11 |
| Accessibility | Basic | WCAG AA |
| Custom Items | ❌ | ✅ |
| Templates | ❌ | ✅ |
| Print Support | ❌ | ✅ |
| Toast Notifications | ❌ | ✅ |
| State Validation | ❌ | ✅ |
| Build System | None | Vite |
| CI/CD | Manual | GitHub Actions |

---

## Migration Guide

### From v1.0 to v2.0

**localStorage Changes:**
- Old data is automatically migrated
- Schema version added for future compatibility
- Invalid data is safely cleared

**No Action Required:**
- The application handles migration automatically
- Your saved trips will continue to work
- Custom items and templates are new features

**New Capabilities:**
- Add custom items to any list
- Save favorite configurations as templates
- Print clean, formatted lists
- Better accessibility for all users

---

## Roadmap

### Future Enhancements (Post v2.0)

**Potential Features:**
- Cloud sync (Firebase/Supabase)
- Share templates via URL
- PWA offline support
- Weather API integration
- Item usage analytics
- Community template marketplace
- Additional languages
- Dark mode theme

**Technical Debt:**
- Add unit tests (Jest)
- Add E2E tests (Playwright)
- Performance profiling
- Bundle size optimization
- Browser compatibility testing

---

**Note**: Version 2.0 maintains backward compatibility with v1.0 localStorage data while adding significant new capabilities.
