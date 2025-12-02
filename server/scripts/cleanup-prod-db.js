const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function cleanup() {
  try {
    console.log("Starting database cleanup...");

    // Find the test user
    const testUser = await prisma.user.findUnique({
      where: { email: "test@gmail.com" },
    });

    if (!testUser) {
      console.error("test@gmail.com user not found!");
      process.exit(1);
    }

    console.log(`Found test user: ${testUser.email} (ID: ${testUser.id})`);

    // Find the endpoints to keep
    const endpointsToKeep = ["Epsilon", "Eta", "Mu", "Nu"];
    const endpoints = await prisma.endpoint.findMany({
      where: {
        name: { in: endpointsToKeep },
        userId: testUser.id,
      },
    });

    console.log(
      `Found ${endpoints.length} endpoints to keep:`,
      endpoints.map((e) => e.name),
    );

    if (endpoints.length !== 4) {
      console.warn(`Warning: Expected 4 endpoints, found ${endpoints.length}`);
    }

    const endpointIdsToKeep = endpoints.map((e) => e.id);

    // Delete all DevicePosition records
    console.log("Deleting all device positions...");
    const deletedPositions = await prisma.devicePosition.deleteMany({});
    console.log(`Deleted ${deletedPositions.count} device positions`);

    // Delete all Device records (if the table exists)
    console.log("Deleting all devices...");
    try {
      const deletedDevices = await prisma.device.deleteMany({});
      console.log(`Deleted ${deletedDevices.count} devices`);
    } catch (error) {
      console.log("Device table doesn't exist yet, skipping...");
    }

    // Delete all Scan records (this will cascade delete Reading records)
    console.log("Deleting all scans and readings...");
    const deletedScans = await prisma.scan.deleteMany({});
    console.log(
      `Deleted ${deletedScans.count} scans (readings cascade deleted)`,
    );

    // Delete endpoints that are NOT in the keep list
    console.log("Deleting endpoints not in keep list...");
    const deletedEndpoints = await prisma.endpoint.deleteMany({
      where: {
        id: { notIn: endpointIdsToKeep },
      },
    });
    console.log(`Deleted ${deletedEndpoints.count} endpoints`);

    // Delete floorplans that don't belong to test user
    console.log("Deleting floorplans not owned by test user...");
    const deletedFloorplans = await prisma.floorPlan.deleteMany({
      where: {
        userId: { not: testUser.id },
      },
    });
    console.log(`Deleted ${deletedFloorplans.count} floorplans`);

    // Delete users that are NOT the test user
    console.log("Deleting all users except test@gmail.com...");
    const deletedUsers = await prisma.user.deleteMany({
      where: {
        id: { not: testUser.id },
      },
    });
    console.log(`Deleted ${deletedUsers.count} users`);

    console.log("\n✅ Database cleanup completed successfully!");
    console.log(`\nRemaining data:`);
    console.log(`- 1 user: test@gmail.com`);
    console.log(
      `- ${endpoints.length} endpoints: ${endpointsToKeep.join(", ")}`,
    );
    console.log(`- 0 scans, 0 readings, 0 device positions, 0 devices`);
  } catch (error) {
    console.error("Error during cleanup:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup();
