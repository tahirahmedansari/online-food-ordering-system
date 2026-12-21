const $ = id => document.getElementById(id);

// Show messages
function authMessage(text, error = false) {
    $("auth-message").textContent = text;
    $("auth-message").style.color = error
        ? "#ff8585"
        : "#ffad7d";
}

// Switch to signup
function showSignup() {
    $("login-view").classList.add("hidden");
    $("signup-view").classList.remove("hidden");
    authMessage("");
}

// Switch to login
function showLogin() {
    $("signup-view").classList.add("hidden");
    $("login-view").classList.remove("hidden");
    authMessage("");
}

$("show-signup").onclick = showSignup;
$("top-signup").onclick = showSignup;
$("show-login").onclick = showLogin;

// Show / Hide password
document.querySelectorAll(".show-pass").forEach(button => {
    button.onclick = () => {
        const input = $(button.dataset.target);

        input.type = input.type === "password"
            ? "text"
            : "password";

        button.textContent = input.type === "password"
            ? "Show"
            : "Hide";
    };
});

// API request function
async function send(url, data) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
    }

    return result;
}

// LOGIN
$("loginForm").onsubmit = async e => {
    e.preventDefault();

    authMessage("Signing you in...");

    try {
        const data = await send("/api/login", {
            email: $("login-email").value,
            password: $("login-password").value
        });

        window.location.href = data.redirect;

    } catch (error) {
        authMessage(error.message, true);
    }
};

// SIGNUP
$("signupForm").onsubmit = async e => {
    e.preventDefault();

    if (
        $("signup-password").value !==
        $("confirm-password").value
    ) {
        return authMessage("Passwords do not match.", true);
    }

    authMessage("Creating your account...");

    try {
        await send("/api/signup", {
            full_name: $("signup-name").value,
            email: $("signup-email").value,
            password: $("signup-password").value,
            phone: $("signup-phone").value,
            address: $("signup-address").value
        });

        window.location.href = "/menu.html";

    } catch (error) {
        authMessage(error.message, true);
    }
};

// Check existing login session
fetch("/api/me")
    .then(response => response.json())
    .then(data => {
        if (data.user) {
            window.location.href =
                data.user.role === "admin"
                    ? "/admin.html"
                    : "/menu.html";
        }
    })
    .catch(() => {});