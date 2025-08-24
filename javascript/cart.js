// File: cart.js

document.addEventListener("DOMContentLoaded", function () {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  const cartItemsContainer = document.getElementById("cart-items");
  const cartTotalContainer = document.getElementById("cart-total");
  const cartCountElement = document.querySelector(".header_user-actions .count");

  function updateCartCount() {
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountElement) {
        cartCountElement.textContent = itemCount;
    }
  }

  function updateTotalPrice() {
    const totalPrice = cart.reduce((sum, item) => {
      const price = parseFloat(item.price.toString().replace(/\./g, "").replace(/,/g, "."));
      return sum + price * item.quantity;
    }, 0);

    if (cartTotalContainer) {
        cartTotalContainer.innerHTML = `
        <tr>
            <td colspan="6" style="text-align:right;">
            <strong>Total: ${totalPrice.toLocaleString("vi-VN")} VND</strong>
            </td>
        </tr>
        `;
    }
  }

  function renderCartItems() {
    if (!cartItemsContainer) return;
    cartItemsContainer.innerHTML = "";

    if (cart.length > 0) {
      cart.forEach((item) => {
        const price = parseFloat(item.price.toString().replace(/\./g, "").replace(/,/g, "."));
        const subtotal = price * item.quantity;

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><img src="${item.image}" alt="${item.name}" class="table_img"></td>
          <td><h3 class="table_title">${item.name}</h3></td>
          <td><span class="table_price">${price.toLocaleString("vi-VN")} VND</span></td>
          <td><input type="number" class="quantity" value="${item.quantity}" min="1" onchange="updateQuantity('${item.name}', this.value)"></td>
          <td><span class="table_subtotal">${subtotal.toLocaleString("vi-VN")} VND</span></td>
          <td><i class="fa-solid fa-trash" style="cursor:pointer;" onclick="removeItem('${item.name}')"></i></td>
        `;
        cartItemsContainer.appendChild(tr);
      });
    } else {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td colspan="6" style="text-align:center;">Your cart is empty!</td>`;
      cartItemsContainer.appendChild(tr);
    }
  }

  window.removeItem = function (productName) {
    cart = cart.filter((item) => item.name !== productName);
    localStorage.setItem("cart", JSON.stringify(cart));
    renderCartItems();
    updateTotalPrice();
    updateCartCount();
  };

  window.updateQuantity = function (productName, quantity) {
    const product = cart.find((item) => item.name === productName);
    if (product) {
      product.quantity = parseInt(quantity);
      if (product.quantity < 1) {
        product.quantity = 1; // Prevent quantity from being less than 1
      }
      localStorage.setItem("cart", JSON.stringify(cart));
      renderCartItems();
      updateTotalPrice();
      updateCartCount();
    }
  };

  const purchaseButton = document.getElementById("purchase-btn");
  if (purchaseButton) {
    purchaseButton.addEventListener("click", function () {
      window.location.href = "checkout.html";
    });
  }

  renderCartItems();
  updateTotalPrice();
  updateCartCount();
});