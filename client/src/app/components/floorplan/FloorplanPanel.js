/*
Responsibilities:
All UI states around the floorplan area (loading, error, empty, found).
Knowledge of layout (70vh, col-span-3, max-w-5xl, overflow-hidden).
No knowledge of token, cookies, router, or heatmap.
*/
"use client";

import FloorplanViewer from "./FloorplanViewer";

export default function FloorplanPanel({
    activeFloorplan,
    isLoading,
    error,
    onReload,
    wrapperRef,
    overlayRef,
    imagePath,
    onImageReady,
}) {
    const aspectRatio =
        activeFloorplan &&
            activeFloorplan.widthPixels &&
            activeFloorplan.heightPixels
            ? `${activeFloorplan.widthPixels} / ${activeFloorplan.heightPixels}`
            : "16 / 9";

    return (
        <section className="col-span-3 bg-white rounded-lg shadow p-4">
            <div className="w-full h-[70vh] flex items-center justify-center">
                {isLoading ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
                        <p className="text-gray-600 text-lg">
                            Loading active floorplan...
                        </p>
                    </div>
                ) : error ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-red-700 mb-3">
                            {error}
                        </p>
                        <button
                            type="button"
                            onClick={onReload}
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
                    <div
                        ref={wrapperRef}
                        className="relative w-full max-w-5xl max-h-full mx-auto bg-gray-50 rounded-lg overflow-hidden"
                        style={{ aspectRatio }}
                    >
                        <FloorplanViewer
                            imagePath={imagePath}
                            overlayRef={overlayRef}
                            onImageReady={onImageReady}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}
