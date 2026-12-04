const express = require("express");
const router = express.Router();
const bookingController = require("../controllers/bookingController");
const { verifyToken } = require("../middlewares/authMiddleware");
const { authorizeRole } = require("../middlewares/roleMiddleware");
const { validateBody } = require("../middlewares/validateMiddleware");
const {
  createBookingSchema,
  verifyBookingSchema,
} = require("../validators/bookingValidator");

// Melihat daftar reservasi (ADMIN lihat semua, KARYAWAN lihat miliknya)
router.get("/", verifyToken, bookingController.getBookings);

// Memantau jadwal kamar yang sedang terpakai
router.get("/availability", verifyToken, bookingController.getRoomAvailability);

// Membuat reservasi baru: cek login -> cek role -> validasi Joi -> cek bentrok & simpan di controller
router.post(
  "/",
  verifyToken,
  authorizeRole("KARYAWAN", "ADMIN"),
  validateBody(createBookingSchema),
  bookingController.createBooking,
);

// Verifikasi approve/reject: hanya boleh dilakukan oleh 'ADMIN'
router.patch(
  "/:id/verify",
  verifyToken,
  authorizeRole("ADMIN"),
  validateBody(verifyBookingSchema),
  bookingController.verifyBooking,
);

module.exports = router;
