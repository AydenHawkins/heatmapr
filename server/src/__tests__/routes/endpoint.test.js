const request = require("supertest");
const express = require("express");
const endpointRouter = require("../../routes/endpoint");
const endpointService = require("../../services/endpointService");

// Mock the services
jest.mock("../../services/endpointService");

// Mock tokenAuth middleware for protected routes
jest.mock("../../middleware/auth", () => ({
    tokenAuth: (req, res, next) => {
        req.userId = "test-user-id";
        next();
    },
}));

// Create test app
const app = express();
app.use(express.json());
app.use("/api/endpoints", endpointRouter);

describe("Endpoint API", () => {
    beforeEach(() => {
        // Clear all mocks before each test
        jest.clearAllMocks();
    });

    describe("GET /api/endpoints", () => {
        it("should return all endpoints", async () => {
            const mockEndpoints = [
                {
                    id: 1,
                    name: "Pi-Northwest",
                    apiKey: "test-key-1",
                    isActive: true,
                    x: 0,
                    y: 0,
                    z: 0,
                    isOnline: true,
                },
                {
                    id: 2,
                    name: "Pi-Southeast",
                    apiKey: "test-key-2",
                    isActive: true,
                    x: 10,
                    y: 10,
                    z: 0,
                    isOnline: false,
                },
            ];

            endpointService.getAllEndpoints.mockResolvedValue(mockEndpoints);

            const response = await request(app).get("/api/endpoints");

            expect(response.status).toBe(200);
            expect(response.body).toEqual(mockEndpoints);
            expect(endpointService.getAllEndpoints).toHaveBeenCalledTimes(1);
        });

        it("should handle errors", async () => {
            endpointService.getAllEndpoints.mockRejectedValue(
                new Error("Database error")
            );

            const response = await request(app).get("/api/endpoints");

            expect(response.status).toBe(500);
            expect(response.body).toEqual({ error: "Internal server error" });
        });
    });

    describe("GET /api/endpoints/status", () => {
        it("should return all endpoint statuses", async () => {
            const mockStatuses = [
                { id: 1, name: "Pi-1", isOnline: true, isActive: true },
                { id: 2, name: "Pi-2", isOnline: false, isActive: true },
            ];

            endpointService.getEndpointStatus.mockResolvedValue(mockStatuses);

            const response = await request(app).get("/api/endpoints/status");

            expect(response.status).toBe(200);
            expect(response.body).toEqual(mockStatuses);
            expect(endpointService.getEndpointStatus).toHaveBeenCalledWith(
                null
            );
        });

        it("should return status for specific endpoint", async () => {
            const mockStatus = { id: 1, name: "Pi-1", isOnline: true };

            endpointService.getEndpointStatus.mockResolvedValue(mockStatus);

            const response = await request(app).get(
                "/api/endpoints/status?id=1"
            );

            expect(response.status).toBe(200);
            expect(response.body).toEqual(mockStatus);
            expect(endpointService.getEndpointStatus).toHaveBeenCalledWith(1);
        });

        it("should return 404 if endpoint not found", async () => {
            endpointService.getEndpointStatus.mockResolvedValue(null);

            const response = await request(app).get(
                "/api/endpoints/status?id=999"
            );

            expect(response.status).toBe(404);
            expect(response.body).toEqual({
                error: "Endpoint with id 999 not found",
            });
        });

        it("should return 400 for invalid id", async () => {
            const response = await request(app).get(
                "/api/endpoints/status?id=invalid"
            );

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid endpoint id" });
        });
    });

    describe("GET /api/endpoints/:id", () => {
        it("should return endpoint by id", async () => {
            const mockEndpoint = {
                id: 1,
                name: "Pi-1",
                apiKey: "test-key",
                isActive: true,
            };

            endpointService.getEndpointById.mockResolvedValue(mockEndpoint);

            const response = await request(app).get("/api/endpoints/1");

            expect(response.status).toBe(200);
            expect(response.body).toEqual(mockEndpoint);
            expect(endpointService.getEndpointById).toHaveBeenCalledWith(1);
        });

        it("should return 404 if endpoint not found", async () => {
            endpointService.getEndpointById.mockResolvedValue(null);

            const response = await request(app).get("/api/endpoints/999");

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: "Endpoint not found" });
        });

        it("should return 400 for invalid id", async () => {
            const response = await request(app).get("/api/endpoints/invalid");

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid endpoint ID" });
        });
    });

    describe("POST /api/endpoints", () => {
        it("should create a new endpoint", async () => {
            const newEndpoint = {
                name: "Pi-New",
                x: 5,
                y: 5,
                z: 0,
            };

            const createdEndpoint = {
                id: 3,
                ...newEndpoint,
                apiKey: "generated-key",
                isActive: true,
            };

            endpointService.createEndpoint.mockResolvedValue(createdEndpoint);

            const response = await request(app)
                .post("/api/endpoints")
                .send(newEndpoint);

            expect(response.status).toBe(201);
            expect(response.body).toEqual(createdEndpoint);
            expect(endpointService.createEndpoint).toHaveBeenCalledWith({
                name: "Pi-New",
                x: 5,
                y: 5,
                z: 0,
                lastSeen: null,
                isOnline: false,
            });
        });

        it("should return 400 if name is missing", async () => {
            const response = await request(app).post("/api/endpoints").send({
                x: 5,
                y: 5,
            });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Name is required" });
        });

        it("should return 400 for invalid coordinates", async () => {
            const response = await request(app).post("/api/endpoints").send({
                name: "Pi-Test",
                x: -5, // Negative not allowed
                y: 5,
            });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid x coordinate" });
        });

        it("should return 409 for duplicate name", async () => {
            const error = new Error("Duplicate");
            error.code = "P2002";
            error.meta = { target: ["name"] };

            endpointService.createEndpoint.mockRejectedValue(error);

            const response = await request(app).post("/api/endpoints").send({
                name: "Pi-Duplicate",
            });

            expect(response.status).toBe(409);
            expect(response.body).toEqual({
                error: "Endpoint with this name already exists",
            });
        });
    });

    describe("PUT /api/endpoints/:id", () => {
        it("should update an endpoint", async () => {
            const updatedEndpoint = {
                id: 1,
                name: "Pi-Updated",
                x: 10,
                y: 10,
                z: 0,
            };

            endpointService.updateEndpoint.mockResolvedValue(updatedEndpoint);

            const response = await request(app).put("/api/endpoints/1").send({
                name: "Pi-Updated",
                x: 10,
                y: 10,
            });

            expect(response.status).toBe(200);
            expect(response.body).toEqual(updatedEndpoint);
            expect(endpointService.updateEndpoint).toHaveBeenCalledWith(1, {
                name: "Pi-Updated",
                x: 10,
                y: 10,
            });
        });

        it("should return 400 for invalid id", async () => {
            const response = await request(app)
                .put("/api/endpoints/invalid")
                .send({ name: "Test" });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid endpoint ID" });
        });

        it("should return 404 if endpoint not found", async () => {
            const error = new Error("Not found");
            error.code = "P2025";

            endpointService.updateEndpoint.mockRejectedValue(error);

            const response = await request(app).put("/api/endpoints/999").send({
                name: "Test",
            });

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: "Endpoint not found" });
        });

        it("should validate coordinate values", async () => {
            const response = await request(app).put("/api/endpoints/1").send({
                x: "not-a-number",
            });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid x coordinate" });
        });
    });

    describe("DELETE /api/endpoints/:id", () => {
        it("should delete an endpoint", async () => {
            endpointService.deleteEndpoint.mockResolvedValue({ id: 1 });

            const response = await request(app).delete("/api/endpoints/1");

            expect(response.status).toBe(204);
            expect(endpointService.deleteEndpoint).toHaveBeenCalledWith(1);
        });

        it("should return 400 for invalid id", async () => {
            const response = await request(app).delete(
                "/api/endpoints/invalid"
            );

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid endpoint ID" });
        });

        it("should return 404 if endpoint not found", async () => {
            const error = new Error("Not found");
            error.code = "P2025";

            endpointService.deleteEndpoint.mockRejectedValue(error);

            const response = await request(app).delete("/api/endpoints/999");

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: "Endpoint not found" });
        });
    });

    describe("POST /api/endpoints/:id/regenerate-key", () => {
        it("should regenerate API key", async () => {
            const mockEndpoint = {
                id: 1,
                name: "Pi-1",
                apiKey: "new-api-key",
            };

            endpointService.endpointExists.mockResolvedValue(true);
            endpointService.regenerateApiKey.mockResolvedValue(mockEndpoint);

            const response = await request(app).post(
                "/api/endpoints/1/regenerate-key"
            );

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                id: 1,
                name: "Pi-1",
                apiKey: "new-api-key",
                message: "API key regenerated successfully",
            });
            expect(endpointService.regenerateApiKey).toHaveBeenCalledWith(1);
        });

        it("should return 404 if endpoint does not exist", async () => {
            endpointService.endpointExists.mockResolvedValue(false);

            const response = await request(app).post(
                "/api/endpoints/999/regenerate-key"
            );

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: "Endpoint not found" });
        });

        it("should return 400 for invalid id", async () => {
            const response = await request(app).post(
                "/api/endpoints/invalid/regenerate-key"
            );

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: "Invalid endpoint id" });
        });
    });
});
