(() => {
  'use strict';
  const SUPABASE_URL = 'https://gdgbikrvjzxbsxgfdcjt.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_NO7191JC17Hgf505puAR0Q_cFLOTd1q';
  const TERMS_VERSION = '2026-12-10-v1';
  const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  window.trademoneySupabase = supabase;
  const $ = id => document.getElementById(id);
  const gate = $('authGate');
  const form = $('authForm');
  let mode = 'register';

  function message(text, bad = false) {
    $('authMessage').textContent = text;
    $('authMessage').classList.toggle('error', bad);
  }
  function showMode(next) {
    mode = next;
    $('authHeading').textContent = mode === 'register' ? 'Create your member account' : 'Welcome back';
    $('authIntro').textContent = mode === 'register'
      ? 'Join the TRADEMONEY savings community.'
      : 'Sign in to continue to your account.';
    $('registerFields').hidden = mode !== 'register';
    $('termsBlock').hidden = mode !== 'register';
    $('authSubmit').textContent = mode === 'register' ? 'Create account' : 'Sign in';
    $('switchAuth').textContent = mode === 'register'
      ? 'Already a member? Sign in'
      : 'New here? Create an account';
    message('');
  }
  function unlock(session) {
    if (!session) return;
    document.body.classList.remove('auth-required');
    gate.hidden = true;
    const email = session.user.email || 'Member';
    const avatar = $('profileShortcut');
    if (avatar) avatar.textContent = email.slice(0, 1).toUpperCase();
    window.dispatchEvent(new CustomEvent('trademoney:session', { detail: { user: session.user } }));
  }

  $('switchAuth').addEventListener('click', () => showMode(mode === 'register' ? 'login' : 'register'));
  $('termsOpen').addEventListener('click', () => {
    $('termsContent').scrollTop = 0;
    $('termsDialog').showModal();
  });
  $('termsClose').addEventListener('click', () => $('termsDialog').close());

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const email = $('authEmail').value.trim();
    const password = $('authPassword').value;
    const button = $('authSubmit');
    button.disabled = true;
    message(mode === 'register' ? 'Creating your account…' : 'Signing you in…');
    try {
      if (mode === 'register') {
        if (!$('termsAccepted').checked) throw new Error('Please read and accept the Terms & Conditions to continue.');
        const fullName = $('fullName').value.trim();
        const phone = $('phoneNumber').value.trim();
        if (!fullName) throw new Error('Enter your full name.');
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: {
            full_name: fullName,
            phone,
            accepted_terms_version: TERMS_VERSION
          }}
        });
        if (error) throw error;
        if (data.session) {
          unlock(data.session);
          message('Account created successfully.');
        } else {
          message('Account created. Check your email for the confirmation link, then return here to sign in.');
          showMode('login');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        unlock(data.session);
      }
    } catch (error) {
      message(error.message || 'Something went wrong. Please try again.', true);
    } finally {
      button.disabled = false;
    }
  });

  document.body.classList.add('auth-required');
  supabase.auth.getSession().then(({ data }) => {
    if (data.session) unlock(data.session);
    else gate.hidden = false;
  }).catch(() => {
    gate.hidden = false;
    message('Unable to connect to the account service. Check your connection and try again.', true);
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session) unlock(session);
  });
  showMode('register');
})();