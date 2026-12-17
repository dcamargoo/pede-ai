const API_URL = "/api/v1";

function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    const saved = localStorage.getItem("user");
    if (saved === null) {
        return null;
    }
    return JSON.parse(saved);
}

function saveSession(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("cart");
}

function buildErrorMessage(status, data) {
    if (data !== null && data.fields && data.fields.length > 0) {
        return data.fields.map(function (field) {
            return field.message;
        }).join(". ");
    }
    if (data !== null && data.message) {
        return data.message;
    }
    if (status === 429) {
        return "Muitas tentativas. Aguarde um pouco e tente de novo.";
    }
    if (status === 401) {
        return "Email ou senha inválidos.";
    }
    return "Algo deu errado (status " + status + ").";
}

async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json" };
    const token = getToken();
    if (token !== null) {
        headers["Authorization"] = "Bearer " + token;
    }
    if (options.headers) {
        Object.assign(headers, options.headers);
    }

    const response = await fetch(API_URL + path, {
        method: options.method || "GET",
        headers: headers,
        body: options.body
    });

    let data = null;
    const text = await response.text();
    if (text !== "") {
        try {
            data = JSON.parse(text);
        } catch (error) {
            data = null;
        }
    }

    if (!response.ok) {
        if (response.status === 401 && token !== null) {
            clearSession();
            window.location.href = "login.html";
        }
        throw new Error(buildErrorMessage(response.status, data));
    }

    return data;
}
