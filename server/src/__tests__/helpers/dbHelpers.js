const prisma = require("../../db");
const bcrypt = require("bcryptjs");

/**
 * Database helper functions for test setup and teardown
 */

/**
 * Creates a test user in the database
 * @param {Object} userData - Optional user data override
 * @returns {Promise<Object>} Created user object
 */
async function createTestUser(userData = {}) {
  const defaultUser = {
    id: `test-user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    email: `test-${Date.now()}@example.com`,
    passwordHash: await bcrypt.hash("password123", 10),
  };

  return await prisma.user.create({
    data: { ...defaultUser, ...userData },
  });
}

/**
 * Creates a test endpoint in the database
 * @param {string} userId - User ID to associate endpoint with
 * @param {Object} endpointData - Optional endpoint data override
 * @returns {Promise<Object>} Created endpoint object
 */
async function createTestEndpoint(userId, endpointData = {}) {
  const defaultEndpoint = {
    name: `endpoint-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    apiKey: `api-key-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    isActive: true,
    isOnline: false,
    x: 0.0,
    y: 0.0,
    z: 0.0,
  };

  return await prisma.endpoint.create({
    data: {
      ...defaultEndpoint,
      ...endpointData,
      userId,
    },
  });
}

/**
 * Deletes all test data created during tests
 * Deletes in order to respect foreign key constraints
 */
async function cleanupTestData() {
  await prisma.scan.deleteMany({});
  await prisma.endpoint.deleteMany({});
  await prisma.user.deleteMany({});
}

/**
 * Updates an endpoint's status (simulates heartbeat/scan)
 * @param {number} endpointId - Endpoint ID
 * @param {Object} statusData - Status data to update
 */
async function updateEndpointStatus(endpointId, statusData) {
  return await prisma.endpoint.update({
    where: { id: endpointId },
    data: statusData,
  });
}

module.exports = {
  createTestUser,
  createTestEndpoint,
  cleanupTestData,
  updateEndpointStatus,
};
