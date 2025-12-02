/*
Responsibilities:
Knows about overlayRef, wrapperRef, naturalSize, token, and heatmap.js.
Does not know about React router, auth, or UI layout.
Isolated heatmap rendering logic from components that use it.
*/
"use client";

import { useEffect, useCallback } from "react";
import h337 from "heatmap.js";
import { fetchHeatmapData } from "@/lib/heatmapApi";

export default function useHeatmapRenderer({
  wrapperRef,
  overlayRef,
  naturalSize,
  token,
  activeFloorplan,
  endpoints = [],
}) {
  const renderHeatmap = useCallback(async () => {
    const overlay = overlayRef.current;
    const wrapper = wrapperRef.current;

    if (!overlay || !wrapper || !naturalSize || !token || !activeFloorplan)
      return;

    // Fetch positions from last 60 seconds for real-time accuracy
    const points = await fetchHeatmapData(token, 60);

    const widthMeters = activeFloorplan.widthMeters;
    const heightMeters = activeFloorplan.heightMeters;

    const normalizedPoints = points.map((p) => ({
      x: p.x / widthMeters,
      y: p.y / heightMeters,
      value: 6,
    }));

    const wrapRect = wrapper.getBoundingClientRect();
    const wrapperW = Math.round(wrapRect.width);
    const wrapperH = Math.round(wrapRect.height);

    if (!wrapperW || !wrapperH) {
      requestAnimationFrame(() => renderHeatmap());
      return;
    }

    const imgAspect = naturalSize.width / naturalSize.height;
    const wrapAspect = wrapperW / wrapperH || 1;

    let imageW, imageH, offsetX, offsetY;

    if (wrapAspect > imgAspect) {
      imageH = wrapperH;
      imageW = Math.round(imageH * imgAspect);
      offsetX = Math.round((wrapperW - imageW) / 2);
      offsetY = 0;
    } else {
      imageW = wrapperW;
      imageH = Math.round(imageW / imgAspect);
      offsetX = 0;
      offsetY = Math.round((wrapperH - imageH) / 2);
    }

    if (imageW <= 0 || imageH <= 0) {
      requestAnimationFrame(() => renderHeatmap());
      return;
    }

    overlay.style.position = "absolute";
    overlay.style.left = `${offsetX}px`;
    overlay.style.top = `${offsetY}px`;
    overlay.style.width = `${imageW}px`;
    overlay.style.height = `${imageH}px`;

    overlay.innerHTML = "";

    const heatmapInstance = h337.create({
      container: overlay,
      radius: Math.max(60, Math.round(Math.min(imageW, imageH) * 0.2)), // Larger radius - 20% of image size for better coverage
      maxOpacity: 0.6, // Slightly lower opacity for better visibility
      minOpacity: 0.0,
      blur: 0.85, // Good blur for smooth gradient
    });

    const data = {
      max: 10,
      data: normalizedPoints.map((p) => ({
        x: Math.round(Math.min(Math.max(0, p.x * imageW), imageW - 1)),
        y: Math.round(Math.min(Math.max(0, p.y * imageH), imageH - 1)),
        value: p.value,
      })),
    };

    console.log("heatmap.setData", { data, imageW, imageH });

    try {
      heatmapInstance.setData(data);
    } catch (err) {
      console.error("heatmap.setData error", { err, imageW, imageH, data });
      setTimeout(() => renderHeatmap(), 50);
    }
    // --- Endpoint markers (Pis) ---
    if (Array.isArray(endpoints) && endpoints.length > 0) {
      endpoints.forEach((ep) => {
        let markerX, markerY;

        // Use visual display coordinates if available (user clicked on floorplan)
        if (
          typeof ep.displayPixelX === "number" &&
          typeof ep.displayPixelY === "number"
        ) {
          // Scale from natural image size to rendered image size
          const scaleX = imageW / naturalSize.width;
          const scaleY = imageH / naturalSize.height;
          markerX = ep.displayPixelX * scaleX;
          markerY = ep.displayPixelY * scaleY;
        } else if (
          typeof ep.x === "number" &&
          typeof ep.y === "number" &&
          widthMeters > 0 &&
          heightMeters > 0
        ) {
          // Fall back to calculating from physical coordinates
          const xNorm = ep.x / widthMeters;
          const yNorm = ep.y / heightMeters;
          markerX = xNorm * imageW;
          markerY = yNorm * imageH;
        } else {
          // Skip this endpoint if no positioning data
          return;
        }

        // Use online/offline status for color (green for online, gray for offline)
        const isOnline = ep.isOnline === true;
        const markerColor = isOnline ? "#22c55e" : "#6b7280"; // green-500 : gray-500
        const ringColor = isOnline ? "#86efac" : "#d1d5db"; // green-300 : gray-300

        const marker = document.createElement("div");
        marker.style.position = "absolute";
        marker.style.width = "16px";
        marker.style.height = "16px";
        marker.style.borderRadius = "9999px";
        marker.style.backgroundColor = markerColor;
        marker.style.boxShadow = `0 0 0 3px ${ringColor}`;
        marker.style.transform = "translate(-50%, -50%)";
        marker.style.left = `${markerX}px`;
        marker.style.top = `${markerY}px`;
        marker.style.cursor = "pointer";
        marker.style.zIndex = "10";
        marker.title = ep.name || "Endpoint";

        overlay.appendChild(marker);
      });
    }
  }, [overlayRef, wrapperRef, naturalSize, token, activeFloorplan, endpoints]);

  useEffect(() => {
    if (!naturalSize || !token) return;

    renderHeatmap();

    // Auto-refresh heatmap every 5 seconds for real-time updates
    // Only refresh when tab is visible to prevent unnecessary server wake-ups
    const refreshInterval = setInterval(() => {
      if (!document.hidden) {
        renderHeatmap();
      }
    }, 5000);

    let t = null;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => renderHeatmap(), 150);
    };

    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
      clearInterval(refreshInterval);
    };
  }, [renderHeatmap, naturalSize, token, activeFloorplan]);
}
