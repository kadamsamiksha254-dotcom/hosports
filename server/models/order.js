const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
    // We use userEmail to easily track orders without complex ID lookups
    userEmail: { 
        type: String, 
        required: true,
        index: true // Improves search speed for Order History
    },
    // Matches the 'cart' array sent from your Frontend
    items: { 
        type: Array, 
        required: true 
    },
    // Total price of the transaction
    total: { 
        type: Number, 
        required: true, 
        default: 0.0 
    },
    // Order status for the dashboard
    status: { 
        type: String, 
        default: 'Pending' 
    },
    // We use timestamps: true instead of manual date for better tracking
}, { 
    timestamps: true // Automatically creates 'createdAt' and 'updatedAt'
});

module.exports = mongoose.model('Order', OrderSchema);