import { createClient } from '@supabase/supabase-js';

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;

function connect() {
  if (!url || !key || url === 'https://your-project-ref.supabase.co' || key === 'your-publishable-or-anon-key') return null;
  try {
    return createClient(url, key, {
      auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true },
    }).auth;
  } catch {
    return null;
  }
}

const client = connect();
const recoveryKey = `sahaay-recovery:${url}`;
const setupMessage = 'Account access is unavailable. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and restart the app.';
export const auth = { ready: false, configured: Boolean(client), session: null, recovery: false };
let recoveryUser;

function savedRecoveryUser() {
  try { return localStorage.getItem(recoveryKey); } catch { return recoveryUser; }
}

function saveRecoveryUser(userId) {
  recoveryUser = userId;
  try {
    if (userId) localStorage.setItem(recoveryKey, userId);
    else localStorage.removeItem(recoveryKey);
  } catch {
    // Keep the in-memory recovery state when storage is unavailable.
  }
}

function callbackUrl(flow) {
  const callback = new URL(location.pathname, location.origin);
  callback.searchParams.set('auth', flow);
  return callback.href;
}

async function finishEmailLink() {
  const callback = new URL(location.href);
  const flow = callback.searchParams.get('auth');
  const code = callback.searchParams.get('code');
  const flowId = callback.searchParams.get('sb_flow_id');
  const fragment = new URLSearchParams(callback.hash.slice(1));
  const linkError = callback.searchParams.has('error') || fragment.has('error');
  if (!code && !linkError && flow !== 'confirm' && flow !== 'recovery') return;

  for (const param of ['auth', 'code', 'sb_flow_id', 'error', 'error_code', 'error_description']) {
    callback.searchParams.delete(param);
  }
  if (!callback.hash.startsWith('#/')) callback.hash = '';
  history.replaceState(history.state, '', callback);

  if (code && !linkError) {
    try {
      const { data, error } = await client.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
      if (!error && data.session) return { signedIn: true };
    } catch {
      // Give expired links and links opened in a different browser the same retry path.
    }
  }

  return flow === 'recovery'
    ? { route: 'forgot-password', message: 'This reset link is invalid or expired. Request a new one and open it in the same browser.' }
    : { route: 'login', message: 'This confirmation link could not be opened. Use the same browser you signed up in, then try signing in.' };
}

/**
 * Initialize Supabase Auth session listener and resolve any PKCE email callback in the URL.
 */
export async function initAuth(onChange) {
  if (!client) {
    auth.ready = true;
    return;
  }

  function syncSession(session, userUpdated = false) {
    const previousUser = auth.session?.user.id;
    const wasRecovering = auth.recovery;
    const userId = session?.user.id;
    auth.session = session;
    auth.recovery = Boolean(userId && savedRecoveryUser() === userId);
    if (auth.ready && (userUpdated || previousUser !== userId || wasRecovering !== auth.recovery)) {
      onChange(previousUser, userUpdated);
    }
  }

  const initialSession = new Promise(resolve => {
    client.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') saveRecoveryUser(session?.user.id);
      if (event === 'SIGNED_OUT') saveRecoveryUser(null);
      syncSession(session, event === 'USER_UPDATED');
      if (event === 'INITIAL_SESSION') resolve();
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === recoveryKey) syncSession(auth.session);
  });

  let notice;
  try {
    await initialSession;
    notice = await finishEmailLink();
  } catch {
    notice = { route: 'login', message: 'Account access could not be loaded. Try signing in again.' };
  }
  auth.ready = true;
  return notice;
}

/**
 * Read or update authenticated user metadata bound strictly to the provided session user.
 */
export async function authProfile(session, metadata) {
  // Bind the request to the original session even if another user signs in while it is pending.
  const response = await fetch(new URL('auth/v1/user', url.replace(/\/?$/, '/')), {
    method: metadata ? 'PUT' : 'GET',
    headers: {
      apikey: key,
      Authorization: `Bearer ${session.access_token}`,
      ...(metadata ? { 'Content-Type': 'application/json' } : {}),
    },
    body: metadata ? JSON.stringify({ data: metadata }) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('The account profile request failed.');
  const data = await response.json();
  const user = data?.user ?? data;
  if (user?.id !== session.user.id) throw new Error('The account profile did not match the active session.');
  return user;
}

const messages = {
  invalid_credentials: 'That email address and password do not match. Check them and try again.',
  email_not_confirmed: 'Confirm your email address using the link in your inbox, then try again.',
  email_address_invalid: 'Enter a valid email address.',
  email_address_not_authorized: 'This email address cannot receive account emails from this project.',
  user_already_exists: 'An account may already exist for this email. Try signing in or resetting your password.',
  email_exists: 'An account may already exist for this email. Try signing in or resetting your password.',
  weak_password: 'Choose a stronger password that meets the account password requirements.',
  same_password: 'Choose a password different from your current one.',
  over_email_send_rate_limit: 'Too many email requests. Wait a few minutes before trying again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes before trying again.',
  session_not_found: 'Your session has expired. Sign in or request a new reset link.',
  reauthentication_needed: 'Request a new password reset link, then try again.',
  signup_disabled: 'Account signup is currently unavailable.',
};

function errorMessage(error, fallback) {
  if (error?.name === 'AuthRetryableFetchError' || error?.name === 'TypeError') {
    return 'Could not reach Sahaay AI’s account service. Check your connection and try again.';
  }
  return (error?.code && Object.hasOwn(messages, error.code) && messages[error.code]) || fallback;
}

/**
 * Submit a login, signup, forgot-password, or reset-password request through Supabase Auth.
 */
export async function submitAuth(form, { email, password }) {
  if (!client) return { error: setupMessage };
  if (form === 'reset-password' && !auth.recovery) {
    return { error: 'Your reset session has expired. Request a new reset link.' };
  }
  const actions = {
    login: () => client.signInWithPassword({ email, password }),
    signup: () => client.signUp({ email, password, options: { emailRedirectTo: callbackUrl('confirm') } }),
    'forgot-password': () => client.resetPasswordForEmail(email, { redirectTo: callbackUrl('recovery') }),
    'reset-password': () => client.updateUser({ password }),
  };
  const fallback = {
    login: 'Could not sign in. Try again.',
    signup: 'Could not create your account. Try again.',
    'forgot-password': 'Could not request a reset link. Try again.',
    'reset-password': 'Could not update your password. Try again or request a new reset link.',
  };

  try {
    const { data, error } = await actions[form]();
    if (error) {
      if (form === 'forgot-password' && error.code === 'user_not_found') {
        return { message: 'If an account exists for this address, you’ll receive a reset link. Open it in this browser.' };
      }
      return { error: errorMessage(error, fallback[form]) };
    }

    if (form === 'signup' && !data.session) {
      return { redirect: 'login', message: 'Check your email for a confirmation link. Open it in this browser to finish signing up.' };
    }
    if (form === 'forgot-password') {
      return { message: 'If an account exists for this address, you’ll receive a reset link. Open it in this browser.' };
    }
    if (form === 'reset-password') {
      saveRecoveryUser(null);
      auth.recovery = false;
      return { redirect: 'home' };
    }
    return { signedIn: Boolean(data.session) };
  } catch (error) {
    return { error: errorMessage(error, fallback[form]) };
  }
}

/**
 * Sign out of the current browser session.
 */
export async function logout() {
  if (!client) return setupMessage;
  try {
    const { error } = await client.signOut({ scope: 'local' });
    return error ? errorMessage(error, 'Could not log out. Try again.') : '';
  } catch (error) {
    return errorMessage(error, 'Could not log out. Try again.');
  }
}
