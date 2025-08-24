// File: register.js

import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";
import { ref, set } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-database.js";
import { auth, database } from './firebase-config.js'; // Import from your config file

const registerForm = document.querySelector("#registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const email = document.getElementById("email").value;
        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("newpass").value;
        const role = document.getElementById("role").value;

        if (password !== confirmPassword) {
            alert("Mật khẩu không khớp!");
            return;
        }

        if (password.length < 6) {
            alert("Mật khẩu phải có ít nhất 6 ký tự.");
            return;
        }

        createUserWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                const user = userCredential.user;
                const userData = {
                    Email: email,
                    Username: username,
                    Role: role,
                    last_login: Date.now()
                };

                set(ref(database, 'Users/' + user.uid), userData)
                    .then(() => {
                        alert("Đăng ký thành công!");
                        window.location.href = "login.html";
                    })
                    .catch((error) => {
                        console.error("Lỗi khi lưu dữ liệu:", error);
                        alert("Đã xảy ra lỗi khi đăng ký.");
                    });
            })
            .catch((error) => {
                console.error("Lỗi đăng ký:", error);
                alert("Email này đã được sử dụng hoặc không hợp lệ.");
            });
    });
}