const express = require("express");
const { signup, login } = require("../controllers/auth.controller");
const { authLimiter } = require("../middleware/rateLimit.middleware");

const router = express.Router();

router.use(authLimiter);

router.post("/signup", signup);
router.post("/login", login);

module.exports = router;
