const express = require("express");
const { getAddresses, addAddress, deleteAddress } = require("../controller/addresscontroller");

const router = express.Router();

router.get("/", getAddresses);
router.post("/", addAddress);
router.delete("/:id", deleteAddress);

module.exports = router;
