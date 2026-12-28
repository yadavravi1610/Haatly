const express = require("express");
const { saveAccount } = require("../controller/accountcontroller");

const router = express.Router();

router.put("/", saveAccount);

module.exports = router;
