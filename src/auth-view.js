import { auth, logout, submitAuth } from './auth.js';
import { icon } from './svg.js';

export const accountPages = {
  login: {
    title: 'Log in',
    kicker: 'ACCOUNT // LOG IN',
    description: 'Sign in to sync your accessibility preferences across devices.',
    submit: 'Log in',
    pending: 'Logging in…',
    links: () => '<a href="#/forgot-password">Forgot your password?</a><span>New to Sahaay AI? <a href="#/signup">Create an account</a></span>',
  },
  signup: {
    title: 'Create an account',
    kicker: 'ACCOUNT // SIGN UP',
    description: 'Create an account to save and sync your accessibility preferences.',
    submit: 'Sign up',
    pending: 'Creating account…',
    links: () => '<span>Already have an account? <a href="#/login">Log in</a></span>',
  },
  'forgot-password': {
    title: 'Reset your password',
    kicker: 'ACCOUNT // RECOVERY',
    description: 'Enter your account email to get a password reset link.',
    submit: 'Send reset link',
    pending: 'Sending reset link…',
    links: () => auth.session
      ? '<a href="#/account-settings">Back to account settings</a>'
      : '<a href="#/login">Back to login</a>',
  },
  'reset-password': {
    title: 'Choose a new password',
    kicker: 'ACCOUNT // NEW PASSWORD',
    description: 'Enter and confirm the new password for your Sahaay AI account.',
    submit: 'Update password',
    pending: 'Updating password…',
    links: () => '<button class="button secondary" type="button" data-auth-logout>Cancel and log out</button>',
  },
};

const minPasswordLength = 8;

function passwordField(name, label, isNew, hint = '') {
  return `<div class="auth-field">
    <label for="auth-${name}">${label}</label>
    <div class="auth-password">
      <input id="auth-${name}" name="${name}" type="password" autocomplete="${isNew ? 'new-password' : 'current-password'}" required
        aria-describedby="auth-${name}-error${hint ? ` auth-${name}-hint` : ''}">
      <button class="button secondary" type="button" data-auth-toggle aria-controls="auth-${name}"
        aria-label="Show ${label.toLowerCase()}">Show</button>
    </div>
    ${hint ? `<p id="auth-${name}-hint" class="muted auth-hint">${hint}</p>` : ''}
    <p id="auth-${name}-error" class="auth-error"></p>
  </div>`;
}

/**
 * Render the login, signup, forgot-password, or reset-password view.
 */
export function accountView(route) {
  const { title, kicker, description, submit, links } = accountPages[route];
  const isNew = route === 'signup' || route === 'reset-password';
  const guestLink = '<a class="button secondary" href="#/tools">Continue as guest</a>';
  return `<section class="page auth-page" aria-labelledby="page-title">
    ${route === 'reset-password' ? '' : `<a class="back-link" href="#/home">${icon('arrow-left')} Back to home</a>`}
    <div class="page-heading">
      <span class="page-kicker" aria-hidden="true">${kicker}</span>
      <h1 id="page-title" tabindex="-1">${title}</h1>
      <p>${description}</p>
    </div>
    <div class="panel auth-panel">
      ${auth.configured ? `<form class="auth-form" data-auth-form="${route}" novalidate>
        ${route === 'reset-password' ? '' : `<div class="auth-field">
          <label for="auth-email">Email address</label>
          <input id="auth-email" name="email" type="email" autocomplete="email" autocapitalize="none" required aria-describedby="auth-email-error">
          <p id="auth-email-error" class="auth-error"></p>
        </div>`}
        ${route === 'forgot-password' ? '' : passwordField('password', isNew ? 'New password' : 'Password', isNew,
    isNew ? `Use at least ${minPasswordLength} characters.` : '')}
        ${isNew ? passwordField('confirm', 'Confirm password', true) : ''}
        <button type="submit" class="button primary">${submit}</button>
        <p class="auth-error" role="alert" data-auth-error></p>
        <p class="status" role="status" data-auth-message></p>
      </form>
      <div class="auth-links">${links()}${route === 'reset-password' ? '' : guestLink}</div>` : `
      <p role="status">Account sign-in is unavailable right now. You can still use all Sahaay tools as a guest.</p>
      <div class="actions">${guestLink}</div>`}
    </div>
  </section>`;
}

function validate(form, values, route) {
  const { email, password, confirm } = form.elements;
  const fields = new Map();
  if (email) {
    fields.set(email, !values.email ? 'Enter your email address.' : email.validity.typeMismatch ? 'Enter a valid email address.' : '');
  }
  if (password) {
    fields.set(password, !values.password ? 'Enter your password.'
      : route !== 'login' && values.password.length < minPasswordLength ? `Use at least ${minPasswordLength} characters.` : '');
  }
  if (confirm) {
    fields.set(confirm, values.confirm !== values.password || !values.confirm ? 'Re-enter the same password.' : '');
  }

  let firstInvalid;
  for (const [input, message] of fields) {
    input.closest('.auth-field').querySelector('.auth-error').textContent = message;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      firstInvalid ??= input;
    } else {
      input.removeAttribute('aria-invalid');
    }
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

function setProfileOpen(trigger, open) {
  trigger.setAttribute('aria-expanded', String(open));
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  if (panel) panel.hidden = !open;
}

/**
 * Bind accessible handlers for auth forms, password toggles, profile menu, and logout buttons.
 */
export function bindAccountControls(app, onRedirect) {
  function dismissProfileOutside(event) {
    const trigger = app.querySelector('[data-profile-toggle][aria-expanded="true"]');
    if (trigger && !trigger.closest('[data-profile-menu]')?.contains(event.target)) {
      setProfileOpen(trigger, false);
    }
  }

  document.addEventListener('click', dismissProfileOutside);
  document.addEventListener('focusin', dismissProfileOutside);
  app.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = event.target.closest('[data-profile-menu]');
    const trigger = menu?.querySelector('[data-profile-toggle][aria-expanded="true"]');
    if (!trigger) return;
    event.preventDefault();
    setProfileOpen(trigger, false);
    trigger.focus();
  });

  app.addEventListener('submit', async event => {
    const form = event.target;
    const route = form.dataset.authForm;
    if (!Object.hasOwn(accountPages, route)) return;
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;

    const error = form.querySelector('[data-auth-error]');
    const message = form.querySelector('[data-auth-message]');
    error.textContent = '';
    message.textContent = '';
    const values = Object.fromEntries(new FormData(form));
    if (values.email) values.email = values.email.trim();
    if (!validate(form, values, route)) return;

    submit.disabled = true;
    submit.textContent = accountPages[route].pending;
    const result = await submitAuth(route, values);
    if (result.redirect || result.signedIn) {
      if (form.isConnected) onRedirect(result);
      return;
    }
    if (!form.isConnected) return;
    submit.disabled = false;
    submit.textContent = accountPages[route].submit;
    if (result.error) error.textContent = result.error;
    if (result.message) message.textContent = result.message;
  });

  app.addEventListener('click', async event => {
    const menu = event.target.closest('[data-profile-menu]');
    const trigger = menu?.querySelector('[data-profile-toggle]');
    if (trigger?.contains(event.target)) {
      setProfileOpen(trigger, trigger.getAttribute('aria-expanded') === 'false');
      return;
    }
    const selected = event.target.closest('a.profile-action');
    if (trigger && selected) {
      setProfileOpen(trigger, false);
      if (selected.hash === location.hash) trigger.focus();
      return;
    }
    const toggle = event.target.closest('[data-auth-toggle]');
    if (toggle) {
      const field = toggle.previousElementSibling;
      const showing = field.type === 'password';
      field.type = showing ? 'text' : 'password';
      toggle.textContent = showing ? 'Hide' : 'Show';
      const label = field.labels?.[0]?.textContent?.toLowerCase() || 'password';
      toggle.setAttribute('aria-label', showing ? `Hide ${label}` : `Show ${label}`);
      return;
    }
    const button = event.target.closest('[data-auth-logout]');
    if (!button || button.disabled) return;
    button.disabled = true;
    const error = menu?.querySelector('[data-profile-error]')
      || button.closest('.panel')?.querySelector('[data-auth-error]')
      || app.querySelector('[data-auth-error]');
    if (error) error.textContent = '';
    const message = await logout();
    if (button.isConnected) {
      button.disabled = false;
      if (error) error.textContent = message;
    }
  });
}

/**
 * Display a session notice on account views.
 */
export function showAccountNotice(app, notice) {
  if (notice?.message) {
    const selector = notice.status ? '[data-auth-message]' : '[data-auth-error]';
    const target = app.querySelector(selector);
    if (target) target.textContent = notice.message;
  }
}
