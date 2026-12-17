const STATUS_LABELS = {
    RECEIVED: "Recebido",
    IN_PREPARATION: "Em preparo",
    OUT_FOR_DELIVERY: "Saiu para entrega",
    DELIVERED: "Entregue",
    CANCELLED: "Cancelado"
};

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function formatPrice(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(value) {
    return new Date(value + "Z").toLocaleString("pt-BR");
}

function showMessage(text, type) {
    const box = document.getElementById("message");
    box.textContent = text;
    box.className = "message " + type;
}

function hideMessage() {
    const box = document.getElementById("message");
    box.textContent = "";
    box.className = "message hidden";
}

function navLink(href, text) {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const activeClass = currentPage === href ? " active" : "";
    return '<a class="nav-link' + activeClass + '" href="' + href + '">' + text + "</a>";
}

function renderNav() {
    const user = getUser();
    let html = "";

    if (user !== null && user.role === "RESTAURANT") {
        document.querySelector(".brand").href = "painel.html";
        html += navLink("painel.html", "Painel");
        html += navLink("cardapio-admin.html", "Gerenciar cardápio");
    } else {
        html += navLink("index.html", "Cardápio");
    }

    if (user !== null && user.role === "CUSTOMER") {
        html += navLink("pedidos.html", "Meus pedidos");
    }

    if (user !== null) {
        html += '<span class="nav-user">Olá, ' + escapeHtml(user.name) + "</span>";
        html += '<button id="logoutButton" class="nav-logout">Sair</button>';
    } else {
        html += '<a class="nav-link nav-login" href="login.html">Entrar</a>';
    }

    document.getElementById("nav").innerHTML = html;

    const logoutButton = document.getElementById("logoutButton");
    if (logoutButton !== null) {
        logoutButton.addEventListener("click", function () {
            clearSession();
            window.location.href = "login.html";
        });
    }
}

function requireRole(role) {
    const user = getUser();
    if (user === null) {
        window.location.href = "login.html";
        return false;
    }
    if (user.role !== role) {
        window.location.href = "index.html";
        return false;
    }
    return true;
}

function orderCardHtml(order, actionsHtml, customerName) {
    let customerText = "";
    if (customerName) {
        customerText = " · " + escapeHtml(customerName);
    }

    return `
        <article class="card order" id="order-${order.id}">
            <div class="order-header">
                <strong>Pedido #${order.id}</strong>
                <span class="badge status-${order.status}">${STATUS_LABELS[order.status]}</span>
            </div>
            <p class="muted">${formatDate(order.createdAt)}${customerText}</p>
            <p class="order-total">${formatPrice(order.total)}</p>
            <div class="order-details"></div>
            <div class="order-actions">
                <button class="button small secondary" data-action="details" data-id="${order.id}">Ver itens</button>
                ${actionsHtml}
            </div>
        </article>
    `;
}

async function toggleOrderDetails(orderId) {
    const details = document.querySelector("#order-" + orderId + " .order-details");

    if (details.innerHTML !== "") {
        details.innerHTML = "";
        return;
    }

    const order = await api("/orders/" + orderId);

    let html = '<ul class="order-items">';
    order.items.forEach(function (item) {
        html += "<li>" + item.quantity + "x " + escapeHtml(item.name) + " — " + formatPrice(item.subtotal) + "</li>";
    });
    html += "</ul>";

    if (order.notes) {
        html += '<p class="muted">Observações: ' + escapeHtml(order.notes) + "</p>";
    }

    details.innerHTML = html;
}

function renderPagination(containerId, pageData, goToPage) {
    const container = document.getElementById(containerId);
    container.innerHTML = "";

    if (pageData.totalPages <= 1) {
        return;
    }

    const previousButton = document.createElement("button");
    previousButton.className = "button small secondary";
    previousButton.textContent = "Anterior";
    previousButton.disabled = pageData.page === 0;
    previousButton.addEventListener("click", function () {
        goToPage(pageData.page - 1);
    });

    const label = document.createElement("span");
    label.textContent = "Página " + (pageData.page + 1) + " de " + pageData.totalPages;

    const nextButton = document.createElement("button");
    nextButton.className = "button small secondary";
    nextButton.textContent = "Próxima";
    nextButton.disabled = pageData.last;
    nextButton.addEventListener("click", function () {
        goToPage(pageData.page + 1);
    });

    container.appendChild(previousButton);
    container.appendChild(label);
    container.appendChild(nextButton);
}
