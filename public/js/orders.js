
// ========================================
// 1. LOAD CUSTOMER ORDERS
// ========================================

async function loadOrders() {

    // Fetch orders from server

    const orders = await api("/api/orders");

    const root = document.getElementById("orders-list");


    // ========================================
    // 2. CHECK EMPTY ORDERS
    // ========================================

    if (!orders.length) {

        root.innerHTML = `

            <div class="empty">

                You haven't placed an order yet.

                <br><br>

                <a class="primary-btn" href="/menu.html">
                    Order food
                </a>

            </div>

        `;

        return;
    }


    // ========================================
    // 3. ORDER TRACKING STAGES
    // ========================================

    const stages = [

        "Pending",

        "Preparing",

        "Out for Delivery",

        "Delivered"

    ];


    // ========================================
    // 4. DISPLAY ALL ORDERS
    // ========================================

    root.innerHTML = orders.map(order => {

        const current = stages.indexOf(order.order_status);


        // ========================================
        // 5. CREATE ORDER TIMELINE
        // ========================================

        const steps = stages.map((stage, index) => `

            <div class="step ${current >= index ? "done" : ""}">

                ${stage}

            </div>

        `).join("");


        // ========================================
        // 6. DISPLAY ORDER CARD
        // ========================================

        return `

            <article class="order-card">


                <!-- Order Information -->

                <div class="order-top">

                    <div>

                        <b>
                            Order #${order.order_id}
                        </b>

                        <p class="muted">

                            ${new Date(order.order_date).toLocaleString()}

                        </p>

                    </div>


                    <span class="status">

                        ${escapeHtml(order.order_status)}

                    </span>

                </div>


                <!-- Order Tracking Timeline -->

                <div class="timeline">

                    ${steps}

                </div>


                <!-- Ordered Food Items -->

                <div class="order-foods">

                    ${order.items.map(item => `

                        <div class="order-food-item">

                            <img
                                src="${escapeHtml(
                                    item.image
                                        ? (item.image.startsWith("http")
                                            ? item.image
                                            : item.image.startsWith("/")
                                                ? item.image
                                                : "/" + item.image)
                                        : "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=300"
                                )}"
                                alt="${escapeHtml(item.item_name)}"
                            >

                            <div class="order-food-info">

                                <b>
                                    ${escapeHtml(item.item_name)}
                                </b>

                                <small>
                                    ${item.quantity} × ${money(item.price)}
                                </small>

                            </div>

                        </div>

                    `).join("")}

                </div>


                <!-- Delivery Address -->

                <div class="summary-line">

                    <span>
                        Delivery address
                    </span>

                    <b>
                        ${escapeHtml(order.delivery_address)}
                    </b>

                </div>


                <!-- Payment Method -->

                <div class="summary-line">

                    <span>
                        Payment
                    </span>

                    <b>
                        ${escapeHtml(order.payment_method)}
                    </b>

                </div>


                <!-- Total Amount -->

                <div class="summary-line summary-total">

                    <span>
                        Total
                    </span>

                    <b>
                        ${money(order.total_amount)}
                    </b>

                </div>


            </article>

        `;

    }).join("");

}


// ========================================
// 7. INITIALIZE ORDERS PAGE
// ========================================

loadOrders().catch(error => {

    document.getElementById("orders-list").innerHTML = `

        <div class="empty">

            ${escapeHtml(error.message)}

        </div>

    `;

});
