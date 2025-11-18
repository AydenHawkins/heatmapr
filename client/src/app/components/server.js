export async function fetchHeatmapData(token) {
    const response = await fetch("http://localhost:4000/api//positions/heatmap", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        }
    });
    if (!response.ok) {
        throw new Error(`Heatmap API error: ${response.status} ${response.statusText}`);
    }
    const points = await response.json();
    return points.savedPositions;
}
export async function createEndpoint(token, endpoint) {
    const response = await fetch("http://localhost:4000/api/endpoint", {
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

    if (!response.ok) {
        throw new Error(`Create Endpoint API error: ${response.status} ${response.statusText}`);
    }
}

export async function setEndpoints(token, endpoint) {
    const response = await fetch(`http://localhost:4000/endpoint/${endpoint.id}`, {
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

    if (!response.ok) {
        throw new Error(`Set Endpoint API error: ${response.status} ${response.statusText}`);
    }
}


export async function uploadFloorplan(token, floorplanData) {
    const response = await fetch("http://localhost:4000/api/floorplan", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: floorplanData,
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(
            `Upload Floorplan API error: ${response.status} ${response.statusText} ${text}`
        );
    }

    return await response.json();
}


export async function getFloorplans(token) {
    const response = await fetch("http://localhost:4000/api/floorplan", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        }
    });

    if (!response.ok) {
        throw new Error(`Get Floorplans API error: ${response.status} ${response.statusText}`);
    }

    const floorplans = await response.json();
    return floorplans;
}

export async function setActiveFloorplan(token) {
    const response = await fetch(`http://localhost:4000/api/floorplan/activate`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        }
    });
    if (res.status === 404) {
        return res.status;
    }
    if (!response.ok) {
        throw new Error(`Set Active Floorplan API error: ${response.status} ${response.statusText}`);
    }
}