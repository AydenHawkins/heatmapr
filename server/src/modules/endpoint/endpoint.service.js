const endpointRepository = require("./endpoint.repository");
const generateApiKey = require("../../utils/generateApiKey");

/**
 * Service for managing endpoint business logic
 * Handles all database operations and business rules for endpoints
 */
class EndpointService {
    /**
     * Get all endpoints
     */
    async getAllEndpoints() {
        return await endpointRepository.findAll();
    }

    /**
     * Get endpoint by ID
     * @param {number} id - Endpoint ID
     * @returns {Promise<Object|null>} Endpoint or null if not found
     */
    async getEndpointById(id) {
        return await endpointRepository.findById(id);
    }

    /**
     * Get status of all endpoints or a specific endpoint
     * @param {number|null} id - Optional endpoint ID to filter
     * @returns {Promise<Object|Array>} Status data
     */
    async getEndpointStatus(id = null) {
        const selectFields = {
            id: true,
            name: true,
            x: true,
            y: true,
            z: true,
            isOnline: true,
            isActive: true,
            lastSeen: true,
            lastScan: true,
        };

        if (id) {
            return await endpointRepository.findStatusById(id, selectFields);
        }

        return await endpointRepository.findAllStatus(selectFields);
    }

    /**
     * Create a new endpoint with generated API key
     * @param {Object} data - Endpoint data (userId, name, x, y, z, lastSeen, isOnline)
     * @returns {Promise<Object>} Created endpoint
     */
    async createEndpoint(data) {
        const apiKey = generateApiKey();

        return await endpointRepository.create({
            userId: data.userId,
            name: data.name,
            x: data.x || null,
            y: data.y || null,
            z: data.z || 0.0,
            lastSeen: data.lastSeen || null,
            isOnline: data.isOnline !== undefined ? data.isOnline : false,
            apiKey,
            isActive: true,
        });
    }

    /**
     * Update an existing endpoint
     * @param {number} id - Endpoint ID
     * @param {Object} data - Fields to update
     * @returns {Promise<Object>} Updated endpoint
     */
    async updateEndpoint(id, data) {
        return await endpointRepository.update(id, data);
    }

    /**
     * Delete an endpoint
     * @param {number} id - Endpoint ID
     * @returns {Promise<Object>} Deleted endpoint
     */
    async deleteEndpoint(id) {
        return await endpointRepository.delete(id);
    }

    /**
     * Regenerate API key for an endpoint
     * @param {number} id - Endpoint ID
     * @returns {Promise<Object>} Updated endpoint with new API key
     */
    async regenerateApiKey(id) {
        const newApiKey = generateApiKey();

        return await endpointRepository.update(id, { apiKey: newApiKey });
    }

    /**
     * Check if endpoint exists
     * @param {number} id - Endpoint ID
     * @returns {Promise<boolean>} True if exists
     */
    async endpointExists(id) {
        const count = await endpointRepository.count({ id });
        return count > 0;
    }

    /**
     * Update endpoint position from measurements
     * @param {number} id - Endpoint ID
     * @param {number} distanceFromLeft - Distance from left wall in meters
     * @param {number} distanceFromTop - Distance from top wall in meters
     * @returns {Promise<Object>} Updated endpoint
     */
    async updatePositionFromMeasurements(
        id,
        distanceFromLeft,
        distanceFromTop
    ) {
        return await endpointRepository.update(id, {
            x: distanceFromLeft,
            y: distanceFromTop,
        });
    }
}

module.exports = new EndpointService();
