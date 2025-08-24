// File: checkout.js

document.addEventListener("DOMContentLoaded", function () {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const cartItemsContainer = document.getElementById("cart-items");
    const cartTotalContainer = document.getElementById("cart-total");
    const cartCountElement = document.querySelector('.header_user-actions .count');

    function updateCartCount() {
        const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
        if(cartCountElement) {
            cartCountElement.textContent = itemCount;
        }
    }

    function renderCheckoutItems() {
        if (!cartItemsContainer) return;
        cartItemsContainer.innerHTML = '';

        if (cart.length > 0) {
            cart.forEach(item => {
                const price = parseFloat(item.price.toString().replace(/\./g, '').replace(/,/g, '.'));
                const subtotal = price * item.quantity;

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><img src="${item.image}" alt="${item.name}" class="table_img"></td>
                    <td><h3 class="table_title">${item.name}</h3></td>
                    <td><span class="table_price">${price.toLocaleString('vi-VN')} VND</span></td>
                    <td><span class="quantity">${item.quantity}</span></td>
                    <td><span class="table_subtotal">${subtotal.toLocaleString('vi-VN')} VND</span></td>
                    <td><i class="fa-solid fa-check"></i></td>
                `;
                cartItemsContainer.appendChild(tr);
            });
        } else {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="6" style="text-align:center;">Không có gì để thanh toán!</td>`;
            cartItemsContainer.appendChild(tr);
        }
    }

    function updateTotal() {
        const totalPrice = cart.reduce((sum, item) => {
            const price = parseFloat(item.price.toString().replace(/\./g, '').replace(/,/g, '.'));
            return sum + (price * item.quantity);
        }, 0);

        if (cartTotalContainer) {
            cartTotalContainer.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:right;">
                        <strong>Total: ${totalPrice.toLocaleString('vi-VN')} VND</strong>
                    </td>
                </tr>
            `;
        }
    }

    renderCheckoutItems();
    updateTotal();
    updateCartCount();
});