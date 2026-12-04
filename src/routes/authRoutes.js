const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { validateBody } = require("../middlewares/validateMiddleware");
const { registerSchema, loginSchema } = require("../validators/authValidator");

// Alur: POST /api/auth/register -> validateBody(registerSchema) -> authController.register
router.post("/register", validateBody(registerSchema), authController.register);

// Alur: POST /api/auth/login -> validateBody(loginSchema) -> authController.login
router.post("/login", validateBody(loginSchema), authController.login);

// Alur: POST /api/auth/logout -> authController.logout
router.post("/logout", authController.logout);

module.exports = router;
