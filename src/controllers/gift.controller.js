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

  res.json({ message: "Gift booked" });
};
