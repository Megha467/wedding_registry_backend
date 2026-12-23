const express = require("express");
const { getWedding, requireWedding } = require("../controllers/wedding.controller");
const wishController = require("../controllers/wish.controller");
const giftController = require("../controllers/gift.controller");
const moneyGiftController = require("../controllers/moneyGift.controller");
const validateId = require("../middleware/validateId.middleware");
const { publicWriteLimiter } = require("../middleware/rateLimit.middleware");

const router = express.Router();

router.param("weddingId", validateId);
router.param("weddingId", requireWedding);
router.param("giftId", validateId);

router.get("/:weddingId", getWedding);
// Send a wish (public)
router.post("/:weddingId/wishes", publicWriteLimiter, wishController.sendWish);
// Get wishes (public)
router.get("/:weddingId/wishes", wishController.getWishes);
// Get Gift list
router.get("/:weddingId/gifts", giftController.getGiftsByWedding);
// Book a gift (public)
router.post("/:weddingId/gifts/:giftId/book", publicWriteLimiter, giftController.bookGift);
// Say how much money you'll give at the wedding (public; only the couple sees it)
router.post("/:weddingId/money-gifts", publicWriteLimiter, moneyGiftController.addMoneyGift);

module.exports = router;
