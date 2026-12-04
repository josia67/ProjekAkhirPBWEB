// Memuat variabel konfigurasi rahasia dari file .env ke dalam sistem (process.env)
require("dotenv").config();
// Mengimpor library mysql2 versi Promise agar mendukung sintaks async/await
const mysql = require("mysql2/promise");

// Fungsi async utama untuk membuat database dan struktur tabel secara otomatis
async function migrate() {
  // Membuka koneksi tunggal ke server MySQL (tanpa memilih database dulu karena databasenya mungkin belum dibuat)
  const connection = await mysql.createConnection({
    // Mengambil alamat server/host database dari file .env
    host: process.env.DB_HOST,
    // Mengambil username database dari file .env
    user: process.env.DB_USER,
    // Mengambil password database dari file .env
    password: process.env.DB_PASSWORD,
  });

  // Blok try-catch-finally untuk menjalankan query pembuatan tabel dan memastikan koneksi ditutup setelah selesai
  try {
    // Membuat database sesuai nama di .env jika database tersebut belum ada
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``,
    );
    // Memilih/mengaktifkan database yang baru dibuat agar query tabel berikutnya masuk ke database ini
    await connection.query(`USE \`${process.env.DB_NAME}\``);

    // Membuat tabel 'users' jika belum ada untuk menyimpan data akun Admin dan Karyawan
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        -- Kolom ID unik user yang bertambah otomatis (1, 2, 3, ...) sebagai Primary Key
        id_user INT AUTO_INCREMENT PRIMARY KEY,
        -- Kolom nama lengkap user maksimal 100 karakter dan wajib diisi (NOT NULL)
        nama VARCHAR(100) NOT NULL,
        -- Kolom email maksimal 120 karakter, wajib diisi, dan tidak boleh ada yang kembar (UNIQUE)
        email VARCHAR(120) NOT NULL UNIQUE,
        -- Kolom peran user yang hanya menerima nilai 'ADMIN' atau 'KARYAWAN' (otomatis 'KARYAWAN' jika tidak diisi)
        peran ENUM('ADMIN', 'KARYAWAN') NOT NULL DEFAULT 'KARYAWAN',
        -- Kolom penyimpanan password yang sudah di-hash (panjang 255 karakter agar muat hasil enkripsi bcrypt)
        password VARCHAR(255) NOT NULL,
        -- Kolom pencatat waktu otomatis kapan akun user pertama kali dibuat
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Membuat tabel 'rooms' jika belum ada untuk menyimpan data master kamar/ruangan
    await connection.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        -- Kolom ID unik ruangan yang bertambah otomatis sebagai Primary Key
        id_ruangan INT AUTO_INCREMENT PRIMARY KEY,
        -- Kolom nomor/kode kamar maksimal 30 karakter, wajib diisi, dan tidak boleh duplikat (UNIQUE)
        no_kamar VARCHAR(30) NOT NULL UNIQUE,
        -- Kolom jumlah kapasitas maksimal orang dalam ruangan (nilai default 2 orang)
        kapasitas INT NOT NULL DEFAULT 2,
        -- Kolom deskripsi fasilitas ruangan bertipe TEXT agar muat tulisan panjang
        fasilitas TEXT NOT NULL,
        -- Kolom pencatat waktu otomatis kapan data kamar ditambahkan
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // Membuat tabel 'bookings' untuk mencatat transaksi reservasi yang menghubungkan tabel 'users' dan 'rooms'
    await connection.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        -- Kolom ID unik transaksi booking sebagai Primary Key
        id_booking INT AUTO_INCREMENT PRIMARY KEY,
        -- Kolom Foreign Key pemesan (boleh NULL jika akun user suatu saat dihapus)
        id_user INT NULL,
        -- Kolom Foreign Key ruangan yang dipesan (wajib ada / NOT NULL)
        id_ruangan INT NOT NULL,
        -- Kolom tanggal dan jam mulai penggunaan ruangan (check-in)
        waktu_checkin DATETIME NOT NULL,
        -- Kolom tanggal dan jam selesai penggunaan ruangan (check-out)
        waktu_checkout DATETIME NOT NULL,
        -- Kolom status persetujuan booking (otomatis 'PENDING' saat baru diajukan)
        status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
        -- Kolom pencatat waktu otomatis kapan pengajuan booking dibuat
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        -- Aturan relasi ke tabel users: jika user dihapus, kolom id_user di riwayat booking jadi NULL (riwayat tidak hilang)
        CONSTRAINT fk_booking_user
          FOREIGN KEY (id_user) REFERENCES users(id_user)
          ON DELETE SET NULL ON UPDATE CASCADE,
        -- Aturan relasi ke tabel rooms: jika kamar dihapus, semua data booking terkait kamar tersebut ikut terhapus otomatis
        CONSTRAINT fk_booking_room
          FOREIGN KEY (id_ruangan) REFERENCES rooms(id_ruangan)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Menampilkan pesan sukses di terminal jika seluruh database dan tabel berhasil dibuat
    console.log("Migrasi database berhasil dijalankan.");
  } catch (err) {
    // Menampilkan pesan error di terminal jika terjadi kegagalan saat proses migrasi
    console.error("Gagal migrasi database:", err.message);
    // Menandai proses Node.js keluar dengan status gagal (kode 1)
    process.exitCode = 1;
  } finally {
    // Menutup koneksi database baik proses migrasi berhasil maupun gagal agar program tidak menggantung
    await connection.end();
  }
}

// Memanggil fungsi migrate() untuk langsung menjalankan proses migrasi saat file ini dieksekusi
migrate();
