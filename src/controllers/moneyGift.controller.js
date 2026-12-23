const MoneyGift = require("../models/moneyGift.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");

// ---- Public (guests) ----

// The guest says how much they plan to give at the wedding.
exports.addMoneyGift = async (req, res) => {
  const body = req.body || {};
  const amount = validate.number(body.amount, "amount", { min: 1, max: 100000000 });
  if (amount === null) throw new HttpError(400, "amount is required");

  const gift = await MoneyGift.create({
    weddingId: req.params.weddingId,
    senderName: validate.text(body.senderName, "senderName", { required: true, max: 100 }),
    relation: validate.text(body.relation, "relation", { max: 50 }),
    amount,
    message: validate.text(body.message, "message", { max: 500 }),
  });

  // Nothing private to hide here: it's the guest's own entry.
  res.status(201).json({ _id: gift._id, amount: gift.amount, createdAt: gift.createdAt });
};

// ---- Couple dashboard ----

exports.deleteMoneyGift = async (req, res) => {
  const wedding = await ownWedding(req);
  const gift = await MoneyGift.findOneAndDelete({ _id: req.params.moneyGiftId, weddingId: wedding._id });
  if (!gift) throw new HttpError(404, "Money gift not found");
  res.json({ message: "Money gift deleted", moneyGiftId: gift._id });
};
