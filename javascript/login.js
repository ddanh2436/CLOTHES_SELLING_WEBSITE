// File: login.js

import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";
import { ref, child, get } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-database.js";
import { auth, database } from './firebase-config.js'; // Import from your config file

const form = document.querySelector("#loginForm");
if (form) {
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const email = form.querySelector("#email").value;
        const password = form.querySelector("#password").value;

        signInWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                const user = userCredential.user;
                const dbRef = ref(database);
                
                get(child(dbRef, `Users/${user.uid}/Role`)).then((snapshot) => {
                    if (snapshot.exists()) {
                        const role = snapshot.val();
                        sessionStorage.setItem("role", role);

                        if (role === "admin") {
                            alert("Đăng nhập thành công với vai trò Admin!");
                            window.location.href = "shop.html";
                        } else {
                            alert("Đăng nhập thành công!");
                            window.location.href = "index.html";
                        }
                    } else {
                        alert("Không tìm thấy vai trò người dùng.");
                    }
                }).catch((error) => {
                    console.error("Lỗi khi lấy vai trò:", error);
                    alert("Lỗi khi lấy vai trò người dùng.");
                });
            })
            .catch((error) => {
                console.error("Lỗi đăng nhập:", error);
                alert("Email hoặc mật khẩu không chính xác.");
            });
    });
}

// Remember Me functionality
const rememberCheckbox = document.getElementById("checkRemember");
if (rememberCheckbox) {
    rememberCheckbox.addEventListener("change", () => {
        if (rememberCheckbox.checked) {
            localStorage.setItem("email", document.getElementById("email").value);
        } else {
            localStorage.removeItem("email");
        }
    });
}

// Pre-fill email if it exists in local storage
const savedEmail = localStorage.getItem("email");
if (savedEmail) {
    document.getElementById("email").value = savedEmail;
    rememberCheckbox.checked = true;
}