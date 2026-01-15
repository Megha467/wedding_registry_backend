const Wedding = require("../models/wedding.model");
const Gift = require("../models/gift.model");
const Wish = require("../models/wish.model");

exports.getDashboard = async (req, res) => {
  const wedding = await Wedding.findOne({ coupleId: req.user.id });
  const gifts = await Gift.find({ weddingId: wedding._id });
  const wishes = await Wish.find({ weddingId: wedding._id });

  res.json({ wedding, gifts, wishes });
};
