const Joi = require("joi");

// Dipakai oleh authRoutes.js pada endpoint POST /api/auth/register
const registerSchema = Joi.object({
  nama: Joi.string().trim().min(2).max(100).required().messages({
    "string.empty": "Nama wajib diisi",
    "any.required": "Nama wajib diisi",
  }),
  email: Joi.string().trim().email().max(120).required().messages({
    "string.email": "Format email tidak valid",
    "any.required": "Email wajib diisi",
  }),
  password: Joi.string().min(6).max(100).required().messages({
    "string.min": "Password minimal 6 karakter",
    "any.required": "Password wajib diisi",
  }),
  // Hanya menerima 'ADMIN' atau 'KARYAWAN'; jika tidak dikirim, otomatis jadi 'KARYAWAN'
  peran: Joi.string().valid("ADMIN", "KARYAWAN").default("KARYAWAN"),
});

// Dipakai oleh authRoutes.js pada endpoint POST /api/auth/login
const loginSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    "string.email": "Format email tidak valid",
    "any.required": "Email wajib diisi",
  }),
  password: Joi.string().required().messages({
    "any.required": "Password wajib diisi",
  }),
});

module.exports = { registerSchema, loginSchema };
