// File: firebase-config.js

// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-database.js";


const firebaseConfig = {
  apiKey: "AIzaSyCOjTLqA5Q8JtWTkVQ7dKc_LtSn-9q4mXw",
  authDomain: "clothes-selling-website.firebaseapp.com",
  projectId: "clothes-selling-website",
  storageBucket: "clothes-selling-website.firebasestorage.app",
  messagingSenderId: "699337775340",
  appId: "1:699337775340:web:d2d8820488870a08c26dc9",
  measurementId: "G-C9JPC47DNL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

// Export the instances to use in other files
export { auth, database };