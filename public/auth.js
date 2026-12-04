// Token storage, login form, logout and authorized requests.
const TOKEN_KEY = 'token';

const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const userBox = document.getElementById('user-box');
const userName = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');

// Reads the payload only to show the user's name. The signature is checked on the server.
function decodePayload(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), function (char) {
      return char.charCodeAt(0);
    });
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return typeof payload.login === 'string' ? payload : null;
  } catch (error) {
    return null;
  }
}

function showLogin(message) {
  appView.hidden = true;
  userBox.hidden = true;
  loginView.hidden = false;
  loginForm.reset();
  loginError.textContent = message || '';
}

// Shows the interface that matches the token in localStorage.
function renderAuthState() {
  const token = localStorage.getItem(TOKEN_KEY);
  const payload = token && decodePayload(token);

  if (!payload) {
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
    return;
  }

  loginView.hidden = true;
  appView.hidden = false;
  userBox.hidden = false;
  userName.textContent = payload.login;
  loadProducts(1);
}

function logout(message) {
  localStorage.removeItem(TOKEN_KEY);
  clearProducts();
  showLogin(message);
}

// Every request to /api/* goes through this function.
function apiFetch(path) {
  const token = localStorage.getItem(TOKEN_KEY);

  return fetch(path, { headers: { Authorization: 'Bearer ' + token } }).then(function (response) {
    if (response.status === 401) {
      logout('Your session has expired. Please log in again.');
      throw new Error('Unauthorized');
    }
    return response;
  });
}

loginForm.addEventListener('submit', function (event) {
  event.preventDefault();
  loginError.textContent = '';

  const credentials = {
    login: loginForm.elements.login.value,
    password: loginForm.elements.password.value,
  };

  fetch('/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })
    .then(function (response) {
      if (response.status === 401) {
        throw new Error('Wrong login or password.');
      }
      if (!response.ok) {
        throw new Error('Server error. Please try again later.');
      }
      return response.json();
    })
    .then(function (json) {
      localStorage.setItem(TOKEN_KEY, json.token);
      renderAuthState();
    })
    .catch(function (error) {
      // fetch itself throws TypeError when the server cannot be reached.
      loginError.textContent = error instanceof TypeError ? 'Cannot reach the server.' : error.message;
    });
});

logoutBtn.addEventListener('click', function () {
  logout();
});
