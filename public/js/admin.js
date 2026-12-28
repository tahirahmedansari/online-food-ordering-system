
// ========================================
// 1. ORDER FILTER SETTINGS
// ========================================

let adminOrderFilter = "All";
let adminOrdersData = [];

const orderStatuses = [
    "All",
    "Pending",
    "Preparing",
    "Out for Delivery",
    "Delivered",
    "Cancelled"
];


// ========================================
// 2. LOAD ADMIN DASHBOARD
// ========================================

async function adminLoad() {

    const [s, orders, menu, cats] = await Promise.all([
        api("/api/admin/summary"),
        api("/api/admin/orders"),
        api("/api/admin/menu"),
        api("/api/categories")
    ]);


    // ========================================
    // 3. DASHBOARD STATS
    // ========================================

    document.getElementById("admin-stats").innerHTML = `

        <div class="stat-card">
            <small>Total orders</small>
            <strong>${s.orders}</strong>
        </div>

        <div class="stat-card">
            <small>Customers</small>
            <strong>${s.customers}</strong>
        </div>

        <div class="stat-card">
            <small>Menu items</small>
            <strong>${s.foods}</strong>
        </div>

        <div class="stat-card">
            <small>Revenue</small>
            <strong>${money(s.revenue)}</strong>
        </div>

    `;


    // ========================================
    // 4. MANAGE ORDERS - STATUS FILTERS
    // ========================================

    adminOrdersData = orders;

    renderAdminOrders();


    // ========================================
    // 5. FOOD CATEGORIES
    // ========================================

    document.getElementById("food-category").innerHTML =

        cats.map(c => `

            <option value="${c.category_id}">
                ${escapeHtml(c.category_name)}
            </option>

        `).join("");


    // ========================================
    // 6. MENU MANAGEMENT
    // ========================================

    document.getElementById("admin-menu").innerHTML = `

        <div class="table-wrap">

            <table>

                <thead>
                    <tr>
                        <th>FOOD</th>
                        <th>CATEGORY</th>
                        <th>PRICE</th>
                        <th>AVAILABILITY</th>
                        <th>ACTION</th>
                    </tr>
                </thead>

                <tbody>

                    ${menu.map(m => `

                        <tr>

                            <td>
                                ${escapeHtml(m.item_name)}
                            </td>

                            <td>
                                ${escapeHtml(m.category_name || "")}
                            </td>

                            <td>
                                ${money(m.price)}
                            </td>

                            <td class="${m.availability ? "availability" : "unavailable"}">

                                ${m.availability ? "Available" : "Unavailable"}

                            </td>

                            <td>

                                <button
                                    class="secondary-btn"
                                    data-toggle="${m.item_id}"
                                    data-state="${m.availability ? 0 : 1}">

                                    ${m.availability ? "Mark unavailable" : "Make available"}

                                </button>

                            </td>

                        </tr>

                    `).join("")}

                </tbody>

            </table>

        </div>

    `;


    // ========================================
    // 7. UPDATE FOOD AVAILABILITY
    // ========================================

    document.querySelectorAll("[data-toggle]").forEach(b => {

        b.onclick = async () => {

            try {

                const m = menu.find(
                    x => x.item_id == b.dataset.toggle
                );

                await api("/api/admin/menu/" + m.item_id, {

                    method: "PUT",

                    body: JSON.stringify({

                        ...m,

                        availability: Number(b.dataset.state)

                    })

                });

                await adminLoad();

            } catch (err) {

                document.getElementById("admin-message").textContent =
                    err.message;

            }

        };

    });

}


// ========================================
// 8. RENDER FILTERED ADMIN ORDERS
// ========================================

function renderAdminOrders() {

    const root = document.getElementById("admin-orders");


    // ORDER COUNTS

    const counts = {

        All: adminOrdersData.length,

        Pending: 0,

        Preparing: 0,

        "Out for Delivery": 0,

        Delivered: 0,

        Cancelled: 0

    };


    adminOrdersData.forEach(order => {

        if (counts[order.order_status] !== undefined) {

            counts[order.order_status]++;

        }

    });


    // FILTER ORDERS

    const filteredOrders = adminOrderFilter === "All"

        ? adminOrdersData

        : adminOrdersData.filter(
            order => order.order_status === adminOrderFilter
        );


    // FILTER BUTTONS

    const filters = orderStatuses.map(status => `

        <button
            type="button"
            class="order-filter ${adminOrderFilter === status ? "active" : ""}"
            data-filter="${status}">

            ${status}

            <span>${counts[status]}</span>

        </button>

    `).join("");


    // DISPLAY ORDERS

    root.innerHTML = `

        <div class="order-filters">

            ${filters}

        </div>


        ${filteredOrders.length ? `

            <div class="table-wrap">

                <table>

                    <thead>

                        <tr>
                            <th>ORDER</th>
                            <th>CUSTOMER</th>
                            <th>ITEMS</th>
                            <th>TOTAL</th>
                            <th>STATUS</th>
                            <th>UPDATE</th>
                        </tr>

                    </thead>


                    <tbody>

                        ${filteredOrders.map(o => `

                            <tr>

                                <td>

                                    #${o.order_id}<br>

                                    <small>
                                        ${new Date(o.order_date).toLocaleString()}
                                    </small>

                                </td>


                                <td>

                                    ${escapeHtml(o.full_name)}<br>

                                    <small>
                                        ${escapeHtml(o.phone || "")}
                                    </small>

                                </td>


                                <td>

                                    ${o.items.map(i => `

                                        ${i.quantity} ×
                                        ${escapeHtml(i.item_name)}

                                    `).join("<br>")}

                                </td>


                                <td>
                                    ${money(o.total_amount)}
                                </td>


                                <td>
                                    ${escapeHtml(o.order_status)}
                                </td>


                                <td>

                                    <select data-order="${o.order_id}">

                                        ${orderStatuses.slice(1).map(status => `

                                            <option
                                                value="${status}"
                                                ${status === o.order_status ? "selected" : ""}>

                                                ${status}

                                            </option>

                                        `).join("")}

                                    </select>

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        ` : `

            <div class="empty">

                No ${adminOrderFilter === "All" ? "" : adminOrderFilter + " "}orders found.

            </div>

        `}

    `;


    // FILTER BUTTON EVENTS

    root.querySelectorAll("[data-filter]").forEach(button => {

        button.onclick = () => {

            adminOrderFilter = button.dataset.filter;

            renderAdminOrders();

        };

    });


    // UPDATE ORDER STATUS

    root.querySelectorAll("[data-order]").forEach(sel => {

        sel.onchange = async () => {

            try {

                await api(
                    "/api/admin/orders/" + sel.dataset.order,
                    {

                        method: "PATCH",

                        body: JSON.stringify({
                            status: sel.value
                        })

                    }
                );

                await adminLoad();

            } catch (err) {

                document.getElementById("admin-message").textContent =
                    err.message;

            }

        };

    });

}


// ========================================
// 9. ADD FOOD
// ========================================

document.getElementById("add-food-form").onsubmit = async e => {

    e.preventDefault();

    const msg = document.getElementById("admin-message");

    try {

        await api("/api/admin/menu", {

            method: "POST",

            body: JSON.stringify({

                item_name: document.getElementById("food-name").value,

                category_id: document.getElementById("food-category").value,

                price: document.getElementById("food-price").value,

                image: document.getElementById("food-image").value,

                description: document.getElementById("food-description").value

            })

        });

        e.target.reset();

        msg.textContent = "Food item added successfully.";

        await adminLoad();

    } catch (err) {

        msg.textContent = err.message;

    }

};


// ========================================
// 10. ADD CATEGORY
// ========================================

document.getElementById("add-category-form").onsubmit = async e => {

    e.preventDefault();

    try {

        await api("/api/admin/categories", {

            method: "POST",

            body: JSON.stringify({

                category_name: document.getElementById("category-name").value,

                description: document.getElementById("category-description").value

            })

        });

        e.target.reset();

        document.getElementById("admin-message").textContent =
            "Category added successfully.";

        await adminLoad();

    } catch (err) {

        document.getElementById("admin-message").textContent =
            err.message;

    }

};


// ========================================
// 11. CREATE NEW ADMIN
// ========================================

document.getElementById("add-admin-form").onsubmit = async e => {

    e.preventDefault();

    const msg = document.getElementById("admin-create-message");

    const button = e.target.querySelector('button[type="submit"]');

    try {

        button.disabled = true;

        button.textContent = "Creating...";

        await api("/api/admin/create-admin", {

            method: "POST",

            body: JSON.stringify({

                full_name: document.getElementById("admin-name").value,

                email: document.getElementById("admin-email").value,

                password: document.getElementById("admin-password").value

            })

        });

        e.target.reset();

        msg.textContent = "New admin created successfully!";

        msg.style.color = "#38c982";

    } catch (err) {

        msg.textContent = err.message;

        msg.style.color = "#ff8585";

    } finally {

        button.disabled = false;

        button.textContent = "+ Create Admin";

    }

};


// ========================================
// 12. REFRESH ORDERS
// ========================================

document.getElementById("refresh-orders").onclick = adminLoad;


// ========================================
// 13. LOAD DASHBOARD
// ========================================

adminLoad().catch(e => {

    document.getElementById("admin-orders").innerHTML = `

        <div class="empty">
            ${escapeHtml(e.message)}
        </div>

    `;

});

/* ========================================
   ADMIN NAVIGATION ACTIVE LINK
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const navLinks = document.querySelectorAll(".admin-nav-link");

    const sections = document.querySelectorAll(
        ".admin-main section[id]"
    );

    navLinks.forEach(link => {

        link.addEventListener("click", () => {

            navLinks.forEach(item =>
                item.classList.remove("active")
            );

            link.classList.add("active");

        });

    });

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                navLinks.forEach(link => {

                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") ===
                        "#" + entry.target.id
                    );

                });

            }

        });

    }, {
        rootMargin: "-25% 0px -65% 0px"
    });

    sections.forEach(section => observer.observe(section));

});
/* ========================================
   ADMIN TAB NAVIGATION
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const navLinks = document.querySelectorAll(".admin-nav-link");

    const sections = document.querySelectorAll(
        ".admin-main .admin-section"
    );

    function showSection(targetId) {

        // Hide all sections
        sections.forEach(section => {
            section.classList.remove("active-section");
        });

        // Show selected section
        const selectedSection = document.getElementById(targetId);

        if (selectedSection) {
            selectedSection.classList.add("active-section");
        }

        // Update active navigation link
        navLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + targetId
            );
        });

    }

    // Navigation click events
    navLinks.forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const targetId = link.getAttribute("href").substring(1);

            showSection(targetId);

            // Update URL hash
            history.replaceState(null, "", "#" + targetId);

        });

    });

    // Open selected section from URL or Dashboard by default
    const initialSection = window.location.hash.substring(1);

    const validSection = [...sections].some(
        section => section.id === initialSection
    );

    showSection(validSection ? initialSection : "dashboard");

});
