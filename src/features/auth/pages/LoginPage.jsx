import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { TextInput } from '@/shared/components/forms/TextInput';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Button } from '@/shared/components/ui/Button';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { AuthenticatorPreview } from '@/features/auth/pages/AuthenticatorPreview';
import { PasswordRecoveryPreview } from '@/features/auth/pages/PasswordRecoveryPreview';
import { useLogin } from '@/features/auth/hooks/useLogin';
import { useMicrosoftLogin } from '@/features/auth/hooks/useMicrosoftLogin';
import { AUTH_STATES, useAuthStore } from '@/core/auth/authStore';
import { useThemeStore } from '@/core/theme/themeStore';

import './login-page.css';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

const mobileLoginSchema = loginSchema.extend({
  username: z.string().min(1, 'Enter your mobile number.').regex(/^\d+$/, 'Enter only numbers.'),
});

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const microsoftLogin = useMicrosoftLogin();
  const colorMode = useThemeStore((store) => store.mode);
  const [loginMethod, setLoginMethod] = useState('company');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showRecovery, setShowRecovery] = useState(false);
  const [mfaLoginId, setMfaLoginId] = useState('');
  const [demoLoginId, setDemoLoginId] = useState('');
  const {
    register,
    handleSubmit,
    getValues,
    resetField,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginMethod === 'mobile' ? mobileLoginSchema : loginSchema),
  });

  const initializing = useAuthStore((store) => store.state === AUTH_STATES.INITIALIZING);
  useEffect(() => {
    if (!initializing && useAuthStore.getState().state === AUTH_STATES.AUTHENTICATED) {
      navigate('/core-settings/setup', { replace: true });
    }
  }, [initializing, navigate]);

  if (initializing) return <div role="status">Loading RadiantHRAI...</div>;

  const showUnavailableMessage = (feature) => {
    setNotice(`${feature} is not available yet. Contact your administrator.`);
  };

  const handleLogin = async (credentials) => {
    setNotice('');
    setLoginError('');
    if (loginMethod === 'mobile') {
      showUnavailableMessage('Mobile sign-in');
      return;
    }
    try {
      await login.mutateAsync(credentials);
      resetField('password');
      setDemoLoginId(credentials.username);
    } catch (error) {
      setLoginError(error.message || 'Sign-in failed. Please try again.');
    } finally {
      login.reset();
    }
  };

  const selectLoginMethod = (method) => {
    if (method !== loginMethod) {
      resetField('username');
      setLoginMethod(method);
    }
    setNotice('');
    setLoginError('');
  };

  const handleMicrosoftLogin = async () => {
    setNotice('');
    setLoginError('');
    try {
      await microsoftLogin.mutateAsync();
      navigate('/core-settings/setup');
    } catch (error) {
      if (error.name === 'AbortError') {
        microsoftLogin.reset();
        return;
      }
      setLoginError(error.message || 'Microsoft sign-in failed. Please try again.');
    }
  };

  return (
    <main className="login-page">
      <section className="login-visual" aria-label="Trilliant Software">
        <div className="login-brand">
          <img
            src={colorMode === 'dark' ? '/trilliant-logo.png' : '/trilliant-logo-light.png'}
            alt="Trilliant Software Pvt. Ltd."
          />
        </div>
        <img className="login-visual__image" src="/employee-dashboard-illustration.png" alt="" />
        <p className="login-visual__footer">
          © 2026 Trilliant Software Pvt. Ltd. · Innovations, Simplified.
        </p>
      </section>

      <section
        className={`login-panel${mfaLoginId || demoLoginId ? ' login-panel--authenticator' : ''}`}
        aria-labelledby="login-heading"
      >
        <header className="login-panel__header">
          <ThemeToggle />
          {!showRecovery && !mfaLoginId && !demoLoginId ? (
            <>
              {/* <span>New here?</span>
              <button
                type="button"
                className="login-create"
                onClick={() => showUnavailableMessage('Account creation')}
              >
                Create account
              </button> */}
            </>
          ) : null}
        </header>

        <div className="login-panel__content">
          {demoLoginId
            ? (
                <AuthenticatorPreview
                  loginId={demoLoginId}
                  onFinishDemo={() => navigate('/core-settings/setup')}
                />
              )
            : mfaLoginId
              ? (
                  <AuthenticatorPreview loginId={mfaLoginId} onBack={() => setMfaLoginId('')} />
                )
              : showRecovery
                ? (
                    <PasswordRecoveryPreview
                      initialEmail={loginMethod === 'company' ? getValues('username') || '' : ''}
                      onBack={() => setShowRecovery(false)}
                    />
                  )
                : (
                    <>
              <h1 id="login-heading">Sign in</h1>
              <p className="login-panel__subtitle">
                {loginMethod === 'mobile'
                  ? 'Use your mobile number to sign in.'
                  : 'Use your work email, user name or login ID to sign in.'}
              </p>

              {loginError ? (
                <p className="login-error" role="alert">
                  {loginError}
                </p>
              ) : null}

              <div className="login-providers" aria-label="Other sign-in options">
                <button
                  type="button"
                  aria-pressed={loginMethod === 'mobile'}
                  disabled={login.isPending}
                  onClick={() => selectLoginMethod('mobile')}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <rect
                      x="4"
                      y="1"
                      width="8"
                      height="14"
                      rx="1.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <path d="M7 12.5h2" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={handleMicrosoftLogin}
                  disabled={microsoftLogin.isPending}
                >
                  <span className="microsoft-mark" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  Microsoft
                </button>
                <button
                  type="button"
                  aria-pressed={loginMethod === 'company'}
                  disabled={login.isPending}
                  onClick={() => selectLoginMethod('company')}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      d="M8 1.5 13 3.4v4.1c0 3-2.1 5.3-5 6.9-2.9-1.6-5-3.9-5-6.9V3.4L8 1.5Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                  Organization SSO
                </button>
              </div>
              <div className="login-divider">{/* <span>or use your email</span> */}</div>

              <form className="login-form" onSubmit={handleSubmit(handleLogin)} noValidate>
                <TextInput
                  {...register('username')}
                  label={loginMethod === 'mobile' ? 'Mobile' : 'Work Email / User Name / Login ID'}
                  required
                  type={loginMethod === 'mobile' ? 'tel' : 'text'}
                  inputMode={loginMethod === 'mobile' ? 'numeric' : undefined}
                  autoComplete={loginMethod === 'mobile' ? 'tel' : 'username'}
                  onInput={(event) => {
                    if (loginMethod === 'mobile') {
                      const input = event.currentTarget;
                      const cursor = input.selectionStart;
                      const value = input.value.replace(/\D/g, '');
                      if (input.value !== value) {
                        const position = input.value.slice(0, cursor).replace(/\D/g, '').length;
                        input.value = value;
                        input.setSelectionRange(position, position);
                      }
                    }
                  }}
                  error={errors.username?.message}
                />
                <div className="login-password">
                  <TextInput
                    {...register('password')}
                    label="Password"
                    required
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="current-password"
                    error={errors.password?.message}
                  />
                  <button
                    className="login-forgot"
                    type="button"
                    onClick={() => {
                      setNotice('');
                      setShowRecovery(true);
                    }}
                  >
                    Forgot password?
                  </button>
                  <button
                    className="login-password-toggle"
                    type="button"
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={passwordVisible}
                    onClick={() => setPasswordVisible((visible) => !visible)}
                  >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path
                        d="M2 10s3-4.5 8-4.5 8 4.5 8 4.5-3 4.5-8 4.5S2 10 2 10Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <circle
                        cx="10"
                        cy="10"
                        r="2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      {passwordVisible ? (
                        <path d="M3 3 17 17" stroke="currentColor" strokeWidth="1.6" />
                      ) : null}
                    </svg>
                  </button>
                </div>
                <div className="login-remember" title="Persistent sign-in is not available">
                  <Checkbox
                    disabled
                    label={
                      <>
                        Keep me signed in on this device{' '}
                        <span className="login-remember__unavailable">(unavailable)</span>
                      </>
                    }
                  />
                </div>
                <Button className="login-submit" type="submit" loading={login.isPending}>
                  Sign in
                </Button>
              </form>

              {/* <p className="login-recovery__secondary">
                <button type="button" onClick={openMfaPreview} disabled={login.isPending}>
                  Preview 2FA
                </button>
              </p> */}
              {/* <p className="login-signup">
                New to the platform?{' '}
                <button type="button" onClick={() => showUnavailableMessage('Account creation')}>
                  Create an account
                </button>
              </p> */}
            </>
          )}
          {notice ? (
            <p className="login-notice" role="status">
              {notice}
            </p>
          ) : null}
          <nav className="login-links" aria-label="Support information">
            {['Privacy', 'Terms', 'Help centre'].map((label) => (
              <button key={label} type="button" onClick={() => showUnavailableMessage(label)}>
                {label}
              </button>
            ))}
          </nav>
        </div>
      </section>
    </main>
  );
}
