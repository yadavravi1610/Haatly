const express = require("express");
const { isDbConnected } = require("../db/db");

const router = express.Router();

// Answers 200 only while the database is connected
router.get("/", (req, res) => {
  const healthy = isDbConnected();
  res.status(healthy ? 200 : 503).json({ success: healthy });
});

module.exports = router;
