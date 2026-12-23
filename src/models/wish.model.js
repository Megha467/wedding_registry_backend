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
  // New wishes wait for the couple's approval before guests can see them.
  // No schema default on purpose: wishes from before this field existed have
  // no value and count as approved, so queries use { approved: { $ne: false } }.
  approved: Boolean,
}, { timestamps: true });

module.exports = mongoose.model("Wish", WishSchema);
