"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import Cookies from "js-cookie";
import h337 from "heatmap.js";
import { useRouter } from "next/navigation";
import FloorplanViewer from "../components/FloorplanViewer";
import fetchHeatmapData from "../components/tools.js";

export default function HomePage() {
    // AUTH / GLOBAL STATE
    const [hasIdCookie, setHasIdCookie] = useState(undefined);
    const [token, setToken] = useState(null);
    const router = useRouter();
    // FLOORPLAN VIEWER REFS & IMAGE STATE
    const wrapperRef = useRef(null);
    const overlayRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState(null);
    const [imageError, setImageError] = useState(false);
    // ACTIVE FLOORPLAN DATA & LOADING STATE
    const [activeFloorplan, setActiveFloorplan] = useState(null);
    const [isLoadingFloorplan, setIsLoadingFloorplan] = useState(true);
    const [floorplanFetchError, setFloorplanFetchError] = useState(null);

    // Ensure we have the ID cookie and set token
    useEffect(() => {
        const t = Cookies.get("ID");
        if (!t) {
            router.replace("/login");
            return;
        }
        setToken(t);
    }, [router]);

    const imagePath =
        activeFloorplan && activeFloorplan.imageUrl
            ? `http://server:4000${activeFloorplan.imageUrl}`
            : null;

    // FLOORPLAN FETCH LOGIC
    // TODO: This whole block is a good candidate for a custom hook, e.g.
    async function loadActiveFloorplan() {
        console.log("Fetching active floorplan...");
        try {
            setIsLoadingFloorplan(true);
            setFloorplanFetchError(null);
            const res = await fetch("http://localhost:4000/api/floorplan/active", {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

            console.log("Active floorplan response status:", res.status);

            if (res.status === 404) {
                // No active floorplan configured
                console.log("No active floorplan found (404).");
                setActiveFloorplan(null);
                setIsLoadingFloorplan(false);
                return;
            }

            if (!res.ok) {
                throw new Error("Failed to fetch active floorplan");
            }

            const data = await res.json();
            console.log("Active floorplan JSON:", data);
            setActiveFloorplan(data);
        } catch (err) {
            console.error("Error loading active floorplan:", err);
            setFloorplanFetchError("Could not load active floorplan.");
            setActiveFloorplan(null);
        } finally {
            setIsLoadingFloorplan(false);
        }
    }

    useEffect(() => {
        if (!token) return;
        loadActiveFloorplan();
    }, [token]);

    // FLOORPLAN IMAGE HANDLERS
    // Clear image error so the FloorplanViewer can attempt to reload the image.
    function handleRetryFloorplanImage() {
        setImageError(false);
    }

    // Re-run the floorplan API fetch
    function handleRefreshFloorplan() {
        loadActiveFloorplan();
    }

    const aspectRatio =
        activeFloorplan && activeFloorplan.widthPixels && activeFloorplan.heightPixels
            ? `${activeFloorplan.widthPixels} / ${activeFloorplan.heightPixels}`
            : "16 / 9";
    // HEATMAP RENDERING LOGIC
    // TODO: Another good candidate for extraction: useHeatmapRenderer(overlayRef, wrapperRef, naturalSize)
    const renderHeatmap = useCallback(async () => {
        const overlay = overlayRef.current;
        const wrapper = wrapperRef.current;
        if (!overlay || !wrapper || !naturalSize) return;

        const points = await fetchHeatmapData(token);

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
    }, [naturalSize, token]);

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

    return (
        <main className="min-h-screen bg-gray-100 p-6">
            <div className="grid grid-cols-4 gap-6 h-full">
                <section className="col-span-1 bg-white rounded-lg shadow p-4 flex flex-col justify-evenly">
                    <button
                        type="button"
                        className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition"
                    >
                        Create Endpoint
                    </button>
                    <button
                        type="button"
                        className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition"
                    >
                        Set Endpoints
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push("/floorplan/upload")}
                        className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition"
                    >
                        Upload Floorplan
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push("/floorplan/manage")}
                        className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition"
                    >
                        Manage Floorplans
                    </button>
                </section>

                {/* Right: Floorplan area (3/4 width) */}
                <section className="col-span-3 bg-white rounded-lg shadow p-4">
                    {/* Outer container for aspect-ratio-correct viewer */}
                    <div
                        className="w-full h-[70vh] flex items-center justify-center"
                    >
                        {isLoadingFloorplan ? (
                            <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
                                <p className="text-gray-600 text-lg">
                                    Loading active floorplan...
                                </p>
                            </div>
                        ) : floorplanFetchError ? (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 border border-red-200 rounded-lg p-4">
                                <p className="text-red-700 mb-3">
                                    {floorplanFetchError}
                                </p>
                                <button
                                    type="button"
                                    onClick={handleRefreshFloorplan}
                                    className="px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-700 transition"
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : !activeFloorplan ? (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-200 border-2 border-dashed border-gray-400 rounded-lg">
                                <p className="text-gray-700 text-lg mb-4">
                                    No active floorplan.
                                </p>
                            </div>
                        ) : (
                            // When we have an active floorplan, use the server-provided aspect ratio
                            <div
                                className="w-full max-w-5xl mx-auto bg-gray-50 rounded-lg overflow-hidden"
                                style={{ aspectRatio }}
                            >
                                <FloorplanViewer
                                    imagePath={imagePath}
                                    imageError={imageError}
                                    setImageError={setImageError}
                                    setNaturalSize={setNaturalSize}
                                    onRetry={handleRetryFloorplanImage}
                                    wrapperRef={wrapperRef}
                                    overlayRef={overlayRef}
                                />
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}