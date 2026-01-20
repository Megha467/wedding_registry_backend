const Wish = require("../models/wish.model");
exports.sendWish = async (req, res) => {
  const { weddingId } = req.params;
  const { senderName, relation, message } = req.body;
  const wish =  await Wish.create({
    weddingId,
    senderName,
    relation,
    message,
  });

  //res.json({ message: "Wish sent successfully" });
  res.status(201).json(wish);
};


exports.getWishes = async (req, res) => {
  try {
    const { weddingId } = req.params;

    const wishes = await Wish.find({ weddingId })
      .sort({ createdAt: -1 });

    res.json(wishes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


