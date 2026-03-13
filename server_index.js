const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config();

const app = express();

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// --- RAZORPAY INITIALIZATION ---
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_your_id',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'your_secret'
});

// 1. DATABASE CONNECTION
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hosports')
    .then(() => console.log('✅ HOsports Database Connected!'))
    .catch(err => console.log('❌ DB Error:', err));

// 2. SCHEMAS
const User = mongoose.model('User', new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}));

const Product = mongoose.model('Product', new mongoose.Schema({
    name: String,
    price: Number,
    category: String,
    description: String,
    image: { type: String, required: true }
}));

const Order = mongoose.model('Order', new mongoose.Schema({
    userEmail: String,
    items: Array,
    total: Number,
    paymentMethod: String,
    status: { type: String, default: 'Processing' },
    paymentId: String,
    shippingAddress: {
        fullName: String,
        phone: String,
        addressLine1: String,
        addressLine2: String,
        city: String,
        pinCode: String,
        state: String,
        country: String
    },
    date: { type: Date, default: Date.now }
}));

// NEW: Address Schema — stores one delivery address per user email
const Address = mongoose.model('Address', new mongoose.Schema({
    userEmail: { type: String, required: true, unique: true },
    fullName:     { type: String, default: '' },
    phone:        { type: String, default: '' },
    addressLine1: { type: String, default: '' },
    addressLine2: { type: String, default: '' },
    city:         { type: String, default: '' },
    pinCode:      { type: String, default: '' },
    state:        { type: String, default: '' },
    country:      { type: String, default: 'India' }
}, { timestamps: true }));

// 3. AUTH ROUTES
app.post('/api/auth/register', async (req, res) => {
    try {
        const user = new User(req.body);
        await user.save();
        res.status(201).json({ success: true, message: "Registration Successful" });
    } catch (err) { res.status(400).json({ success: false, message: "User already exists" }); }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (user) {
        const token = jwt.sign({ id: user._id }, 'HOSPORTS_SECRET', { expiresIn: '1h' });
        res.json({ success: true, token, message: "Welcome Back" });
    } else { res.status(401).json({ success: false, message: "Invalid Credentials" }); }
});

// 4. PRODUCT & ORDER ROUTES
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/user/orders', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    const email = req.headers['user-email'];
    if (!token || !email) return res.status(401).json({ message: "Unauthorized" });
    try {
        const orders = await Order.find({ userEmail: email }).sort({ date: -1 });
        res.json({ success: true, email: email, orders });
    } catch (err) {
        res.status(500).json({ message: "Database Error" });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const { userEmail, items, total, paymentMethod, status, shippingAddress } = req.body;
        const newOrder = new Order({
            userEmail, items, total, paymentMethod,
            status: status || "Processing",
            shippingAddress
        });
        await newOrder.save();
        res.json({ success: true, message: "Order stored in database" });
    } catch (err) { res.status(500).json({ success: false }); }
});

// 5. ADDRESS ROUTES (NEW)

// --- 6. ADDRESS ROUTES ---
app.get('/api/user/address', async (req, res) => {
    const email = req.headers['user-email'];
    if (!email) return res.status(401).json({ message: "Unauthorized" });
    
    try {
        const address = await Address.findOne({ userEmail: email });
        res.json({ success: true, address: address || {} });
    } catch (err) {
        res.status(500).json({ success: false, message: "Database Error" });
    }
});

app.post('/api/user/address', async (req, res) => {
    const email = req.headers['user-email'];
    if (!email) return res.status(401).json({ message: "Unauthorized" });
    
    try {
        const addressData = { ...req.body, userEmail: email };
        const address = await Address.findOneAndUpdate(
            { userEmail: email },
            addressData,
            { upsert: true, new: true }
        );
        res.json({ success: true, address, message: "Address saved successfully" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Could not save address" });
    }
});


// GET saved address for logged-in user
app.get('/api/user/address', async (req, res) => {
    const email = req.headers['user-email'];
    if (!email) return res.status(401).json({ success: false, message: "Unauthorized" });
    try {
        const address = await Address.findOne({ userEmail: email });
        res.json({ success: true, address: address || null });
    } catch (err) {
        res.status(500).json({ success: false, message: "Could not fetch address" });
    }
});

// POST (save/update) address for logged-in user
app.post('/api/user/address', async (req, res) => {
    const email = req.headers['user-email'];
    if (!email) return res.status(401).json({ success: false, message: "Unauthorized" });
    try {
        const { fullName, phone, addressLine1, addressLine2, city, pinCode, state, country } = req.body;

        // Validate required fields
        if (!fullName || !phone || !addressLine1 || !city || !pinCode || !state) {
            return res.status(400).json({ success: false, message: "Please fill in all required address fields." });
        }

        // Upsert: create if doesn't exist, update if exists
        const address = await Address.findOneAndUpdate(
            { userEmail: email },
            { fullName, phone, addressLine1, addressLine2, city, pinCode, state, country },
            { new: true, upsert: true }
        );
        res.json({ success: true, message: "Address saved successfully!", address });
    } catch (err) {
        res.status(500).json({ success: false, message: "Could not save address" });
    }
});

// 6. RAZORPAY VERIFICATION ROUTE
app.post('/api/verify-payment', async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userEmail } = req.body;
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(sign.toString())
        .digest("hex");

    if (razorpay_signature === expectedSign) {
        await Order.findOneAndUpdate(
            { userEmail: userEmail, status: 'Processing' },
            { status: 'Paid', paymentId: razorpay_payment_id }
        );
        res.json({ success: true, message: "Payment verified successfully" });
    } else {
        res.status(400).json({ success: false, message: "Invalid signature" });
    }
});

app.listen(5000, () => console.log('🚀 Server running on port 5000'));
