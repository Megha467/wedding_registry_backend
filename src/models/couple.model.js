const mongoose = require("mongoose");

const CoupleSchema = new mongoose.Schema({
  coupleName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["couple", "admin"],
    default: "couple",
  },
}, { timestamps: true });

module.exports = mongoose.model("Couple", CoupleSchema);
