const prisma = require("../db");
const fs = require("fs").promises;
const path = require("path");
const sharp = require("sharp");

/**
 * Service for managing floor plans
 * Handles floor plan creation, updates, and coordinate calculations
 */
class FloorPlanService {
    /**
     * Create a new floor plan with uploaded image
     * @param {string} filename - Uploaded file name
     * @param {string} name - Floor plan name
     * @returns {Promise<Object>} Created floor plan
     */
    async createFloorPlan(filename, name) {
        const imageUrl = `/uploads/floorplans/${filename}`;
        const imagePath = path.join(
            __dirname,
            "../../public/uploads/floorplans",
            filename
        );

        // Get image dimensions using sharp
        const metadata = await sharp(imagePath).metadata();

        const floorPlan = await prisma.floorPlan.create({
            data: {
                name,
                imageUrl,
                widthPixels: metadata.width,
                heightPixels: metadata.height,
                widthMeters: 0,
                heightMeters: 0,
                pixelsPerMeter: 0,
                isActive: false,
            },
        });

        return floorPlan;
    }

    /**
     * Set floor plan dimensions and calculate scale
     * @param {number} id - Floor plan ID
     * @param {number} widthMeters - Room width in meters
     * @param {number} heightMeters - Room height in meters
     * @returns {Promise<Object>} Updated floor plan
     */
    async setDimensions(id, widthMeters, heightMeters) {
        const floorPlan = await prisma.floorPlan.findUnique({
            where: { id },
        });

        if (!floorPlan) {
            throw new Error("Floor plan not found");
        }

        // Calculate pixels per meter
        const pixelsPerMeter = floorPlan.widthPixels / widthMeters;

        return await prisma.floorPlan.update({
            where: { id },
            data: {
                widthMeters,
                heightMeters,
                pixelsPerMeter,
            },
        });
    }

    /**
     * Activate a floor plan (deactivates others)
     * @param {number} id - Floor plan ID to activate
     * @returns {Promise<Object>} Activated floor plan
     */
    async activateFloorPlan(id) {
        // Deactivate all floor plans
        await prisma.floorPlan.updateMany({
            where: { isActive: true },
            data: { isActive: false },
        });

        // Activate the selected one
        return await prisma.floorPlan.update({
            where: { id },
            data: { isActive: true },
        });
    }

    /**
     * Get active floor plan
     * @returns {Promise<Object|null>} Active floor plan or null
     */
    async getActiveFloorPlan() {
        return await prisma.floorPlan.findFirst({
            where: { isActive: true },
        });
    }

    /**
     * Get all floor plans
     * @returns {Promise<Array>} List of floor plans
     */
    async getAllFloorPlans() {
        return await prisma.floorPlan.findMany({
            orderBy: { createdAt: "desc" },
        });
    }

    /**
     * Get floor plan by ID
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object|null>} Floor plan or null
     */
    async getFloorPlanById(id) {
        return await prisma.floorPlan.findUnique({
            where: { id },
        });
    }

    /**
     * Delete floor plan and associated image file
     * @param {number} id - Floor plan ID
     * @returns {Promise<Object>} Deleted floor plan
     */
    async deleteFloorPlan(id) {
        const floorPlan = await prisma.floorPlan.findUnique({
            where: { id },
        });

        if (!floorPlan) {
            throw new Error("Floor plan not found");
        }

        // Delete image file
        const imagePath = path.join(
            __dirname,
            "../../public",
            floorPlan.imageUrl
        );
        try {
            await fs.unlink(imagePath);
        } catch (error) {
            console.error("Error deleting image file:", error);
            // Continue with database deletion even if file deletion fails
        }

        // Delete from database
        return await prisma.floorPlan.delete({
            where: { id },
        });
    }

    /**
     * Convert meter coordinates to pixel coordinates
     * @param {number} floorPlanId - Floor plan ID
     * @param {number} x - X coordinate in meters
     * @param {number} y - Y coordinate in meters
     * @returns {Promise<Object>} Pixel coordinates { pixelX, pixelY }
     */
    async metersToPixels(floorPlanId, x, y) {
        const floorPlan = await this.getFloorPlanById(floorPlanId);

        if (!floorPlan || floorPlan.pixelsPerMeter === 0) {
            throw new Error("Floor plan not configured");
        }

        return {
            pixelX: Math.round(x * floorPlan.pixelsPerMeter),
            pixelY: Math.round(y * floorPlan.pixelsPerMeter),
        };
    }
}

module.exports = new FloorPlanService();
