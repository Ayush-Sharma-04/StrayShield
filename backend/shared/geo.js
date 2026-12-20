const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";
const EARTH_RADIUS_KM = 6371;

/**
 * Encodes (lat, lng) into a Base32 geohash of given precision (default 5: ~4.9km x 4.9km).
 */
export function encodeGeohash(lat, lng, precision = 5) {
  let idx = 0;
  let bit = 0;
  let evenBit = true;
  let geohash = "";

  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;

  while (geohash.length < precision) {
    if (evenBit) {
      const lngMid = (lngMin + lngMax) / 2;
      if (lng >= lngMid) {
        idx = idx * 2 + 1;
        lngMin = lngMid;
      } else {
        idx = idx * 2;
        lngMax = lngMid;
      }
    } else {
      const latMid = (latMin + latMax) / 2;
      if (lat >= latMid) {
        idx = idx * 2 + 1;
        latMin = latMid;
      } else {
        idx = idx * 2;
        latMax = latMid;
      }
    }
    evenBit = !evenBit;

    if (++bit === 5) {
      geohash += BASE32.charAt(idx);
      bit = 0;
      idx = 0;
    }
  }

  return geohash;
}

/**
 * Decodes a geohash string into its bounding box center { lat, lng, latErr, lngErr }.
 */
export function decodeGeohash(geohash) {
  let evenBit = true;
  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;

  for (let i = 0; i < geohash.length; i++) {
    const chr = geohash.charAt(i);
    const idx = BASE32.indexOf(chr);
    if (idx === -1) {
      throw new Error(`Invalid geohash character: ${chr}`);
    }
    for (let n = 4; n >= 0; n--) {
      const bitN = (idx >> n) & 1;
      if (evenBit) {
        const lngMid = (lngMin + lngMax) / 2;
        if (bitN === 1) lngMin = lngMid;
        else lngMax = lngMid;
      } else {
        const latMid = (latMin + latMax) / 2;
        if (bitN === 1) latMin = latMid;
        else latMax = latMid;
      }
      evenBit = !evenBit;
    }
  }

  return {
    lat: (latMin + latMax) / 2,
    lng: (lngMin + lngMax) / 2,
    latErr: (latMax - latMin) / 2,
    lngErr: (lngMax - lngMin) / 2,
  };
}

/**
 * Returns the center geohash plus its 8 neighboring cells (9 cells total).
 */
export function getGeohashWithNeighbors(lat, lng, precision = 5) {
  const center = encodeGeohash(lat, lng, precision);
  const { lat: cLat, lng: cLng, latErr, lngErr } = decodeGeohash(center);
  const dLat = latErr * 2;
  const dLng = lngErr * 2;

  const cells = new Set([center]);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dy === 0 && dx === 0) continue;
      const nLat = Math.max(-89.999, Math.min(89.999, cLat + dy * dLat));
      let nLng = cLng + dx * dLng;
      if (nLng > 180) nLng -= 360;
      if (nLng < -180) nLng += 360;
      cells.add(encodeGeohash(nLat, nLng, precision));
    }
  }
  return Array.from(cells);
}

/**
 * Haversine distance in kilometers between two (lat, lng) coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Rounds coordinates to 3 decimal places (~110m-500m fuzzing) for public privacy masking.
 */
export function fuzzCoordinates(lat, lng) {
  return {
    approxLat: Math.round(lat * 1000) / 1000,
    approxLng: Math.round(lng * 1000) / 1000,
  };
}

