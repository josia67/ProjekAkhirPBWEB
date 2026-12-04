// Mengimpor library mysql2 versi Promise agar mendukung sintaks async/await
const mysql = require("mysql2/promise");

// Memuat variabel konfigurasi rahasia dari file .env ke dalam sistem (process.env)
require("dotenv").config();

// Membuat "pool" (kumpulan koneksi database siap pakai) agar aplikasi tidak perlu buka-tutup koneksi terus-menerus
const pool = mysql.createPool({
  // Mengambil alamat server/host database dari file .env
  host: process.env.DB_HOST,
  // Mengambil username database dari file .env
  user: process.env.DB_USER,
  // Mengambil password database dari file .env
  password: process.env.DB_PASSWORD,
  // Mengambil nama database yang akan digunakan dari file .env
  database: process.env.DB_NAME,
  // Jika semua koneksi sedang dipakai, request baru disuruh mengantre (bukan langsung ditolak/error)
  waitForConnections: true,
  // Membatasi maksimal 10 koneksi yang aktif secara bersamaan
  connectionLimit: 10,
  // Membatasi jumlah antrean request (0 berarti antrean tidak dibatasi/unlimited)
  queueLimit: 0,
});

// Mengekspor variabel pool agar bisa di-import dan dipakai untuk query di file lain
module.exports = pool;
