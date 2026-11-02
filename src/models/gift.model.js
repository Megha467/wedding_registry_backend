const mongoose = require("mongoose");

const GiftSchema = new mongoose.Schema({
  weddingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wedding",
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
  },
  description: String,
  link: String, // where to buy it
  price: Number,
  isBooked: {
    type: Boolean,
    default: false,
  },
  bookedBy: String, // visible to the couple only
  bookedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model("Gift", GiftSchema);
