const express = require("express");
const { getWedding } = require("../controllers/wedding.controller");
const wishController = require("../controllers/wish.controller");
const giftController = require("../controllers/gift.controller");
const router = express.Router();

router.get("/:weddingId", getWedding);
// Send a wish (public)
router.post("/:weddingId/wishes", wishController.sendWish);

// Book a gift (public)
router.post("/:weddingId/gifts/:giftId/book", giftController.bookGift);

module.exports = router;
