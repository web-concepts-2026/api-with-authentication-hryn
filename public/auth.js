const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const main = document.getElementById('main');
const userPanel = document.getElementById('user-panel');
const userName = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');

function getUser() {
  try {
    const token = localStorage.getItem('token');
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)).login;
  } catch {
    return null;
  }
}

function showLogin(message) {
  loginError.textContent = message || '';
  loginForm.hidden = false;
  main.hidden = true;
  userPanel.hidden = true;
}

function showMain() {
  userName.textContent = getUser();
  loginForm.hidden = true;
  main.hidden = false;
  userPanel.hidden = false;
  loadProducts(1);
}

function logout(message) {
  localStorage.removeItem('token');
  showLogin(message);
}

async function login(event) {
  event.preventDefault();
  loginError.textContent = '';

  try {
    const response = await fetch('/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: loginForm.elements.login.value,
        password: loginForm.elements.password.value
      })
    });

    if (response.status === 401) {
      loginError.textContent = 'Wrong login or password';
      return;
    }
    if (!response.ok) {
      throw new Error('Server error');
    }

    const json = await response.json();
    localStorage.setItem('token', json.token);
    loginForm.reset();
    showMain();
  } catch (error) {
    console.log(error);
    loginError.textContent = 'Login failed. Please try again later.';
  }
}

loginForm.addEventListener('submit', login);

logoutBtn.addEventListener('click', function () {
  logout();
});
