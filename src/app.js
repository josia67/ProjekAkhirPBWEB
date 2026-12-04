const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");

// Mengimpor file-file router yang mengatur tujuan URL / endpoint
const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const viewRoutes = require("./routes/viewRoutes");

// Mengimpor middleware penangkap error terpusat
const errorHandler = require("./middlewares/errorHandler");

const app = express();

// Mengatur EJS sebagai mesin template untuk merender halaman HTML dari folder src/views
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware bawaan Express agar server bisa membaca data JSON (misal dari fetch API)
app.use(express.json());

// Middleware agar server bisa membaca data dari form HTML biasa (application/x-www-form-urlencoded)
app.use(express.urlencoded({ extended: true }));

// Middleware untuk membaca & menulis cookie (dipakai menyimpan token JWT saat login via browser)
app.use(cookieParser());

// --- ALUR ROUTING ---
// Jika user membuka halaman tampilan web (/login, /dashboard, /rooms, /bookings),
// request diarahkan ke src/routes/viewRoutes.js
app.use("/", viewRoutes);

// Jika request menuju /api/auth/... (register, login, logout),
// diarahkan ke src/routes/authRoutes.js -> authController.js
app.use("/api/auth", authRoutes);

// Jika request menuju /api/rooms/... (CRUD kamar),
// diarahkan ke src/routes/roomRoutes.js -> roomController.js
app.use("/api/rooms", roomRoutes);

// Jika request menuju /api/bookings/... (buat booking, cek jadwal, verifikasi admin),
// diarahkan ke src/routes/bookingRoutes.js -> bookingController.js
app.use("/api/bookings", bookingRoutes);

// Diletakkan paling bawah: jika ada error dari route/middleware/controller yang di-pass ke next(err),
// alurnya akan masuk ke sini (src/middlewares/errorHandler.js)
app.use(errorHandler);

module.exports = app;
