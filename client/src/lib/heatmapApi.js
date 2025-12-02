// src/lib/heatmapApi.js
import { getApiBaseUrl } from "./config";

/**
 * Fetch heatmap position data from the server
 * @param {string} token - Auth token
 * @param {number} withinSeconds - Time window for positions (default 60s)
 * @returns {Promise<Array>} Array of device positions
 *
 * Note on timestamps: DevicePosition.timestamp is set by the database server
 * (not by the Pi), so it's always accurate regardless of Pi clock drift.
 * Using a short time window (60s) ensures real-time accuracy without
 * creating a "red blob" from too many overlapping historical positions.
 */
export async function fetchHeatmapData(token, withinSeconds = 60) {
  const res = await fetch(
    `${getApiBaseUrl()}/api/positions/latest?within=${withinSeconds}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    throw new Error(`Heatmap API error: ${res.status} ${res.statusText}`);
  }
  const points = await res.json();

  console.log("Fetched heatmap data:", points);
  return points.positions;
}
