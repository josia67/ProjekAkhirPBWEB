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
      const err = new Error("Email sudah terdaftar.");
      err.statusCode = 409;
      throw err;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (nama, email, peran, password) VALUES (?, ?, ?, ?)",
      [nama, email, peran || "KARYAWAN", hashedPassword],
    );

    // Jika request berasal dari Postman/fetch API (JSON), balas JSON
    if (req.is("application/json")) {
      return res.status(201).json({
        message: "Registrasi berhasil",
        id_user: result.insertId,
      });
    }

    // Jika dari form web EJS, langsung arahkan ke halaman /login
    return res.redirect("/login");
  } catch (err) {
    return next(err);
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

    // Jika request berasal dari Postman/fetch API (JSON), balas JSON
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

    // Jika dari form web EJS, langsung arahkan masuk ke /dashboard
    return res.redirect("/dashboard");
  } catch (err) {
    return next(err);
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
