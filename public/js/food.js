
// ========================================
// 1. INITIAL QUANTITY
// ========================================

let quantity = 1;


// ========================================
// 2. LOAD FOOD DETAILS
// ========================================

async function loadFood() {

    // Get food ID from URL

    const id = new URLSearchParams(location.search).get("id");


    // Redirect if ID is missing

    if (!id) {

        location.href = "/menu.html";

        return;
    }


    // Fetch food details from API

    const food = await api("/api/menu/" + id);


    // ========================================
    // 3. DISPLAY FOOD DETAILS
    // ========================================

    document.getElementById("food-detail").innerHTML = `

        <img
            class="detail-image"
            src="${escapeHtml(
                food.image ||
                "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=900"
            )}"
            onerror="this.src='https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=900'"
            alt="${escapeHtml(food.item_name)}"
        >


        <section class="detail-info">

            <span class="eyebrow">
                ${escapeHtml(food.category_name || "FORKLY MENU")}
            </span>


            <h1>
                ${escapeHtml(food.item_name)}
            </h1>


            <p>
                ${escapeHtml(
                    food.description ||
                    "Freshly prepared with quality ingredients. A delicious choice for your next meal."
                )}
            </p>


            <div class="detail-price">
                ${money(food.price)}
            </div>


            <p>
                Freshly prepared • Cash on Delivery • Approx. 30–45 min
            </p>


            <!-- Quantity Controls -->

            <div class="qty-control">

                <b>Quantity</b>

                <button id="minus">
                    −
                </button>

                <strong id="qty">
                    1
                </strong>

                <button id="plus">
                    +
                </button>

            </div>


            <!-- Add To Cart Button -->

            <button
                id="add-cart"
                class="primary-btn"
            >
                Add to cart — ${money(food.price)}
            </button>


            <div
                id="food-message"
                class="notice"
            ></div>

        </section>

    `;


    // ========================================
    // 4. UPDATE QUANTITY & PRICE
    // ========================================

    const update = () => {

        document.getElementById("qty").textContent = quantity;

        document.getElementById("add-cart").textContent =
            `Add to cart — ${money(food.price * quantity)}`;

    };


    // ========================================
    // 5. DECREASE QUANTITY
    // ========================================

    document.getElementById("minus").onclick = () => {

        quantity = Math.max(1, quantity - 1);

        update();

    };


    // ========================================
    // 6. INCREASE QUANTITY
    // ========================================

    document.getElementById("plus").onclick = () => {

        quantity++;

        update();

    };


    // ========================================
    // 7. ADD FOOD TO CART
    // ========================================

    document.getElementById("add-cart").onclick = async () => {

        const button = document.getElementById("add-cart");

        const message = document.getElementById("food-message");


        try {

            button.disabled = true;

            button.textContent = "Adding to cart...";


            await api("/api/cart", {

                method: "POST",

                body: JSON.stringify({

                    item_id: food.item_id,

                    quantity: quantity

                })

            });


            message.textContent = "Added to your cart!";

            button.textContent = "Added successfully!";


        } catch (error) {

            message.textContent = error.message;

            button.textContent =
                `Add to cart — ${money(food.price * quantity)}`;

        } finally {

            button.disabled = false;

        }

    };

}


// ========================================
// 8. INITIALIZE FOOD DETAILS PAGE
// ========================================

loadFood().catch(error => {

    document.getElementById("food-detail").innerHTML = `

        <div class="empty">

            ${escapeHtml(error.message)}

        </div>

    `;

});
