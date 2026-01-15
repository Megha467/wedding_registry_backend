exports.sendWish = async (req, res) => {
  const { weddingId } = req.params;
  const { senderName, relation, message } = req.body;
const Wish = require("../models/wish.model");
await Wish.create({
    weddingId,
    senderName,
    relation,
    message,
  });

  res.json({ message: "Wish sent successfully" });
};



