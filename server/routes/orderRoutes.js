const express = require('express');
const router = express.Router();

const Order = require('../models/order');
const { protect } = require('../middleware/authMiddleware');

router.post('/add', protect, async (req, res) => {
  try {
    const { orderItems, shippingAddress, totalPrice } = req.body;

    const order = new Order({
      user: req.user._id,
      orderItems,
      shippingAddress,
      totalPrice,
    });

    const createdOrder = await order.save();
    res.status(201).json(createdOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
