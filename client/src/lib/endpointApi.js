// src/lib/endpointApi.js
import { getApiBaseUrl } from "./config";

export async function createEndpoint(token, endpoint) {
  const res = await fetch(`${getApiBaseUrl()}/api/endpoints`, {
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
    throw new Error(
      `Create Endpoint API error: ${res.status} ${res.statusText}`,
    );
  }

  return await res.json();
}

export async function fetchEndpointStatus(token) {
  const res = await fetch(`${getApiBaseUrl()}/api/endpoints/status`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Fetch endpoints API error: ${res.status} ${res.statusText} ${text}`,
    );
  }

  const data = await res.json();

  // Adjust if your controller returns a different shape.
  // e.g. { endpoints: [...] } vs just [ ... ]
  return Array.isArray(data) ? data : (data.endpoints ?? []);
}

export async function updateEndpoint(token, endpoint) {
  const res = await fetch(`${getApiBaseUrl()}/api/endpoints/${endpoint.id}`, {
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
      displayPixelX: endpoint.displayPixelX,
      displayPixelY: endpoint.displayPixelY,
    }),
  });

  if (!res.ok) {
    throw new Error(
      `Update Endpoint API error: ${res.status} ${res.statusText}`,
    );
  }

  return await res.json();
}
