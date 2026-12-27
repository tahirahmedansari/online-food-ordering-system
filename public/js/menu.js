
// ========================================
// 1. GLOBAL VARIABLES
// ========================================

let allFoods = [];

let activeCategory = "all";


// ========================================
// 2. LOAD MENU DATA
// ========================================

async function loadMenu() {

    const menuGrid = document.getElementById("menu-grid");
    const categoryBox = document.getElementById("category-list");

    try {

        // Fetch public categories and food items.
        // Guest users can access both APIs.

        const [categories, foods] = await Promise.all([

            api("/api/categories"),

            api("/api/menu")

        ]);

        allFoods = Array.isArray(foods) ? foods : [];


        // ========================================
        // 3. DISPLAY FOOD CATEGORIES
        // ========================================

        categoryBox.innerHTML = `

            <button
                type="button"
                class="chip active"
                data-category="all"
            >
                All
            </button>

            ${categories.map(category => `

                <button
                    type="button"
                    class="chip"
                    data-category="${category.category_id}"
                >
                    ${escapeHtml(category.category_name)}
                </button>

            `).join("")}

        `;


        // ========================================
        // 4. CATEGORY FILTER
        // ========================================

        categoryBox.querySelectorAll("button").forEach(button => {

            button.onclick = () => {

                activeCategory = button.dataset.category;

                categoryBox.querySelectorAll("button").forEach(item => {

                    item.classList.toggle(
                        "active",
                        item === button
                    );

                });

                renderFoods();

            };

        });


        // ========================================
        // 5. SEARCH FUNCTIONALITY
        // ========================================

        document.getElementById("menu-search").oninput = renderFoods;


        // ========================================
        // 6. DISPLAY FOOD ITEMS
        // ========================================

        renderFoods();


        // ========================================
        // 7. DELIVERY LOCATION
        // ========================================

        // Session check must not block guest browsing.

        try {

            const response = await fetch("/api/me", {
                credentials: "same-origin"
            });

            const me = await response.json();

            const locationElement =
                document.getElementById("delivery-location");

            if (locationElement) {

                locationElement.textContent =
                    me.user?.address || "Add address at checkout";

            }

        } catch (error) {

            // Guest users can still browse the menu.

            document.getElementById("delivery-location").textContent =
                "Add address at checkout";

        }

    } catch (error) {

        console.error("Menu loading error:", error);

        menuGrid.innerHTML = `

            <div class="empty">

                Unable to load menu.
                ${escapeHtml(error.message)}

                <br><br>

                <button
                    class="primary-btn"
                    onclick="loadMenu()"
                    type="button"
                >
                    Try Again
                </button>

            </div>

        `;

    }

}


// ========================================
// 8. DISPLAY & FILTER FOOD ITEMS
// ========================================

function renderFoods() {

    const searchInput = document.getElementById("menu-search");

    const term = searchInput.value.trim().toLowerCase();


    // Filter food by category and search.

    const filteredFoods = allFoods.filter(food => {

        const matchesCategory =
            activeCategory === "all" ||
            String(food.category_id) === activeCategory;

        const matchesSearch =
            `${food.item_name || ""} ${food.description || ""}`
                .toLowerCase()
                .includes(term);

        return matchesCategory && matchesSearch;

    });


    // ========================================
    // 9. DISPLAY FOOD CARDS
    // ========================================

    const menuGrid = document.getElementById("menu-grid");


    if (filteredFoods.length > 0) {

        menuGrid.innerHTML = filteredFoods.map(food => {

            const image = food.image
                ? (
                    food.image.startsWith("http")
                        ? food.image
                        : food.image.startsWith("/")
                            ? food.image
                            : "/" + food.image
                )
                : "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=800";


            return `

                <article class="food-card">

                    <!-- FOOD IMAGE -->

                    <a href="food.html?id=${encodeURIComponent(food.item_id)}">

                        <img
                            src="${escapeHtml(image)}"
                            alt="${escapeHtml(food.item_name)}"
                            loading="lazy"
                            onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=800'"
                        >

                    </a>


                    <!-- FOOD INFORMATION -->

                    <div class="food-info">

                        <div class="food-meta">

                            <span>
                                ${escapeHtml(food.category_name || "Forkly favourite")}
                            </span>

                            <span>
                                ★ Popular
                            </span>

                        </div>


                        <h3>
                            ${escapeHtml(food.item_name)}
                        </h3>


                        <p>
                            ${escapeHtml(
                                food.description ||
                                "Freshly prepared and full of flavour."
                            )}
                        </p>


                        <!-- PRICE AND VIEW BUTTON -->

                        <div class="food-bottom">

                            <span class="price">
                                ${money(food.price)}
                            </span>

                            <a
                                class="small-btn"
                                href="food.html?id=${encodeURIComponent(food.item_id)}"
                            >
                                View food →
                            </a>

                        </div>

                    </div>

                </article>

            `;

        }).join("");

    } else {

        menuGrid.innerHTML = `

            <div class="empty">

                No food items found. Try another category.

            </div>

        `;

    }

}


// ========================================
// 10. INITIALIZE MENU PAGE
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    loadMenu();

});
