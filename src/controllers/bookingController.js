// Mengimpor koneksi pool database dari file konfigurasi db.js
const pool = require("../config/db");

// Fungsi async untuk mengambil daftar semua data reservasi (booking)
async function getBookings(req, res, next) {
  // Blok try-catch untuk menangkap error database atau sistem
  try {
    // Menyiapkan query dasar untuk mengambil detail booking beserta nama pemesan dan nomor kamar
    let query = `
      SELECT
        b.id_booking,
        b.id_user,
        u.nama AS nama_pemesan,
        b.id_ruangan,
        r.no_kamar,
        b.waktu_checkin,
        b.waktu_checkout,
        b.status,
        b.created_at
      FROM bookings b
      LEFT JOIN users u ON b.id_user = u.id_user
      JOIN rooms r ON b.id_ruangan = r.id_ruangan
    `;
    // Menyiapkan array kosong untuk menampung parameter query yang aman (mencegah SQL Injection)
    const params = [];

    // Jika yang login BUKAN Admin (misalnya Karyawan biasa), batasi hanya melihat booking miliknya sendiri
    if (req.user.peran !== "ADMIN") {
      // Menambahkan filter WHERE berdasarkan id_user yang sedang login
      query += " WHERE b.id_user = ?";
      // Memasukkan id_user ke dalam array parameter
      params.push(req.user.id_user);
    }

    // Mengurutkan hasil data dari yang paling baru dibuat (DESC)
    query += " ORDER BY b.created_at DESC";

    // Menjalankan query ke database dan menyimpan hasilnya ke variabel rows
    const [rows] = await pool.query(query, params);
    // Mengirimkan hasil daftar booking ke client dalam format JSON
    return res.json({ data: rows });
  } catch (err) {
    // Meneruskan error ke middleware penanganan error global di Express
    return next(err);
  }
}

// Fungsi async untuk mengecek jadwal kamar/ruangan yang sedang terpakai (tidak tersedia)
async function getRoomAvailability(req, res, next) {
  try {
    // Mengambil filter opsional id_ruangan dari parameter URL (?id_ruangan=...)
    const { id_ruangan } = req.query;
    // Query untuk mengambil jadwal booking yang statusnya masih aktif (PENDING atau APPROVED)
    let query = `
      SELECT b.id_booking, b.id_ruangan, r.no_kamar, b.waktu_checkin, b.waktu_checkout, b.status
      FROM bookings b
      JOIN rooms r ON b.id_ruangan = r.id_ruangan
      WHERE b.status IN ('PENDING', 'APPROVED')
    `;
    // Array penampung nilai parameter query
    const params = [];

    // Jika client mengirimkan filter id_ruangan tertentu, tambahkan filter ruangan tersebut
    if (id_ruangan) {
      query += " AND b.id_ruangan = ?";
      params.push(id_ruangan);
    }

    // Mengurutkan jadwal dari waktu check-in paling awal (ASC)
    query += " ORDER BY b.waktu_checkin ASC";
    // Mengeksekusi query dan mengambil baris hasilnya
    const [rows] = await pool.query(query, params);
    // Mengembalikan daftar jadwal terpakai dalam format JSON
    return res.json({ jadwal_terpakai: rows });
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Fungsi async untuk membuat pengajuan reservasi (booking) kamar/ruangan baru
async function createBooking(req, res, next) {
  try {
    // Mengambil data kamar, waktu check-in, dan waktu check-out yang dikirim user
    const { id_ruangan, waktu_checkin, waktu_checkout } = req.body;

    // 1. Mengecek ke database apakah ID kamar/ruangan yang dipilih benar-benar ada
    const [rooms] = await pool.query(
      "SELECT id_ruangan FROM rooms WHERE id_ruangan = ?",
      [id_ruangan],
    );
    // Jika kamar tidak ditemukan di database, lempar error 404 (Not Found)
    if (rooms.length === 0) {
      const err = new Error("Kamar/ruangan tidak ditemukan.");
      err.statusCode = 404;
      throw err;
    }

    // 2. Mengecek apakah ada jadwal lain di kamar yang sama yang bertabrakan (overlap) waktunya
    const [conflicts] = await pool.query(
      `SELECT id_booking
       FROM bookings
       WHERE id_ruangan = ?
         AND status IN ('PENDING', 'APPROVED')
         AND waktu_checkin < ?
         AND waktu_checkout > ?`,
      [id_ruangan, waktu_checkout, waktu_checkin],
    );

    // Jika ditemukan jadwal yang bentrok, tolak pengajuan dan lempar error 409 (Conflict)
    if (conflicts.length > 0) {
      const err = new Error(
        "Jadwal bentrok! Kamar sudah dipesan pada rentang waktu tersebut.",
      );
      err.statusCode = 409;
      throw err;
    }

    // 3. Jika aman dan tidak bentrok, simpan data booking baru dengan status awal 'PENDING'
    const [result] = await pool.query(
      `INSERT INTO bookings (id_user, id_ruangan, waktu_checkin, waktu_checkout, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [req.user.id_user, id_ruangan, waktu_checkin, waktu_checkout],
    );

    // Mengembalikan respon sukses 201 (Created) beserta ID booking yang baru dibuat
    return res.status(201).json({
      message:
        "Reservasi berhasil diajukan dan menunggu verifikasi Admin Gedung.",
      id_booking: result.insertId,
      status: "PENDING",
    });
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Fungsi async bagi Admin Gedung untuk menyetujui (APPROVED) atau menolak (REJECTED) reservasi
async function verifyBooking(req, res, next) {
  try {
    // Mengambil ID booking dari parameter rute URL (contoh: /bookings/:id/verify)
    const { id } = req.params;
    // Mengambil keputusan status baru dari body request (APPROVED atau REJECTED)
    const { status } = req.body;

    // Mencari data reservasi berdasarkan ID untuk memastikan datanya ada
    const [existing] = await pool.query(
      "SELECT id_booking, id_ruangan, waktu_checkin, waktu_checkout, status FROM bookings WHERE id_booking = ?",
      [id],
    );
    // Jika ID reservasi tidak ditemukan, lempar error 404 (Not Found)
    if (existing.length === 0) {
      const err = new Error("Data reservasi tidak ditemukan.");
      err.statusCode = 404;
      throw err;
    }

    // Menyimpan detail data booking yang akan diverifikasi ke variabel target
    const target = existing[0];

    // Jika Admin memilih untuk menyetujui (APPROVED), pastikan belum ada booking APPROVED lain di jam yang sama
    if (status === "APPROVED") {
      // Mengecek bentrok jadwal terhadap booking lain (selain booking ini sendiri) yang sudah berstatus APPROVED
      const [conflicts] = await pool.query(
        `SELECT id_booking
         FROM bookings
         WHERE id_ruangan = ?
           AND id_booking != ?
           AND status = 'APPROVED'
           AND waktu_checkin < ?
           AND waktu_checkout > ?`,
        [target.id_ruangan, id, target.waktu_checkout, target.waktu_checkin],
      );

      // Jika ternyata sudah ada jadwal APPROVED lain yang bentrok, batalkan proses dan lempar error 409
      if (conflicts.length > 0) {
        const err = new Error(
          "Tidak bisa di-approve karena bentrok dengan reservasi APPROVED lain.",
        );
        err.statusCode = 409;
        throw err;
      }
    }

    // Memperbarui kolom status booking di database sesuai keputusan Admin
    await pool.query("UPDATE bookings SET status = ? WHERE id_booking = ?", [
      status,
      id,
    ]);

    // Mengirimkan pesan konfirmasi JSON bahwa status reservasi berhasil diperbarui
    return res.json({
      message: `Status reservasi berhasil diubah menjadi ${status}.`,
    });
  } catch (err) {
    // Meneruskan error ke middleware error handler Express
    return next(err);
  }
}

// Mengekspor keempat fungsi controller booking agar bisa digunakan di file routing
module.exports = {
  getBookings,
  getRoomAvailability,
  createBooking,
  verifyBooking,
};
