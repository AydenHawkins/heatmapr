"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import Image from "next/image";
import { fetchEndpointStatus, updateEndpoint } from "@/lib/endpointApi";
import useActiveFloorplan from "@/hooks/useActiveFloorplan";

export default function PositionEndpoints() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const imageRef = useRef(null);
  const [naturalSize, setNaturalSize] = useState(null);

  // Physical coordinates (meters)
  const [physicalX, setPhysicalX] = useState("");
  const [physicalY, setPhysicalY] = useState("");
  const [physicalZ, setPhysicalZ] = useState("");

  // Read token from cookies on client side only
  useEffect(() => {
    const cookieToken = Cookies.get("ID");
    setToken(cookieToken || null);
  }, []);

  // Auth guard
  useEffect(() => {
    if (token === null) return;
    if (!token) {
      router.replace("/login");
    }
  }, [router, token]);

  const { activeFloorplan, isLoading: floorplanLoading } =
    useActiveFloorplan(token);

  // Fetch endpoints
  useEffect(() => {
    if (!token) return;

    const loadEndpoints = async () => {
      try {
        const data = await fetchEndpointStatus(token);
        console.log("Loaded endpoints:", data);
        console.log(
          "Endpoints with display coords:",
          data.filter(
            (ep) => ep.displayPixelX != null && ep.displayPixelY != null,
          ),
        );
        setEndpoints(data);
      } catch (error) {
        console.error("Failed to load endpoints:", error);
      }
    };

    loadEndpoints();
  }, [token]);

  // Update form when endpoint is selected
  useEffect(() => {
    if (selectedEndpoint) {
      setPhysicalX(selectedEndpoint.x ?? "");
      setPhysicalY(selectedEndpoint.y ?? "");
      setPhysicalZ(selectedEndpoint.z ?? "");
    }
  }, [selectedEndpoint]);

  const handleImageLoad = (e) => {
    const img = e.target;
    setNaturalSize({
      width: img.naturalWidth,
      height: img.naturalHeight,
    });
  };

  const handleImageClick = (e) => {
    if (!selectedEndpoint || !imageRef.current || !naturalSize) return;

    const rect = imageRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert from rendered size to natural size
    const scaleX = naturalSize.width / rect.width;
    const scaleY = naturalSize.height / rect.height;

    const naturalX = clickX * scaleX;
    const naturalY = clickY * scaleY;

    // Store coordinates relative to natural image size
    setSelectedEndpoint({
      ...selectedEndpoint,
      displayPixelX: naturalX,
      displayPixelY: naturalY,
    });
  };

  const handleSavePosition = async (e) => {
    e.preventDefault();
    if (!selectedEndpoint) return;

    setIsLoading(true);
    setSuccessMessage("");

    // Debug logging
    console.log("Form state values:", { physicalX, physicalY, physicalZ });
    console.log("Selected endpoint:", selectedEndpoint);

    const payload = {
      id: selectedEndpoint.id,
      name: selectedEndpoint.name,
      x: physicalX ? parseFloat(physicalX) : null,
      y: physicalY ? parseFloat(physicalY) : null,
      z: physicalZ ? parseFloat(physicalZ) : null,
      displayPixelX: selectedEndpoint.displayPixelX,
      displayPixelY: selectedEndpoint.displayPixelY,
    };

    console.log("Sending payload to API:", payload);

    try {
      const updatedEndpoint = await updateEndpoint(token, payload);

      // Update endpoints list
      setEndpoints(
        endpoints.map((ep) =>
          ep.id === updatedEndpoint.id ? updatedEndpoint : ep,
        ),
      );

      setSelectedEndpoint(updatedEndpoint);
      setSuccessMessage("Endpoint position saved successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Failed to save endpoint position:", error);
      alert("Failed to save position. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) return null;

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Position Endpoints
        </h1>

        {successMessage && (
          <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-lg">
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-12 gap-6">
          {/* Left Panel - Endpoint List */}
          <section className="col-span-3 bg-white rounded-lg shadow p-4">
            <h2 className="text-xl font-semibold mb-4 text-gray-900">
              Endpoints
            </h2>
            <div className="space-y-2">
              {endpoints.map((endpoint) => (
                <button
                  key={endpoint.id}
                  onClick={() => setSelectedEndpoint(endpoint)}
                  className={`w-full p-3 text-left rounded-lg transition ${
                    selectedEndpoint?.id === endpoint.id
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 text-gray-900 hover:bg-gray-200"
                  }`}
                >
                  <div className="font-medium">{endpoint.name}</div>
                  <div className="text-sm opacity-75">
                    {endpoint.isOnline ? "🟢 Online" : "⚫ Offline"}
                  </div>
                </button>
              ))}
              {endpoints.length === 0 && (
                <p className="text-gray-500 text-sm">No endpoints found</p>
              )}
            </div>
          </section>

          {/* Middle Panel - Floorplan */}
          <section className="col-span-6 bg-white rounded-lg shadow p-4">
            <h2 className="text-xl font-semibold mb-4 text-gray-900">
              Visual Positioning
            </h2>
            {floorplanLoading ? (
              <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
                <p className="text-gray-600">Loading floorplan...</p>
              </div>
            ) : !activeFloorplan ? (
              <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
                <p className="text-gray-600">No active floorplan</p>
              </div>
            ) : (
              <div className="relative">
                <p className="text-sm text-gray-600 mb-2">
                  {selectedEndpoint
                    ? `Click on the floorplan to position "${selectedEndpoint.name}"`
                    : "Select an endpoint to position"}
                </p>
                <div
                  className="relative cursor-crosshair border-2 border-gray-300 rounded-lg overflow-hidden"
                  onClick={handleImageClick}
                >
                  <Image
                    ref={imageRef}
                    src={activeFloorplan.imageUrl}
                    alt="Floorplan"
                    width={activeFloorplan.widthPixels}
                    height={activeFloorplan.heightPixels}
                    className="w-full h-auto"
                    onLoad={handleImageLoad}
                  />
                  {/* Render all endpoints */}
                  {naturalSize &&
                    imageRef.current &&
                    (() => {
                      const rect = imageRef.current.getBoundingClientRect();
                      const scaleX = rect.width / naturalSize.width;
                      const scaleY = rect.height / naturalSize.height;

                      return endpoints.map((endpoint) => {
                        // Use selectedEndpoint coordinates if this is the selected one
                        // (to show temporary position before saving)
                        const ep =
                          selectedEndpoint?.id === endpoint.id
                            ? selectedEndpoint
                            : endpoint;

                        // Check for null/undefined (not just falsy, since 0 is valid)
                        if (
                          typeof ep.displayPixelX !== "number" ||
                          typeof ep.displayPixelY !== "number"
                        )
                          return null;

                        // Scale from natural size to rendered size
                        const renderedX = ep.displayPixelX * scaleX;
                        const renderedY = ep.displayPixelY * scaleY;

                        const isSelected = selectedEndpoint?.id === endpoint.id;
                        return (
                          <div
                            key={endpoint.id}
                            className={`absolute w-4 h-4 rounded-full transform -translate-x-1/2 -translate-y-1/2 ${
                              isSelected
                                ? "bg-blue-500 ring-4 ring-blue-300"
                                : "bg-red-500 ring-2 ring-red-300"
                            }`}
                            style={{
                              left: `${renderedX}px`,
                              top: `${renderedY}px`,
                            }}
                            title={endpoint.name}
                          />
                        );
                      });
                    })()}
                </div>
              </div>
            )}
          </section>

          {/* Right Panel - Physical Coordinates */}
          <section className="col-span-3 bg-white rounded-lg shadow p-4">
            <h2 className="text-xl font-semibold mb-4 text-gray-900">
              Physical Measurements
            </h2>
            {selectedEndpoint ? (
              <form onSubmit={handleSavePosition} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Selected Endpoint
                  </label>
                  <p className="text-lg font-semibold text-gray-900">
                    {selectedEndpoint.name}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="physicalX"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    X (meters from left wall)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    id="physicalX"
                    value={physicalX}
                    onChange={(e) => setPhysicalX(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="physicalY"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Y (meters from top wall)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    id="physicalY"
                    value={physicalY}
                    onChange={(e) => setPhysicalY(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="physicalZ"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Z (height in meters)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    id="physicalZ"
                    value={physicalZ}
                    onChange={(e) => setPhysicalZ(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Visual Position
                  </label>
                  {selectedEndpoint.displayPixelX &&
                  selectedEndpoint.displayPixelY ? (
                    <p className="text-sm text-gray-600">
                      Pixel: ({selectedEndpoint.displayPixelX.toFixed(0)},{" "}
                      {selectedEndpoint.displayPixelY.toFixed(0)})
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 italic">
                      Click on floorplan to set
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-md bg-blue-500 text-white hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Saving..." : "Save Position"}
                </button>
              </form>
            ) : (
              <p className="text-gray-500 text-sm">
                Select an endpoint from the list to edit its position
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
