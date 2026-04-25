/**
 * GeoJSON helpers for location-based queries
 */

// Build a GeoJSON Point
const makePoint = (longitude, latitude) => ({
  type: "Point",
  coordinates: [parseFloat(longitude), parseFloat(latitude)],
});

// Build a $near query for MongoDB
const nearQuery = (longitude, latitude, radiusKm = 50) => ({
  $near: {
    $geometry: makePoint(longitude, latitude),
    $maxDistance: parseFloat(radiusKm) * 1000,
  },
});

// Haversine distance (km) between two [lng, lat] pairs
const haversineKm = ([lng1, lat1], [lng2, lat2]) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

module.exports = { makePoint, nearQuery, haversineKm };
