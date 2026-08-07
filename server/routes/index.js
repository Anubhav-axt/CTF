const express = require("express");
const authRoutes = require("./authRoutes");
const questionRoutes = require("./questionRoutes");
const leaderboardRoutes = require("./leaderboardRoutes");
const adminRoutes = require("./adminRoutes");

const router = express.Router();

router.use(authRoutes);
router.use(questionRoutes);
router.use(leaderboardRoutes);
router.use(adminRoutes);

module.exports = router;
