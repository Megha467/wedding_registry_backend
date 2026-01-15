const express = require("express");
const auth = require("../middleware/auth.middleware");
const { getDashboard } = require("../controllers/private_dashboard.controller");

const router = express.Router();

router.get("/", auth, getDashboard);

module.exports = router;
