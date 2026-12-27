
// ========================================
// 1. GLOBAL VARIABLES
// ========================================

const $ = id => document.getElementById(id);

let resetEmail = "";
let verifiedOTP = "";


// ========================================
// 2. GUEST CART REDIRECT
// ========================================

// Only redirect to cart when login was requested
// specifically from guest checkout.

const requestedRedirect =
    new URLSearchParams(window.location.search).get("redirect");


function getCustomerRedirect(serverRedirect) {

    // Guest checkout request
    if (requestedRedirect === "/cart.html") {
        return "/cart.html";
    }

    // Normal customer login
    return "/menu.html";

}


// ========================================
// 3. SHOW MESSAGES
// ========================================

function authMessage(text, error = false) {

    $("auth-message").textContent = text;

    $("auth-message").style.color = error
        ? "#ff8585"
        : "#ffad7d";

}


// ========================================
// 4. EMAIL VALIDATION
// ========================================

function isValidEmail(email) {

    const emailRegex =
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!emailRegex.test(email)) {
        return false;
    }

    const domain = email.split("@")[1].toLowerCase();

    const allowedDomains = [
        "gmail.com",
        "outlook.com",
        "hotmail.com",
        "yahoo.com",
        "icloud.com",
        "proton.me",
        "protonmail.com"
    ];

    return allowedDomains.includes(domain);

}


// ========================================
// 5. VIEW SWITCHING
// ========================================

function hideAllViews() {

    [
        "login-view",
        "signup-view",
        "forgot-view",
        "otp-view",
        "reset-view"
    ].forEach(id => {

        $(id).classList.add("hidden");

    });

}


function showSignup() {

    hideAllViews();

    $("signup-view").classList.remove("hidden");

    authMessage("");

}


function showLogin() {

    hideAllViews();

    $("login-view").classList.remove("hidden");

    resetEmail = "";
    verifiedOTP = "";

    authMessage("");

}


function showForgotPassword() {

    hideAllViews();

    $("forgot-view").classList.remove("hidden");

    $("forgot-email").value =
        $("login-email").value.trim();

    authMessage("");

}


// ========================================
// 6. VIEW BUTTONS
// ========================================

$("show-signup").onclick = showSignup;
$("top-signup").onclick = showSignup;
$("show-login").onclick = showLogin;

$("forgot-password-link").onclick = showForgotPassword;

$("back-to-login-1").onclick = showLogin;
$("back-to-login-2").onclick = showLogin;


// ========================================
// 7. SHOW / HIDE PASSWORD
// ========================================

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


// ========================================
// 8. API REQUEST FUNCTION
// ========================================

async function send(url, data) {

    const response = await fetch(url, {

        method: "POST",

        credentials: "same-origin",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)

    });

    const result = await response.json();

    if (!response.ok) {

        throw new Error(
            result.error || "Something went wrong."
        );

    }

    return result;

}


// ========================================
// 9. LOGIN
// ========================================

$("loginForm").onsubmit = async e => {

    e.preventDefault();

    const email = $("login-email").value.trim();

    if (!isValidEmail(email)) {

        return authMessage(
            "Please enter a valid email address.",
            true
        );

    }

    authMessage("Signing you in...");

    try {

        const data = await send("/api/login", {

            email: email,

            password: $("login-password").value

        });


        // Admin goes to dashboard

        if (data.user && data.user.role === "admin") {

            window.location.href = "/admin.html";

            return;

        }


        // Customer goes to menu normally.
        // Guest checkout customers return to cart.

        window.location.href =
            getCustomerRedirect(data.redirect);

    } catch (error) {

        authMessage(error.message, true);

    }

};


// ========================================
// 10. SIGNUP
// ========================================

$("signupForm").onsubmit = async e => {

    e.preventDefault();

    const email = $("signup-email").value.trim();

    if (!isValidEmail(email)) {

        return authMessage(
            "Invalid email! Use Gmail, Yahoo, Outlook or another supported email.",
            true
        );

    }

    if (
        $("signup-password").value !==
        $("confirm-password").value
    ) {

        return authMessage(
            "Passwords do not match.",
            true
        );

    }

    authMessage("Creating your account...");

    try {

        const data = await send("/api/signup", {

            full_name: $("signup-name").value,

            email: email,

            password: $("signup-password").value,

            phone: $("signup-phone").value,

            address: $("signup-address").value

        });


        // New customers go to menu,
        // except when completing guest checkout.

        window.location.href =
            getCustomerRedirect(data.redirect);

    } catch (error) {

        authMessage(error.message, true);

    }

};


// ========================================
// 11. FORGOT PASSWORD - SEND OTP
// ========================================

$("forgotForm").onsubmit = async e => {

    e.preventDefault();

    const email = $("forgot-email").value.trim();

    if (!isValidEmail(email)) {

        return authMessage(
            "Please enter a valid email address.",
            true
        );

    }

    resetEmail = email;

    authMessage("Sending verification code...");

    try {

        const data = await send("/api/forgot-password", {

            email: resetEmail

        });

        hideAllViews();

        $("otp-view").classList.remove("hidden");

        authMessage(
            data.message ||
            "If your account is registered, an OTP has been sent to your email."
        );

    } catch (error) {

        authMessage(error.message, true);

    }

};


// ========================================
// 12. VERIFY OTP
// ========================================

$("otpForm").onsubmit = async e => {

    e.preventDefault();

    const otp = $("reset-otp").value.trim();

    if (!/^\d{6}$/.test(otp)) {

        return authMessage(
            "Please enter a valid 6-digit OTP.",
            true
        );

    }

    authMessage("Verifying OTP...");

    try {

        const data = await send("/api/verify-reset-otp", {

            email: resetEmail,

            otp: otp

        });

        verifiedOTP = otp;

        hideAllViews();

        $("reset-view").classList.remove("hidden");

        authMessage(
            data.message ||
            "OTP verified successfully. Set your new password."
        );

    } catch (error) {

        authMessage(error.message, true);

    }

};


// ========================================
// 13. RESEND OTP
// ========================================

$("resend-otp").onclick = async () => {

    if (!resetEmail) {

        return authMessage(
            "Please enter your email address again.",
            true
        );

    }

    authMessage("Requesting a new OTP...");

    try {

        const data = await send("/api/forgot-password", {

            email: resetEmail

        });

        $("reset-otp").value = "";

        verifiedOTP = "";

        authMessage(
            data.message ||
            "If your account is registered, a new OTP has been sent."
        );

    } catch (error) {

        authMessage(error.message, true);

    }

};



// ========================================
// 14. RESET PASSWORD
// ========================================

$("resetForm").onsubmit = async e => {

    e.preventDefault();

    const newPassword = $("new-password").value;
    const confirmPassword = $("confirm-new-password").value;

    if (newPassword.length < 8) {
        return authMessage(
            "Password must contain at least 8 characters.",
            true
        );
    }

    if (newPassword !== confirmPassword) {
        return authMessage(
            "Passwords do not match.",
            true
        );
    }

    if (!resetEmail || !verifiedOTP) {
        return authMessage(
            "Please verify your OTP first.",
            true
        );
    }

    authMessage("Updating your password...");

    try {

        const data = await send("/api/reset-password", {

            email: resetEmail,
            otp: verifiedOTP,
            newPassword: newPassword,
            confirmPassword: confirmPassword

        });

        authMessage(
            data.message || "Password reset successfully!"
        );

        $("resetForm").reset();
        $("otpForm").reset();

        resetEmail = "";
        verifiedOTP = "";

        setTimeout(() => {
            showLogin();

            authMessage(
                "Password reset successfully. Please log in with your new password."
            );

        }, 1500);

    } catch (error) {

        authMessage(error.message, true);

    }

};



// ========================================
// 15. CHECK EXISTING LOGIN SESSION
// ========================================

fetch("/api/me", {
    credentials: "same-origin"
})

    .then(response => response.json())

    .then(data => {

        if (data.user) {

            // Admin goes to dashboard

            if (data.user.role === "admin") {

                window.location.href = "/admin.html";

            }

            // Customer goes to menu normally

            else {

                window.location.href =
                    getCustomerRedirect();

            }

        }

    })

    .catch(() => {});
