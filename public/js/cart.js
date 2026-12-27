
// ========================================
// 1. CART DATA
// ========================================

let cartData;


// ========================================
// 2. IMAGE PATH FUNCTION
// ========================================

function getCartImage(image) {

    if (!image || !image.trim()) {
        return "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=300";
    }

    image = image.trim().replace(/\\/g, "/");

    if (
        image.startsWith("http://") ||
        image.startsWith("https://")
    ) {
        return image;
    }

    if (!image.startsWith("/")) {
        image = "/" + image;
    }

    return image;
}


// ========================================
// 3. RENDER CART
// ========================================

async function renderCart() {

    cartData = await api("/api/cart");

    const items = cartData.items;

    const subtotal = items.reduce(
        (sum, item) => sum + Number(item.line_total),
        0
    );

    const fee = items.length
        ? Number(cartData.deliveryFee)
        : 0;

    const root = document.getElementById("cart-content");

    // ========================================
    // 4. EMPTY CART
    // ========================================

    if (!items.length) {

        root.innerHTML = `
            <div class="empty">
                Your cart is empty.
                <br><br>
                <a class="primary-btn" href="/menu.html">
                    Explore menu
                </a>
            </div>
        `;

        return;
    }


    // ========================================
    // 5. CART ITEMS & ORDER SUMMARY
    // ========================================

    root.innerHTML = `

        <section class="cart-items">

            ${items.map(item => `

                <div class="cart-row">

                    <img
                        src="${escapeHtml(getCartImage(item.image))}"
                        onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=300'"
                        alt="${escapeHtml(item.item_name)}"
                    >

                    <div>

                        <h3>
                            ${escapeHtml(item.item_name)}
                        </h3>

                        <small>
                            ${money(item.price)} each
                        </small>

                        <div class="cart-actions">

                            <button
                                data-change="-1"
                                data-id="${item.cart_item_id}"
                            >
                                −
                            </button>

                            <b>${item.quantity}</b>

                            <button
                                data-change="1"
                                data-id="${item.cart_item_id}"
                            >
                                +
                            </button>

                            <button
                                class="remove-btn"
                                data-remove="${item.cart_item_id}"
                            >
                                Remove
                            </button>

                        </div>

                    </div>

                    <strong>
                        ${money(item.line_total)}
                    </strong>

                </div>

            `).join("")}

        </section>


        <aside class="summary-card">

            <h3>Order summary</h3>

            <div class="summary-line">
                <span>Subtotal</span>
                <b>${money(subtotal)}</b>
            </div>

            <div class="summary-line">
                <span>Delivery</span>
                <b>${money(fee)}</b>
            </div>

            <div class="summary-line summary-total">
                <span>Total</span>
                <b>${money(subtotal + fee)}</b>
            </div>

            <label class="muted">
                Delivery address
            </label>

            <textarea
                id="checkout-address"
                class="address-input"
                rows="3"
                placeholder="Enter delivery address"
            ></textarea>

            <p class="muted">
                Payment method: Cash on Delivery
            </p>

            ${
                cartData.guest
                ? `
                    <p class="muted">
                        You are shopping as a guest.
                        Login or create an account to place your order.
                    </p>
                `
                : ""
            }

            <button
                id="place-order"
                class="primary-btn"
            >
                Place order →
            </button>

            <div
                id="cart-message"
                class="notice"
            ></div>

        </aside>

    `;


    // ========================================
    // 6. INCREASE / DECREASE QUANTITY
    // ========================================

    root.querySelectorAll("[data-change]").forEach(button => {

        button.onclick = async () => {

            const item = items.find(
                x => x.cart_item_id == button.dataset.id
            );

            const newQuantity =
                Number(item.quantity) +
                Number(button.dataset.change);

            try {

                await api(
                    "/api/cart/" + button.dataset.id,
                    {
                        method: "PATCH",
                        body: JSON.stringify({
                            quantity: newQuantity
                        })
                    }
                );

                await renderCart();

            } catch (error) {

                document.getElementById("cart-message").textContent =
                    error.message;

            }

        };

    });


    // ========================================
    // 7. REMOVE CART ITEM
    // ========================================

    root.querySelectorAll("[data-remove]").forEach(button => {

        button.onclick = async () => {

            try {

                await api(
                    "/api/cart/" + button.dataset.remove,
                    {
                        method: "DELETE"
                    }
                );

                await renderCart();

            } catch (error) {

                document.getElementById("cart-message").textContent =
                    error.message;

            }

        };

    });


    // ========================================
    // 8. PLACE ORDER / GUEST REDIRECT
    // ========================================

    document.getElementById("place-order").onclick = async () => {

        const button = document.getElementById("place-order");

        const message = document.getElementById("cart-message");

        // Check login status
        let user = null;

        try {

            const me = await api("/api/me");

            user = me.user;

        } catch (error) {

            message.textContent = error.message;
            return;

        }


        // Guest must login or signup first
        if (!user) {

            const returnUrl = encodeURIComponent("/cart.html");

            location.href = "/login.html?redirect=" + returnUrl;

            return;
        }


        if (user.role !== "customer") {

            message.textContent =
                "Only customers can place orders.";

            return;
        }


        const address = document.getElementById(
            "checkout-address"
        ).value.trim();


        if (!address) {

            message.textContent =
                "Please enter your delivery address.";

            return;
        }


        button.disabled = true;

        button.textContent = "Placing order...";


        try {

            const data = await api(
                "/api/orders",
                {
                    method: "POST",
                    body: JSON.stringify({
                        delivery_address: address
                    })
                }
            );


            alert(
                `Order #${data.orderId} placed successfully!`
            );

            location.href = "/orders.html";


        } catch (error) {

            message.textContent = error.message;

            button.disabled = false;

            button.textContent = "Place order →";

        }

    };

}


// ========================================
// 9. INITIALIZE CART
// ========================================

renderCart().catch(error => {

    document.getElementById("cart-content").innerHTML = `
        <div class="empty">
            ${escapeHtml(error.message)}
        </div>
    `;

});
