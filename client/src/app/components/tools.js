export async function fetchHeatmapData(token) {
    const res = await fetch("http://localhost:4000/api//positions/heatmap", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        }
    });
    if (!res.ok) {
        throw new Error(`Heatmap API error: ${res.status} ${res.statusText}`);
    }
    const points = await res.json();
    return points.savedPositions;
}

export async function createEndpoint(token, endpoint) {
    const res = await fetch("http://localhost:4000/api/endpoint", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: {
            name: endpoint.name,
            x: endpoint.x,
            y: endpoint.y,
            z: endpoint.z,
        }
    });

    if (!res.ok) {
        throw new Error(`Create Endpoint API error: ${res.status} ${res.statusText}`);
    }
}

export async function setEndpoints(token, endpoint) {
    const res = await fetch(`http://localhost:4000/endpoint/${endpoint.id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            id: endpoint.id,
        },
        body: {
            name: endpoint.name,
            x: endpoint.x,
            y: endpoint.y,
            z: endpoint.z,
        }
    });

    if (!res.ok) {
        throw new Error(`Set Endpoint API error: ${res.status} ${res.statusText}`);
    }
}

export async function uploadFloorplan(token, floorplanData) {
    const res = await fetch("http://localhost:4000/api/floorplan", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: floorplanData,
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
            `Upload Floorplan API error: ${res.status} ${res.statusText} ${text}`
        );
    }

    return await res.json();
}

// fetch the list of floorplans
export async function fetchFloorplans(token) {
    const res = await fetch("http://localhost:4000/api/floorplan", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Get Floorplans API error: ${res.status} ${res.statusText} ${text}`);
    }

    return await res.json();
}

// Activate a floorplan by id
export async function activateFloorplan(token, id) {
    const res = await fetch(`http://localhost:4000/api/floorplan/${id}/activate`, {
        method: "PUT", // or POST – adjust to match your route
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Activate floorplan failed: ${res.status} ${text}`);
    }

    return await res.json();
}

// Update width/height in meters
export async function updateFloorplanDimensions(token, id, widthMeters, heightMeters) {
    const res = await fetch(`http://localhost:4000/api/floorplan/${id}/dimensions`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ widthMeters, heightMeters }),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Update dimensions failed: ${res.status} ${text}`);
    }

    return await res.json();
}

// Delete a floorplan by id
export async function deleteFloorplan(token, id) {
    const res = await fetch(`http://localhost:4000/api/floorplan/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Delete floorplan failed: ${res.status} ${text}`);
    }

    return true;
}