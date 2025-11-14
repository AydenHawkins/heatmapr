"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Cookies from "js-cookie";
import h337 from "heatmap.js";
import { useRouter } from "next/navigation";
import "../server";

export default function Home() {
    const [hasIdCookie, setHasIdCookie] = useState(undefined);
    const wrapperRef = useRef(null);
    const overlayRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState(null);
    const [imagePath, setImagePath] = useState("");
    const [imageError, setImageError] = useState(false);
    const router = useRouter();

    useEffect(() => {
            const token = Cookies.get("ID");
            if (!token) {
                router.replace("/login");
            }
        }, [router]);


    const renderHeatmap = useCallback(async () => {
        const overlay = overlayRef.current;
        const wrapper = wrapperRef.current;
        if (!overlay || !wrapper || !naturalSize) return;

        const points = await fetchHeatmapData()
        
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
        const fetchCurFloorplan = async () => {
            try {
                const path = await fetchActiveFloorplan();
                setImagePath(path);
            }catch (err) {
                console.error("Error fetching active floorplan:", err);
                setImageError(true);
            }
        };
        fetchCurFloorplan();
    }, []);

    useEffect(() => {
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
    }, [renderHeatmap]);

    const handleRetryFloorplan = async () => {
        setImageError(false);
        setNaturalSize(null);
        try {
            const path = await fetchActiveFloorplan();
            setImagePath(path);
        } catch (err) {
            console.error("Retry fetch active floorplan failed:", err);
            setImageError(true);
        }
    };

    const goToSettings = () => {
        router.push("/settings");
    };

    return (
        <main className="fixed inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-900">
            <div ref={wrapperRef} className="relative w-[95vw] h-[95vh]">
                {imageError ? (
                    <div className="flex flex-col items-center justify-center w-full h-full bg-white/80 dark:bg-black/60 rounded-lg p-6">
                        <h2 className="text-xl font-semibold mb-2 text-red-700 dark:text-red-400">Failed to load floorplan</h2>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-4 text-center">The floorplan image could not be loaded. Check your network.</p>
                        <div className="flex gap-2">
                            <button
                                onClick={handleRetryFloorplan}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded"
                            >
                                Retry
                            </button>
                            <button
                                onClick={() => setImageError(false)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded"
                            >
                                Dismiss
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <Image
                            key={imagePath}
                            src={imagePath}
                            alt="Floorplan"
                            fill
                            style={{ objectFit: "contain" }}
                            onLoadingComplete={(result) => {
                                setImageError(false);
                                setNaturalSize({ width: result.naturalWidth, height: result.naturalHeight });
                            }}
                            onError={() => setImageError(true)}
                            priority
                        />

                        <div ref={overlayRef} className="absolute inset-0 pointer-events-none z-10" />
                    </>
                )}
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