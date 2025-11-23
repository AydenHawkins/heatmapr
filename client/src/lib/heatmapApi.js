// src/lib/heatmapApi.js

export async function fetchHeatmapData(token) {
    const res = await fetch("http://localhost:4000/api/positions/latest?within=31536000", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        }
    });
    if (!res.ok) {
        throw new Error(`Heatmap API error: ${res.status} ${res.statusText}`);
    }
    const points = await res.json();

    console.log("Fetched heatmap data:", points);
    return points.positions;
}