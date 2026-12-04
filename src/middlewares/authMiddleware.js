// Mengimpor library jsonwebtoken untuk memverifikasi keaslian token JWT
const jwt = require("jsonwebtoken");

// Fungsi middleware untuk mengecek apakah pengguna sudah login (memiliki token sah) sebelum mengakses rute tertentu
function verifyToken(req, res, next) {
  // Mengambil token dari cookie browser ATAU dari header Authorization ("Bearer <token>" untuk API/Postman)
  const token =
    req.cookies?.token ||
    (req.headers.authorization && req.headers.authorization.split(" ")[1]);

  // Jika token sama sekali tidak ditemukan (pengguna belum login)
  if (!token) {
    // Jika akses lewat jalur /api, kirim respon error JSON 401 (Unauthorized)
    if (req.originalUrl.startsWith("/api")) {
      return res
        .status(401)
        .json({ message: "Akses ditolak. Silakan login terlebih dahulu." });
    }
    // Jika akses lewat halaman web biasa (EJS), paksa pengguna kembali ke halaman /login
    return res.redirect("/login");
  }

  // Blok try-catch untuk memvalidasi token yang ditemukan
  try {
    // Memeriksa keaslian token dan masa berlakunya menggunakan kunci rahasia (JWT_SECRET) dari .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Menyimpan hasil dekripsi data user ({ id_user, nama, email, peran }) ke objek req agar bisa dipakai controller berikutnya
    req.user = decoded;
    // Menyimpan data user ke res.locals agar bisa langsung diakses/ditampilkan di file tampilan EJS
    res.locals.user = decoded;
    // Melanjutkan request ke proses/controller berikutnya karena token terbukti valid
    return next();
  } catch (err) {
    // Jika token palsu, rusak, atau sudah kedaluwarsa (expired), hapus cookie token dari browser
    res.clearCookie("token");
    // Jika request berasal dari jalur /api, kirim pesan error JSON 401
    if (req.originalUrl.startsWith("/api")) {
      return res
        .status(401)
        .json({ message: "Token tidak valid atau kedaluwarsa." });
    }
    // Jika dari halaman web biasa, arahkan pengguna untuk login ulang di halaman /login
    return res.redirect("/login");
  }
}

// Mengekspor fungsi middleware verifyToken agar bisa dipasang pada rute-rute yang butuh proteksi login
module.exports = { verifyToken };
