// Middleware khusus Express untuk menangani semua error yang dilempar (throw/next(err)) dari seluruh aplikasi
function errorHandler(err, req, res, next) {
  // Mencetak detail lengkap error ke terminal/console server agar developer mudah melakukan debugging
  console.error("[ERROR]", err);

  // Mengambil kode status HTTP dari error (jika tidak ditentukan, otomatis pakai 500 Internal Server Error)
  const statusCode = err.statusCode || 500;
  // Menentukan pesan error: jika kode 500 (error sistem/kodingan), samarkan pesan agar detail teknis tidak bocor ke user
  const message =
    statusCode === 500
      ? "Terjadi kesalahan internal pada server."
      : err.message;

  // Jika request berasal dari jalur endpoint /api, kembalikan respon error dalam format JSON
  if (req.originalUrl.startsWith("/api")) {
    return res.status(statusCode).json({
      status: "error",
      message,
    });
  }

  // Jika request berasal dari halaman web biasa (browser), tampilkan halaman HTML sederhana berisi pesan error dan tombol kembali
  return res
    .status(statusCode)
    .send(
      `<h3>Error ${statusCode}: ${message}</h3><a href="/dashboard">Kembali</a>`,
    );
}

// Mengekspor fungsi middleware errorHandler agar bisa dipasang di urutan paling bawah file app.js/server.js
module.exports = errorHandler;
