// File: details.js

import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-database.js";
import { database } from './firebase-config.js';

document.addEventListener("DOMContentLoaded", function () {
    // --- Get Product ID from URL ---
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        document.querySelector('.details_container').innerHTML = '<h1>Sản phẩm không tồn tại!</h1>';
        return;
    }

    const productRef = ref(database, `products/${productId}`);
    
    onValue(productRef, (snapshot) => {
        const product = snapshot.val();
        if (product) {
            renderProductDetails(product);
        } else {
            document.querySelector('.details_container').innerHTML = '<h1>Không tìm thấy sản phẩm!</h1>';
        }
    });

    function formatPrice(price) {
        return price.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
    }

    function renderProductDetails(product) {
        // Update breadcrumb
        document.querySelector('.breadcrumb_list').innerHTML = `
            <li><a href="index.html" class="breadcrumb_link">Home</a></li>
            <li><span class="breadcrumb_link">></span></li>
            <li><span class="breadcrumb_link">${product.category}</span></li>
            <li><span class="breadcrumb_link">></span></li>
            <li><span class="breadcrumb_link">${product.name}</span></li>
        `;
        
        // Update product details
        document.querySelector('.details_title').textContent = product.name;
        document.querySelector('.details_brand span').textContent = product.brand;
        document.querySelector('.details_price .new_price').textContent = formatPrice(product.price);
        document.querySelector('.details_price .old_price').textContent = product.old_price ? formatPrice(product.old_price) : '';
        document.querySelector('.short_description').innerHTML = product.description;

        // Update images
        document.querySelector('.details_img').src = product.images[0];
        const smallImagesContainer = document.querySelector('.details_small-images');
        smallImagesContainer.innerHTML = '';
        product.images.forEach(imgUrl => {
            smallImagesContainer.innerHTML += `<img src="${imgUrl}" alt="" class="details_small-img">`;
        });
        
        imgGallery(); // Re-attach event listeners for new small images
    }

    // --- Image Gallery ---
    function imgGallery() {
        const mainImg = document.querySelector(".details_img");
        const smallImgs = document.querySelectorAll(".details_small-img");

        if (mainImg && smallImgs.length > 0) {
            smallImgs.forEach((img) => {
                img.addEventListener("click", function () {
                    mainImg.src = this.src;
                });
            });
        }
    }

    // --- Add to Cart Logic ---
    const addToCartButton = document.querySelector(".btn_sm");
    if (addToCartButton) {
        addToCartButton.addEventListener("click", (e) => {
            e.preventDefault();
            let cart = JSON.parse(localStorage.getItem("cart")) || [];
            const quantity = parseInt(document.querySelector(".quantity").value);

            const productRef = ref(database, `products/${productId}`);
            onValue(productRef, (snapshot) => {
                const product = snapshot.val();
                if(product) {
                    const existingProduct = cart.find(item => item.id === productId);
                    if (existingProduct) {
                        existingProduct.quantity += quantity;
                    } else {
                        cart.push({
                            id: productId,
                            name: product.name,
                            price: product.price,
                            image: product.images[0],
                            quantity: quantity
                        });
                    }
                    localStorage.setItem("cart", JSON.stringify(cart));
                    updateCartCount();
                    alert(`${product.name} đã được thêm vào giỏ hàng.`);
                }
            }, { onlyOnce: true });
        });
    }

    function updateCartCount() {
        let cart = JSON.parse(localStorage.getItem("cart")) || [];
        const cartCountElement = document.querySelector('.header_user-actions .count');
        if (cartCountElement) {
            cartCountElement.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
        }
    }

    updateCartCount(); // Initial call
});