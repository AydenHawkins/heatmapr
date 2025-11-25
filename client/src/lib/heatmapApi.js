// src/lib/heatmapApi.js
import { getApiBaseUrl } from "./config";

export async function fetchHeatmapData(token) {
  const res = await fetch(
    `${getApiBaseUrl()}/api/positions/latest?within=31536000`,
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
