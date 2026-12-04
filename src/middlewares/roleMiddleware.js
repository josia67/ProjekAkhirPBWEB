// Fungsi middleware pabrik (factory) untuk membatasi akses rute hanya bagi peran (role) tertentu yang diizinkan
function authorizeRole(...allowedRoles) {
  // Mengembalikan fungsi middleware Express standar yang akan dijalankan saat rute diakses
  return (req, res, next) => {
    // Mengecek apakah data user tidak ada ATAU peran user tidak termasuk dalam daftar peran yang diizinkan
    if (!req.user || !allowedRoles.includes(req.user.peran)) {
      // Jika akses berasal dari jalur endpoint /api, kirim respon error JSON 403 (Forbidden)
      if (req.originalUrl.startsWith("/api")) {
        return res
          .status(403)
          .json({ message: "Forbidden: Anda tidak memiliki hak akses." });
      }
      // Jika akses dari halaman web biasa (EJS), kembalikan ke halaman dashboard dengan status 403 dan pesan error
      return res.status(403).render("dashboard", {
        error: "Anda tidak memiliki izin untuk mengakses halaman tersebut.",
      });
    }
    // Jika peran user cocok/diizinkan, lanjutkan request ke fungsi/controller berikutnya
    return next();
  };
}

// Mengekspor fungsi middleware authorizeRole agar bisa dipasang pada rute khusus Admin atau role tertentu
module.exports = { authorizeRole };
