// Mengimpor koneksi pool database dari file konfigurasi db.js
const pool = require("../config/db");

// Fungsi async untuk mengambil seluruh daftar data kamar/ruangan dari database
async function getAllRooms(req, res, next) {
  // Blok try-catch untuk menangkap error saat menjalankan query database
  try {
    // Mengambil semua data kamar dan mengurutkannya berdasarkan nomor kamar secara ascending (A-Z / kecil ke besar)
    const [rooms] = await pool.query(
      "SELECT id_ruangan, no_kamar, kapasitas, fasilitas, created_at FROM rooms ORDER BY no_kamar ASC",
    );
    // Mengirimkan daftar semua kamar ke client dalam format JSON
    return res.json({ data: rooms });
  } catch (err) {
    // Meneruskan error ke middleware penanganan error global di Express
    return next(err);
  }
}

// Fungsi async untuk menambahkan data kamar/ruangan baru ke database
async function createRoom(req, res, next) {
  try {
    // Mengambil input nomor kamar, kapasitas, dan fasilitas dari body request
    const { no_kamar, kapasitas, fasilitas } = req.body;
    // Menyimpan data kamar baru ke tabel rooms menggunakan parameterized query (aman dari SQL Injection)
    const [result] = await pool.query(
      "INSERT INTO rooms (no_kamar, kapasitas, fasilitas) VALUES (?, ?, ?)",
      [no_kamar, kapasitas, fasilitas],
    );
    // Mengembalikan respon sukses 201 (Created) beserta ID ruangan yang baru dibuat
    return res.status(201).json({
      message: "Data kamar berhasil ditambahkan",
      id_ruangan: result.insertId,
    });
  } catch (err) {
    // Mengecek apakah error disebabkan oleh nomor kamar yang duplikat (melanggar aturan UNIQUE di database)
    if (err.code === "ER_DUP_ENTRY") {
      // Mengatur kode status menjadi 409 (Conflict) dan memperjelas pesan error-nya
      err.statusCode = 409;
      err.message = "Nomor kamar sudah terdaftar.";
    }
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Fungsi async untuk memperbarui data kamar/ruangan yang sudah ada berdasarkan ID
async function updateRoom(req, res, next) {
  try {
    // Mengambil ID ruangan dari parameter rute URL (contoh: /rooms/:id)
    const { id } = req.params;
    // Mengambil data baru (nomor kamar, kapasitas, fasilitas) dari body request
    const { no_kamar, kapasitas, fasilitas } = req.body;

    // Mengecek ke database apakah kamar dengan ID tersebut ada
    const [existing] = await pool.query(
      "SELECT id_ruangan, no_kamar, kapasitas, fasilitas FROM rooms WHERE id_ruangan = ?",
      [id],
    );
    // Jika kamar tidak ditemukan, hentikan proses dan lempar error 404 (Not Found)
    if (existing.length === 0) {
      const err = new Error("Kamar tidak ditemukan.");
      err.statusCode = 404;
      throw err;
    }

    // Menyimpan data lama kamar ke variabel current sebagai nilai cadangan
    const current = existing[0];
    // Memperbarui data kamar (operator ?? memastikan jika input baru kosong/null, nilai lama tetap dipertahankan)
    await pool.query(
      "UPDATE rooms SET no_kamar = ?, kapasitas = ?, fasilitas = ? WHERE id_ruangan = ?",
      [
        no_kamar ?? current.no_kamar,
        kapasitas ?? current.kapasitas,
        fasilitas ?? current.fasilitas,
        id,
      ],
    );

    // Mengirimkan pesan konfirmasi JSON bahwa data kamar berhasil diperbarui
    return res.json({ message: "Data kamar berhasil diperbarui" });
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Fungsi async untuk menghapus data kamar/ruangan berdasarkan ID
async function deleteRoom(req, res, next) {
  try {
    // Mengambil ID ruangan dari parameter rute URL
    const { id } = req.params;
    // Menghapus baris data kamar dari tabel rooms sesuai ID yang diberikan
    const [result] = await pool.query(
      "DELETE FROM rooms WHERE id_ruangan = ?",
      [id],
    );
    // Jika tidak ada baris yang terhapus (affectedRows === 0), berarti ID kamar tidak ditemukan
    if (result.affectedRows === 0) {
      const err = new Error("Kamar tidak ditemukan.");
      err.statusCode = 404;
      throw err;
    }
    // Mengirimkan pesan konfirmasi JSON bahwa data kamar berhasil dihapus
    return res.json({ message: "Data kamar berhasil dihapus" });
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Mengekspor keempat fungsi controller kamar (CRUD) agar bisa digunakan di file routing
module.exports = { getAllRooms, createRoom, updateRoom, deleteRoom };
