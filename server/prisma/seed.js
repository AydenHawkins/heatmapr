console.log("DATABASE_URL:", process.env.DATABASE_URL);
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");
const generateApiKey = require("../src/utils/generateApiKey");
const trilaterationService = require("../src/utils/trilateration");

const prisma = new PrismaClient();

/**
 * Seeding script for development and testing
 * Creates sample data including users, endpoints, floor plans, scans, and device positions
 */
async function main() {
    console.log("Starting database seeding...\n");

    // ===========================
    // 1. CREATE TEST USER
    // ===========================
    console.log("Creating test user...");
    const passwordHash = await bcrypt.hash("password123", 12);

    const user = await prisma.user.upsert({
        where: { email: "test@example.com" },
        update: {},
        create: {
            email: "test@example.com",
            passwordHash,
        },
    });
    console.log(`User created: ${user.email} (ID: ${user.id})\n`);

    // ===========================
    // 2. CREATE 4 ENDPOINTS
    // ===========================
    console.log("Creating 4 endpoints...");
    const endpointData = [
        { name: "Endpoint 1 - NW Corner", x: 0.5, y: 0.5, z: 1.0 },
        { name: "Endpoint 2 - NE Corner", x: 9.5, y: 0.5, z: 1.0 },
        { name: "Endpoint 3 - SW Corner", x: 0.5, y: 6.5, z: 1.0 },
        { name: "Endpoint 4 - SE Corner", x: 9.5, y: 6.5, z: 1.0 },
    ];

    const endpoints = [];
    for (const data of endpointData) {
        const endpoint = await prisma.endpoint.upsert({
            where: { name: data.name },
            update: {
                x: data.x,
                y: data.y,
                z: data.z,
                userId: user.id,
            },
            create: {
                name: data.name,
                apiKey: generateApiKey(),
                x: data.x,
                y: data.y,
                z: data.z,
                isActive: true,
                isOnline: true,
                userId: user.id,
            },
        });
        endpoints.push(endpoint);
        console.log(
            `  ${endpoint.name} created at (${endpoint.x}, ${endpoint.y}, ${endpoint.z})`
        );
    }
    console.log(`All ${endpoints.length} endpoints created successfully\n`);

    // ===========================
    // 3. CREATE FLOOR PLAN
    // ===========================
    console.log("Creating floor plan...");

    // Use an existing floor plan image from the uploads directory
    const uploadsDir = path.join(
        __dirname,
        "../public/uploads/floorplans"
    );
    let floorPlanImageUrl;
    let widthPixels;
    let heightPixels;

    try {
        const files = await fs.readdir(uploadsDir);
        const imageFiles = files.filter(
            (f) =>
                f.endsWith(".png") ||
                f.endsWith(".jpg") ||
                f.endsWith(".jpeg") ||
                f.endsWith(".webp")
        );

        if (imageFiles.length === 0) {
            throw new Error("No floor plan images found");
        }

        // Use the first available image
        const imageFilename = imageFiles[0];
        floorPlanImageUrl = `/uploads/floorplans/${imageFilename}`;

        // Get actual image dimensions using Sharp
        const imagePath = path.join(uploadsDir, imageFilename);
        const metadata = await sharp(imagePath).metadata();
        widthPixels = metadata.width;
        heightPixels = metadata.height;

        console.log(
            `Using floor plan image: ${imageFilename} (${widthPixels}px x ${heightPixels}px)`
        );
    } catch (error) {
        console.log(
            "⚠️  No floor plan images found in server/public/uploads/floorplans/"
        );
        console.log("Using placeholder values for floor plan");
        floorPlanImageUrl = "/uploads/floorplans/placeholder.png";
        widthPixels = 1000;
        heightPixels = 700;
    }

    // Fake meter dimensions (will be user-provided in production)
    const widthMeters = 10.0;
    const heightMeters = 7.0;
    const pixelsPerMeter = widthPixels / widthMeters;

    const floorPlan = await prisma.floorPlan.upsert({
        where: { id: 1 },
        update: {
            name: "Test Floor Plan",
            imageUrl: floorPlanImageUrl,
            widthMeters,
            heightMeters,
            widthPixels,
            heightPixels,
            pixelsPerMeter,
            isActive: true,
        },
        create: {
            name: "Test Floor Plan",
            imageUrl: floorPlanImageUrl,
            widthMeters,
            heightMeters,
            widthPixels,
            heightPixels,
            pixelsPerMeter,
            isActive: true,
            userId: user.id,
        },
    });
    console.log(
        `Floor plan created: ${floorPlan.name} (${floorPlan.widthMeters}m x ${floorPlan.heightMeters}m, ${floorPlan.widthPixels}px x ${floorPlan.heightPixels}px)\n`
    );

    // ===========================
    // 4. ENDPOINT LOCATIONS ALREADY SET
    // ===========================
    console.log("📍 Endpoint locations set:");
    console.log(`  Endpoint 1: (${endpoints[0].x}, ${endpoints[0].y}) m`);
    console.log(`  Endpoint 2: (${endpoints[1].x}, ${endpoints[1].y}) m`);
    console.log(`  Endpoint 3: (${endpoints[2].x}, ${endpoints[2].y}) m`);
    console.log(`  Endpoint 4: (${endpoints[3].x}, ${endpoints[3].y}) m\n`);

    // ===========================
    // 5. LOAD AND POST SAMPLE SCAN DATA
    // ===========================
    console.log("Loading sample scan data...");

    const samplesDir = path.join(__dirname, "../../endpoint/samples");
    let scanFiles = [];

    try {
        const files = await fs.readdir(samplesDir);
        // Filter for the 4 most recent JSON files (as mentioned by user)
        scanFiles = files
            .filter((f) => f.endsWith(".json") && f.startsWith("wlan"))
            .sort()
            .slice(-4);

        console.log(`  Found ${scanFiles.length} scan files:`);
        scanFiles.forEach((file) => console.log(`    - ${file}`));
    } catch (error) {
        console.log("No sample scan files found in endpoint/samples directory");
        console.log("Add JSON scan files to endpoint/samples/ and re-run seed");
        console.log("\nSeeding completed (without scan data)\n");
        return;
    }

    console.log("\nProcessing scan data...");
    let totalScansCreated = 0;
    let totalReadingsCreated = 0;

    for (let i = 0; i < scanFiles.length && i < endpoints.length; i++) {
        const scanFile = scanFiles[i];
        const endpoint = endpoints[i];

        console.log(`\n  Processing ${scanFile} for ${endpoint.name}...`);

        try {
            const filePath = path.join(samplesDir, scanFile);
            const fileContent = await fs.readFile(filePath, "utf-8");
            const scanData = JSON.parse(fileContent);

            // Use current time for scans so trilateration works
            // (trilateration only looks at readings within last 30 seconds)
            const scanTime = new Date();
            const baseTime = scanTime.getTime();

            // Create scan with readings
            const scan = await prisma.scan.create({
                data: {
                    piTimestamp: scanTime,
                    endpointId: endpoint.id,
                    readings: {
                        create: scanData.readings.map((reading, index) => ({
                            mac: reading.mac.toLowerCase(),
                            rssi: parseInt(reading.rssi),
                            // Space readings out by 100ms to maintain order
                            localTime: new Date(baseTime + index * 100),
                        })),
                    },
                },
                include: {
                    readings: true,
                },
            });

            totalScansCreated++;
            totalReadingsCreated += scan.readings.length;

            console.log(`Created scan with ${scan.readings.length} readings`);

            // Update endpoint status
            await prisma.endpoint.update({
                where: { id: endpoint.id },
                data: {
                    lastScan: new Date(),
                    lastSeen: new Date(),
                    isOnline: true,
                },
            });
        } catch (error) {
            console.error(`Error processing ${scanFile}:`, error.message);
        }
    }

    console.log(`\nCreated ${totalScansCreated} scans`);
    console.log(`Created ${totalReadingsCreated} readings\n`);

    // ===========================
    // 6. CALCULATE DEVICE POSITIONS
    // ===========================
    console.log("Calculating device positions using trilateration...");

    try {
        const positions = await trilaterationService.calculateAllPositions();

        console.log(`  Found ${positions.length} devices to calculate`);

        // ===========================
        // 7. SAVE DEVICE POSITIONS
        // ===========================
        let savedPositions = 0;
        for (const position of positions) {
            try {
                await prisma.devicePosition.create({
                    data: {
                        mac: position.mac,
                        x: position.x,
                        y: position.y,
                        endpointIds: position.endpointIds,
                        floorPlanId: floorPlan.id,
                    },
                });
                savedPositions++;
                console.log(
                    `Saved position for ${position.mac}: (${position.x.toFixed(2)}, ${position.y.toFixed(2)}) m - confidence: ${position.confidence.toFixed(2)}`
                );
            } catch (error) {
                console.error(
                    `Error saving position for ${position.mac}:`,
                    error.message
                );
            }
        }

        console.log(`\nSaved ${savedPositions} device positions\n`);
    } catch (error) {
        console.error("Error calculating positions:", error.message);
    }

    // ===========================
    // SUMMARY
    // ===========================
    console.log("=".repeat(50));
    console.log("SEEDING COMPLETED SUCCESSFULLY!");
    console.log("=".repeat(50));
    console.log("\nSummary:");
    console.log(`Users: 1`);
    console.log(`Endpoints: ${endpoints.length}`);
    console.log(`  Floor Plans: 1`);
    console.log(`  Scans: ${totalScansCreated}`);
    console.log(`  Readings: ${totalReadingsCreated}`);
    console.log(`  Device Positions: (calculated by trilateration)`);
    console.log("\nTest Credentials:");
    console.log(`  Email: test@example.com`);
    console.log(`  Password: password123`);
    console.log("\n🔧 Endpoint API Keys:");
    endpoints.forEach((ep) => {
        console.log(`  ${ep.name}: ${ep.apiKey}`);
    });
    console.log("\n");
}

main()
    .catch((e) => {
        console.error("Error during seeding:");
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
