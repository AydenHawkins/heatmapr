"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Cookies from "js-cookie";
import h337 from "heatmap.js";
import { useRouter } from "next/navigation";

async function fetchActiveFloorplan() {
    const response = await fetch("http://localhost:4000/api/floorplan/active", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
    });
    const data = await response.json();
    return data;
}

async function fetchHeatmapData() {
    const response = await fetch("http://localhost:4000/api/heatmap", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        }
    });
    const points = await response.json();
    return points.savedPositions;
}

export default function Home() {
    const [hasIdCookie, setHasIdCookie] = useState(undefined);
    const wrapperRef = useRef(null);
    const overlayRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState(null);
    const router = useRouter();

    useEffect(() => {
        const token = Cookies.get("ID");
        if (!token) {
            router.replace("/login");
        }
    }, [router]);


    const renderHeatmap = useCallback(() => {
        const overlay = overlayRef.current;
        const wrapper = wrapperRef.current;
        if (!overlay || !wrapper || !naturalSize) return;

        fetchHeatmapData()

        const normalizedPoints = points.map(p => ({
            x: p.x,
            y: p.y,
            value: 6
        }));

        const wrapRect = wrapper.getBoundingClientRect();
        const wrapperW = Math.round(wrapRect.width);
        const wrapperH = Math.round(wrapRect.height);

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
    }, [naturalSize]);

    useEffect(() => {
        setHasIdCookie(Boolean(Cookies.get("ID")));
    }, []);

    useEffect(() => {
        renderHeatmap();
        let t = null;
        const onResize = () => {
            clearTimeout(t);
            t = setTimeout(() => renderHeatmap(), 150);
        };
        window.addEventListener("resize", onResize);
    }, [renderHeatmap]);

    const goToSettings = () => {
        router.push("/settings");
    };

    return (
        <main className="fixed inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div ref={wrapperRef} className="relative w-[95vw] h-[95vh]">
                <Image
                    src="/floorplan.png"
                    alt="Floorplan"
                    fill
                    style={{ objectFit: "contain" }}
                    onLoadingComplete={(result) => setNaturalSize({ width: result.naturalWidth, height: result.naturalHeight })}
                    priority
                />

                <div ref={overlayRef} className="absolute inset-0 pointer-events-none z-10" />
            </div>
            <div className="absolute top-4 right-4 z-10">
                <button
                    onClick={goToSettings}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg shadow"
                >
                    Settings
                </button>
            </div>
        </main>
    );
}