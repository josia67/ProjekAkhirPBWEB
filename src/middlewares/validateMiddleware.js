// Fungsi middleware pabrik (factory) untuk memvalidasi data input (req.body) menggunakan skema Joi tertentu
function validateBody(schema) {
  // Mengembalikan fungsi middleware Express standar yang akan dijalankan sebelum masuk ke controller
  return (req, res, next) => {
    // Menjalankan validasi Joi pada req.body (abortEarly: false = kumpulkan semua error sekaligus; stripUnknown: true = hapus field asing yang tidak terdaftar di skema)
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    // Jika ditemukan pelanggaran aturan validasi (input tidak sesuai syarat)
    if (error) {
      // Mengambil daftar pesan error dari masing-masing field yang gagal divalidasi menjadi array string
      const details = error.details.map((d) => d.message);
      // Jika request berasal dari jalur endpoint /api, kembalikan respon JSON 400 (Bad Request) beserta daftar error-nya
      if (req.originalUrl.startsWith("/api")) {
        return res.status(400).json({
          message: "Validasi data gagal",
          errors: details,
        });
      }
      // Jika request berasal dari halaman web biasa (EJS), tampilkan halaman error_page dengan status 400
      return res.status(400).render("error_page", {
        message: details.join(", "),
      });
    }

    // Mengganti req.body dengan data bersih hasil sanitasi Joi (field asing sudah terbuang dan tipe data sudah disesuaikan)
    req.body = value;
    // Melanjutkan request ke controller berikutnya karena semua data input sudah valid
    return next();
  };
}

// Mengekspor fungsi middleware validateBody agar bisa dipasang pada rute POST/PUT/PATCH
module.exports = { validateBody };
