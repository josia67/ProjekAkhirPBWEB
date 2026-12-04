// Mengimpor library bcrypt untuk mengenkripsi (hash) dan memverifikasi password
const bcrypt = require("bcrypt");
// Mengimpor library jsonwebtoken untuk membuat dan mengelola token login (JWT)
const jwt = require("jsonwebtoken");
// Mengimpor koneksi pool database dari file konfigurasi db.js
const pool = require("../config/db");

// Fungsi async untuk menangani proses registrasi pengguna baru
async function register(req, res, next) {
  // Blok try-catch untuk menangkap error yang mungkin terjadi selama proses registrasi
  try {
    // Mengambil data nama, email, password, dan peran yang dikirimkan oleh client/form
    const { nama, email, password, peran } = req.body;

    // Mengecek ke database apakah email yang didaftarkan sudah pernah digunakan
    const [existing] = await pool.query(
      "SELECT id_user FROM users WHERE email = ?",
      [email],
    );
    // Jika ditemukan data (email sudah ada), hentikan proses dan lempar error
    if (existing.length > 0) {
      // Membuat pesan error baru
      const err = new Error("Email sudah terdaftar.");
      // Memberi kode status HTTP 409 (Conflict / data bentrok)
      err.statusCode = 409;
      // Melempar error agar langsung ditangkap oleh blok catch di bawah
      throw err;
    }

    // Mengacak (hash) password asli dengan tingkat kerumitan (salt rounds) 10 agar aman di database
    const hashedPassword = await bcrypt.hash(password, 10);
    // Menyimpan data user baru ke tabel users (jika peran kosong, otomatis diisi 'KARYAWAN')
    const [result] = await pool.query(
      "INSERT INTO users (nama, email, peran, password) VALUES (?, ?, ?, ?)",
      [nama, email, peran || "KARYAWAN", hashedPassword],
    );

    // Mengecek apakah request berasal dari endpoint API (contoh: Postman / fetch)
    if (req.originalUrl.startsWith("/api")) {
      // Mengembalikan respon format JSON dengan status 201 (Created) beserta ID user yang baru dibuat
      return res.status(201).json({
        message: "Registrasi berhasil",
        id_user: result.insertId,
      });
    }
    // Jika request berasal dari form web biasa (EJS), arahkan pengguna ke halaman /login
    return res.redirect("/login");
  } catch (err) {
    // Meneruskan error ke middleware penanganan error global di Express
    return next(err);
  }
}

// Fungsi async untuk menangani proses login pengguna
async function login(req, res, next) {
  try {
    // Mengambil input email dan password dari body request
    const { email, password } = req.body;

    // Mencari data user di database berdasarkan email yang dimasukkan
    const [rows] = await pool.query(
      "SELECT id_user, nama, email, peran, password FROM users WHERE email = ?",
      [email],
    );
    // Jika email tidak ditemukan di database, lempar error 401 (Unauthorized)
    if (rows.length === 0) {
      const err = new Error("Email atau password salah.");
      err.statusCode = 401;
      throw err;
    }

    // Mengambil baris data user pertama hasil pencarian database
    const user = rows[0];
    // Membandingkan password ketikan user dengan password ter-enkripsi (hash) di database
    const isMatch = await bcrypt.compare(password, user.password);
    // Jika password tidak cocok, lempar error 401 (Unauthorized)
    if (!isMatch) {
      const err = new Error("Email atau password salah.");
      err.statusCode = 401;
      throw err;
    }

    // Membuat token JWT berisi data identitas user sebagai "tiket" akses selama sudah login
    const token = jwt.sign(
      {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        peran: user.peran,
      },
      // Menggunakan kunci rahasia dari file .env untuk menandatangani token
      process.env.JWT_SECRET,
      // Mengatur masa berlaku token selama 1 hari ('1d')
      { expiresIn: "1d" },
    );

    // Menyimpan token JWT ke dalam cookie browser (httpOnly mencegah akses dari JavaScript sisi client demi keamanan)
    res.cookie("token", token, { httpOnly: true, sameSite: "lax" });

    // Jika request berasal dari jalur /api, kirim respon JSON berisi token dan data profil user
    if (req.originalUrl.startsWith("/api")) {
      return res.json({
        message: "Login berhasil",
        token,
        user: {
          id_user: user.id_user,
          nama: user.nama,
          email: user.email,
          peran: user.peran,
        },
      });
    }

    // Jika login lewat halaman web biasa (EJS), arahkan user masuk ke halaman /dashboard
    return res.redirect("/dashboard");
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Fungsi untuk menangani proses logout pengguna
function logout(req, res) {
  // Menghapus cookie bernama 'token' dari browser agar sesi login berakhir
  res.clearCookie("token");
  // Jika request dari endpoint /api, kembalikan pesan JSON
  if (req.originalUrl.startsWith("/api")) {
    return res.json({ message: "Logout berhasil" });
  }
  // Jika dari halaman web biasa, arahkan kembali ke halaman /login
  return res.redirect("/login");
}

// Mengekspor ketiga fungsi (register, login, logout) agar bisa dipakai di file routes
module.exports = { register, login, logout };
