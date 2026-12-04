const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const { verifyToken } = require("../middlewares/authMiddleware");
const { authorizeRole } = require("../middlewares/roleMiddleware");

// Halaman awal langsung diarahkan ke /login
router.get("/", (req, res) => res.redirect("/login"));

// Merender src/views/login.ejs dan src/views/register.ejs
router.get("/login", (req, res) => res.render("login"));
router.get("/register", (req, res) => res.render("register"));

// Merender src/views/dashboard.ejs berisi daftar kamar & jadwal aktif
router.get("/dashboard", verifyToken, async (req, res, next) => {
  try {
    const [rooms] = await pool.query(
      "SELECT * FROM rooms ORDER BY no_kamar ASC",
    );
    const [activeSchedules] = await pool.query(
      `SELECT b.id_booking, r.no_kamar, b.waktu_checkin, b.waktu_checkout, b.status
       FROM bookings b
       JOIN rooms r ON b.id_ruangan = r.id_ruangan
       WHERE b.status IN ('PENDING', 'APPROVED')
       ORDER BY b.waktu_checkin ASC`,
    );
    res.render("dashboard", { rooms, activeSchedules });
  } catch (err) {
    next(err);
  }
});

// Halaman kelola kamar hanya bisa dibuka oleh ADMIN (diproteksi verifyToken + authorizeRole('ADMIN'))
router.get(
  "/rooms",
  verifyToken,
  authorizeRole("ADMIN"),
  async (req, res, next) => {
    try {
      const [rooms] = await pool.query(
        "SELECT * FROM rooms ORDER BY no_kamar ASC",
      );
      res.render("rooms", { rooms });
    } catch (err) {
      next(err);
    }
  },
);

// Halaman reservasi: mengambil daftar kamar untuk form & daftar booking untuk tabel status
router.get("/bookings", verifyToken, async (req, res, next) => {
  try {
    const [rooms] = await pool.query(
      "SELECT * FROM rooms ORDER BY no_kamar ASC",
    );
    let query = `
      SELECT b.*, r.no_kamar, u.nama AS nama_pemesan
      FROM bookings b
      JOIN rooms r ON b.id_ruangan = r.id_ruangan
      LEFT JOIN users u ON b.id_user = u.id_user
    `;
    const params = [];
    if (req.user.peran !== "ADMIN") {
      query += " WHERE b.id_user = ?";
      params.push(req.user.id_user);
    }
    query += " ORDER BY b.created_at DESC";
    const [bookings] = await pool.query(query, params);
    res.render("bookings", { rooms, bookings });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
