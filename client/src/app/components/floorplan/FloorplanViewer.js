/*
Responsibilities:
Fully owns the image loading lifecycle and error state.
Provides a single, high-level callback onImageReady to the parent.
Isolated fetch logic for active floorplan from components that use it.
Reusable in any other place we might show a floorplan or other overlayed image.
*/
"use client";

import { useState } from "react";
import Image from "next/image";

export default function FloorplanViewer({
    imagePath,
    overlayRef,
    onImageReady,
}) {
    const [imageError, setImageError] = useState(false);
    const [reloadToken, setReloadToken] = useState(0);

    const handleRetry = () => {
        setImageError(false);
        setReloadToken((t) => t + 1);
    };

    if (!imagePath) {
        return (
            <div className="flex items-center justify-center w-full h-full bg-gray-100">
                <p className="text-gray-600">Loading image...</p>
            </div>
        );
    }

    if (imageError) {
        return (
            <div className="flex flex-col items-center justify-center w-full h-full bg-white/80 dark:bg-black/60 p-6">
                <h2 className="text-xl font-semibold mb-2 text-red-700 dark:text-red-400">
                    Failed to load floorplan
                </h2>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-4 text-center">
                    The floorplan image could not be loaded. Check your network.
                </p>
                <button
                    type="button"
                    onClick={handleRetry}
                    className="px-4 py-2 rounded-md bg-gray-600 text-white hover:bg-gray-800 transition"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <>
            <Image
                key={`${imagePath}-${reloadToken}`}
                src={imagePath}
                alt="Floorplan"
                fill
                style={{ objectFit: "contain" }}
                onLoadingComplete={(result) => {
                    setImageError(false);
                    onImageReady?.({
                        width: result.naturalWidth,
                        height: result.naturalHeight,
                    });
                }}
                onError={() => setImageError(true)}
                priority
            />
            <div
                ref={overlayRef}
                className="absolute inset-0 pointer-events-none z-10"
            />
        </>
    );
}
