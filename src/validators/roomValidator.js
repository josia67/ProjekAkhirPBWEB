const Joi = require("joi");

// Dipakai saat tambah kamar baru (POST /api/rooms)
const createRoomSchema = Joi.object({
  no_kamar: Joi.string().trim().min(1).max(30).required().messages({
    "string.empty": "Nomor kamar wajib diisi",
    "any.required": "Nomor kamar wajib diisi",
  }),
  kapasitas: Joi.number().integer().min(1).max(100).required().messages({
    "number.base": "Kapasitas harus berupa angka",
    "number.min": "Kapasitas minimal 1",
    "any.required": "Kapasitas wajib diisi",
  }),
  fasilitas: Joi.string().trim().min(2).required().messages({
    "string.empty": "Fasilitas wajib diisi",
    "any.required": "Fasilitas wajib diisi",
  }),
});

// Dipakai saat update kamar (PUT /api/rooms/:id): field dibuat opsional agar bisa edit sebagian
const updateRoomSchema = createRoomSchema.fork(
  ["no_kamar", "kapasitas", "fasilitas"],
  (field) => field.optional(),
);

module.exports = { createRoomSchema, updateRoomSchema };
