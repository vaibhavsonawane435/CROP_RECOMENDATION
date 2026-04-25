// map.service.js — GIS / geo query helpers
const { makePoint, nearQuery, haversineKm } = require("../utils/geoHelper");

/**
 * Build a geo query to find documents near a coordinate
 * @param {number} lng
 * @param {number} lat
 * @param {number} radiusKm
 */
const buildNearQuery = (lng, lat, radiusKm = 50) => ({
  location: nearQuery(lng, lat, radiusKm),
});

/**
 * Format coordinates from query string to [lng, lat] pair
 */
const parseCoords = (longitude, latitude) => {
  const lng = parseFloat(longitude);
  const lat = parseFloat(latitude);
  if (isNaN(lng) || isNaN(lat)) throw new Error("Invalid coordinates");
  return [lng, lat];
};

module.exports = { buildNearQuery, parseCoords, haversineKm, makePoint };
