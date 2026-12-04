const express = require("express");
const router = express.Router();
const roomController = require("../controllers/roomController");
const { verifyToken } = require("../middlewares/authMiddleware");
const { authorizeRole } = require("../middlewares/roleMiddleware");
const { validateBody } = require("../middlewares/validateMiddleware");
const {
  createRoomSchema,
  updateRoomSchema,
} = require("../validators/roomValidator");

// Semua user yang sudah login boleh melihat daftar kamar
router.get("/", verifyToken, roomController.getAllRooms);

// Tambah, ubah, dan hapus kamar dikunci ketat hanya untuk peran 'ADMIN'
router.post(
  "/",
  verifyToken,
  authorizeRole("ADMIN"),
  validateBody(createRoomSchema),
  roomController.createRoom,
);
router.put(
  "/:id",
  verifyToken,
  authorizeRole("ADMIN"),
  validateBody(updateRoomSchema),
  roomController.updateRoom,
);
router.delete(
  "/:id",
  verifyToken,
  authorizeRole("ADMIN"),
  roomController.deleteRoom,
);

module.exports = router;
