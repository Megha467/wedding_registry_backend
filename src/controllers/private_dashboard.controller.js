const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const Gift = require("../models/gift.model");
const Wish = require("../models/wish.model");
const Invite = require("../models/invite.model");
const MoneyGift = require("../models/moneyGift.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");
const { toUser } = require("./auth.controller");
const { CARD_TEMPLATES } = require("../utils/cardTemplates");

const summarize = (gifts, wishes, invites) => ({
  gifts: {
    total: gifts.length,
    booked: gifts.filter((g) => g.isBooked).length,
  },
  wishes: wishes.length,
  wishesPending: wishes.filter((w) => w.approved === false).length,
  invites: {
    total: invites.length,
    pending: invites.filter((i) => i.rsvpStatus === "pending").length,
    attending: invites.filter((i) => i.rsvpStatus === "attending").length,
    declined: invites.filter((i) => i.rsvpStatus === "declined").length,
    guestsInvited: invites.reduce((sum, i) => sum + (i.guestsCount || 0), 0),
    guestsAttending: invites.reduce((sum, i) => sum + (i.attendingCount || 0), 0),
  },
});

exports.getDashboard = async (req, res) => {
  const wedding = await ownWedding(req);
  const [couple, gifts, wishes, invites, moneyGifts] = await Promise.all([
    User.findById(req.user.id),
    Gift.find({ weddingId: wedding._id }).sort({ createdAt: -1 }),
    Wish.find({ weddingId: wedding._id }).sort({ createdAt: -1 }),
    Invite.find({ weddingId: wedding._id }).sort({ createdAt: -1 }),
    MoneyGift.find({ weddingId: wedding._id }).sort({ createdAt: -1 }),
  ]);

  res.json({
    couple: toUser(couple),
    wedding,
    gifts,
    wishes,
    invites,
    moneyGifts,
    stats: summarize(gifts, wishes, invites),
  });
};

exports.updateProfile = async (req, res) => {
  const updates = validate.pickUpdates(req.body, {
    coupleName: (v) => validate.text(v, "coupleName", { required: true, max: 100 }),
    email: (v) => validate.email(v),
  });

  if (updates.email && (await User.exists({ email: updates.email, _id: { $ne: req.user.id } }))) {
    throw new HttpError(409, "Email already registered");
  }

  const couple = await User.findByIdAndUpdate(req.user.id, updates, { new: true });
  if (!couple) throw new HttpError(401, "Invalid token");

  res.json({ message: "Profile updated", user: toUser(couple) });
};

exports.changePassword = async (req, res) => {
  const { currentPassword } = req.body || {};
  const newPassword = validate.password(req.body?.newPassword, "newPassword");

  const couple = await User.findById(req.user.id).select("+password");
  if (!couple) throw new HttpError(401, "Invalid token");

  if (typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, couple.password))) {
    throw new HttpError(400, "Current password is incorrect");
  }

  couple.password = await bcrypt.hash(newPassword, 10);
  await couple.save();

  res.json({ message: "Password changed" });
};

exports.updateWedding = async (req, res) => {
  const wedding = await ownWedding(req);

  wedding.set(validate.pickUpdates(req.body, {
    title: (v) => validate.text(v, "title", { required: true, max: 150 }),
    date: (v) => validate.date(v, "date"),
    time: (v) => validate.time(v, "time"),
    timeZone: (v) => validate.timeZone(v, "timeZone"),
    venue: (v) => validate.text(v, "venue", { max: 300 }),
    description: (v) => validate.text(v, "description", { max: 2000 }),
    cardTemplate: (v) => {
      if (!Object.prototype.hasOwnProperty.call(CARD_TEMPLATES, v)) {
        throw new HttpError(400, `cardTemplate must be one of: ${Object.keys(CARD_TEMPLATES).join(", ")}`);
      }
      return v;
    },
    rsvpDeadline: (v) => validate.date(v, "rsvpDeadline"),
  }));
  await wedding.save();

  res.json(wedding);
};
