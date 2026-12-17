const currentUser = getUser();
if (currentUser !== null && currentUser.role === "RESTAURANT") {
    window.location.href = "painel.html";
}

renderNav();

let categories = [];
let menuItems = [];
let selectedCategoryId = null;
let cart = loadCart();
let idempotencyKey = null;

function loadCart() {
    try {
        const saved = localStorage.getItem("cart");
        if (saved === null) {
            return [];
        }
        return JSON.parse(saved);
    } catch (error) {
        return [];
    }
}

function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
    idempotencyKey = null;
    renderCart();
}

function addToCart(menuItemId) {
    const existing = cart.find(function (line) {
        return line.menuItemId === menuItemId;
    });

    if (existing !== undefined) {
        existing.quantity += 1;
    } else {
        const menuItem = menuItems.find(function (item) {
            return item.id === menuItemId;
        });
        cart.push({
            menuItemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: 1
        });
    }

    saveCart();
}

function changeQuantity(menuItemId, change) {
    const line = cart.find(function (item) {
        return item.menuItemId === menuItemId;
    });
    line.quantity += change;

    if (line.quantity <= 0) {
        cart = cart.filter(function (item) {
            return item.menuItemId !== menuItemId;
        });
    }

    saveCart();
}

function renderCategories() {
    let html = '<button class="chip ' + (selectedCategoryId === null ? "active" : "") + '" data-category="">Todos</button>';

    categories.forEach(function (category) {
        const active = selectedCategoryId === category.id ? "active" : "";
        html += '<button class="chip ' + active + '" data-category="' + category.id + '">' + escapeHtml(category.name) + "</button>";
    });

    document.getElementById("categories").innerHTML = html;
}

function renderItems() {
    const visibleItems = menuItems.filter(function (item) {
        return selectedCategoryId === null || item.category.id === selectedCategoryId;
    });

    if (visibleItems.length === 0) {
        document.getElementById("items").innerHTML = '<p class="muted">Nenhum item nesta categoria.</p>';
        return;
    }

    let html = "";
    visibleItems.forEach(function (item) {
        const description = item.description ? escapeHtml(item.description) : "";
        const button = item.available
            ? '<button class="button small" data-add="' + item.id + '">Adicionar</button>'
            : '<button class="button small" disabled>Indisponível</button>';

        html += `
            <article class="card item ${item.available ? "" : "unavailable"}">
                <span class="tag">${escapeHtml(item.category.name)}</span>
                <h3>${escapeHtml(item.name)}</h3>
                <p class="muted">${description}</p>
                <div class="item-footer">
                    <strong>${formatPrice(item.price)}</strong>
                    ${button}
                </div>
            </article>
        `;
    });

    document.getElementById("items").innerHTML = html;
}

function getCartTotal() {
    let total = 0;
    cart.forEach(function (line) {
        total += line.price * line.quantity;
    });
    return total;
}

function renderCart() {
    const container = document.getElementById("cartItems");

    if (cart.length === 0) {
        container.innerHTML = '<p class="muted">Seu carrinho está vazio.</p>';
    } else {
        let html = "";
        cart.forEach(function (line) {
            html += `
                <div class="cart-line">
                    <span>${escapeHtml(line.name)}</span>
                    <div class="quantity">
                        <button class="button small secondary" data-minus="${line.menuItemId}">−</button>
                        <span>${line.quantity}</span>
                        <button class="button small secondary" data-plus="${line.menuItemId}">+</button>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    }

    document.getElementById("cartTotal").textContent = formatPrice(getCartTotal());
}

async function checkout() {
    hideMessage();

    const user = getUser();
    if (user === null) {
        window.location.href = "login.html";
        return;
    }
    if (cart.length === 0) {
        showMessage("Adicione pelo menos um item ao carrinho.", "error");
        return;
    }

    if (idempotencyKey === null) {
        idempotencyKey = crypto.randomUUID();
    }

    const notes = document.getElementById("notes").value.trim();
    const body = {
        notes: notes === "" ? null : notes,
        items: cart.map(function (line) {
            return { menuItemId: line.menuItemId, quantity: line.quantity };
        })
    };

    const button = document.getElementById("checkoutButton");
    button.disabled = true;

    try {
        const order = await api("/orders", {
            method: "POST",
            body: JSON.stringify(body),
            headers: { "Idempotency-Key": idempotencyKey }
        });

        cart = [];
        saveCart();
        document.getElementById("notes").value = "";
        showMessage("Pedido #" + order.id + " feito com sucesso! Acompanhe em “Meus pedidos”.", "success");
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        button.disabled = false;
    }
}

document.getElementById("categories").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (button === null) {
        return;
    }
    const value = button.dataset.category;
    selectedCategoryId = value === "" ? null : Number(value);
    renderCategories();
    renderItems();
});

document.getElementById("items").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (button === null || button.dataset.add === undefined) {
        return;
    }
    addToCart(Number(button.dataset.add));
});

document.getElementById("cartItems").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (button === null) {
        return;
    }
    if (button.dataset.plus !== undefined) {
        changeQuantity(Number(button.dataset.plus), 1);
    }
    if (button.dataset.minus !== undefined) {
        changeQuantity(Number(button.dataset.minus), -1);
    }
});

document.getElementById("notes").addEventListener("input", function () {
    idempotencyKey = null;
});

document.getElementById("checkoutButton").addEventListener("click", checkout);

async function loadMenu() {
    try {
        const results = await Promise.all([api("/categories"), api("/menu-items")]);
        categories = results[0];
        menuItems = results[1];
        renderCategories();
        renderItems();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

renderCart();
loadMenu();
