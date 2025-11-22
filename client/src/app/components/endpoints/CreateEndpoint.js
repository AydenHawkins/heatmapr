"use client";

export default function CreateEndpoint() {
    return (
        <div className="bg-white rounded-lg shadow p-4">
            <h1 className="text-2xl font-bold mb-4 text-gray-900">Create Endpoint</h1>
            <form className="space-y-4">
                <label htmlFor="endpointName" className="block">
                    <input type="text" id="endpointName" name="endpointName" placeholder="Endpoint Name" className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointX" className="block">
                    <input type="number" id="endpointX" name="endpointX" placeholder="X Coordinate" className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointY" className="block">
                    <input type="number" id="endpointY" name="endpointY" placeholder="Y Coordinate" className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <label htmlFor="endpointZ" className="block">
                    <input type="number" id="endpointZ" name="endpointZ" placeholder="Z Coordinate" className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-gray-500" />
                </label>
                <button type="button" className="w-full py-3 rounded-md bg-gray-500 text-white hover:bg-gray-700 transition">
                    Create Endpoint
                </button>
            </form>
        </div>
    );
}