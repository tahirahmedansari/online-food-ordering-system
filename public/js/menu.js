
// ========================================
// 1. GLOBAL VARIABLES
// ========================================

let allFoods = [];

let activeCategory = "all";


// ========================================
// 2. LOAD MENU DATA
// ========================================

async function loadMenu() {

    // Fetch categories and food items

    const [categories, foods] = await Promise.all([

        api("/api/categories"),

        api("/api/menu")

    ]);


    allFoods = foods;


    // ========================================
    // 3. DISPLAY FOOD CATEGORIES
    // ========================================

    const categoryBox = document.getElementById("category-list");

    categoryBox.innerHTML = `

        <button
            class="chip active"
            data-category="all"
        >
            All
        </button>

        ${categories.map(category => `

            <button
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


            // Update active category button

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


    // Display food items

    renderFoods();


    // ========================================
    // 6. DELIVERY LOCATION
    // ========================================

    const me = await api("/api/me");

    document.getElementById("delivery-location").textContent =
        me.user?.address || "your address";

}


// ========================================
// 7. DISPLAY & FILTER FOOD ITEMS
// ========================================

function renderFoods() {

    const searchInput = document.getElementById("menu-search");

    const term = searchInput.value.toLowerCase();


    // Filter food by category and search

    const filteredFoods = allFoods.filter(food => {

        const matchesCategory =
            activeCategory === "all" ||
            String(food.category_id) === activeCategory;


        const matchesSearch =
            (food.item_name + " " + (food.description || ""))
                .toLowerCase()
                .includes(term);


        return matchesCategory && matchesSearch;

    });


    // ========================================
    // 8. DISPLAY FOOD CARDS
    // ========================================

    const menuGrid = document.getElementById("menu-grid");


    if (filteredFoods.length) {

        menuGrid.innerHTML = filteredFoods.map(food => `

            <article class="food-card">

                <!-- Food Image -->

                <a href="food.html?id=${food.item_id}">

                    <img
                        src="${escapeHtml(
                            food.image
                                ? (food.image.startsWith("http")
                                    ? food.image
                                    : food.image.startsWith("/")
                                        ? food.image
                                        : "/" + food.image)
                                : "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=800"
                        )}"
                        alt="${escapeHtml(food.item_name)}"
                        onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=800'"
                    >

                </a>


                <!-- Food Information -->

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


                    <!-- Price and View Button -->

                    <div class="food-bottom">

                        <span class="price">
                            ${money(food.price)}
                        </span>


                        <a
                            class="small-btn"
                            href="food.html?id=${food.item_id}"
                        >
                            View food →
                        </a>

                    </div>

                </div>

            </article>

        `).join("");

    } else {

        // No food found

        menuGrid.innerHTML = `

            <div class="empty">

                No food items found. Try another category.

            </div>

        `;

    }

}


// ========================================
// 9. INITIALIZE MENU PAGE
// ========================================

loadMenu().catch(error => {

    document.getElementById("menu-grid").innerHTML = `

        <div class="empty">

            ${escapeHtml(error.message)}

        </div>

    `;

});
