const mongoose = require("mongoose");

// A guest's note that they will give money at the wedding (no payment happens in the app).
// Only the couple sees these.
const MoneyGiftSchema = new mongoose.Schema({
  weddingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Wedding",
    required: true,
    index: true,
  },
  senderName: {
    type: String,
    required: true,
  },
  relation: String,
  amount: {
    type: Number,
    required: true,
  },
  message: String,
}, { timestamps: true });

module.exports = mongoose.model("MoneyGift", MoneyGiftSchema);
