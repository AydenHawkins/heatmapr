"use client";

import React, { useEffect, useState, useRef } from "react";
import Cookies from "js-cookie";
import h337 from "heatmap.js";
import { useRouter } from "next/navigation";

export default function Home() {
    const [hasIdCookie, setHasIdCookie] = useState(undefined);
    const heatmapRef = useRef(null);
    const router = useRouter();

    useEffect(() => {
        setHasIdCookie(Cookies.get("ID"));
    }, []);

    useEffect(() => {
        const heatmapInstance = h337.create({
            container: heatmapRef.current,
            radius: 50,
            maxOpacity: 0.6,
            minOpacity: 0,
            blur: 0.75
        });

        const data = {
            max: 10,
            data: [
                { x: 350, y: 300, value: 6 },
                { x: 500, y: 300, value: 6 },
                { x: 350, y: 425, value: 6 },
                { x: 500, y: 425, value: 6 },
                { x: 900, y: 250, value: 10 }
            ]
        };

        heatmapInstance.setData(data);
    }, []);

    const goToSettings = () => {
        router.push("/settings");
    };

    return (
        <main>
            <div
                ref={heatmapRef}
                className="fixed inset-0 z-0 overflow-hidden bg-cover bg-center"
                style={{ backgroundImage: "url('floorplan.png')", width: '100vw', height: '100vh' }}
            ></div>
            <div className="absolute top-4 right-4 z-10">
                <button
                    onClick={goToSettings}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg shadow"
                >
                    Settings
                </button>
            </div>
        </main>
    )
}