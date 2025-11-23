/*
Responsibilities:
Fetching state (isLoading/error) and data (activeFloorplan) live together.
Exposes a simple reload() for the UI 
Isolated fetch logic for active floorplan from components that use it.
*/
"use client";

import { useEffect, useState, useCallback } from "react";
import { fetchActiveFloorplan } from "@/lib/floorplanApi";

export default function useActiveFloorplan(token) {
    const [activeFloorplan, setActiveFloorplan] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadActiveFloorplan = useCallback(async () => {
        if (!token) return;

        setIsLoading(true);
        setError(null);

        try {
            const data = await fetchActiveFloorplan(token);
            // null means 404 / no active floorplan
            setActiveFloorplan(data);
        } catch (err) {
            console.error("useActiveFloorplan error:", err);
            setError("Could not load active floorplan.");
            setActiveFloorplan(null);
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!token) return;
        loadActiveFloorplan();
    }, [token, loadActiveFloorplan]);

    return {
        activeFloorplan,
        isLoading,
        error,
        reload: loadActiveFloorplan,
    };
}
