const NEXT_STATUS_LABELS = {
    RECEIVED: "Iniciar preparo",
    IN_PREPARATION: "Saiu para entrega",
    OUT_FOR_DELIVERY: "Marcar como entregue"
};

let currentPage = 0;
const customerNames = {};

async function loadCustomerNames(orders) {
    const missingIds = [];
    orders.forEach(function (order) {
        if (customerNames[order.customerId] === undefined && !missingIds.includes(order.customerId)) {
            missingIds.push(order.customerId);
        }
    });

    await Promise.all(missingIds.map(async function (id) {
        try {
            const user = await api("/users/" + id);
            customerNames[id] = user.name;
        } catch (error) {
            customerNames[id] = "Cliente #" + id;
        }
    }));
}

async function loadOrders(page) {
    const status = document.getElementById("statusFilter").value;
    let path = "/orders?page=" + page + "&size=10";
    if (status !== "") {
        path += "&status=" + status;
    }

    try {
        const data = await api(path);
        await loadCustomerNames(data.content);
        currentPage = data.page;

        if (data.content.length === 0) {
            document.getElementById("orders").innerHTML = '<p class="muted">Nenhum pedido encontrado.</p>';
        } else {
            let html = "";
            data.content.forEach(function (order) {
                let actions = "";
                const nextLabel = NEXT_STATUS_LABELS[order.status];
                if (nextLabel !== undefined) {
                    actions = '<button class="button small" data-action="advance" data-id="' + order.id + '">' + nextLabel + "</button>";
                }
                html += orderCardHtml(order, actions, customerNames[order.customerId]);
            });
            document.getElementById("orders").innerHTML = html;
        }

        renderPagination("pagination", data, loadOrders);
    } catch (error) {
        showMessage(error.message, "error");
    }
}

document.getElementById("orders").addEventListener("click", async function (event) {
    const button = event.target.closest("button");
    if (button === null) {
        return;
    }

    const orderId = Number(button.dataset.id);
    hideMessage();

    try {
        if (button.dataset.action === "details") {
            await toggleOrderDetails(orderId);
        }
        if (button.dataset.action === "advance") {
            await api("/orders/" + orderId + "/advance", { method: "PATCH" });
            await loadOrders(currentPage);
        }
    } catch (error) {
        showMessage(error.message, "error");
    }
});

document.getElementById("statusFilter").addEventListener("change", function () {
    loadOrders(0);
});

document.getElementById("refreshButton").addEventListener("click", function () {
    loadOrders(currentPage);
});

if (requireRole("RESTAURANT")) {
    renderNav();
    loadOrders(0);
}
