const Joi = require("joi");

// Dipakai saat user mengajukan reservasi (POST /api/bookings)
const createBookingSchema = Joi.object({
  id_ruangan: Joi.number().integer().positive().required().messages({
    "number.base": "Ruangan/kamar wajib dipilih",
    "any.required": "Ruangan/kamar wajib dipilih",
  }),
  waktu_checkin: Joi.date().iso().required().messages({
    "date.base": "Waktu check-in tidak valid",
    "any.required": "Waktu check-in wajib diisi",
  }),
  // Joi.ref('waktu_checkin') memastikan waktu_checkout harus lebih akhir dari waktu_checkin
  waktu_checkout: Joi.date()
    .iso()
    .greater(Joi.ref("waktu_checkin"))
    .required()
    .messages({
      "date.greater": "Waktu check-out harus lebih akhir dari waktu check-in",
      "any.required": "Waktu check-out wajib diisi",
    }),
});

// Dipakai saat Admin Gedung memverifikasi reservasi (PATCH /api/bookings/:id/verify)
const verifyBookingSchema = Joi.object({
  status: Joi.string().valid("APPROVED", "REJECTED").required().messages({
    "any.only": "Status harus APPROVED atau REJECTED",
    "any.required": "Status wajib diisi",
  }),
});

module.exports = { createBookingSchema, verifyBookingSchema };
