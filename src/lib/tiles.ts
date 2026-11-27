// OpenStreetMap standard tiles (free, no key). The calm, sand-toned look comes from a CSS filter
// on .leaflet-tile-pane in globals.css. (CARTO basemaps now require an API key.)
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Wards: OpenCity (CC0)';
export const TILE_OPTIONS = { maxZoom: 19, updateWhenIdle: true, keepBuffer: 4 } as const;
