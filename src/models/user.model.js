const mongoose = require("mongoose");

const ROLES = ["couple", "admin"];

// Couples sign up themselves; admins are created with `npm run create-admin`.
// Guests have no account: their invite link is their identity.
const UserSchema = new mongoose.Schema({
  coupleName: {
    type: String,
    trim: true,
    required() {
      return this.role === "couple";
    },
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    select: false, // only loaded where explicitly asked for (login, password change)
  },
  role: {
    type: String,
    enum: ROLES,
    default: "couple",
  },
}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);
module.exports.ROLES = ROLES;
