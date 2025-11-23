// src/lib/floorplanApi.js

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
        throw new Error(
            `Get Floorplans API error: ${res.status} ${res.statusText} ${text}`
        );
    }

    return await res.json();
}

export async function fetchActiveFloorplan(token) {
    const res = await fetch("http://localhost:4000/api/floorplan/active", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    if (res.status === 404) {
        // No active floorplan configured
        return null;
    }

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
            `Fetch active floorplan failed: ${res.status} ${res.statusText} ${text}`
        );
    }

    return await res.json();
}

export async function activateFloorplanById(token, id) {
    const res = await fetch(
        `http://localhost:4000/api/floorplan/${id}/activate`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Activate floorplan failed: ${res.status} ${text}`);
    }

    return await res.json();
}

export async function updateFloorplanDimensions(
    token,
    id,
    widthMeters,
    heightMeters
) {
    const res = await fetch(
        `http://localhost:4000/api/floorplan/${id}/dimensions`,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ widthMeters, heightMeters }),
        }
    );

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Update dimensions failed: ${res.status} ${text}`);
    }

    return await res.json();
}

export async function deleteFloorplan(token, id) {
    const res = await fetch(
        `http://localhost:4000/api/floorplan/${id}`,
        {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Delete floorplan failed: ${res.status} ${text}`);
    }

    return true;
}
