const mongoose = require("mongoose");

const WeddingSchema = new mongoose.Schema({
  coupleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Couple",
    required: true,
  },
  title: String, // e.g. "Megha & Rahul Wedding"
  date: Date,
  gifts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Gift",
  }],
}, { timestamps: true });

module.exports = mongoose.model("Wedding", WeddingSchema);
