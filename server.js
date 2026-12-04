// Memuat variabel dari file .env ke dalam process.env (seperti PORT, DB_HOST, JWT_SECRET)
require("dotenv").config();

// Mengambil instance aplikasi Express yang sudah dirakit di src/app.js
const app = require("./src/app");

// Menentukan port server; jika di .env tidak ada PORT, pakai 3000
const PORT = process.env.PORT || 3000;

// Menjalankan HTTP server dan mendengarkan request yang masuk
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
