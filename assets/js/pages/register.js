/**
 * register.js — account creation.
 *
 * Security fix: the old form contained
 *   <select id="role"><option value="user"><option value="admin"></select>
 * and register.js wrote whatever was chosen straight into the database, so any
 * visitor could self-assign the admin role. There is no role input any more —
 * auth.js always writes "user".
 */

import { $, $$ } from '../core/dom.js';
import { signUp, describeAuthError } from '../features/auth.js';
import { toast } from '../core/toast.js';

function showAlert(message) {
  const box = $('#auth-alert');
  if (!box) return;
  box.textContent = message;
  box.hidden = !message;
}

function setError(id, message) {
  const field = $(`#${id}`)?.closest('.field');
  const node = field?.querySelector('.field__error');
  if (node) node.textContent = message;
  $(`#${id}`)?.setAttribute('aria-invalid', message ? 'true' : 'false');
  return !message;
}

/** 0–4; drives the four-segment strength meter. */
function passwordScore(password) {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

function bindStrengthMeter() {
  const input = $('#password');
  const bars = $$('.pw-meter__bar');
  const hint = $('#password-hint');
  if (!input || !bars.length) return;

  input.addEventListener('input', () => {
    const score = passwordScore(input.value);
    const level = score <= 1 ? 'is-weak' : score === 2 ? 'is-medium' : 'is-strong';
    // A non-empty but weak password scores 0; still fill one bar so the meter
    // reads as "weak" rather than looking like an untouched field.
    const filled = input.value ? Math.max(1, score) : 0;

    bars.forEach((bar, index) => {
      bar.className = `pw-meter__bar${index < filled ? ` ${level}` : ''}`;
    });

    if (hint) {
      hint.textContent = !input.value
        ? 'Tối thiểu 6 ký tự.'
        : score <= 1
          ? 'Mật khẩu yếu — thêm chữ hoa, số hoặc ký tự đặc biệt.'
          : score === 2
            ? 'Mật khẩu trung bình.'
            : 'Mật khẩu mạnh.';
    }
  });
}

function bindPasswordReveal() {
  $$('[data-reveal]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = $(`#${button.dataset.reveal}`);
      if (!input) return;
      const revealed = input.type === 'text';
      input.type = revealed ? 'password' : 'text';
      button.innerHTML = `<i class="fa-regular fa-eye${revealed ? '' : '-slash'}" aria-hidden="true"></i>`;
      button.setAttribute('aria-label', revealed ? 'Hiện mật khẩu' : 'Ẩn mật khẩu');
    });
  });
}

export async function init() {
  const form = $('#register-form');
  if (!form) return;

  bindStrengthMeter();
  bindPasswordReveal();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert('');

    const username = $('#username').value.trim();
    const email = $('#email').value.trim();
    const password = $('#password').value;
    const confirm = $('#confirm').value;
    const accepted = $('#terms').checked;

    const checks = [
      setError('username', username.length < 2 ? 'Tên hiển thị cần ít nhất 2 ký tự.' : ''),
      setError('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Email không hợp lệ.'),
      setError('password', password.length < 6 ? 'Mật khẩu phải có ít nhất 6 ký tự.' : ''),
      setError('confirm', password !== confirm ? 'Mật khẩu nhập lại không khớp.' : ''),
    ];

    if (!checks.every(Boolean)) {
      $('[aria-invalid="true"]', form)?.focus();
      return;
    }

    if (!accepted) {
      showAlert('Bạn cần đồng ý với điều khoản sử dụng để tiếp tục.');
      return;
    }

    const button = $('#register-submit');
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Đang tạo tài khoản...';

    try {
      await signUp({ email, password, username });
      toast.success('Đăng ký thành công!', 'Bạn đã được đăng nhập tự động.');
      window.location.href = 'index.html';
    } catch (error) {
      showAlert(describeAuthError(error));
      button.disabled = false;
      button.textContent = 'Tạo tài khoản';
    }
  });
}
