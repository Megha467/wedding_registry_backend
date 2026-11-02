const mongoose = require("mongoose");

const CoupleSchema = new mongoose.Schema({
  coupleName: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    select: false, // only loaded where explicitly asked for (login, password change)
  },
  role: {
    type: String,
    enum: ["couple", "admin"],
    default: "couple",
  },
}, { timestamps: true });

module.exports = mongoose.model("Couple", CoupleSchema);
