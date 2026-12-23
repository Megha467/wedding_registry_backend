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
  guestMessage: String, // personal message shown to the guest (invite page and email)
  songRequest: String, // song the guest would like the DJ to play (optional, from the RSVP)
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
  // When the invite email was last sent from the app, and how many times.
  emailSentAt: Date,
  emailSentCount: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

module.exports = mongoose.model("Invite", InviteSchema);
