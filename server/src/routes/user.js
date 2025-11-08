const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { tokenAuth } = require("../middleware/tokenAuth");

// Public route - anyone can register
router.post("/", userController.createUser);

// Protected routes - require authentication
router.get("/", tokenAuth, userController.getAllUsers);
router.get("/:id", tokenAuth, userController.getUserById);
router.put("/:id", tokenAuth, userController.updateUser);
router.delete("/:id", tokenAuth, userController.deleteUser);

module.exports = router;
