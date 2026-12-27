
// ========================================
// 1. CURRENCY FORMAT
// ========================================

const money = n => {

    return "Rs " + Number(n || 0).toLocaleString("en-PK", {
        maximumFractionDigits: 0
    });

};


// ========================================
// 2. API FUNCTION
// ========================================

async function api(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        credentials: "same-origin",

        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }

    });


    // Handle JSON safely

    let data;

    try {

        data = await response.json();

    } catch {

        throw new Error("Invalid server response. Please try again.");

    }


    // Handle API errors.
    // Do not automatically redirect guests from every 401 response.
    // Individual pages will handle authentication when required.

    if (!response.ok) {

        throw new Error(
            data.error || "Request failed"
        );

    }

    return data;

}


// ========================================
// 3. HTML SECURITY
// ========================================

function escapeHtml(s = "") {

    return String(s).replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    }[character]));

}


// ========================================
// 4. NAVBAR SETUP
// ========================================

async function setupNav() {

    const navContainer = document.getElementById("app-nav");

    // If page does not have navbar container, stop.

    if (!navContainer) {
        return null;
    }


    // Get current session.
    // Guests are allowed to access public pages.

    let user = null;

    try {

        const session = await api("/api/me");

        user = session.user || null;

    } catch (error) {

        console.error("Session check failed:", error);

    }


    const currentPage = location.pathname;


    // ========================================
    // 5. GUEST PAGE ACCESS
    // ========================================

    if (!user) {

        // Guest can browse menu and cart.
        // Login is required for orders and admin pages.

        const protectedPages = [
            "/orders.html",
            "/admin.html"
        ];

        const isProtectedPage = protectedPages.some(page =>
            currentPage.endsWith(page)
        );

        if (isProtectedPage) {

            location.href = "/login.html";

            return null;

        }


        // Guest navigation

        navContainer.innerHTML = `

            <nav class="navbar">

                <a
                    class="brand"
                    href="/index.html"
                >

                    <span class="brand-mark">
                        F
                    </span>

                    forkly<span class="orange">.</span>

                </a>


                <div class="nav-links">

                    <a href="/menu.html">
                        Menu
                    </a>

                    <a href="/cart.html">
                        Cart
                    </a>

                </div>


                <div class="nav-right">

                    <a
                        href="/login.html"
                        class="secondary-btn"
                    >
                        Log in
                    </a>

                    <a
                        href="/login.html"
                        class="primary-btn"
                    >
                        Sign up ↗
                    </a>

                </div>

            </nav>

        `;

        return null;

    }


    // ========================================
    // 6. ADMIN PAGE PROTECTION
    // ========================================

    if (
        user.role === "admin" &&
        !currentPage.endsWith("admin.html")
    ) {

        location.href = "/admin.html";

        return user;

    }


    // ========================================
    // 7. CUSTOMER PAGE PROTECTION
    // ========================================

    if (
        user.role === "customer" &&
        currentPage.endsWith("admin.html")
    ) {

        location.href = "/menu.html";

        return user;

    }


    // ========================================
    // 8. NAVIGATION LINKS
    // ========================================

    const links = user.role === "admin"

        ? `

            <a href="/admin.html">
                Dashboard
            </a>

        `

        : `

            <a href="/menu.html">
                Menu
            </a>

            <a href="/orders.html">
                My orders
            </a>

            <a href="/cart.html">
                Cart
            </a>

        `;


    // ========================================
    // 9. DISPLAY LOGGED-IN NAVBAR
    // ========================================

    navContainer.innerHTML = `

        <nav class="navbar">

            <a
                class="brand"
                href="${user.role === "admin" ? "/admin.html" : "/menu.html"}"
            >

                <span class="brand-mark">
                    F
                </span>

                forkly<span class="orange">.</span>

            </a>


            <div class="nav-links">

                ${links}

            </div>


            <div class="nav-right">

                <span class="user-name">
                    Hi, ${escapeHtml(user.name || user.full_name || "User")}
                </span>


                <button
                    class="logout-btn"
                    id="logout-btn"
                    type="button"
                >
                    Log out ↗
                </button>

            </div>

        </nav>

    `;


    // ========================================
    // 10. LOGOUT FUNCTION
    // ========================================

    document.getElementById("logout-btn").onclick = async () => {

        try {

            await api("/api/logout", {
                method: "POST"
            });

            location.href = "/login.html";

        } catch (error) {

            console.error("Logout failed:", error);

            alert(error.message);

        }

    };


    return user;

}


// ========================================
// 11. INITIALIZE NAVBAR
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    setupNav().catch(error => {

        console.error("Navbar initialization failed:", error);

    });

});
