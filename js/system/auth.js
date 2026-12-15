import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const configIsMissing =
  !SUPABASE_URL ||
  !SUPABASE_ANON_KEY ||
  SUPABASE_URL.includes('YOUR_PROJECT_ID') ||
  SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

const supabase = configIsMissing
  ? null
  : createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

const byId = (id) => document.getElementById(id);
const loginButton = byId('loginButton');
const registerButton = byId('registerButton');
const messageBox = byId('authMessage');

function showMessage(message, type = 'error') {
  if (!messageBox) return;
  messageBox.textContent = message;
  messageBox.dataset.type = type;
  messageBox.hidden = false;
}

function clearMessage() {
  if (messageBox) {
    messageBox.textContent = '';
    messageBox.hidden = true;
  }
}

function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = label;
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

function getErrorMessage(error) {
  const message = error?.message || 'Terjadi kesalahan. Silakan coba lagi.';
  if (/invalid login credentials/i.test(message)) return 'Email atau password salah.';
  if (/user already registered/i.test(message)) return 'Email tersebut sudah terdaftar. Silakan login.';
  if (/password should be at least/i.test(message)) return 'Password terlalu pendek. Gunakan minimal 6 karakter.';
  if (/email not confirmed/i.test(message)) return 'Email belum dikonfirmasi. Periksa kotak masuk email kamu.';
  return message;
}

function validConfig() {
  if (configIsMissing || !supabase) {
    showMessage('Supabase belum dikonfigurasi. Isi Project URL dan publishable/anon key di js/system/supabase-config.js.');
    return false;
  }
  return true;
}

async function handleLogin(event) {
  event?.preventDefault();
  clearMessage();
  if (!validConfig()) return;

  const email = byId('loginEmail')?.value.trim() || '';
  const password = byId('loginPassword')?.value || '';
  if (!email || !password) return showMessage('Masukkan email dan password.');

  setBusy(loginButton, true, 'Signing in...');
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    window.location.assign('./index.html');
  } catch (error) {
    showMessage(getErrorMessage(error));
  } finally {
    setBusy(loginButton, false);
  }
}

async function handleRegister(event) {
  event?.preventDefault();
  clearMessage();
  if (!validConfig()) return;

  const email = byId('registerEmail')?.value.trim() || '';
  const firstName = byId('registerFirstName')?.value.trim() || '';
  const lastName = byId('registerLastName')?.value.trim() || '';
  const location = byId('registerLocation')?.value || '';
  const username = byId('registerUsername')?.value.trim() || '';
  const password = byId('registerPassword')?.value || '';

  if (!email || !firstName || !lastName || !location || !username || !password) {
    return showMessage('Lengkapi semua kolom registrasi.');
  }
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    return showMessage('Username harus 3–24 karakter dan hanya boleh berisi huruf, angka, atau underscore.');
  }
  if (password.length < 6) return showMessage('Password minimal 6 karakter.');

  setBusy(registerButton, true, 'Creating account...');
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          first_name: firstName,
          last_name: lastName,
          country: location,
        },
      },
    });
    if (error) throw error;

    // Supabase may require email confirmation. In that case, the account is created
    // but there is no active session yet; do not pretend the user is logged in.
    if (data.session) {
      showMessage('Registrasi berhasil. Mengalihkan ke halaman utama...', 'success');
      window.location.assign('./index.html');
    } else {
      showMessage('Registrasi berhasil. Silakan periksa email untuk konfirmasi akun sebelum login.', 'success');
    }
  } catch (error) {
    showMessage(getErrorMessage(error));
  } finally {
    setBusy(registerButton, false);
  }
}

loginButton?.addEventListener('click', handleLogin);
registerButton?.addEventListener('click', handleRegister);

// Keep the original form-switch animation without depending on jQuery load order.
const registerToggle = document.querySelector('.register-button');
const loginToggle = document.querySelector('.login-button');
const registerForm = document.querySelector('.register-form');
const loginForm = document.querySelector('.login-form');

registerForm?.animate([{ right: '-100%' }, { right: '-100%' }], { duration: 0, fill: 'forwards' });
if (registerForm) registerForm.style.right = '-100%';

registerToggle?.addEventListener('click', () => {
  if (loginForm) loginForm.style.left = '-100%';
  if (registerForm) registerForm.style.right = '0%';
});
loginToggle?.addEventListener('click', () => {
  if (registerForm) registerForm.style.right = '-100%';
  if (loginForm) loginForm.style.left = '0%';
});

// Expose Supabase client for other modules.
window.supabase = supabase;

// Notify the rest of the site when session changes.
if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    window.dispatchEvent(
      new CustomEvent('supabase-session-changed', {
        detail: session
      })
    );
  });

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.warn('Unable to read Supabase session:', error.message);
  }

  window.dispatchEvent(
    new CustomEvent('supabase-session-ready', {
      detail: data?.session || null
    })
  );
}