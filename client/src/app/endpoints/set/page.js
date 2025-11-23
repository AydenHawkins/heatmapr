"use client";

import Cookies from "js-cookie";
import { useEffect, useState } from "react";
import { setEndpoints } from "@/lib/endpointApi.js";
import { useRouter } from "next/navigation";

export default function SetEnpoint() {

    const [endpointName, setEndpointName] = useState("");
    const [endpointX, setEndpointX] = useState(0);
    const [endpointY, setEndpointY] = useState(0);
    const [endpointZ, setEndpointZ] = useState(0);
    const token = Cookies.get("ID");
    const router = useRouter();

    async function handleSetEndpoint(e) {
        e.preventDefault();
        endpoint: {
            name: endpointName;
            x: endpointX;
            y: endpointY;
            z: endpointZ;
        }
        await setEndpoints(token, endpoint);
    }

    useEffect(() => {
        if (!token) {
            router.replace("/login");
        }
    }, [token, router]);

    return (
        <div className="bg-white rounded-lg shadow p-4">
            <h1 className="text-2xl font-bold mb-4 text-gray-900">Set Endpoint</h1>
            <form onSubmit={handleSetEndpoint} className="space-y-4">
                <label htmlFor="endpointName" className="block">
                    <input
                        type="text"
                        id="endpointName"
                        value={endpointName}
                        onChange={(e) => { setEndpointName(e.target.value) }}
                        placeholder="Endpoint Name"
                        className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointX" className="block">
                    <input
                        type="number"
                        id="endpointX"
                        value={endpointX}
                        onChange={(e) => { setEndpointX(e.target.value) }}
                        placeholder="X Coordinate"
                        className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointY" className="block">
                    <input
                        type="number"
                        id="endpointY"
                        value={endpointY}
                        onChange={(e) => { setEndpointY(e.target.value) }}
                        placeholder="Y Coordinate"
                        className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointZ" className="block">
                    <input
                        type="number"
                        id="endpointZ"
                        value={endpointZ}
                        onChange={(e) => { setEndpointZ(e.target.value) }}
                        placeholder="Z Coordinate"
                        className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <button type="submit" className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition">
                    Set Endpoint
                </button>
            </form>
        </div>
    );
}