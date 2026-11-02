const Gift = require("../models/gift.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");

// Guests see whether a gift is taken, not who took it.
const PUBLIC_GIFT_FIELDS = "-bookedBy -__v";

const giftParsers = {
  name: (v) => validate.text(v, "name", { required: true, max: 100 }),
  description: (v) => validate.text(v, "description", { max: 500 }),
  link: (v) => validate.url(v, "link"),
  price: (v) => validate.number(v, "price", { min: 0, max: 100000000 }),
};

// ---- Public (guests) ----

exports.bookGift = async (req, res) => {
  const { weddingId, giftId } = req.params;
  const bookedBy = validate.text(req.body?.bookedBy, "bookedBy", { required: true, max: 100 });

  // One atomic update: of two guests booking at once, only one matches isBooked:false.
  const gift = await Gift.findOneAndUpdate(
    { _id: giftId, weddingId, isBooked: false },
    { isBooked: true, bookedBy, bookedAt: new Date() },
    { new: true, projection: PUBLIC_GIFT_FIELDS }
  );

  if (!gift) {
    const exists = await Gift.exists({ _id: giftId, weddingId });
    throw exists
      ? new HttpError(409, "Gift already booked")
      : new HttpError(404, "Gift not found");
  }

  res.json(gift);
};

exports.getGiftsByWedding = async (req, res) => {
  const gifts = await Gift.find({ weddingId: req.params.weddingId })
    .select(PUBLIC_GIFT_FIELDS)
    .sort({ createdAt: -1 });

  res.json(gifts);
};

// ---- Couple dashboard ----

const findOwnGift = async (req) => {
  const wedding = await ownWedding(req);
  const gift = await Gift.findOne({ _id: req.params.giftId, weddingId: wedding._id });
  if (!gift) throw new HttpError(404, "Gift not found");
  return gift;
};

exports.addGift = async (req, res) => {
  const wedding = await ownWedding(req);
  const body = req.body || {};

  const gift = await Gift.create({
    weddingId: wedding._id,
    name: giftParsers.name(body.name),
    description: giftParsers.description(body.description),
    link: giftParsers.link(body.link),
    price: giftParsers.price(body.price),
  });

  res.status(201).json(gift);
};

exports.updateGift = async (req, res) => {
  const gift = await findOwnGift(req);
  gift.set(validate.pickUpdates(req.body, giftParsers));
  await gift.save();
  res.json(gift);
};

// Makes a booked gift available again (e.g. the guest changed their mind).
exports.releaseGift = async (req, res) => {
  const gift = await findOwnGift(req);
  gift.isBooked = false;
  gift.bookedBy = undefined;
  gift.bookedAt = undefined;
  await gift.save();
  res.json(gift);
};

exports.deleteGift = async (req, res) => {
  const gift = await findOwnGift(req);
  if (gift.isBooked) {
    throw new HttpError(409, "This gift is booked by a guest. Release it before deleting.");
  }
  await gift.deleteOne();
  res.json({ message: "Gift deleted", giftId: gift._id });
};
