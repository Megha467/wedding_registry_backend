const mongoose = require("mongoose");

// Gifts, wishes and invites point at the wedding through their own weddingId.
const WeddingSchema = new mongoose.Schema({
  coupleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Couple",
    required: true,
    index: true,
  },
  title: String, // e.g. "Megha & Rahul Wedding"
  date: Date,
  venue: String,
  description: String,
}, { timestamps: true });

module.exports = mongoose.model("Wedding", WeddingSchema);
