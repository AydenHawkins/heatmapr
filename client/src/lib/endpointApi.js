// src/lib/endpointApi.js

export async function createEndpoint(token, endpoint) {
    const res = await fetch("http://localhost:4000/api/endpoint", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            name: endpoint.name,
            x: endpoint.x,
            y: endpoint.y,
            z: endpoint.z,
        }),
    });

    if (!res.ok) {
        throw new Error(`Create Endpoint API error: ${res.status} ${res.statusText}`);
    }

    return await res.json();
}

export async function updateEndpoint(token, endpoint) {
    const res = await fetch(`http://localhost:4000/api/endpoint/${endpoint.id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            name: endpoint.name,
            x: endpoint.x,
            y: endpoint.y,
            z: endpoint.z,
        }),
    });

    if (!res.ok) {
        throw new Error(`Update Endpoint API error: ${res.status} ${res.statusText}`);
    }

    return await res.json();
}
