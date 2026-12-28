const express = require("express");
const { getOrders, createOrder, updateOrder } = require("../controller/ordercontroller");

const router = express.Router();

router.get("/", getOrders);
router.post("/", createOrder);
router.patch("/:id", updateOrder);

module.exports = router;
