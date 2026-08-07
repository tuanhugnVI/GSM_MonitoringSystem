import * as h3 from 'h3-js';

// H3 Resolution 7 (~5.16 km² per hexagon, district-level dispatch)
const H3_RESOLUTION = 7;
const CENTER_LAT = 21.028;
const CENTER_LNG = 105.845;
const GRID_RING = 5; // ~91 hexagons covering Hanoi urban core

const STORAGE_KEY = 'xanhsm_zone_names';
const VISIBILITY_KEY = 'xanhsm_zone_visibility';

// Load saved zone names from localStorage
function loadZoneNames() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch { return {}; }
}

// Save zone names to localStorage
export function saveZoneNames(namesMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(namesMap));
}

// Get saved zone names
export function getSavedZoneNames() {
  return loadZoneNames();
}

// Load saved zone visibility from localStorage
function loadZoneVisibility() {
  try {
    const saved = localStorage.getItem(VISIBILITY_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch { return {}; }
}

// Save zone visibility to localStorage
export function saveZoneVisibility(visibilityMap) {
  localStorage.setItem(VISIBILITY_KEY, JSON.stringify(visibilityMap));
}

// Get saved zone visibility
export function getSavedZoneVisibility() {
  return loadZoneVisibility();
}

// Generate stable H3 grid with seeded random data (uses h3 index as seed)
function seededRandom(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return ((hash & 0x7fffffff) % 1000) / 1000;
}

export function generateHanoiH3Grid() {
  const centerH3 = h3.latLngToCell(CENTER_LAT, CENTER_LNG, H3_RESOLUTION);
  const hexIndexes = h3.gridDisk(centerH3, GRID_RING);
  const savedNames = loadZoneNames();
  const savedVisibility = loadZoneVisibility();

  return hexIndexes.map((idx, i) => {
    const [lat, lng] = h3.cellToLatLng(idx);
    const r = seededRandom(idx);
    const supply = Math.floor(r * 18) + 5;
    const demand = Math.floor(seededRandom(idx + 'demand') * 28) + 2;
    const deficit = demand - supply;
    let status = 'adequate';
    if (deficit > 10) status = 'critical';
    else if (deficit > 5) status = 'deficit';
    else if (deficit > 0) status = 'watch';

    // Default to true if not saved, otherwise use saved value
    const isVisible = savedVisibility[idx] !== undefined ? savedVisibility[idx] : true;

    return {
      id: idx,
      h3_index: idx,
      name: savedNames[idx] || `Zone ${i + 1}`,
      lat: parseFloat(lat.toFixed(6)),
      lng: parseFloat(lng.toFixed(6)),
      supply,
      demand,
      deficit,
      status,
      isVisible
    };
  });
}

export function getHexColor(status) {
  switch (status) {
    case 'critical': return '#EF4444';
    case 'deficit': return '#F97316';
    case 'watch': return '#F59E0B';
    case 'adequate':
    default: return '#10B981';
  }
}

export { H3_RESOLUTION, CENTER_LAT, CENTER_LNG, GRID_RING };
