const Wish = require("../models/wish.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");

// What guests see of each other's wishes (same set on every public endpoint).
// Wishes are anonymous to other guests: name and relation are for the couple only.
exports.PUBLIC_WISH_FIELDS = "message createdAt";

// Only wishes the couple approved (older wishes without the field count as approved).
exports.APPROVED = { approved: { $ne: false } };

exports.sendWish = async (req, res) => {
  const { weddingId } = req.params;
  const body = req.body || {};

  const wish = await Wish.create({
    weddingId,
    senderName: validate.text(body.senderName, "senderName", { required: true, max: 100 }),
    relation: validate.text(body.relation, "relation", { max: 50 }),
    message: validate.text(body.message, "message", { required: true, max: 1000 }),
    approved: false,
  });

  res.status(201).json({ _id: wish._id, message: wish.message, createdAt: wish.createdAt });
};

exports.getWishes = async (req, res) => {
  const wishes = await Wish.find({ weddingId: req.params.weddingId, ...exports.APPROVED })
    .select(exports.PUBLIC_WISH_FIELDS)
    .sort({ createdAt: -1 });

  res.json(wishes);
};

// ---- Couple dashboard ----

const findOwnWish = async (req) => {
  const wedding = await ownWedding(req);
  const wish = await Wish.findOne({ _id: req.params.wishId, weddingId: wedding._id });
  if (!wish) throw new HttpError(404, "Wish not found");
  return wish;
};

// { approved: true } shows the wish on the public page, false hides it again.
exports.setWishApproval = async (req, res) => {
  const { approved } = req.body || {};
  if (typeof approved !== "boolean") {
    throw new HttpError(400, "approved must be true or false");
  }
  const wish = await findOwnWish(req);
  wish.approved = approved;
  await wish.save();
  res.json(wish);
};

exports.deleteWish = async (req, res) => {
  const wish = await findOwnWish(req);
  await wish.deleteOne();
  res.json({ message: "Wish deleted", wishId: wish._id });
};
