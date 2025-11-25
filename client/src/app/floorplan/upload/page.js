"use client";

import React, { useState } from "react";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import { uploadFloorplan } from "@/lib/floorplanApi";


export default function UploadFloorplanPage() {
    const [name, setName] = useState("");
    const [file, setFile] = useState(null);
    const [heightMeters, setHeightMeters] = useState("");
    const [widthMeters, setWidthMeters] = useState("");
    const [isActive, setIsActive] = useState(false);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    const router = useRouter();

    function handleFileChange(e) {
        const selectedFile = e.target.files?.[0] || null;
        setFile(selectedFile);
        setError(null);
        setSuccessMessage(null);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!name.trim()) {
            setError("Please enter a floorplan name.");
            return;
        }

        if (!file) {
            setError("Please choose a floorplan image (PNG/JPG).");
            return;
        }

        const token = Cookies.get("ID");
        if (!token) {
            setError("You are not authenticated. Please log in again.");
            router.replace("/login");
            return;
        }

        try {
            setIsSubmitting(true);

            const formData = new FormData();
            formData.append("name", name.trim());

            formData.append("image", file);

            if (heightMeters.trim() !== "") {
                formData.append("heightMeters", heightMeters.trim());
            }
            if (widthMeters.trim() !== "") {
                formData.append("widthMeters", widthMeters.trim());
            }

            formData.append("isActive", String(isActive));

            const createdFloorplan = await uploadFloorplan(token, formData);
            console.log("Floorplan created:", createdFloorplan);

            setSuccessMessage(
                isActive
                    ? "Floorplan uploaded and set as active."
                    : "Floorplan uploaded successfully."
            );
            setName("");
            setFile(null);
            setHeightMeters("");
            setWidthMeters("");

            setTimeout(() => {
                router.push("/heatmap");
            }, 800);
        } catch (err) {
            console.error("Error uploading floorplan:", err);
            setError(err.message || "Error uploading floorplan.");
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleCancel() {
        router.push("/heatmap");
    }

    return (
        <main className="min-h-screen bg-gray-100 p-6 flex items-center justify-center">
            <div className="w-full max-w-xl bg-white rounded-lg shadow p-6">
                <header className="mb-6">
                    <h1 className="text-2xl font-bold mb-1">
                        Upload Floorplan
                    </h1>
                    <p className="text-sm text-gray-600">
                        Select a floorplan image and provide any known physical
                        dimensions.
                    </p>
                </header>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Floorplan Name
                        </label>
                        <input
                            type="text"
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
                            placeholder="e.g., Third Floor West Wing"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Width (meters)
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                id="width"
                                value={widthMeters}
                                onChange={(e) => setWidthMeters(e.target.value)}
                                className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
                                placeholder="optional"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Height (meters)
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                id="height"
                                value={heightMeters}
                                onChange={(e) => setHeightMeters(e.target.value)}
                                className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-500"
                                placeholder="optional"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Floorplan Image
                        </label>
                        <input
                            type="file"
                            id="image"
                            accept="image/png, image/jpeg, image/jpg"
                            onChange={handleFileChange}
                            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-600 file:text-white hover:file:bg-gray-800"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                            Supported formats: PNG, JPG. A top-down architectural
                            floorplan works best.
                        </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                        <div>
                            <p className="text-sm font-medium text-gray-700">
                                Set as active floorplan
                            </p>
                            <p className="text-xs text-gray-500">
                                Activating this floorplan will deactivate any currently active one.
                            </p>
                        </div>
                        <label className="inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                className="sr-only peer"
                                id="isActive"
                                checked={isActive}
                                disabled={isSubmitting}
                                onChange={(e) => setIsActive(e.target.checked)}
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-gray-500 rounded-full peer peer-checked:bg-gray-700 transition relative">
                                <span
                                    className="absolute top-[3px] left-[3px] h-4 w-4 bg-white rounded-full shadow transform transition peer-checked:translate-x-5"
                                />
                            </div>
                        </label>
                    </div>

                    {error && (
                        <div data-testid="upload-error" className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {successMessage && (
                        <div data-testid="upload-success" className="rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
                            {successMessage}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 text-sm hover:bg-gray-100 transition"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-md bg-gray-700 text-white text-sm hover:bg-gray-900 transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? "Uploading..." : "Upload Floorplan"}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}
