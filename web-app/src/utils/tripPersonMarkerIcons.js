import L from 'leaflet';

export const REQUEST_LIVE_BLUE = '#2563eb';
export const REQUEST_START_GREEN = '#0b7a5a';
export const REQUEST_DEST_RED = '#d64545';

function personDivIcon(fill, size = 34, height = 38) {
  const edge = 'rgba(15,31,25,0.42)';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${height}" viewBox="0 0 24 28">` +
    `<circle cx="12" cy="7.4" r="5.4" fill="none" stroke="${edge}" stroke-width="1.4"/>` +
    `<circle cx="12" cy="7.2" r="4.55" fill="${fill}" stroke="#ffffff" stroke-width="2.1"/>` +
    `<path fill="${fill}" stroke="#ffffff" stroke-width="1.75" stroke-linejoin="round" d="M3.8 27.2c0-5.1 3.65-8.6 8.2-8.6s8.2 3.5 8.2 8.6"/>` +
  `<path fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.1" stroke-linecap="round" d="M8.2 21.8c1.35-1 2.85-1.55 3.8-1.55"/>` +
    '</svg>';
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${height}px;line-height:0;filter:drop-shadow(0 2px 6px rgba(15,31,25,.32))">${svg}</div>`,
    iconSize: [size, height],
    iconAnchor: [size / 2, height - 4],
    popupAnchor: [0, -height + 8],
  });
}

export function createBluePersonIcon() {
  return personDivIcon(REQUEST_LIVE_BLUE);
}

export function createGreenPersonIcon() {
  return personDivIcon(REQUEST_START_GREEN);
}

export function createRedDestPinIcon() {
  const w = 34;
  const h = 42;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 24 24">` +
    `<path fill="${REQUEST_DEST_RED}" stroke="rgba(15,31,25,0.35)" stroke-width="1.25" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>` +
    `<circle cx="12" cy="9" r="2.35" fill="#ffffff" stroke="${REQUEST_DEST_RED}" stroke-width="0.6"/>` +
    '</svg>';
  return L.divIcon({
    className: '',
    html: `<div style="width:${w}px;height:${h}px;line-height:0;filter:drop-shadow(0 3px 7px rgba(214,69,69,.38))">${svg}</div>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h - 4],
    popupAnchor: [0, -h + 8],
  });
}

export function createPickupIconForSource(source) {
  const s = String(source || 'gps').toLowerCase();
  return s === 'map' ? createGreenPersonIcon() : createBluePersonIcon();
}

export function normalizePickupSource(trip) {
  return String(trip?.pickup_location_source || 'gps').toLowerCase();
}