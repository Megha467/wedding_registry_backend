const mongoose = require("mongoose");

const WishSchema = new mongoose.Schema({
  weddingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wedding",
    required: true,
    index: true,
  },
  senderName: String,
  relation: String,
  message: String,
}, { timestamps: true });

module.exports = mongoose.model("Wish", WishSchema);
