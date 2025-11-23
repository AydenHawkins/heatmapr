/*
Responsibilities:
Knows about overlayRef, wrapperRef, naturalSize, token, and heatmap.js.
Does not know about React router, auth, or UI layout.
Isolated heatmap rendering logic from components that use it.
*/
"use client";

import { useEffect, useCallback } from "react";
import h337 from "heatmap.js";
import fetchHeatmapData from "@/lib/heatmapApi";

export default function useHeatmapRenderer({
    wrapperRef,
    overlayRef,
    naturalSize,
    token,
}) {
    const renderHeatmap = useCallback(async () => {
        const overlay = overlayRef.current;
        const wrapper = wrapperRef.current;

        if (!overlay || !wrapper || !naturalSize || !token) return;

        const points = await fetchHeatmapData(token);

        const normalizedPoints = points.map((p) => ({
            x: p.x,
            y: p.y,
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
            radius: Math.max(8, Math.round(Math.min(imageW, imageH) * 0.03)),
            maxOpacity: 0.6,
            minOpacity: 0.0,
            blur: 0.75,
        });

        const data = {
            max: 10,
            data: normalizedPoints.map((p) => ({
                x: Math.min(Math.max(0, Math.round(p.x * imageW)), Math.max(0, imageW - 1)),
                y: Math.min(Math.max(0, Math.round(p.y * imageH)), Math.max(0, imageH - 1)),
                value: p.value,
            })),
        };

        try {
            heatmapInstance.setData(data);
        } catch (err) {
            console.error("heatmap.setData error", { err, imageW, imageH, data });
            setTimeout(() => renderHeatmap(), 50);
        }
    }, [overlayRef, wrapperRef, naturalSize, token]);

    useEffect(() => {
        if (!naturalSize || !token) return;

        renderHeatmap();

        let t = null;
        const onResize = () => {
            clearTimeout(t);
            t = setTimeout(() => renderHeatmap(), 150);
        };

        window.addEventListener("resize", onResize);
        return () => {
            window.removeEventListener("resize", onResize);
            clearTimeout(t);
        };
    }, [renderHeatmap, naturalSize, token]);
}
