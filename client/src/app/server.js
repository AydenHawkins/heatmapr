async function fetchHeatmapData() {
    const response = await fetch("http://localhost:4000/api/heatmap", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        }
    });
    const points = await response.json();
    return points.savedPositions;
}

async function fetchActiveFloorplan() {
    const response = await fetch("http://localhost:4000/api/floorplan/active", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        }
    });
    const data = await response.json();
    return data.filepath;
}