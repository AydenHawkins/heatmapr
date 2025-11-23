"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import useActiveFloorplan from "@/hooks/useActiveFloorplan";
import useHeatmapRenderer from "@/hooks/useHeatmapRenderer";
import FloorplanPanel from "@/app/components/floorplan/FloorplanPanel";

export default function HeatmapPage() {
    const router = useRouter();
    const [token, setToken] = useState(() => Cookies.get("ID") || null);

    // Auth guard
    useEffect(() => {
        if (!token) {
            router.replace("/login");
        }
    }, [router, token]);

    function handleCreateEndpoint() {
        router.push("/create");
    }

    function handleSetEndpoints() {
        router.push("/set");
    }

    const { activeFloorplan, isLoading, error, reload } = useActiveFloorplan(token);

    const wrapperRef = useRef(null);
    const overlayRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState(null);

    useHeatmapRenderer({
        wrapperRef,
        overlayRef,
        naturalSize,
        token,
    });

    const imagePath =
        activeFloorplan && activeFloorplan.imageUrl
            ? `http://server:4000${activeFloorplan.imageUrl}`
            : null;

    if (!token) {
        // Don’t render app UI for unauthenticated users
        return null;
    }

    useEffect(() => {
        loadActiveFloorplan();
    });

    function handleRetryFloorplanImage() {
        setImageError(false);
    }

    function handleRefreshFloorplan() {
        loadActiveFloorplan();
    }

    const aspectRatio =
        activeFloorplan && activeFloorplan.widthPixels && activeFloorplan.heightPixels
            ? `${activeFloorplan.widthPixels} / ${activeFloorplan.heightPixels}`
            : "16 / 9";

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

        // get aspect ratio with floorplan dimensions from server, 
        // natural image size used as backup
        const floorplanAspect = activeFloorplan && activeFloorplan.widthPixels && activeFloorplan.heightPixels
            ? activeFloorplan.widthPixels / activeFloorplan.heightPixels
            : naturalSize.width / naturalSize.height;
        
        const wrapAspect = wrapperW / wrapperH || 1;

        let imageW, imageH, offsetX, offsetY;
        if (wrapAspect > floorplanAspect) {
            imageH = wrapperH;
            imageW = Math.round(imageH * floorplanAspect);
            offsetX = Math.round((wrapperW - imageW) / 2);
            offsetY = 0;
        } else {
            imageW = wrapperW;
            imageH = Math.round(imageW / floorplanAspect);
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
    }, [naturalSize, token, activeFloorplan]);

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
        return () => {
            window.removeEventListener("resize", onResize);
            clearTimeout(t);
        };
    }, [renderHeatmap]);

    return (
        <main className="min-h-screen bg-gray-100 p-6">
            <div className="grid grid-cols-4 gap-6 h-full">
                <section className="col-span-1 bg-white rounded-lg shadow p-4 flex flex-col justify-evenly">
                    {/* left controls untouched */}
                    <button
                        type="button"
                        onClick={() => router.push("/endpoints/create")}
                        className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition"
                    >
                        Create Endpoint
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push("/endpoints/set")}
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
