const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const Razorpay = require('razorpay'); // Added for payment
const crypto = require('crypto');     // Added for security
const path = require('path');
require('dotenv').config();

const app = express();

// --- MIDDLEWARE ---
// --- MIDDLEWARE ---


// --- MIDDLEWARE ---
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, user-email');
    res.header('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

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
    image: { type: String, required: true } // Matches your seeder requirements
}));

const Order = mongoose.model('Order', new mongoose.Schema({
    userEmail: String,
    items: Array,
    total: Number,
    paymentMethod: String,
    status: { type: String, default: 'Processing' }, 
    paymentId: String,
    date: { type: Date, default: Date.now }
}));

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
    if (!token) return res.status(401).json({ message: "Unauthorized" });
    try {
        const decoded = jwt.verify(token, 'HOSPORTS_SECRET');
        const user = await User.findById(decoded.id);
        const orders = await Order.find({ userEmail: user.email }).sort({ date: -1 });
        res.json({ success: true, email: user.email, orders });
    } catch (err) { res.status(401).json({ message: "Session Expired" }); }
});

app.post('/api/orders', async (req, res) => {
    try {
        const { userEmail, items, total, paymentMethod, status } = req.body;
        const newOrder = new Order({ userEmail, items, total, paymentMethod, status: status || "Processing" });
        await newOrder.save();
        res.json({ success: true, message: "Order stored in database" });
    } catch (err) { res.status(500).json({ success: false }); }
});

// --- 5. RAZORPAY VERIFICATION ROUTE ---
app.post('/api/verify-payment', async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userEmail } = req.body;

    // Premium Security: Verify the signature with your Secret Key
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(sign.toString())
        .digest("hex");

    if (razorpay_signature === expectedSign) {
        // Success: Upgrade the "Processing" order to "Paid"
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