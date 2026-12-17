let currentPage = 0;

async function loadOrders(page) {
    try {
        const data = await api("/orders/me?page=" + page + "&size=10");
        currentPage = data.page;

        if (data.content.length === 0) {
            document.getElementById("orders").innerHTML = '<p class="muted">Você ainda não fez nenhum pedido.</p>';
        } else {
            let html = "";
            data.content.forEach(function (order) {
                let actions = "";
                if (order.status === "RECEIVED") {
                    actions = '<button class="button small danger" data-action="cancel" data-id="' + order.id + '">Cancelar</button>';
                }
                html += orderCardHtml(order, actions);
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
        if (button.dataset.action === "cancel") {
            if (confirm("Cancelar o pedido #" + orderId + "?")) {
                await api("/orders/" + orderId + "/cancel", { method: "PATCH" });
                await loadOrders(currentPage);
                showMessage("Pedido #" + orderId + " cancelado.", "success");
            }
        }
    } catch (error) {
        showMessage(error.message, "error");
    }
});

if (requireRole("CUSTOMER")) {
    renderNav();
    loadOrders(0);
}
