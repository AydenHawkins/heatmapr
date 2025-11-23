// src/hooks/useEndpoints.js
"use client";

import { useEffect, useState, useCallback } from "react";
import { fetchEndpointStatus } from "@/lib/endpointApi";

export default function useEndpoints(token) {
    const [endpoints, setEndpoints] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadEndpoints = useCallback(async () => {
        if (!token) return;

        setIsLoading(true);
        setError(null);

        try {
            const data = await fetchEndpointStatus(token);
            setEndpoints(data);
        } catch (err) {
            console.error("useEndpoints error:", err);
            setError("Could not load endpoints.");
            setEndpoints([]);
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!token) return;
        loadEndpoints();
    }, [token, loadEndpoints]);

    return {
        endpoints,
        isLoading,
        error,
        reload: loadEndpoints,
    };
}
