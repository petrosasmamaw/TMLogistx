/**
 * Single rules for staff trip request pickup / destination (map, GPS, manual).
 * Use everywhere: form preview, map pickers, submit payload.
 */

export function confirmedPickupCoords(pickupMode, pickupCoords) {
  if (pickupMode === 'manual' || pickupCoords?.lat == null || pickupCoords?.lng == null) {
    return null;
  }
  return { lat: pickupCoords.lat, lng: pickupCoords.lng };
}

export function confirmedDestCoords(destMode, destCoords) {
  if (destMode === 'manual' || destCoords?.lat == null || destCoords?.lng == null) {
    return null;
  }
  return { lat: destCoords.lat, lng: destCoords.lng };
}

export function canOpenDestinationMapPicker(pickupMode, pickupCoords) {
  if (pickupMode === 'manual') return true;
  return pickupCoords?.lat != null && pickupCoords?.lng != null;
}

/** Submit source tag for pickup after validation (caller still resolves GPS fresh). */
export function pickupSubmitSource(pickupMode, pickupSource) {
  if (pickupMode === 'manual') return 'manual';
  if (pickupMode === 'map' || pickupSource === 'map') return 'map';
  return 'gps';
}