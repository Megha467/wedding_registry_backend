const User = require("../models/user.model");
const Wedding = require("../models/wedding.model");
const Gift = require("../models/gift.model");
const Wish = require("../models/wish.model");
const HttpError = require("../utils/httpError");
const { PUBLIC_WISH_FIELDS, APPROVED } = require("./wish.controller");

// router.param handler: 404 for any /:weddingId that doesn't exist.
exports.requireWedding = async (req, res, next, weddingId) => {
  if (!(await Wedding.exists({ _id: weddingId }))) {
    throw new HttpError(404, "Wedding not found");
  }
  next();
};

exports.getWedding = async (req, res) => {
  const { weddingId } = req.params;

  const wedding = await Wedding.findById(weddingId).select("-__v").lean();
  const couple = await User.findById(wedding.coupleId).select("coupleName");
  const gifts = await Gift.find({ weddingId }).select("-bookedBy -__v");
  const wishes = await Wish.find({ weddingId, ...APPROVED }).select(PUBLIC_WISH_FIELDS).sort({ createdAt: -1 });

  res.json({
    wedding: { ...wedding, coupleName: couple?.coupleName ?? "" },
    gifts,
    wishes,
  });
};
