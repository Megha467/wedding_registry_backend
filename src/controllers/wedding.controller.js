const Wedding = require("../models/wedding.model");
const Gift = require("../models/gift.model");
const Wish = require("../models/wish.model");

exports.getWedding = async (req, res) => {
  const { weddingId } = req.params;

  const wedding = await Wedding.findById(weddingId);
  const gifts = await Gift.find({ weddingId });
  const wishes = await Wish.find({ weddingId }).select("message");

  res.json({ wedding, gifts, wishes });
};
