const express = require("express");
const auth = require("../middleware/auth.middleware");
const validateId = require("../middleware/validateId.middleware");
const dashboard = require("../controllers/private_dashboard.controller");
const gifts = require("../controllers/gift.controller");
const invites = require("../controllers/invite.controller");

const router = express.Router();

router.use(auth);
router.param("giftId", validateId);
router.param("inviteId", validateId);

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

// Invites
router.get("/invites", invites.listInvites);
router.post("/invites", invites.createInvite);
router.put("/invites/:inviteId", invites.updateInvite);
router.delete("/invites/:inviteId", invites.deleteInvite);

module.exports = router;
