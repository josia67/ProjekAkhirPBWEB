# ProjekAkhirPBWEB

# Struktur Folder

ProjekAkhirPBWEB/
├── .env
├── package.json
├── migrate.js
├── src/
│ ├── config/
│ │ └── db.js
│ ├── middlewares/
│ │ ├── authMiddleware.js
│ │ ├── roleMiddleware.js
│ │ ├── validateMiddleware.js
│ │ └── errorHandler.js
│ ├── validators/
│ │ ├── authValidator.js
│ │ ├── roomValidator.js
│ │ └── bookingValidator.js
│ ├── controllers/
│ │ ├── authController.js
│ │ ├── roomController.js
│ │ └── bookingController.js
│ ├── routes/
│ │ ├── authRoutes.js
│ │ ├── roomRoutes.js
│ │ ├── bookingRoutes.js
│ │ └── viewRoutes.js
│ ├── views/
│ │ ├── partials/
│ │ │ └── navbar.ejs
│ │ ├── login.ejs
│ │ ├── register.ejs
│ │ ├── dashboard.ejs
│ │ ├── rooms.ejs
│ │ └── bookings.ejs
│ └── app.js
└── server.js

# Tutorial menggunakan program

- npm init -y
- npm install express mysql2 dotenv joi bcrypt ejs express-session
- node migrate.js
- node server.js
