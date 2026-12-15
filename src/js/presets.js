// Built-in trip presets
//
// These are deliberately *not* seeded into the user's `packingListTemplates`:
// a deleted preset would silently return on the next load (or need a "seeded"
// flag to prevent it), and a stored name can never be re-translated. Keeping
// them here instead makes them read-only, always available, and translatable.
//
// Names live in the translation tables under `nameKey`; the ids are stable and
// are what the Load buttons carry in `data-preset-id`.
//
// `formData` keys must match the form control ids exactly. Omitted activity
// flags are applied as false, so loading a preset always produces the same list
// regardless of what was ticked before.

export const PRESET_FLAGS = Object.freeze([
  'beach', 'sauna', 'gym', 'work_trip', 'hiking', 'climbing',
  'abroad', 'flight', 'fotos', 'washing_machine'
]);

const preset = (id, nameKey, formData) => Object.freeze({
  id,
  nameKey,
  formData: Object.freeze({
    ...Object.fromEntries(PRESET_FLAGS.map(flag => [flag, false])),
    ...formData
  })
});

export const presets = Object.freeze([
  preset('business-overnight', 'presetBusinessOvernight', {
    nights: 1, weather: 'medium', accommodation: 'hotel', work_trip: true
  }),
  preset('business-gym', 'presetBusinessGym', {
    nights: 2, weather: 'medium', accommodation: 'hotel', gym: true, work_trip: true
  }),
  preset('spa-weekend', 'presetSpaWeekend', {
    nights: 3, weather: 'medium', accommodation: 'hotel', sauna: true
  }),
  preset('mountain-hut', 'presetMountainHut', {
    nights: 7, weather: 'cold', accommodation: 'mountain_cabin', hiking: true
  }),
  preset('beach-holiday', 'presetBeachHoliday', {
    nights: 14, weather: 'warm', accommodation: 'holiday_home',
    beach: true, abroad: true, flight: true, fotos: true, washing_machine: true
  }),
  preset('city-break', 'presetCityBreak', {
    nights: 3, weather: 'medium', accommodation: 'hotel',
    abroad: true, flight: true, fotos: true
  }),
  preset('climbing-weekend', 'presetClimbingWeekend', {
    nights: 2, weather: 'warm', accommodation: 'hostel', climbing: true
  })
]);

export function findPreset(id) {
  return presets.find(p => p.id === id);
}
