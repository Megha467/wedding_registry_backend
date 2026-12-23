const express = require("express");
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/requireRole.middleware");
const validateId = require("../middleware/validateId.middleware");
const dashboard = require("../controllers/private_dashboard.controller");
const gifts = require("../controllers/gift.controller");
const invites = require("../controllers/invite.controller");
const wishes = require("../controllers/wish.controller");
const moneyGifts = require("../controllers/moneyGift.controller");

const router = express.Router();

// Admins have no wedding, so they never reach ownWedding (which would create one).
router.use(auth, requireRole("couple"));
router.param("giftId", validateId);
router.param("inviteId", validateId);
router.param("wishId", validateId);
router.param("moneyGiftId", validateId);

router.get("/", dashboard.getDashboard);

// Couple & wedding details
router.put("/profile", dashboard.updateProfile);
router.put("/password", dashboard.changePassword);
router.put("/wedding", dashboard.updateWedding);

// Gifts
router.post("/gifts", gifts.addGift);
router.put("/gifts/:giftId", gifts.updateGift);
router.post("/gifts/:giftId/release", gifts.releaseGift);
router.delete("/gifts/:giftId", gifts.deleteGift);

// Money gifts guests said they'll give
router.delete("/money-gifts/:moneyGiftId", moneyGifts.deleteMoneyGift);

// Invites
router.get("/invites", invites.listInvites);
router.post("/invites", invites.createInvite);
router.post("/invites/send-unsent", invites.sendUnsentInvites);
router.post("/invites/:inviteId/send", invites.sendInvite);
router.put("/invites/:inviteId", invites.updateInvite);
router.delete("/invites/:inviteId", invites.deleteInvite);

// Wishes (approve before guests see them)
router.put("/wishes/:wishId", wishes.setWishApproval);
router.delete("/wishes/:wishId", wishes.deleteWish);

module.exports = router;
