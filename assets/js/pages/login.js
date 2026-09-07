/**
 * login.js — sign-in form.
 *
 * Changes from the old page: the stray "Username" field (which the login code
 * never read) is gone, errors are shown inline instead of through `alert()`,
 * "Remember me" now restores its own checked state, and a working "forgot
 * password" flow sends a Firebase reset email.
 */

import { $ } from '../core/dom.js';
import { readJson, writeJson, removeKey, STORAGE_KEYS } from '../core/storage.js';
import { signIn, sendReset, describeAuthError } from '../features/auth.js';
import { toast } from '../core/toast.js';

function showAlert(message) {
  const box = $('#auth-alert');
  if (!box) return;
  box.textContent = message;
  box.hidden = !message;
}

function bindPasswordReveal() {
  $('#toggle-password')?.addEventListener('click', (event) => {
    const button = event.currentTarget;
    const input = $('#password');
    if (!input) return;
    const revealed = input.type === 'text';
    input.type = revealed ? 'password' : 'text';
    button.setAttribute('aria-label', revealed ? 'Hiện mật khẩu' : 'Ẩn mật khẩu');
    button.innerHTML = `<i class="fa-regular fa-eye${revealed ? '' : '-slash'}" aria-hidden="true"></i>`;
  });
}

/** Return to the page the visitor came from, when it was one of ours. */
function redirectAfterLogin() {
  const target = new URLSearchParams(window.location.search).get('next');
  const safe = target && /^[\w-]+\.html(\?.*)?$/.test(target) ? target : 'index.html';
  window.location.href = safe;
}

export async function init() {
  const form = $('#login-form');
  if (!form) return;

  bindPasswordReveal();

  const emailInput = $('#email');
  const rememberInput = $('#remember');

  const savedEmail = readJson(STORAGE_KEYS.savedEmail, '');
  if (savedEmail && emailInput) {
    emailInput.value = savedEmail;
    if (rememberInput) rememberInput.checked = true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert('');

    const email = emailInput?.value.trim() ?? '';
    const password = $('#password')?.value ?? '';

    if (!email || !password) {
      showAlert('Vui lòng nhập email và mật khẩu.');
      return;
    }

    const button = $('#login-submit');
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Đang đăng nhập...';

    try {
      const profile = await signIn({ email, password });

      if (rememberInput?.checked) writeJson(STORAGE_KEYS.savedEmail, email);
      else removeKey(STORAGE_KEYS.savedEmail);

      toast.success(`Chào mừng trở lại, ${profile.displayName}!`);
      redirectAfterLogin();
    } catch (error) {
      showAlert(describeAuthError(error));
      button.disabled = false;
      button.textContent = 'Đăng nhập';
    }
  });

  $('#forgot-password')?.addEventListener('click', async (event) => {
    event.preventDefault();
    const email = emailInput?.value.trim();

    if (!email) {
      showAlert('Nhập email của bạn ở ô phía trên, rồi bấm "Quên mật khẩu" lần nữa.');
      emailInput?.focus();
      return;
    }

    try {
      await sendReset(email);
      showAlert('');
      toast.success('Đã gửi email đặt lại mật khẩu', `Kiểm tra hộp thư của ${email}.`);
    } catch (error) {
      showAlert(describeAuthError(error));
    }
  });
}
