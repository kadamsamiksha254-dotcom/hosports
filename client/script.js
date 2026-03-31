const API_URL = 'http://localhost:5000/api';
let allProducts = [];
let cart = JSON.parse(localStorage.getItem('hosports_cart')) || [];
let selectedSize = null;
let savedAddress = null;

// --- 1. PRODUCT ENGINE ---
async function loadProducts() {
    const list = document.getElementById('product-list');
    try {
        const res = await fetch(`${API_URL}/products`);
        if (!res.ok) throw new Error("API Error");
        allProducts = await res.json();
        renderProducts(allProducts);
    } catch (err) {
        console.error(err);
        list.innerHTML = "<p style='color:red; text-align:center;'>Unable to load collection. Ensure Backend is running.</p>";
    }
}

function renderProducts(products) {
    const list = document.getElementById('product-list');
    list.innerHTML = products.map(p => `
        <div class="card">
            <div class="img-placeholder"
                 style="background: url('${p.image}') center/cover; cursor: zoom-in;"
                 onclick="openProductModal('${p._id}')">
            </div>
            <p style="color:#888; font-size:0.7rem; letter-spacing:2px;">${p.category.toUpperCase()}</p>
            <h3>${p.name.toUpperCase()}</h3>
            <div class="price" style="color:#E91E63; font-weight:900;">₹${p.price}</div>
            <button onclick="openProductModal('${p._id}')" style="background:white; color:black; font-weight:800; padding:10px; cursor:pointer; width:100%; border:none;">VIEW DETAILS</button>
        </div>
    `).join('');
}

// --- GOOGLE OAUTH HANDLER ---
function handleGoogleLogin(response) {
    const credential = response.credential;
    const payload = JSON.parse(atob(credential.split('.')[1]));
    const email = payload.email;
    const name = payload.name;
    localStorage.setItem('token', credential);
    localStorage.setItem('userEmail', email);
    console.log(`GOOGLE AUTH SUCCESS: ${name}`);
    showProfile();
}

// --- 2. CART SYSTEM ---
function addToCart(name, price) {
    cart.push({ name, price, id: Date.now() });
    localStorage.setItem('hosports_cart', JSON.stringify(cart));
    updateCartUI();
    console.log(`${name.toUpperCase()} ADDED TO BAG`);
}

function updateCartUI() {
    const count = document.getElementById('cart-count');
    if (count) count.innerText = cart.length;
}

function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem('hosports_cart', JSON.stringify(cart));
    updateCartDisplay();
    updateCartUI();
}

function toggleCart() {
    const sidebar = document.getElementById('cart-sidebar');
    sidebar.classList.toggle('active');
    if (sidebar.classList.contains('active')) {
        updateCartDisplay();
    }
}

function updateCartDisplay() {
    const list = document.getElementById('cart-items-list');
    const totalDisplay = document.getElementById('cart-total-amount');

    if (cart.length === 0) {
        list.innerHTML = "<p style='color:#444; text-align:center; margin-top:50px;'>Your bag is empty.</p>";
        totalDisplay.innerText = "0";
        return;
    }

    list.innerHTML = cart.map((item, index) => `
        <div style="display:flex; justify-content:space-between; padding:15px 0; border-bottom:1px solid #111; align-items:center;">
            <div>
                <p style="margin:0; font-size:0.9rem; font-weight:700;">${item.name.toUpperCase()}</p>
                <span style="color:var(--accent);">₹${item.price}</span>
            </div>
            <button onclick="removeFromCart(${index})" style="background:none; color:#E91E63; border:none; cursor:pointer; font-size:0.7rem; font-weight:800;">REMOVE</button>
        </div>
    `).join('');

    const addrPreview = document.getElementById('cart-address-preview');
    if (addrPreview) {
        if (savedAddress && savedAddress.addressLine1) {
            addrPreview.innerHTML = `
                <div style="font-size:0.7rem; color:#888; border:1px solid #222; padding:12px; margin-bottom:15px; line-height:1.8;">
                    <p style="margin:0 0 5px; color:#E91E63; font-weight:700; letter-spacing:1px;">DELIVERING TO</p>
                    <p style="margin:0;">${savedAddress.fullName}</p>
                    <p style="margin:0;">${savedAddress.addressLine1}${savedAddress.addressLine2 ? ', ' + savedAddress.addressLine2 : ''}</p>
                    <p style="margin:0;">${savedAddress.city}, ${savedAddress.state} - ${savedAddress.pinCode}</p>
                    <p style="margin:0;">${savedAddress.phone}</p>
                    <a onclick="document.getElementById('profile-section').scrollIntoView(); toggleCart();"
                       style="color:#E91E63; cursor:pointer; font-size:0.65rem; letter-spacing:1px;">CHANGE ADDRESS ›</a>
                </div>
            `;
        } else {
            addrPreview.innerHTML = `
                <div style="font-size:0.7rem; color:#E91E63; border:1px solid #E91E63; padding:12px; margin-bottom:15px; cursor:pointer;"
                     onclick="document.getElementById('profile-section').scrollIntoView(); toggleCart();">
                    ⚠ NO DELIVERY ADDRESS SAVED — ADD ONE BEFORE CHECKOUT
                </div>
            `;
        }
    }

    const total = cart.reduce((sum, item) => sum + item.price, 0);
    totalDisplay.innerText = total;
}

// --- 3. AUTHENTICATION & PROFILE ---
async function handleAuth(type) {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) return alert("PLEASE ENTER BOTH EMAIL AND PASSWORD.");

    try {
        const res = await fetch(`${API_URL}/auth/${type}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success) {
            if (type === 'login') {
                localStorage.setItem('token', data.token);
                localStorage.setItem('userEmail', email);
                showProfile();
            } else {
                alert("REGISTRATION SUCCESSFUL. WELCOME TO THE CLUB.");
            }
        } else {
            alert(data.message || "AUTHENTICATION FAILED.");
        }
    } catch (err) {
        alert("SERVER OFFLINE: Check Port 5000.");
    }
}

async function showProfile() {
    const token = localStorage.getItem('token');
    const email = localStorage.getItem('userEmail');
    if (!token) return;

    const accSection = document.getElementById('account');
    const profSection = document.getElementById('profile-section');
    const emailDisplay = document.getElementById('user-display-email');

    if (accSection) accSection.style.display = 'none';
    if (profSection) profSection.style.display = 'block';

    try {
        const res = await fetch(`${API_URL}/user/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'user-email': email
            }
        });
        const data = await res.json();
        if (data.success) {
            if (emailDisplay) emailDisplay.innerText = data.email;
            renderOrderHistory(data.orders);
        }
    } catch (err) {
        if (emailDisplay) emailDisplay.innerText = email || "ELITE MEMBER";
    }

    await loadAddress();
}

// --- ADDRESS FUNCTIONS ---
async function loadAddress() {
    const email = localStorage.getItem('userEmail');
    const token = localStorage.getItem('token');
    if (!email || !token) return;

    try {
        const res = await fetch(`${API_URL}/user/address`, {
            headers: {
                'user-email': email,
                'Authorization': `Bearer ${token}`
            }
        });
        const data = await res.json();
        if (data.success && data.address) {
            savedAddress = data.address;
            populateAddressForm(data.address);
        }
    } catch (err) {
        console.error("Could not load address:", err);
    }
}

function populateAddressForm(addr) {
    const fields = ['fullName', 'phone', 'addressLine1', 'addressLine2', 'city', 'pinCode', 'state', 'country'];
    fields.forEach(f => {
        const el = document.getElementById(`addr-${f}`);
        if (el && addr[f]) el.value = addr[f];
    });
}

async function saveAddress() {
    const email = localStorage.getItem('userEmail');
    const token = localStorage.getItem('token');
    if (!email || !token) return alert("PLEASE SIGN IN FIRST.");

    const addressData = {
        fullName: document.getElementById('addr-fullName').value.trim(),
        phone: document.getElementById('addr-phone').value.trim(),
        addressLine1: document.getElementById('addr-addressLine1').value.trim(),
        addressLine2: document.getElementById('addr-addressLine2').value.trim(),
        city: document.getElementById('addr-city').value.trim(),
        pinCode: document.getElementById('addr-pinCode').value.trim(),
        state: document.getElementById('addr-state').value,
        country: document.getElementById('addr-country').value
    };

    if (!addressData.fullName || !addressData.phone || !addressData.addressLine1 || !addressData.city || !addressData.pinCode) {
        return alert("PLEASE FILL IN ALL REQUIRED FIELDS.");
    }

    const saveBtn = document.getElementById('save-address-btn');
    saveBtn.innerText = "SAVING...";
    saveBtn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/user/address`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                'user-email': email
            },
            body: JSON.stringify(addressData)
        });
        const data = await res.json();
        if (data.success) {
            savedAddress = data.address;
            saveBtn.innerText = "ADDRESS SAVED ✓";
            saveBtn.style.background = "#1a1a1a";
            saveBtn.style.border = "1px solid #00FF00";
            saveBtn.style.color = "#00FF00";
            setTimeout(() => {
                saveBtn.innerText = "SAVE ADDRESS";
                saveBtn.style = "";
                saveBtn.disabled = false;
            }, 3000);
        } else {
            alert(data.message || "COULD NOT SAVE ADDRESS.");
            saveBtn.innerText = "SAVE ADDRESS";
            saveBtn.disabled = false;
        }
    } catch (err) {
        alert("SERVER OFFLINE. CHECK PORT 5000.");
        saveBtn.innerText = "SAVE ADDRESS";
        saveBtn.disabled = false;
    }
}

function renderOrderHistory(orders) {
    const orderList = document.getElementById('order-history-list');
    if (!orderList) return;

    if (!orders || orders.length === 0) {
        orderList.innerHTML = "<p style='color:#444; letter-spacing:1px; margin-top:20px;'>NO RECENT ORDERS FOUND.</p>";
        return;
    }

    orderList.innerHTML = orders.map(o => `
        <div style="border-bottom:1px solid #111; padding:15px 0; display:flex; justify-content:space-between; align-items:center;">
            <div>
                <span style="font-size:0.7rem; color:#888;">${new Date(o.createdAt || o.date).toLocaleDateString()}</span>
                <p style="margin:5px 0; font-weight:700; letter-spacing:1px;">ORDER #${o._id.slice(-6).toUpperCase()}</p>
                ${o.shippingAddress ? `<p style="margin:0; font-size:0.65rem; color:#666;">${o.shippingAddress.city}, ${o.shippingAddress.state}</p>` : ''}
            </div>
            <div style="text-align:right;">
                <span style="color:#E91E63; font-weight:900;">₹${o.total}</span>
                <p style="font-size:0.7rem; letter-spacing:1px; color:#E91E63; margin-top:5px;">● ${o.status.toUpperCase()}</p>
            </div>
        </div>
    `).join('');
}

function logout() {
    localStorage.clear();
    savedAddress = null;
    location.reload();
}

// --- 4. CHECKOUT & SUCCESS LOGIC ---
async function confirmOrder() {
    const token = localStorage.getItem('token');
    const userEmail = localStorage.getItem('userEmail');
    const method = document.getElementById('payment-method').value;

    if (!token || !userEmail) {
        alert("PLEASE SIGN IN TO COMPLETE YOUR PURCHASE.");
        return;
    }

    if (cart.length === 0) {
        alert("YOUR BAG IS EMPTY.");
        return;
    }

    if (!savedAddress || !savedAddress.addressLine1) {
        alert("PLEASE ADD A DELIVERY ADDRESS IN YOUR PROFILE BEFORE PLACING AN ORDER.");
        toggleCart();
        document.getElementById('profile-section').scrollIntoView({ behavior: 'smooth' });
        return;
    }

    const payBtn = document.querySelector('button[onclick="confirmOrder()"]');
    payBtn.innerText = "PROCESSING...";
    payBtn.disabled = true;

    const total = cart.reduce((sum, item) => sum + item.price, 0);

    try {
        if (method === 'cod') {
            await saveOrderToDB(userEmail, cart, total, 'Pending');

        } else if (method === 'razorpay') {
            // ✅ FIX: Fetch the public Razorpay Key ID from backend (reads RAZORPAY_KEY_ID from .env)
            const configRes = await fetch(`${API_URL}/config/razorpay-key`);
            const configData = await configRes.json();
            const razorpayKeyId = configData.keyId;

            const orderRes = await fetch(`${API_URL}/create-razorpay-order`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ total })
            });
            const { order } = await orderRes.json();

            const options = {
                key: razorpayKeyId,        // ✅ Securely loaded from backend/.env
                amount: order.amount,
                currency: 'INR',
                name: 'HOSPORTS',
                description: 'Elite Performance Gear',
                order_id: order.id,
                handler: async function (response) {
                    const verifyRes = await fetch(`${API_URL}/verify-payment`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...response, userEmail })
                    });
                    const verifyData = await verifyRes.json();
                    if (verifyData.success) {
                        await saveOrderToDB(userEmail, cart, total, 'Paid');
                    } else {
                        alert("PAYMENT VERIFICATION FAILED. PLEASE CONTACT SUPPORT.");
                    }
                },
                prefill: { email: userEmail },
                theme: { color: '#E91E63' }
            };

            new Razorpay(options).open();
            // Re-enable button since Razorpay modal takes over from here
            payBtn.innerText = "CONFIRM & PAY";
            payBtn.disabled = false;
        }
    } catch (err) {
        console.error("Order error:", err);
        alert("SOMETHING WENT WRONG. PLEASE TRY AGAIN.");
        payBtn.innerText = "CONFIRM & PAY";
        payBtn.disabled = false;
    }
}

// ✅ FIX: saveOrderToDB is now a proper top-level function (was accidentally nested before)
async function saveOrderToDB(userEmail, items, total, status) {
    const token = localStorage.getItem('token');
    const method = document.getElementById('payment-method').value;

    try {
        const res = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                userEmail, items, total, status,
                shippingAddress: savedAddress
            })
        });

        const data = await res.json();
        if (data.success) {
            cart = [];
            localStorage.removeItem('hosports_cart');
            updateCartUI();

            const methodDisplay = document.getElementById('success-method');
            if (methodDisplay) methodDisplay.innerText = method.toUpperCase();
            document.getElementById('order-success-modal').style.display = 'flex';

            showProfile();

            const sidebar = document.getElementById('cart-sidebar');
            if (sidebar) sidebar.classList.remove('active');
        } else {
            alert("ORDER COULD NOT BE PLACED. PLEASE TRY AGAIN.");
        }
    } catch (err) {
        console.error("saveOrderToDB error:", err);
        alert("CRITICAL ERROR: COULD NOT SAVE ORDER.");
    }
}

// ✅ FIX: closeSuccessModal is now a proper top-level function (was accidentally nested before)
function closeSuccessModal() {
    document.getElementById('order-success-modal').style.display = 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- 5. UI MODALS & FILTERS ---
// ✅ FIX: openProductModal is now a proper top-level function (was accidentally nested before)
function openProductModal(productId) {
    const p = allProducts.find(item => item._id === productId);
    if (!p) return;

    selectedSize = null;
    document.querySelectorAll('.size-box').forEach(box => box.classList.remove('selected'));

    document.getElementById('modal-img').style.backgroundImage = `url('${p.image}')`;
    document.getElementById('modal-name').innerText = p.name.toUpperCase();
    document.getElementById('modal-category').innerText = p.category.toUpperCase();
    document.getElementById('modal-price').innerText = `₹${p.price}`;
    document.getElementById('modal-description').innerText = p.description || "Elite Series performance gear with moisture-wicking technology.";

    document.getElementById('modal-add-btn').onclick = () => {
        if (!selectedSize) {
            alert("PLEASE SELECT A SIZE TO CONTINUE.");
            return;
        }
        addToCart(`${p.name} (${selectedSize})`, p.price);
        document.getElementById('product-modal').style.display = 'none';
        toggleCart();
    };

    document.getElementById('product-modal').style.display = 'flex';
}

function selectSize(element) {
    document.querySelectorAll('.size-box').forEach(box => box.classList.remove('selected'));
    element.classList.add('selected');
    selectedSize = element.innerText;
}

function toggleProductModal() {
    document.getElementById('product-modal').style.display = 'none';
}

function filterProducts() {
    const category = document.getElementById('filter-category').value;
    const priceRange = document.getElementById('filter-price').value;
    let filtered = allProducts;
    if (category !== 'all') filtered = filtered.filter(p => p.category === category);
    if (priceRange === 'under-100') filtered = filtered.filter(p => p.price < 100);
    if (priceRange === 'over-100') filtered = filtered.filter(p => p.price >= 100);
    renderProducts(filtered);
}

function openSizeGuide() {
    document.getElementById('size-guide-modal').style.display = 'flex';
}

// --- 6. INITIALIZE ---
window.onload = () => {
    if (localStorage.getItem('token')) showProfile();
    updateCartUI();
    loadProducts();
};