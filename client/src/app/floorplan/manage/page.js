// app/floorplan/manage/page.js
"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import {
    fetchFloorplans,
    activateFloorplanById,
    updateFloorplanDimensions,
    deleteFloorplan,
} from "@/lib/floorplanApi";


export default function ManageFloorplansPage() {
    const [floorplans, setFloorplans] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeRequestId, setActiveRequestId] = useState(null); // track which FP is being updated
    const [dimensionsDraft, setDimensionsDraft] = useState({}); // { [id]: { widthMeters, heightMeters } }

    const router = useRouter();

    const token = Cookies.get("ID");

    // Auth guard
    useEffect(() => {
        if (!token) {
            router.replace("/login");
        }
    }, [token, router]);

    // Load all floorplans
    useEffect(() => {
        if (!token) return;
        (async () => {
            try {
                setIsLoading(true);
                setError(null);
                const data = await fetchFloorplans(token);
                setFloorplans(data);
            } catch (err) {
                console.error("Error fetching floorplans:", err);
                setError(err.message || "Failed to load floorplans.");
            } finally {
                setIsLoading(false);
            }
        })();
    }, [token]);

    function getDraftDimensions(fp) {
        const draft = dimensionsDraft[fp.id] || {};
        return {
            widthMeters: draft.widthMeters ?? (fp.widthMeters || ""),
            heightMeters: draft.heightMeters ?? (fp.heightMeters || ""),
        };
    }

    function handleDimensionsChange(id, field, value) {
        setDimensionsDraft((prev) => ({
            ...prev,
            [id]: {
                ...prev[id],
                [field]: value,
            },
        }));
    }

    async function handleSaveDimensions(fp) {
        const { widthMeters, heightMeters } = getDraftDimensions(fp);

        if (!widthMeters || !heightMeters) {
            toast.error("Both width and height are required to set dimensions.");
            return;
        }

        const widthVal = parseFloat(widthMeters);
        const heightVal = parseFloat(heightMeters);

        if (Number.isNaN(widthVal) || Number.isNaN(heightVal) || widthVal <= 0 || heightVal <= 0) {
            toast.error("Width and height must be positive numbers.");
            return;
        }

        try {
            setActiveRequestId(fp.id);
            setError(null);
            const updated = await updateFloorplanDimensions(token, fp.id, widthVal, heightVal);

            setFloorplans((prev) =>
                prev.map((p) => (p.id === fp.id ? updated : p)),
            );
            toast.success("Dimensions updated.");

        } catch (err) {
            console.error("Error updating dimensions:", err);
            setError(err.message || "Failed to update dimensions.");
        } finally {
            setActiveRequestId(null);
        }
    }

    async function handleActivate(fp) {
        try {
            setActiveRequestId(fp.id);
            setError(null);
            const updated = await activateFloorplanById(token, fp.id);

            // Update list so only this one is active
            setFloorplans((prev) =>
                prev.map((p) =>
                    p.id === updated.id
                        ? { ...p, isActive: true }
                        : { ...p, isActive: false },
                ),
            );
            toast.success(`"${fp.name}" is now the active floorplan.`);

        } catch (err) {
            console.error("Error activating floorplan:", err);
            setError(err.message || "Failed to activate floorplan.");
        } finally {
            setActiveRequestId(null);
        }
    }

    async function handleDelete(fp) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${fp.name}"? This cannot be undone.`
        );
        if (!confirmed) return;

        try {
            setActiveRequestId(fp.id);
            setError(null);

            await deleteFloorplan(token, fp.id);

            // Dynamically update the list in state
            setFloorplans((prev) => prev.filter((p) => p.id !== fp.id));
            toast.success(`"${fp.name}" has been deleted.`);

        } catch (err) {
            console.error("Error deleting floorplan:", err);
            setError(err.message || "Failed to delete floorplan.");
            toast.error(`Failed to delete "${fp.name}".`);
        } finally {
            setActiveRequestId(null);
        }
    }

    return (
        <main className="min-h-screen bg-gray-100 p-6 flex flex-col items-center">
            <div className="w-full max-w-5xl bg-white rounded-lg shadow p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between mb-2">
                    <div>
                        <h1 className="text-2xl font-bold">Manage Floorplans</h1>
                        <p className="text-sm text-gray-600">
                            View, activate, edit dimensions, or delete floorplans.
                        </p>
                    </div>
                </header>

                {error && (
                    <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {isLoading ? (
                    <div className="flex items-center justify-center h-64">
                        <p className="text-gray-600 text-lg">Loading floorplans...</p>
                    </div>
                ) : floorplans.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center">
                        <p className="text-gray-700 text-lg mb-2">
                            No floorplans found.
                        </p>
                        <p className="text-sm text-gray-500">
                            Upload a floorplan first, then manage it here.
                        </p>
                        <button
                            type="button"
                            onClick={() => router.push("/floorplan/upload")}
                            className="mt-4 px-4 py-2 rounded-md bg-gray-700 text-white hover:bg-gray-900"
                        >
                            Upload Floorplan
                        </button>
                    </div>
                ) : (
                    <div className="border rounded-md bg-gray-50 max-h-[65vh] overflow-y-auto p-3 space-y-3">
                        {floorplans.map((fp) => {
                            const { widthMeters, heightMeters } = getDraftDimensions(fp);
                            const isBusy = activeRequestId === fp.id;

                            return (
                                <div
                                    key={fp.id}
                                    className="bg-white rounded-md border border-gray-200 p-4 flex flex-col gap-3"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex flex-col">
                                            <h2 className="text-lg font-semibold">
                                                {fp.name}
                                            </h2>
                                            <p className="text-xs text-gray-500">
                                                {fp.imageUrl}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                Pixels: {fp.widthPixels} × {fp.heightPixels}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                Meters:{" "}
                                                {fp.widthMeters || 0} × {fp.heightMeters || 0}{" "}
                                                (ppm: {fp.pixelsPerMeter || 0})
                                            </p>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            {fp.isActive && (
                                                <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 border border-green-200">
                                                    Active
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleActivate(fp)}
                                                disabled={isBusy || fp.isActive}
                                                className="px-3 py-1 text-xs rounded-md bg-gray-700 text-white hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {fp.isActive
                                                    ? "Currently Active"
                                                    : isBusy
                                                        ? "Activating..."
                                                        : "Set Active"}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                                Width (meters)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={widthMeters}
                                                onChange={(e) =>
                                                    handleDimensionsChange(
                                                        fp.id,
                                                        "widthMeters",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full border rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-gray-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                                Height (meters)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={heightMeters}
                                                onChange={(e) =>
                                                    handleDimensionsChange(
                                                        fp.id,
                                                        "heightMeters",
                                                        e.target.value,
                                                    )
                                                }
                                                className="w-full border rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-gray-500"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-between pt-1">
                                        <button
                                            type="button"
                                            onClick={() => handleSaveDimensions(fp)}
                                            disabled={isBusy}
                                            className="px-3 py-1 text-xs rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isBusy ? "Saving..." : "Save Dimensions"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(fp)}
                                            disabled={isBusy}
                                            className="px-3 py-1 text-xs rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isBusy ? "Working..." : "Delete"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </main>
    );
}
