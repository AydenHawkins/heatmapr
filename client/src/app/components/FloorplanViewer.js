"use client";

import Image from "next/image";

export default function FloorplanViewer({
    imagePath,
    imageError,
    setImageError,
    setNaturalSize,
    onRetry,
    wrapperRef,
    overlayRef,
}) {
    return (
        <div ref={wrapperRef} className="relative w-full h-full">
            {imageError ? (
                <div className="flex flex-col items-center justify-center w-full h-full bg-white/80 dark:bg-black/60 rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-2 text-red-700 dark:text-red-400">
                        Failed to load floorplan
                    </h2>
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-4 text-center">
                        The floorplan image could not be loaded. Check your network.
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={onRetry}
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
                            setNaturalSize({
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
            )}
        </div>
    );
}
