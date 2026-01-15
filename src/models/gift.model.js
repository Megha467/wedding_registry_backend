const mongoose = require("mongoose");

const GiftSchema = new mongoose.Schema({
  weddingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wedding",
  },
  name: String,
  isBooked: {
    type: Boolean,
    default: false,
  },
  bookedBy: String,
  bookedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model("Gift", GiftSchema);
