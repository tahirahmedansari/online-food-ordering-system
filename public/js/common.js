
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


    let data;

    try {

        data = await response.json();

    } catch {

        throw new Error("Invalid server response. Please try again.");

    }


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

    if (!navContainer) {
        return null;
    }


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
    // 10. LOGOUT CONFIRMATION
    // ========================================

    const logoutButton = document.getElementById("logout-btn");

    logoutButton.onclick = () => {

        // Prevent multiple popups

        if (document.getElementById("logout-modal")) {
            return;
        }


        const modal = document.createElement("div");

        modal.id = "logout-modal";

        modal.innerHTML = `

            <div class="logout-overlay">

                <div class="logout-modal-box">

                    <div class="logout-icon">
                        ↗
                    </div>

                    <h2>Ready to leave?</h2>

                    <p>
                        Are you sure you want to logout
                        from your Forkly account?
                    </p>

                    <div class="logout-modal-actions">

                        <button
                            type="button"
                            id="cancel-logout"
                            class="cancel-logout-btn"
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            id="confirm-logout"
                            class="confirm-logout-btn"
                        >
                            Yes, Logout
                        </button>

                    </div>

                </div>

            </div>

        `;


        document.body.appendChild(modal);


        // CANCEL LOGOUT

        document.getElementById("cancel-logout").onclick = () => {

            modal.remove();

        };


        // CONFIRM LOGOUT

        document.getElementById("confirm-logout").onclick = async () => {

            const confirmButton =
                document.getElementById("confirm-logout");

            confirmButton.disabled = true;

            confirmButton.textContent = "Logging out...";


            try {

                await api("/api/logout", {
                    method: "POST"
                });

                location.href = "/login.html";

            } catch (error) {

                console.error("Logout failed:", error);

                alert(error.message);

                modal.remove();

            }

        };


        // CLOSE POPUP ON OUTSIDE CLICK

        modal.querySelector(".logout-overlay").onclick = (event) => {

            if (event.target === event.currentTarget) {

                modal.remove();

            }

        };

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
