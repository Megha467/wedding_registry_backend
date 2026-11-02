const crypto = require("crypto");
const mongoose = require("mongoose");

const InviteSchema = new mongoose.Schema({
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
  email: String,
  phone: String,
  relation: String,
  note: String, // private note for the couple
  guestsCount: { // how many people this invite covers
    type: Number,
    default: 1,
  },
  // Guests open /invite/:inviteCode to RSVP; the code is the only "password".
  inviteCode: {
    type: String,
    unique: true,
    default: () => crypto.randomBytes(9).toString("base64url"),
  },
  rsvpStatus: {
    type: String,
    enum: ["pending", "attending", "declined"],
    default: "pending",
  },
  attendingCount: {
    type: Number,
    default: 0,
  },
  respondedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model("Invite", InviteSchema);
