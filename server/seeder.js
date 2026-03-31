const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('./models/product'); // Ensure this path is correct

dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hosports')
    .then(() => console.log('✅ Connected for seeding...'))
    .catch(err => console.log('❌ Connection Error:', err));

const sampleProducts = [
    { 
        name: 'Premium Polo T-Shirt', 
        price: 400, 
        category: 'Activewear', 
        description: 'Crafted from premium moisture-wicking fabric with superior comfort and durability. Perfect for intense workouts and everyday wear. Features breathable mesh design and enhanced flexibility for maximum performance.',
        image: 'http://localhost:5000/images/polo5.jpg'
    },
    { 
        name: 'Elite Performance Jersey', 
        price: 85, 
        category: 'Football', 
        description: 'Moisture-wicking pro fabric.',
        image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=500'
    },
    { 
        name: 'Classic Stripes Home', 
        price: 75, 
        category: 'Basketball', 
        description: 'Breathable mesh design.',
        image: 'https://images.unsplash.com/photo-1515523110800-9415d13b84a8?w=500'
    },
    { 
        name: 'Retro League Edition', 
        price: 95, 
        category: 'Soccer', 
        description: 'Vintage style with modern tech.',
        image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=500'
    },
    { 
        name: 'Stealth Blackout Kit', 
        price: 110, 
        category: 'Training', 
        description: 'Limited edition compression fit.',
        image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=500'
    },
    { 
        name: 'Gold Standard Jersey', 
        price: 120, 
        category: 'Premium', 
        description: 'Highest quality embroidered finish.',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'
    }
];

const seedDB = async () => {
    try {
        await Product.deleteMany({}); // Clears old failed entries
        await Product.insertMany(sampleProducts);
        console.log('🏆 Success: 5 Elite Jerseys added to HOsports Database!');
    } catch (error) {
        console.error('❌ Seeding Failed:', error.message);
    } finally {
        mongoose.connection.close();
        process.exit();
    }
};

seedDB();