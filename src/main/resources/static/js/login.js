renderNav();

async function login(email, password) {
    const loginResponse = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email, password: password })
    });

    saveSession(loginResponse.token, null);
    const user = await api("/users/me");
    saveSession(loginResponse.token, user);

    if (user.role === "RESTAURANT") {
        window.location.href = "painel.html";
    } else {
        window.location.href = "index.html";
    }
}

document.getElementById("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    hideMessage();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        await login(email, password);
    } catch (error) {
        clearSession();
        showMessage(error.message, "error");
    }
});

document.getElementById("registerForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    hideMessage();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {
        await api("/users", {
            method: "POST",
            body: JSON.stringify({ name: name, email: email, password: password })
        });
        await login(email, password);
    } catch (error) {
        clearSession();
        showMessage(error.message, "error");
    }
});
