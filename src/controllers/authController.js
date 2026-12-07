const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

async function register(req, res, next) {
  try {
    const { nama, email, password, peran } = req.body;

    const [existing] = await pool.query(
      "SELECT id_user FROM users WHERE email = ?",
      [email],
    );
    if (existing.length > 0) {
      const err = new Error("Email sudah terdaftar. Silakan login.");
      err.statusCode = 409;
      throw err;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (nama, email, peran, password) VALUES (?, ?, ?, ?)",
      [nama, email, peran || "KARYAWAN", hashedPassword],
    );

    if (req.is("application/json")) {
      return res.status(201).json({
        message: "Registrasi berhasil",
        id_user: result.insertId,
      });
    }

    return res.redirect("/login");
  } catch (err) {
    // Jika dari Postman/fetch JSON, lempar ke errorHandler agar tetap balas JSON
    if (req.is("application/json")) {
      return next(err);
    }
    // Jika dari form web EJS & email sudah terdaftar (409), arahkan ke /login dengan pesan error
    if (err.statusCode === 409) {
      return res.status(409).render("login", { error: err.message });
    }
    // Error lainnya tetap tampil di halaman register dengan alert merah
    return res
      .status(err.statusCode || 500)
      .render("register", { error: err.message });
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      "SELECT id_user, nama, email, peran, password FROM users WHERE email = ?",
      [email],
    );
    if (rows.length === 0) {
      const err = new Error("Email atau password salah.");
      err.statusCode = 401;
      throw err;
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const err = new Error("Email atau password salah.");
      err.statusCode = 401;
      throw err;
    }

    const token = jwt.sign(
      {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        peran: user.peran,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("token", token, { httpOnly: true, sameSite: "lax" });

    if (req.is("application/json")) {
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

    return res.redirect("/dashboard");
  } catch (err) {
    // Jika dari Postman/fetch JSON, lempar ke errorHandler agar tetap balas JSON
    if (req.is("application/json")) {
      return next(err);
    }
    // Jika gagal login dari form web EJS, tampilkan alert merah di halaman login
    return res
      .status(err.statusCode || 500)
      .render("login", { error: err.message });
  }
}

function logout(req, res) {
  res.clearCookie("token");
  if (req.is("application/json")) {
    return res.json({ message: "Logout berhasil" });
  }
  return res.redirect("/login");
}

module.exports = { register, login, logout };
