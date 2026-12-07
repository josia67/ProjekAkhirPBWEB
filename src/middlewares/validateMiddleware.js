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
      const details = error.details.map((d) => d.message);
      if (req.is("application/json") || !req.accepts("html")) {
        return res.status(400).json({
          message: "Validasi data gagal",
          errors: details,
        });
      }
      // Jika dari form /register atau /login di browser, render ulang halamannya beserta pesan error
      if (req.originalUrl.includes("/register")) {
        return res
          .status(400)
          .render("register", { error: details.join(", ") });
      }
      if (req.originalUrl.includes("/login")) {
        return res.status(400).render("login", { error: details.join(", ") });
      }
      return res
        .status(400)
        .send(
          `<h3>Validasi Gagal: ${details.join(", ")}</h3><a href="/dashboard">Kembali</a>`,
        );
    }

    // Mengganti req.body dengan data bersih hasil sanitasi Joi (field asing sudah terbuang dan tipe data sudah disesuaikan)
    req.body = value;
    // Melanjutkan request ke controller berikutnya karena semua data input sudah valid
    return next();
  };
}

// Mengekspor fungsi middleware validateBody agar bisa dipasang pada rute POST/PUT/PATCH
module.exports = { validateBody };
