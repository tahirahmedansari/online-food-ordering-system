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

        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();


    // Handle API errors

    if (!response.ok) {

        if (response.status === 401) {
            location.href = "/login.html";
        }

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

    const { user } = await api("/api/me");


    // Check login

    if (!user) {

        location.href = "/";

        return;
    }


    // Admin page protection

    if (
        user.role === "admin" &&
        !location.pathname.endsWith("admin.html")
    ) {

        location.href = "/admin.html";

        return;
    }


    // Customer page protection

    if (
        user.role === "customer" &&
        location.pathname.endsWith("admin.html")
    ) {

        location.href = "/menu.html";

        return;
    }


    // ========================================
    // 5. NAVIGATION LINKS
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
    // 6. DISPLAY NAVBAR
    // ========================================

    document.getElementById("app-nav").innerHTML = `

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
                    Hi, ${escapeHtml(user.name)}
                </span>


                <button
                    class="logout-btn"
                    id="logout-btn"
                >
                    Log out ↗
                </button>

            </div>

        </nav>

    `;


    // ========================================
    // 7. LOGOUT FUNCTION
    // ========================================

    document.getElementById("logout-btn").onclick = async () => {

        try {

            await api("/api/logout", {
                method: "POST"
            });

            location.href = "/login.html";

        } catch (error) {

            console.error("Logout failed:", error);

        }

    };


    return user;

}


// ========================================
// 8. INITIALIZE NAVBAR
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    setupNav().catch(error => {

        console.error(error);

    });

});