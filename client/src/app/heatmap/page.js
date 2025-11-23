"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import useActiveFloorplan from "@/hooks/useActiveFloorplan";
import useHeatmapRenderer from "@/hooks/useHeatmapRenderer";
import useEndpoints from "@/hooks/useEndpoints";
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

    const { activeFloorplan, isLoading, error, reload } = useActiveFloorplan(token);
    const {
        endpoints,
        isLoading: endpointsLoading,
        error: endpointsError,
        reload: reloadEndpoints,
    } = useEndpoints(token);
    const wrapperRef = useRef(null);
    const overlayRef = useRef(null);
    const [naturalSize, setNaturalSize] = useState(null);

    useHeatmapRenderer({
        wrapperRef,
        overlayRef,
        naturalSize,
        token,
        activeFloorplan,
        endpoints,
    });

    const imagePath =
        activeFloorplan && activeFloorplan.imageUrl
            ? `http://server:4000${activeFloorplan.imageUrl}`
            : null;

    if (!token) {
        // Don’t render app UI for unauthenticated users
        return null;
    }

    return (
        <main className="min-h-screen bg-gray-100 p-6">
            <div className="grid grid-cols-4 gap-6 h-full">
                <section className="col-span-1 bg-white rounded-lg shadow p-4 flex flex-col justify-evenly">
                    {/* left controls */}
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
