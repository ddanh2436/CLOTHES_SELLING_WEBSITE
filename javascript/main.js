document.addEventListener("DOMContentLoaded", function () {
  var swiperCategories = new Swiper(".categories_container", {
    spaceBetween: 24,
    loop: true,
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 20 },
      768: { slidesPerView: 4, spaceBetween: 40 },
      1400: { slidesPerView: 6, spaceBetween: 24 },
    },
  });

  // --- Swiper for New Arrivals ---
  var swiperProducts = new Swiper(".new_container", {
    spaceBetween: 24,
    loop: true,
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 20 },
      768: { slidesPerView: 4, spaceBetween: 40 },
      1400: { slidesPerView: 4, spaceBetween: 24 },
    },
  });

  // --- Product Tabs Functionality ---
  const tabs = document.querySelectorAll("[data-target]");
  const tabContents = document.querySelectorAll("[content]");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = document.querySelector(tab.dataset.target);

      tabContents.forEach((tabContent) => {
        tabContent.classList.remove("active_tab");
      });
      target.classList.add("active_tab");

      tabs.forEach((t) => {
        t.classList.remove("active_tab");
      });
      tab.classList.add("active_tab");
    });
  });

  // --- Add to Cart Functionality ---
  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  function updateCartCount() {
    // Sửa lại: Tính tổng số lượng sản phẩm thay vì số loại sản phẩm
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCountElement = document.querySelector(".header_user-actions .count");
    if (cartCountElement) {
        cartCountElement.textContent = totalQuantity;
    }
  }

  const addToCartButtons = document.querySelectorAll(".cart_btn");
  addToCartButtons.forEach((button) => {
    button.addEventListener("click", function (e) {
      e.preventDefault();

      const productItem = button.closest(".product_item");
      const productName = productItem.querySelector(".product_title").textContent;
      const productPriceText = productItem.querySelector(".new_price").textContent;
      const productPrice = productPriceText.match(/[\d,.]+/)[0];
      const productImage = productItem.querySelector(".product_img.default").src;

      const existingProduct = cart.find((item) => item.name === productName);

      if (existingProduct) {
        existingProduct.quantity += 1;
      } else {
        cart.push({
          name: productName,
          price: productPrice,
          image: productImage,
          quantity: 1,
        });
      }

      localStorage.setItem("cart", JSON.stringify(cart));
      updateCartCount();
      
      Swal.fire({
        position: 'top-end', // Hiển thị ở góc trên bên phải
        icon: 'success',
        title: 'Thêm thành công!',
        text: `"${productName}" đã được thêm vào giỏ hàng.`,
        showConfirmButton: false,
        timer: 2000, 
        toast: true, 
        background: '#f9f9f9',
        color: '#333'
      });
    });
  });

  updateCartCount();
});