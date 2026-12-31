const express = require("express");
const { getOrders, createOrder, confirmPayment, updateOrder } = require("../controller/ordercontroller");

const router = express.Router();

router.get("/", getOrders);
router.post("/", createOrder);
router.post("/:id/payment", confirmPayment);
router.patch("/:id", updateOrder);

module.exports = router;
