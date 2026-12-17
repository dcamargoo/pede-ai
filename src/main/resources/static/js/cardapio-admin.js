let categories = [];
let menuItems = [];
let editingItemId = null;

function renderCategories() {
    const container = document.getElementById("categoryList");

    if (categories.length === 0) {
        container.innerHTML = '<p class="muted">Nenhuma categoria cadastrada.</p>';
        return;
    }

    let html = "";
    categories.forEach(function (category) {
        html += `
            <div class="admin-row">
                <span>${escapeHtml(category.name)}</span>
                <div class="row-actions">
                    <button class="button small secondary" data-action="rename-category" data-id="${category.id}">Renomear</button>
                    <button class="button small danger" data-action="delete-category" data-id="${category.id}">Excluir</button>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderCategorySelect() {
    const select = document.getElementById("itemCategory");
    const selectedValue = select.value;

    if (categories.length === 0) {
        select.innerHTML = '<option value="">Cadastre uma categoria primeiro</option>';
        return;
    }

    let html = "";
    categories.forEach(function (category) {
        html += '<option value="' + category.id + '">' + escapeHtml(category.name) + "</option>";
    });
    select.innerHTML = html;

    if (selectedValue !== "") {
        select.value = selectedValue;
    }
}

function renderItems() {
    const container = document.getElementById("itemList");

    if (menuItems.length === 0) {
        container.innerHTML = '<p class="muted">Nenhum item cadastrado.</p>';
        return;
    }

    let html = "";
    menuItems.forEach(function (item) {
        const availabilityLabel = item.available ? "Marcar indisponível" : "Marcar disponível";
        const badgeClass = item.available ? "status-DELIVERED" : "status-CANCELLED";
        const badgeText = item.available ? "Disponível" : "Indisponível";
        const description = item.description ? escapeHtml(item.description) : "Sem descrição";

        html += `
            <div class="admin-row">
                <div>
                    <strong>${escapeHtml(item.name)}</strong>
                    <span class="tag">${escapeHtml(item.category.name)}</span>
                    <span class="badge ${badgeClass}">${badgeText}</span>
                    <p class="muted">${description} · ${formatPrice(item.price)}</p>
                </div>
                <div class="row-actions">
                    <button class="button small secondary" data-action="edit-item" data-id="${item.id}">Editar</button>
                    <button class="button small secondary" data-action="toggle-item" data-id="${item.id}">${availabilityLabel}</button>
                    <button class="button small danger" data-action="delete-item" data-id="${item.id}">Excluir</button>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

async function loadData() {
    try {
        const results = await Promise.all([api("/categories"), api("/menu-items")]);
        categories = results[0];
        menuItems = results[1];
        renderCategories();
        renderCategorySelect();
        renderItems();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

function resetItemForm() {
    editingItemId = null;
    document.getElementById("itemForm").reset();
    document.getElementById("itemFormTitle").textContent = "Novo item";
    document.getElementById("itemSubmitButton").textContent = "Adicionar item";
    document.getElementById("itemCancelButton").classList.add("hidden");
}

function startEditingItem(itemId) {
    const item = menuItems.find(function (menuItem) {
        return menuItem.id === itemId;
    });

    editingItemId = item.id;
    document.getElementById("itemName").value = item.name;
    document.getElementById("itemDescription").value = item.description || "";
    document.getElementById("itemPrice").value = item.price;
    document.getElementById("itemCategory").value = item.category.id;
    document.getElementById("itemFormTitle").textContent = "Editar item";
    document.getElementById("itemSubmitButton").textContent = "Salvar alterações";
    document.getElementById("itemCancelButton").classList.remove("hidden");
    document.getElementById("itemForm").scrollIntoView({ behavior: "smooth" });
}

document.getElementById("categoryForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    hideMessage();

    const name = document.getElementById("categoryName").value.trim();

    try {
        await api("/categories", { method: "POST", body: JSON.stringify({ name: name }) });
        document.getElementById("categoryName").value = "";
        await loadData();
        showMessage("Categoria criada.", "success");
    } catch (error) {
        showMessage(error.message, "error");
    }
});

document.getElementById("itemForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    hideMessage();

    const description = document.getElementById("itemDescription").value.trim();
    const body = {
        name: document.getElementById("itemName").value.trim(),
        description: description === "" ? null : description,
        price: Number(document.getElementById("itemPrice").value),
        categoryId: Number(document.getElementById("itemCategory").value)
    };

    try {
        if (editingItemId === null) {
            await api("/menu-items", { method: "POST", body: JSON.stringify(body) });
            showMessage("Item criado.", "success");
        } else {
            await api("/menu-items/" + editingItemId, { method: "PUT", body: JSON.stringify(body) });
            showMessage("Item atualizado.", "success");
        }
        resetItemForm();
        await loadData();
    } catch (error) {
        showMessage(error.message, "error");
    }
});

document.getElementById("itemCancelButton").addEventListener("click", resetItemForm);

document.getElementById("categoryList").addEventListener("click", async function (event) {
    const button = event.target.closest("button");
    if (button === null) {
        return;
    }

    const categoryId = Number(button.dataset.id);
    const category = categories.find(function (item) {
        return item.id === categoryId;
    });
    hideMessage();

    try {
        if (button.dataset.action === "rename-category") {
            const newName = prompt("Novo nome da categoria:", category.name);
            if (newName !== null && newName.trim() !== "") {
                await api("/categories/" + categoryId, {
                    method: "PUT",
                    body: JSON.stringify({ name: newName.trim() })
                });
                await loadData();
                showMessage("Categoria renomeada.", "success");
            }
        }
        if (button.dataset.action === "delete-category") {
            if (confirm('Excluir a categoria "' + category.name + '"?')) {
                await api("/categories/" + categoryId, { method: "DELETE" });
                await loadData();
                showMessage("Categoria excluída.", "success");
            }
        }
    } catch (error) {
        showMessage(error.message, "error");
    }
});

document.getElementById("itemList").addEventListener("click", async function (event) {
    const button = event.target.closest("button");
    if (button === null) {
        return;
    }

    const itemId = Number(button.dataset.id);
    const item = menuItems.find(function (menuItem) {
        return menuItem.id === itemId;
    });
    hideMessage();

    try {
        if (button.dataset.action === "edit-item") {
            startEditingItem(itemId);
        }
        if (button.dataset.action === "toggle-item") {
            await api("/menu-items/" + itemId + "/availability", {
                method: "PATCH",
                body: JSON.stringify({ available: !item.available })
            });
            await loadData();
        }
        if (button.dataset.action === "delete-item") {
            if (confirm('Excluir o item "' + item.name + '"?')) {
                await api("/menu-items/" + itemId, { method: "DELETE" });
                if (editingItemId === itemId) {
                    resetItemForm();
                }
                await loadData();
                showMessage("Item excluído.", "success");
            }
        }
    } catch (error) {
        showMessage(error.message, "error");
    }
});

if (requireRole("RESTAURANT")) {
    renderNav();
    loadData();
}
