const express = require("express");
const { getInviteByCode, respondToInvite } = require("../controllers/invite.controller");
const { publicWriteLimiter } = require("../middleware/rateLimit.middleware");

const router = express.Router();

// Public: the guest opens the link the couple shared with them.
router.get("/:inviteCode", getInviteByCode);
router.post("/:inviteCode/rsvp", publicWriteLimiter, respondToInvite);

module.exports = router;
