"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import useDemoHeatmapRenderer from "@/hooks/useDemoHeatmapRenderer";
import FloorplanPanel from "@/app/components/floorplan/FloorplanPanel";
import { getApiBaseUrl } from "@/lib/config";

export default function DemoPage() {
  const [activeFloorplan, setActiveFloorplan] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const wrapperRef = useRef(null);
  const overlayRef = useRef(null);
  const [naturalSize, setNaturalSize] = useState(null);

  // Fetch active floorplan without authentication
  const fetchActiveFloorplan = useCallback(async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/floorplan/active`);

      if (res.status === 404) {
        setActiveFloorplan(null);
        return;
      }

      if (!res.ok) {
        throw new Error(`Failed to fetch floorplan: ${res.status}`);
      }

      const data = await res.json();
      setActiveFloorplan(data);
    } catch (err) {
      console.error("Error fetching floorplan:", err);
      setError("Could not load floorplan");
    }
  }, []);

  // Fetch endpoints without authentication
  const fetchEndpoints = useCallback(async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/endpoints/status`);

      if (!res.ok) {
        throw new Error(`Failed to fetch endpoints: ${res.status}`);
      }

      const data = await res.json();
      setEndpoints(Array.isArray(data) ? data : data.endpoints ?? []);
    } catch (err) {
      console.error("Error fetching endpoints:", err);
      setError("Could not load endpoints");
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchActiveFloorplan(), fetchEndpoints()]);
      setIsLoading(false);
    };

    loadData();
  }, [fetchActiveFloorplan, fetchEndpoints]);

  // Reload function for error recovery
  const reload = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    await Promise.all([fetchActiveFloorplan(), fetchEndpoints()]);
    setIsLoading(false);
  }, [fetchActiveFloorplan, fetchEndpoints]);

  // Use the demo heatmap renderer hook (no authentication required)
  useDemoHeatmapRenderer({
    wrapperRef,
    overlayRef,
    naturalSize,
    activeFloorplan,
    endpoints,
  });

  const imagePath = activeFloorplan?.imageUrl ?? null;

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="flex flex-col gap-6 h-full">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-4">
          <h1 className="text-2xl font-bold text-gray-800">
            Live Heatmap Demo
          </h1>
          <p className="text-gray-600 mt-2">
            Real-time device tracking and positioning
          </p>
        </div>

        {/* Floorplan Panel - Full Width */}
        <FloorplanPanel
          activeFloorplan={activeFloorplan}
          isLoading={isLoading}
          error={error}
          onReload={reload}
          wrapperRef={wrapperRef}
          overlayRef={overlayRef}
          imagePath={imagePath}
          onImageReady={setNaturalSize}
        />
      </div>
    </main>
  );
}
