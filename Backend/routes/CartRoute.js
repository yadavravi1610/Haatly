const express = require("express");
const { getCart, addToCart, setQuantity, removeFromCart, clearCart } = require("../controller/cartcontroller");

const router = express.Router();

router.get("/", getCart);
router.post("/", addToCart);
router.delete("/", clearCart);
router.patch("/:id", setQuantity);
router.delete("/:id", removeFromCart);

module.exports = router;
