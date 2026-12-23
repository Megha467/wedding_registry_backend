const mongoose = require("mongoose");
const { CARD_TEMPLATES } = require("../utils/cardTemplates");

// Gifts, wishes and invites point at the wedding through their own weddingId.
const WeddingSchema = new mongoose.Schema({
  coupleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  title: String, // e.g. "Megha & Rahul Wedding"
  date: Date, // the day, stored as midnight UTC
  time: String, // "HH:mm", wall-clock time at the venue
  timeZone: String, // IANA zone of the venue, e.g. "Asia/Kolkata"
  venue: String,
  description: String,
  // Design of the invitation card guests see (invite page and email).
  cardTemplate: {
    type: String,
    enum: Object.keys(CARD_TEMPLATES),
    default: "floral",
  },
  // Last day guests can RSVP or change their answer (midnight UTC, like date).
  rsvpDeadline: Date,
}, { timestamps: true });

module.exports = mongoose.model("Wedding", WeddingSchema);
