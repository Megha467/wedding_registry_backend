const Wish = require("../models/wish.model");
const validate = require("../utils/validate");

// What guests see of each other's wishes (same set on every public endpoint).
exports.PUBLIC_WISH_FIELDS = "senderName relation message createdAt";

exports.sendWish = async (req, res) => {
  const { weddingId } = req.params;
  const body = req.body || {};

  const wish = await Wish.create({
    weddingId,
    senderName: validate.text(body.senderName, "senderName", { required: true, max: 100 }),
    relation: validate.text(body.relation, "relation", { max: 50 }),
    message: validate.text(body.message, "message", { required: true, max: 1000 }),
  });

  res.status(201).json(wish);
};

exports.getWishes = async (req, res) => {
  const wishes = await Wish.find({ weddingId: req.params.weddingId })
    .select(exports.PUBLIC_WISH_FIELDS)
    .sort({ createdAt: -1 });

  res.json(wishes);
};
