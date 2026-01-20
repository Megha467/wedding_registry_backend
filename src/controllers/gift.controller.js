const Gift = require("../models/gift.model");

exports.bookGift = async (req, res) => {
  const { giftId } = req.params;
  const { bookedBy } = req.body;

  const gift = await Gift.findById(giftId);
  if (gift.isBooked) {
    return res.status(400).json({ message: "Gift already booked" });
  }

  gift.isBooked = true;
  gift.bookedBy = bookedBy;
  gift.bookedAt = new Date();

  await gift.save();

  res.json(gift);
};


exports.getGiftsByWedding = async (req, res) => {
  try {
    const { weddingId } = req.params;

    const gifts = await Gift.find({ weddingId }).sort({
      createdAt: -1,
    });

    res.json(gifts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};