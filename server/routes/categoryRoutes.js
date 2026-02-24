const express = require('express');
const router = express.Router();
const Category = require('../models/category');

// 1. Create a Category
router.post('/add', async (req, res) => {
    try {
        const newCategory = new Category(req.body);
        await newCategory.save();
        res.status(201).json({ message: "Category created!", newCategory });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Get All Categories
router.get('/all', async (req, res) => {
    try {
        const categories = await Category.find();
        res.json(categories);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;