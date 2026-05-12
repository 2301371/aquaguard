import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAfZ_4R1GXsuaxPEd7A7r7DIcxOpBbU5-c",
  authDomain: "aquaguard-bae81.firebaseapp.com",
  projectId: "aquaguard-bae81",
  storageBucket: "aquaguard-bae81.firebasestorage.app",
  messagingSenderId: "489225277307",
  appId: "1:489225277307:web:25b3367ba81b346c5bf7de"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginPage = document.getElementById('loginPage');
const dashboardPage = document.getElementById('dashboardPage');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const navLinks = document.querySelectorAll('.nav-item');
const dashboardSection = document.getElementById('dashboardSection');
const bookingsSection = document.getElementById('bookingsSection');

function showDashboard() {
  loginPage.style.display = 'none';
  dashboardPage.style.display = 'flex';
  if (dashboardSection) dashboardSection.style.display = 'grid';
  if (bookingsSection) bookingsSection.style.display = 'none';
}

function showLogin() {
  loginPage.style.display = 'flex';
  dashboardPage.style.display = 'none';
}

function setLoginError(message) {
  loginError.textContent = message;
}

async function getAdminByEmail(email) {
  if (!email) return false;
  const adminQuery = query(collection(db, 'admins'), where('email', '==', email));
  const querySnapshot = await getDocs(adminQuery);
  return !querySnapshot.empty;
}

async function isAdminUser(user) {
  if (!user) return false;
  console.log('Checking admin access for UID:', user.uid, 'email:', user.email);

  const uidAdminDoc = await getDoc(doc(db, 'admins', user.uid));
  if (uidAdminDoc.exists()) {
    console.log('Admin document found by UID.');
    return true;
  }

  const emailAdminExists = await getAdminByEmail(user.email);
  console.log('Admin document found by email:', emailAdminExists);
  return emailAdminExists;
}

async function handleAuthState(user) {
  if (user) {
    try {
      const isAdmin = await isAdminUser(user);
      if (isAdmin) {
        setLoginError('');
        showDashboard();
        return;
      }
      await signOut(auth);
      setLoginError('Invalid email or password.');
    } catch (error) {
      console.error('Admin check error:', error);
      await signOut(auth);
      setLoginError('Invalid email or password.');
    }
  }
  showLogin();
}

function initNavigation() {
  navLinks.forEach((link) => {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      navLinks.forEach((nav) => nav.classList.remove('active'));
      this.classList.add('active');

      const targetId = this.getAttribute('href').substring(1);
      if (targetId === 'bookingsSection') {
        if (dashboardSection) dashboardSection.style.display = 'none';
        if (bookingsSection) bookingsSection.style.display = 'block';
        bookingsSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        if (dashboardSection) dashboardSection.style.display = 'grid';
        if (bookingsSection) bookingsSection.style.display = 'none';
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
          targetSection.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });
}

async function handleLogin(event) {
  event.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password.trim()) {
    setLoginError('Please enter both email and password.');
    return;
  }

  try {
    await setPersistence(auth, browserLocalPersistence);
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error('Firebase login error:', error);
    let message = `Login failed: ${error.code || error.message}`;
    if (error.code === 'auth/invalid-email') {
      message = 'Invalid email address.';
    } else if (error.code === 'auth/user-not-found') {
      message = 'No admin account found with that email.';
    } else if (error.code === 'auth/wrong-password') {
      message = 'Incorrect password.';
    } else if (error.code === 'auth/invalid-credential') {
      message = 'Invalid email or password.';
    } else if (error.code === 'auth/operation-not-allowed') {
      message = 'Email/password login is not enabled in Firebase.';
    } else if (error.code === 'auth/too-many-requests') {
      message = 'Too many attempts. Please try again later.';
    }
    setLoginError(message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  loginForm.addEventListener('submit', handleLogin);
  onAuthStateChanged(auth, handleAuthState);
});
